"""Every open edge of the brain, cord, eye and ear, and their meshes for the nesting measurement (M26 FE, SPEC-nervous.md §6.2).

    .cache/venv/bin/python -I src/systems/nervous/mapping/neuraxis/measure_holes.py   (from the repo root, about 20 s)

Each ID of assets/mapping/neuraxis-to-id.json is put together as the build will (joins, `mirror:` sources, vertices merged),
any single sheet left hanging inside it on the midline comes off, then its boundary loops are listed: edges, length, the longest way across, centre, and how flat the loop is. Read-only on the
source; writes .cache/neuraxis-shots/geometry.json (glTF metres; per ID the points `p`, the triangles `i` and the triangles
`c` that would close every loop, wound outwards; `raw`, the source's own surface where it differs) and .cache/neuraxis-shots/holes.json, which nesting.ts turns into the committed files.
"""
import json
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, __file__.rsplit("/", 1)[0])
import trial_join as tj  # noqa: E402  (its own run is guarded)
from trial_join import ROOT, half, join_halves, pl  # noqa: E402

SHEET_MM = 0.3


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


mapping = json.loads((ROOT / "assets/mapping/neuraxis-to-id.json").read_text())
bpy.ops.wm.open_mainfile(filepath=str(ROOT / ".cache/z-anatomy/Z-Anatomy/Startup.blend"))
names = sorted({s.removeprefix("mirror:") for l in mapping["map"].values() for s in l})
geo = pl.extract_open({n: [n] for n in names})


def source(s):
    if not s.startswith("mirror:"):
        return geo[s]
    co, faces = geo[s.removeprefix("mirror:")]
    return co * np.array([-1.0, 1.0, 1.0]), [f[::-1] for f in faces]


def loops_of(bm):
    """pl.boundary_loops in a fixed order: it walks sets, whose order changes from run to run."""
    bm.edges.index_update()
    return sorted((sorted(lp, key=lambda e: e.index) for lp in pl.boundary_loops(bm)), key=lambda lp: lp[0].index)


# How far below its rim a container of the cord is closed (mm). Its contents end level with it, and lids in one plane flicker.
RECESS_MM = {"white_matter_of_spinal_cord": 1.0, "anterior_horn_of_spinal_cord": 0.5, "posterior_horn_of_spinal_cord": 0.5, "lateral_intermediate_substance_of_spinal_cord": 0.5}


def close_recessed(bm, edges, mm):
    """Closes a cut end with a lid `mm` below its rim, down a short inner wall."""
    ring = list(dict.fromkeys(v for e in edges for v in e.verts))
    centre = sum((v.co for v in ring), Vector()) / len(ring)
    normal = Vector(np.linalg.svd(np.array([v.co - centre for v in ring]))[2][-1])
    body = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    if normal.dot(body - centre) < 0:
        normal.negate()
    lower = {v: bm.verts.new(centre + (v.co - centre) * 0.98 + normal * mm / 1000) for v in ring}
    lid = []
    for e in edges:
        a, b = e.verts
        if e.link_loops[0].vert is a:
            a, b = b, a
        f = bm.faces.new((a, b, lower[b], lower[a]))
        lid.append(next(x for x in f.edges if lower[a] in x.verts and lower[b] in x.verts))
    assert bmesh.ops.holes_fill(bm, edges=lid, sides=0)["faces"]
    return "recess"


def islands(bm):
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


def trim_sleeves(bm):
    """The spinal dura's nerve sleeves start inside its tube, some of them inside the cord. Each is cut back to the tube's wall:
    the part outside doesn't move. Returns the new surface and the figures."""
    bm.verts.index_update()
    tube, *sleeves = islands(bm)
    tube_ob, tube_bm = solid(bm, tube)
    wall = BVHTree.FromBMesh(tube_bm)
    out = bm.copy()
    out.verts.ensure_lookup_table()
    gone = {v.index for part in sleeves for v in part}
    bmesh.ops.delete(out, geom=[v for v in out.verts if v.index in gone], context="VERTS")
    before = after = 0.0
    for part in sleeves:
        ob, c = solid(bm, part)
        before += pl.signed_volume(c)
        mod = ob.modifiers.new("cut", "BOOLEAN")
        mod.operation, mod.solver, mod.object = "DIFFERENCE", "EXACT", tube_ob
        cut = bmesh.new()
        cut.from_object(ob, bpy.context.evaluated_depsgraph_get())
        after += pl.signed_volume(cut)
        # The lids go: the cut's own (on the tube's wall) and the outer ends' (their faces' corners all lie on one end ring).
        rings = [{tuple(round(x, 6) for x in v.co) for e in lp for v in e.verts} for lp in loops_of(bm) if lp[0].verts[0] in set(part)]
        lids = [f for f in cut.faces if wall.find_nearest(f.calc_center_median())[3] < 2e-6 or any(all(tuple(round(x, 6) for x in v.co) in r for v in f.verts) for r in rings)]
        bmesh.ops.delete(cut, geom=lids, context="FACES")
        me = bpy.data.meshes.new("cut")
        cut.to_mesh(me)
        out.from_mesh(me)
    return out, {"sleeves": len(sleeves), "sleevesVolumeCm3": round(before * 1e6, 2), "outsideCm3": round(after * 1e6, 2)}


