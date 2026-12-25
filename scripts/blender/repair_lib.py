"""The build's optional repair stage (M26 FG; build.json `repairs`, schema src/systems/buildSchema.ts).

For a layer whose source meshes need more than clean-up's one hole size: halves joined over a wall at the midline, sheets
hanging inside a closed surface, tubes that start inside the tube they leave, and open edges that are gaps in one structure
and real openings in another. Nothing is moved: a repair cuts, removes or closes, and only the two rims a join brings
together (at most `joinCut` from the midline) change place. Names no layer or structure; tested on synthetic meshes by
test_curve_stage.py. Runs between the extraction and clean-up, on world coordinates, and settles the winding itself,
because a surface can only be judged once its holes are closed.
"""
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import pipeline_lib as pl

FACING = 0.5  # a face counts as facing across the midline from this |normal.x|


def mesh_of(co, faces, merge_dist=1e-6):
    """(verts, faces) -> a bmesh, merged by distance, loose vertices gone."""
    bm = bmesh.new()
    vs = [bm.verts.new(c) for c in co.tolist()]
    for f in faces:
        try:
            bm.faces.new([vs[i] for i in f])
        except ValueError:  # face already exists / repeated vertex, as in clean-up
            pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=merge_dist)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.normal_update()
    return bm


def geometry_of(bm):
    bm.verts.index_update()
    return np.array([v.co[:] for v in bm.verts], dtype=np.float64), [[v.index for v in f.verts] for f in bm.faces]


def loops_of(bm):
    """pl.boundary_loops in a fixed order: it walks sets, whose order changes from run to run."""
    bm.edges.index_update()
    return sorted((sorted(lp, key=lambda e: e.index) for lp in pl.boundary_loops(bm)), key=lambda lp: lp[0].index)


# --- Joins -------------------------------------------------------------------

def midline_wall(bm, cut):
    """Faces that lie on the midline and face across it."""
    return [f for f in bm.faces if abs(f.normal.x) >= FACING and all(abs(v.co.x) <= cut + 1e-7 for v in f.verts)]


def join_halves(left, right, cut):
    """Both halves' bmeshes -> one, with the figures of the join. Each half is cut `cut` (m) from the midline, which takes
    its wall off, and the two rims meet on the midline, each vertex on its mirror image."""
    out = {"cutMm": round(cut * 1000, 4), "wallAreaCm2": sum(f.calc_area() for b in (left, right) for f in midline_wall(b, cut)) * 1e4,
           "halvesVolumeCm3": sum(abs(pl.signed_volume(b)) for b in (left, right)) * 1e6}
    for bm, s in ((left, 1), (right, -1)):
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=8)
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-8, plane_co=(s * cut, 0, 0), plane_no=(s, 0, 0), clear_inner=True)
        for v in {v for g in r["geom_cut"] if g.is_valid for v in (g.verts if isinstance(g, bmesh.types.BMEdge) else [g])}:
            v.co.x = 0.0
    me = bpy.data.meshes.new("tmp")
    right.to_mesh(me)
    left.from_mesh(me)
    bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(left, verts=[v for v in left.verts if v.co.x == 0.0], dist=5e-6)
    out["openEdges"] = sum(e.is_boundary for e in left.edges)
    out["edgesWithMoreThanTwoFaces"] = sum(len(e.link_faces) > 2 for e in left.edges)
    out["inconsistentEdges"] = pl.inconsistent_edges(left)
    out["volumeCm3"] = pl.signed_volume(left) * 1e6
    left.normal_update()
    out["wallLeftCm2"] = sum(f.calc_area() for f in midline_wall(left, cut)) * 1e4
    return left, {k: round(v, 4) if isinstance(v, float) else v for k, v in out.items()}


# --- Sheets and sleeves ------------------------------------------------------

def inner_sheets(bm, within):
    """Single sheets hanging inside a surface within `within` (m) of the midline: they join it where three faces meet and
    end in a free edge."""
    seen, out = set(), []
    for f0 in bm.faces:
        if f0 in seen:
            continue
        seen.add(f0)
        patch, stack, joined, free = [f0], [f0], False, False
        while stack:
            for e in stack.pop().edges:
                joined |= len(e.link_faces) > 2
                free |= len(e.link_faces) == 1
                if len(e.link_faces) == 2:
                    for g in e.link_faces:
                        if g not in seen:
                            seen.add(g)
                            patch.append(g)
                            stack.append(g)
        if joined and free and all(abs(v.co.x) < within for f in patch for v in f.verts):
            out += patch
    return out


def specks(bm, area):
    """Single triangles joined to nothing, each smaller than `area` (m2): scraps the source left floating."""
    return [f for f in bm.faces if f.calc_area() < area and all(len(v.link_faces) == 1 for v in f.verts)]