def inner_sheets(bm):
    """Single sheets hanging inside a surface near the midline: they join it where three faces meet and end in a free edge."""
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
        if joined and free and all(abs(v.co.x) < SHEET_MM / 1000 for f in patch for v in f.verts):
            out += patch
    return out


meshes, holes, walls, winding, sleeves = {}, {}, {}, {}, {}
for id_, sources in mapping["map"].items():
    if mapping["joins"].get(id_) == "midline":
        bm, _ = join_halves(*(half(*source(s)) for s in sources), tj.CUT_MM)
    else:
        parts = [source(s) for s in sources]
        co = np.concatenate([p[0] for p in parts])
        off, faces = 0, []
        for c, f in parts:
            faces += [[i + off for i in x] for x in f]
            off += len(c)
        bm = half(co, faces)
    raw = tj.dump(bm)
    wall = inner_sheets(bm)
    if wall:
        before = len(loops_of(bm))
        walls[id_] = {"faces": len(wall), "mm2": round(sum(f.calc_area() for f in wall) * 1e6, 1),
                      "offMidlineMm": round(max(abs(v.co.x) for f in wall for v in f.verts) * 1000, 2), "loopsBefore": before}
        bmesh.ops.delete(bm, geom=wall, context="FACES")
        walls[id_]["loopsAfter"] = len(loops_of(bm))
    if id_ == "spinal_dura_mater":
        bm, sleeves = trim_sleeves(bm)
    rows = []
    loops = loops_of(bm)
    openings = len(bm.faces)
    for lp in loops:
        vs = np.array([v.co for v in dict.fromkeys(v for e in lp for v in e.verts)])
        c = vs.mean(0)
        flat = np.linalg.svd(vs - c, compute_uv=False)
        rows.append({"edges": len(lp), "mm": round(sum(e.calc_length() for e in lp) * 1000, 2), "across": round(float(np.linalg.norm(vs.max(0) - vs.min(0))) * 1000, 2),
                     "at": [round(float(x) * 1000, 1) for x in (c[0], c[2], -c[1])], "offPlane": round(float(flat[-1] / np.sqrt(len(vs))) * 1000, 3) if len(vs) > 2 else 0})
    for lp, row in zip(loops, rows):
        lp = [e for e in lp if e.is_valid and e.is_boundary]
        row["close"] = close_recessed(bm, lp, RECESS_MM[id_]) if id_ in RECESS_MM and row["across"] > 1 else close(bm, lp)
    bm.faces.index_update()
    # Winding, judged on the closed surface: the section's caps are the back faces, so a wrong one shows as a gap.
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
    if bad or volume < 0:
        winding[id_] = {"mixedEdges": bad, "inwards": volume < 0}
    bm.verts.index_update()
    pts = [(round(v.co.x, 6), round(v.co.z, 6), round(-v.co.y, 6)) for v in bm.verts]
    tri = [(t[0].face.index >= openings, [l.vert.index for l in t]) for t in bm.calc_loop_triangles()]
    meshes[id_] = {"p": [x for p in pts for x in p], "i": [k for new, t in tri if not new for k in t], "c": [k for new, t in tri if new for k in t], "raw": raw if rows or wall or bad or volume < 0 else None}
    if rows:
        holes[id_] = sorted(rows, key=lambda r: -r["mm"])
    bm.free()
dest = ROOT / ".cache/neuraxis-shots"
dest.mkdir(parents=True, exist_ok=True)
(dest / "geometry.json").write_text(json.dumps(meshes))
(dest / "holes.json").write_text(json.dumps({"walls": walls, "winding": winding, "sleeves": sleeves, "holes": holes}))
print(f"# {len(walls)} with inner sheets, {len(winding)} wound inwards or both ways")
print(f"# {len(meshes)} structures, {len(holes)} with open edges, {sum(len(h) for h in holes.values())} loops")