def islands(bm):
    """The connected parts, largest first."""
    seen, out = set(), []
    for v0 in bm.verts:
        if v0 in seen:
            continue
        seen.add(v0)
        part, stack = [v0], [v0]
        while stack:
            for e in stack.pop().link_edges:
                w = [x for x in e.verts if x not in seen]
                seen.update(w)
                part += w
                stack += w
        out.append(part)
    return sorted(out, key=len, reverse=True)


def solid(bm, part):
    """One island on its own, its open ends closed, as an object."""
    keep = {v.index for v in part}
    c = bm.copy()
    c.verts.ensure_lookup_table()
    bmesh.ops.delete(c, geom=[v for v in c.verts if v.index not in keep], context="VERTS")
    for lp in loops_of(c):
        bmesh.ops.holes_fill(c, edges=lp, sides=0)
    if pl.signed_volume(c) < 0:
        bmesh.ops.reverse_faces(c, faces=c.faces[:])
    me = bpy.data.meshes.new("solid")
    c.to_mesh(me)
    ob = bpy.data.objects.new("solid", me)
    bpy.context.scene.collection.objects.link(ob)
    return ob, c


def drop(ob):
    me = ob.data
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)


def trim_sleeves(bm):
    """A tube (the largest part) and the sleeves that start inside it: each sleeve is cut back to the tube's wall; the part
    outside doesn't move. Returns the new surface and the figures."""
    bm.verts.index_update()
    tube, *sleeves = islands(bm)
    tube_ob, tube_bm = solid(bm, tube)
    wall = BVHTree.FromBMesh(tube_bm)
    out = bm.copy()
    out.verts.ensure_lookup_table()
    gone = {v.index for part in sleeves for v in part}
    bmesh.ops.delete(out, geom=[v for v in out.verts if v.index in gone], context="VERTS")
    before = after = 0.0
    loops = loops_of(bm)
    for part in sleeves:
        ob, c = solid(bm, part)
        before += pl.signed_volume(c)
        mod = ob.modifiers.new("cut", "BOOLEAN")
        mod.operation, mod.solver, mod.object = "DIFFERENCE", "EXACT", tube_ob
        cut = bmesh.new()
        cut.from_object(ob, bpy.context.evaluated_depsgraph_get())
        after += pl.signed_volume(cut)
        # The lids go: the cut's own (on the tube's wall) and the outer ends' (their faces' corners all lie on one end ring).
        own = set(part)
        rings = [{tuple(round(x, 6) for x in v.co) for e in lp for v in e.verts} for lp in loops if lp[0].verts[0] in own]
        lids = [f for f in cut.faces if wall.find_nearest(f.calc_center_median())[3] < 2e-6 or any(all(tuple(round(x, 6) for x in v.co) in r for v in f.verts) for r in rings)]
        bmesh.ops.delete(cut, geom=lids, context="FACES")
        me = bpy.data.meshes.new("cut")
        cut.to_mesh(me)
        out.from_mesh(me)
        bpy.data.meshes.remove(me)
        drop(ob)
        c.free()
        cut.free()
    drop(tube_ob)
    tube_bm.free()
    return out, {"sleeves": len(sleeves), "sleevesVolumeCm3": round(before * 1e6, 2), "outsideCm3": round(after * 1e6, 2)}


# --- Open edges --------------------------------------------------------------

def close(bm, edges):
    """Fills one boundary loop. "fill": Blender's hole filler did it; "chain": the loop runs into an edge three faces share, so
    its polygon is made here, wound against its neighbour; "seam": one edge on its own, which bounds no gap."""
    if len(edges) < 2:
        return "seam"
    if bmesh.ops.holes_fill(bm, edges=edges, sides=0)["faces"]:
        return "fill"
    link = {}
    for e in edges:
        for v in e.verts:
            link.setdefault(v, []).append(e)
    ends = [v for v, l in link.items() if len(l) == 1]
    if len(ends) not in (0, 2) or any(len(l) > 2 for l in link.values()):
        return "branched"
    v = ends[0] if ends else edges[0].verts[0]
    path, e = [v], link[v][0]
    while e:
        v = e.other_vert(v)
        if v is path[0]:
            break
        path.append(v)
        e = next((x for x in link[v] if x is not e), None)
    loop = link[path[0]][0].link_loops[0]
    if loop.vert is path[0]:
        path.reverse()
    if len(path) < 3 or bm.faces.get(path):
        return "seam"
    bm.faces.new(path)
    return "chain"


def close_recessed(bm, edges, depth):
    """Closes a cut end with a lid `depth` (m) below its rim, down a short inner wall: a container whose contents end level
    with it would otherwise have two lids in one plane, which flicker."""
    ring = list(dict.fromkeys(v for e in edges for v in e.verts))
    centre = sum((v.co for v in ring), Vector()) / len(ring)
    normal = Vector(np.linalg.svd(np.array([v.co - centre for v in ring]))[2][-1])
    body = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    if normal.dot(body - centre) < 0:
        normal.negate()
    lower = {v: bm.verts.new(centre + (v.co - centre) * 0.98 + normal * depth) for v in ring}
    lid = []
    for e in edges:
        a, b = e.verts
        if e.link_loops[0].vert is a:
            a, b = b, a
        f = bm.faces.new((a, b, lower[b], lower[a]))
        lid.append(next(x for x in f.edges if lower[a] in x.verts and lower[b] in x.verts))
    if not bmesh.ops.holes_fill(bm, edges=lid, sides=0)["faces"]:
        raise SystemExit("repairs.recess: a lid could not be closed")
    return "recess"


def across(edges):
    """The longest way across a loop's bounds (m)."""
    vs = np.array([v.co for v in dict.fromkeys(v for e in edges for v in e.verts)])
    return float(np.linalg.norm(vs.max(0) - vs.min(0)))


def settle_winding(bm):
    """Normals outward, judged on the closed surface about its own centre. Returns (edges wound both ways, wound inwards)."""
    bad = pl.inconsistent_edges(bm)
    centre = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    bmesh.ops.translate(bm, verts=bm.verts, vec=-centre)
    volume = pl.signed_volume(bm)
    if bad:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if pl.signed_volume(bm) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    elif volume < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bmesh.ops.translate(bm, verts=bm.verts, vec=centre)
    return bad, volume < 0


# --- The stage ---------------------------------------------------------------

def side_free(sid):
    return sid.removesuffix("_left").removesuffix("_right")


def joined(parts, how, cut, merge_dist):
    """An ID's extracted parts [(co, faces), ...] -> (bmesh, the join's figures or None). "midline" needs two mirrored
    halves; any other join only puts the parts together."""
    if how == "midline":
        if len(parts) != 2:
            raise SystemExit(f"repairs: a midline join needs two halves, not {len(parts)}")
        left, right = sorted(parts, key=lambda p: -p[0][:, 0].mean())
        return join_halves(mesh_of(*left, merge_dist), mesh_of(*right, merge_dist), cut)
    off, faces = 0, []
    for co, fs in parts:
        faces += [[i + off for i in f] for f in fs]
        off += len(co)
    return mesh_of(np.concatenate([p[0] for p in parts]), faces, merge_dist), None


def repair(sid, parts, cfg, how, merge_dist):
    """One structure: joined, inner sheets off, sleeves trimmed, every gap closed and the winding settled on the closed
    surface; then a structure in `keepOpen` gets its real openings back. Returns ((co, faces), log)."""
    log = {}
    bm, join = joined(parts, how, cfg["joinCut"], merge_dist)
    if join:
        log["join"] = join
    sheets, scraps = inner_sheets(bm, cfg["innerSheets"]), specks(bm, cfg["specks"])
    if scraps:
        log["specks"] = len(scraps)
    if sheets:
        log["innerSheetFaces"] = len(sheets)
    if sheets or scraps:
        bmesh.ops.delete(bm, geom=sheets + scraps, context="FACES")
        # Either may stick out: the bounds check compares the result with what is left without them.
        log["boundsWithoutSheets"] = [[round(f(v.co[k] for v in bm.verts), 6) for k in range(3)] for f in (min, max)]
    if side_free(sid) in cfg["trimSleeves"]:
        bm, log["sleeves"] = trim_sleeves(bm)
    keep_open = side_free(sid) in cfg["keepOpen"]
    recess = cfg["recess"].get(side_free(sid))
    own = set(bm.faces)
    done = {}
    for lp in loops_of(bm):
        lp = [e for e in lp if e.is_valid and e.is_boundary]
        how_closed = close_recessed(bm, lp, recess) if recess and across(lp) > 0.001 else close(bm, lp)
        done.setdefault(how_closed, []).append(len(lp))
    if "branched" in done:
        raise SystemExit(f"repairs: {sid} has an open edge that branches and can't be closed")
    bad, inwards = settle_winding(bm)
    if bad or inwards:
        log["winding"] = {"mixedEdges": bad, "inwards": inwards}
    if keep_open:
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in own], context="FACES")
        log["leftOpen"] = [n for k, v in done.items() if k != "seam" for n in v]
    elif done.keys() - {"seam"}:
        log["closed"] = {k: v for k, v in done.items() if k != "seam"}
    out = geometry_of(bm)
    bm.free()
    return out, log


def used_names(cfg, ids, joins):
    """A structure the config or the joins table names must exist, or the build would skip a repair silently."""
    known = {side_free(i) for i in ids}
    missing = sorted({*cfg["trimSleeves"], *cfg["recess"], *cfg["keepOpen"], *map(side_free, joins)} - known)
    if missing:
        raise SystemExit(f"repairs name structures this file doesn't have: {missing}")
