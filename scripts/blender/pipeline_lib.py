"""Shared Blender helpers for the model build (scripts/blender/build_layer.py).

Factored out of the M1 bone build in M6 session R; since M15 CE every value
comes from the caller (each layer's build.json, plan decision 3), so nothing
here names a layer, kind or material: the curve stage (M16 CO), extract,
clean up, origins and the bounds check, AO bake (and the orientation check by
AO), LOD budgets and decimation, export and manifest rows.

The curve rules (calibration, adaptive length, the cap schedule) are the M15
spike's (scripts/blender/rebuild_curves.py, which imports them from here, as
does src/systems/organs/mapping/audit_organs.py). CAP_ANGLES and
BEZIER_SAMPLES are part of the rules, not settings.

Nothing here translates, rotates or re-poses geometry: the world transform is
baked into the vertices exactly once (extract), and only origins move.
"""
import math

import bpy  # must be imported before bmesh/mathutils
import bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import interpolate_bezier


def log(*a):
    print("[build]", *a, flush=True)


# --------------------------------------------------------------------------
# 0. Curves (rebuilt in the open source, in memory, before extraction)
# --------------------------------------------------------------------------

CAP_ANGLES = [15, 20, 30, 45, 60, 90, 180]
BEZIER_SAMPLES = 33


def tris_of(obj, dg):
    """Triangles of an object's evaluated mesh."""
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    n = sum(len(p.vertices) - 2 for p in me.polygons)
    ev.to_mesh_clear()
    return n


def calibrate_sides(max_res=6):
    """bevel_resolution -> sides, measured on a straight two-point scratch curve."""
    cu = bpy.data.curves.new("spike_calibration", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_mode = "ROUND"
    cu.bevel_depth = 0.01
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(1)
    for i, p in enumerate(sp.bezier_points):
        p.co = (0, 0, i * 0.1)
        p.handle_left_type = p.handle_right_type = "VECTOR"
    sp.resolution_u = 1
    ob = bpy.data.objects.new("spike_calibration", cu)
    bpy.context.scene.collection.objects.link(ob)
    table = {}
    for r in range(max_res + 1):
        cu.bevel_resolution = r
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh()
        quads = sum(1 for p in me.polygons if len(p.vertices) == 4)
        ev.to_mesh_clear()
        table[r] = quads  # one segment: one quad per side
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    return table


def bevel_resolution_for(sides_of, sides):
    """The bevel_resolution that gives `sides` (from calibrate_sides), failing loudly."""
    rs = [r for r, s in sides_of.items() if s == sides]
    if not rs:
        raise SystemExit(f"no bevel_resolution gives {sides} sides (calibration: {sides_of})")
    return rs[0]


def segment_turns(spline):
    """Turning angle (degrees) of each Bezier segment, from a sampled polyline."""
    pts = spline.bezier_points
    n = len(pts)
    segs = range(n if spline.use_cyclic_u else n - 1)
    out = []
    for i in segs:
        a, b = pts[i], pts[(i + 1) % n]
        poly = interpolate_bezier(a.co, a.handle_right, b.handle_left, b.co, BEZIER_SAMPLES)
        turn, prev = 0.0, None
        for k in range(len(poly) - 1):
            d = poly[k + 1] - poly[k]
            if d.length < 1e-12:
                continue
            d.normalize()
            if prev is not None:
                turn += math.degrees(prev.angle(d, 0.0))
            prev = d
        out.append(turn)
    return out


def spline_res(turns, max_angle, ceiling):
    """A spline's length resolution: its sharpest segment's turn / max_angle, in [1, ceiling]."""
    need = max((math.ceil(t / max_angle - 1e-9) for t in turns), default=1)
    return int(min(ceiling, max(1, need)))


def curve_state(obj):
    """What the rules read from the untouched source: per spline, the segment turns and the resolution ceiling."""
    return {"turns": [segment_turns(s) for s in obj.data.splines],
            "ceilings": [s.resolution_u for s in obj.data.splines]}


def apply_curve(obj, state, bevel_res, max_angle, caps):
    """Set one setting on a curve object (its data, in memory); returns the spline resolutions.

    bevel_resolution only shapes a round bevel; an object (profile) bevel
    keeps its profile and only its length adapts. Subdivision modifiers go
    off; every other modifier (Solidify) stays.
    """
    cu = obj.data
    res = [spline_res(t, max_angle, state["ceilings"][i]) for i, t in enumerate(state["turns"])]
    cu.bevel_resolution = bevel_res
    cu.use_fill_caps = caps
    for s, r in zip(cu.splines, res):
        s.resolution_u = r
    for m in obj.modifiers:
        if m.type == "SUBSURF":
            m.show_viewport = False
    cu.update_tag()
    bpy.context.view_layer.update()
    return res


def settle_curve(obj, state, bevel_res, max_angle, cap, caps=True):
    """The spike's cheapest-first schedule at one setting: the angle limit, then
    coarser angles (CAP_ANGLES above max_angle), then fewer sides, until the
    object fits `cap` triangles. Leaves the object at the result and returns
    (tris, bevel_res, angle, step, spline resolutions); step > 0 = capped."""
    angles = [max_angle] + [a for a in CAP_ANGLES if a > max_angle]
    br, step = bevel_res, 0
    res = apply_curve(obj, state, br, angles[0], caps)
    tris = tris_of(obj, bpy.context.evaluated_depsgraph_get())
    while tris > cap:
        step += 1
        if step < len(angles):
            res = apply_curve(obj, state, br, angles[step], caps)
        else:
            br -= 1
            if br < 0:
                br = 0
                break
            res = apply_curve(obj, state, br, angles[-1], caps)
        tris = tris_of(obj, bpy.context.evaluated_depsgraph_get())
    return tris, br, angles[min(step, len(angles) - 1)], step, res


def curves_per_lod(cfg):
    """True when build.json's `curves` block sets each LOD (`high`/`low`, M21 DW);
    False for the single form (one rebuild, both LODs decimated from it, M16 CO) or no block."""
    return cfg is not None and "high" in cfg


def curve_setting(cfg, lod):
    """The curve stage's settings for one LOD: the single block as it is, or the
    block's shared fields (cap, fillCaps, boundsTol…) overridden by that LOD's
    (sides, maxAngle, and optionally its own boundsTol)."""
    if not curves_per_lod(cfg):
        return cfg
    return {**{k: v for k, v in cfg.items() if k not in ("high", "low")}, **cfg[lod]}


def rebuild_curves(names, cfg, memo=None):
    """The build's curve stage: rebuild every CURVE object among `names` in the
    open file (in memory; the source is never saved) by build.json's `curves`
    block (sides, maxAngle, cap, fillCaps), so extract_open then reads the
    rebuilt meshes. Mesh objects are left alone. Linked duplicates share their
    curve data and are rebuilt once. Returns the manifest's rows by name.
    cfg None with a curve among `names` fails loudly.

    `memo` (a dict, kept by the caller between calls) holds each curve's
    untouched source state and row, so a second rebuild of the same open file
    (the low LOD's, M21 DW) follows the source's rules, not the first rebuild's."""
    curves = [bpy.data.objects[n] for n in names if bpy.data.objects[n].type == "CURVE"]
    if not curves:
        return {}
    if cfg is None:
        raise SystemExit("curve objects in the mapping but no `curves` block in build.json: "
                         + ", ".join(o.name for o in curves[:5]))
    other = [n for n in names if bpy.data.objects[n].type not in ("CURVE", "MESH")]
    if other:
        raise SystemExit(f"objects that are neither meshes nor curves: {other[:5]}")
    sides_of = calibrate_sides()
    bevel_res = bevel_resolution_for(sides_of, cfg["sides"])
    dg = bpy.context.evaluated_depsgraph_get()
    memo = {} if memo is None else memo
    rows, done = {}, {}
    for o in curves:
        cu = o.data
        if cu.name in done:  # linked duplicate: its data is already rebuilt
            rows[o.name] = dict(rows[done[cu.name]], sharedWith=done[cu.name])
            continue
        if cu.name not in memo:
            memo[cu.name] = (curve_state(o), {"tris": tris_of(o, dg), "bevelMode": cu.bevel_mode,
                                              "fillCaps": cu.use_fill_caps, "bevelResolution": cu.bevel_resolution,
                                              "resolutionU": cu.resolution_u})
        state, source = memo[cu.name]
        tris, br, angle, step, res = settle_curve(o, state, bevel_res, cfg["maxAngle"],
                                                  cfg["cap"], cfg["fillCaps"])
        rows[o.name] = {"source": source, "splines": len(cu.splines), "tris": tris,
                        "bevel": "round" if cu.bevel_mode == "ROUND" else "profile",
                        "sides": sides_of[br] if cu.bevel_mode == "ROUND" else None,
                        "maxAngle": angle, "capped": step > 0, "overCap": tris > cfg["cap"],
                        "splineRes": {"min": min(res), "max": max(res)},
                        "modifiers": [m.type for m in o.modifiers if m.show_viewport]}
        done[cu.name] = o.name
    over = [n for n, r in rows.items() if r["overCap"]]
    log(f"curve stage: {len(rows)} curves rebuilt at {cfg['sides']} sides "
        f"({sum(r['source']['tris'] for r in rows.values())} -> {sum(r['tris'] for r in rows.values())} tris; "
        f"capped {sum(r['capped'] for r in rows.values())}, still over the cap {over})")
    return rows


def add_drawn_curves(curves, names):
    """Make the curves this project drew (M24, QUESTIONS 204) in the open file, in memory.

    `curves` is {id: {radiusMm, taper?, splines}}, centripetal Catmull-Rom control
    points in glTF millimetres; each becomes a round-bevelled Bezier curve object
    `drawn:<id>` (the same path exactly), so the curve stage, the centrelines and
    every later step treat it like a source curve. `names` is what the mapping asks
    for: a drawn name without a curve fails. Returns audit-like rows (bounds as made).
    """
    wanted = {n for n in names if n.startswith("drawn:")}
    unknown = sorted(wanted - {f"drawn:{i}" for i in curves})
    if unknown:
        raise SystemExit(f"mapped to a drawn curve that doesn't exist: {unknown[:5]}")
    rows = {}
    for sid, c in curves.items():
        name = f"drawn:{sid}"
        if name not in wanted:
            continue
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions = "3D"
        cu.bevel_mode = "ROUND"
        cu.bevel_depth = c["radiusMm"] / 1000
        cu.bevel_resolution = 4
        cu.use_fill_caps = True
        for pts in c["splines"]:
            p = [np.array([x, -z, y], dtype=np.float64) / 1000 for x, y, z in pts]
            ends = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]
            sp = cu.splines.new("BEZIER")
            sp.resolution_u = 12
            sp.bezier_points.add(len(p) - 1)
            for i, bp in enumerate(sp.bezier_points):
                a, b, d = ends[i], ends[i + 1], ends[i + 2]
                t0, t1 = np.linalg.norm(b - a) ** 0.5, np.linalg.norm(d - b) ** 0.5
                # The Catmull-Rom tangent at b, as Bezier handles (a third of each span).
                m = (b - a) / t0 - (d - a) / (t0 + t1) + (d - b) / t1
                bp.handle_left_type = bp.handle_right_type = "FREE"
                bp.co, bp.handle_left, bp.handle_right = b, b - m * t0 / 3, b + m * t1 / 3
                if c.get("taper") and i in (0, len(p) - 1):
                    bp.radius = c["taper"]
        obj = bpy.data.objects.new(name, cu)
        bpy.context.scene.collection.objects.link(obj)
        bpy.context.view_layer.update()
        ev = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        co = np.empty(len(me.vertices) * 3, dtype=np.float64)
        me.vertices.foreach_get("co", co)
        ev.to_mesh_clear()
        co = co.reshape(-1, 3)
        rows[name] = {"name": name, "bboxMin": co.min(0).tolist(), "bboxMax": co.max(0).tolist()}
    log(f"drawn curves: {len(rows)} made")
    return rows


def resample_polyline(pts, step):
    """Points every `step` along a polyline (by arc length) plus its end; the first point first.

    `pts` is a list of 3-vectors (numpy rows); a polyline of zero length gives its one point."""
    pts = np.asarray(pts, dtype=np.float64)
    seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    cum = np.concatenate([[0.0], np.cumsum(seg)])
    total = cum[-1]
    if total <= 0:
        return pts[:1]
    at = np.arange(0.0, total, step)
    if total - at[-1] > 1e-9:
        at = np.append(at, total)
    return np.stack([np.interp(at, cum, pts[:, k]) for k in range(3)], axis=1)


def centreline(obj, step):
    """The curve's path (each spline's centre; bevel, taper and caps ignored)
    sampled every `step` m by arc length, plus both ends, in world space and
    glTF Y-up coordinates: one list of [x, y, z] per spline (M21 DW, for
    centreline membership, SPEC-circulatory.md §5.2). Bezier segments are
    sampled at BEZIER_SAMPLES; poly splines are used as they are; any other
    spline type fails loudly. Read from the source's control points, so it
    is the same whatever the curve stage set. A spline of one point draws
    nothing, so it has no samples (M21 EA: the source's stray points lie
    up to 15 cm from their vessel)."""
    m = np.array(obj.matrix_world, dtype=np.float64)
    out = []
    for sp in obj.data.splines:
        if len(sp.bezier_points if sp.type == "BEZIER" else sp.points) < 2:
            continue
        if sp.type == "BEZIER":
            bp = sp.bezier_points
            n = len(bp)
            poly = []
            for i in range(n if sp.use_cyclic_u else n - 1):
                a, b = bp[i], bp[(i + 1) % n]
                seg = interpolate_bezier(a.co, a.handle_right, b.handle_left, b.co, BEZIER_SAMPLES)
                poly.extend(seg if not poly else seg[1:])
        elif sp.type == "POLY":
            poly = [Vector(p.co[:3]) for p in sp.points]
            if sp.use_cyclic_u and poly:
                poly.append(poly[0].copy())
        else:
            raise SystemExit(f"{obj.name}: a {sp.type} spline; centreline samples need Bezier or poly splines")
        local = np.array([list(p) for p in poly], dtype=np.float64)
        world = local @ m[:3, :3].T + m[:3, 3]
        out.append([[round(float(v), 5) for v in to_gltf(p)] for p in resample_polyline(world, step)])
    return out


# --------------------------------------------------------------------------
# 1. Extract
# --------------------------------------------------------------------------

MIRROR = "mirror:"


def source_name(name):
    """The object a mapping entry reads: `mirror:<object>` is that object's mirror image across the midline (M26 FD)."""
    return name.removeprefix(MIRROR)


def mirrored_rows(names, by_name):
    """Audit rows for the `mirror:` entries among `names`: the object's own, bounds mirrored."""
    out = {}
    for n in names:
        if n.startswith(MIRROR):
            r = by_name[source_name(n)]
            (x0, y0, z0), (x1, y1, z1) = r["bboxMin"], r["bboxMax"]
            out[n] = {**r, "name": n, "bboxMin": [-x1, y0, z0], "bboxMax": [-x0, y1, z1]}
    return out


def extract_open(idmap):
    """{id: [source object names]} -> {id: (verts Nx3 float64 world, faces)}.

    Reads the file that is already open; each name's viewport-evaluated mesh
    is taken in world space and the parts of one ID are concatenated.
    """
    dg = bpy.context.evaluated_depsgraph_get()
    out = {}
    for sid, parts in idmap.items():
        all_v, all_f, off = [], [], 0
        for name in parts:
            obj = bpy.data.objects[source_name(name)]
            ev = obj.evaluated_get(dg)
            me = ev.to_mesh()
            n = len(me.vertices)
            co = np.empty(n * 3, dtype=np.float64)
            me.vertices.foreach_get("co", co)
            co = co.reshape(n, 3)
            m = np.array(obj.matrix_world, dtype=np.float64)
            co = co @ m[:3, :3].T + m[:3, 3]
            flip = obj.matrix_world.determinant() < 0
            if name.startswith(MIRROR):
                co[:, 0] *= -1
                flip = not flip
            lv = np.empty(len(me.loops), dtype=np.int64)
            me.loops.foreach_get("vertex_index", lv)
            faces = []
            for p in me.polygons:
                f = lv[p.loop_start:p.loop_start + p.loop_total] + off
                faces.append(f[::-1].tolist() if flip else f.tolist())
            ev.to_mesh_clear()
            all_v.append(co)
            all_f.extend(faces)
            off += n
        out[sid] = (np.concatenate(all_v), all_f)
    return out


# --------------------------------------------------------------------------
# 2. Clean up
# --------------------------------------------------------------------------

def signed_volume(bm):
    vol = 0.0
    for f in bm.faces:
        vs = [v.co for v in f.verts]
        for i in range(1, len(vs) - 1):
            vol += vs[0].dot(vs[i].cross(vs[i + 1])) / 6.0
    return vol


def inconsistent_edges(bm):
    """Manifold edges whose two faces traverse them in the same direction."""
    bad = 0
    for e in bm.edges:
        if len(e.link_loops) == 2:
            a, b = e.link_loops
            if a.vert == b.vert:
                bad += 1
    return bad


def boundary_loops(bm):
    """Group boundary edges into connected loops (lists of edges)."""
    edges = {e for e in bm.edges if e.is_boundary}
    loops = []
    while edges:
        seed = edges.pop()
        comp, stack = [seed], [seed]
        while stack:
            e = stack.pop()
            for v in e.verts:
                for e2 in v.link_edges:
                    if e2 in edges:
                        edges.discard(e2)
                        comp.append(e2)
                        stack.append(e2)
        loops.append(comp)
    return loops


def cleanup(bm, entry, merge_dist, hole_max_edges, oriented=False):
    """merge_dist (m): merge by distance; holes with more boundary edges than hole_max_edges stay open.
    `oriented`: the repair stage settled the winding with every hole closed, so it isn't judged again here."""
    bm.verts.ensure_lookup_table()
    v0, f0 = len(bm.verts), len(bm.faces)
    # merge by distance
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=merge_dist)
    entry["mergedVerts"] = v0 - len(bm.verts)
    # duplicate faces (same vertex set) and degenerate faces
    bm.verts.index_update()
    seen, dup = set(), []
    for f in bm.faces:
        key = frozenset(v.index for v in f.verts)
        if len(key) < 3:
            dup.append(f)
        elif key in seen:
            dup.append(f)
        else:
            seen.add(key)
    if dup:
        bmesh.ops.delete(bm, geom=dup, context="FACES_ONLY")
    entry["duplicateOrDegenerateFaces"] = len(dup)
    # loose geometry
    loose_e = [e for e in bm.edges if not e.link_faces]
    if loose_e:
        bmesh.ops.delete(bm, geom=loose_e, context="EDGES")
    loose_v = [v for v in bm.verts if not v.link_faces]
    if loose_v:
        bmesh.ops.delete(bm, geom=loose_v, context="VERTS")
    entry["looseEdges"] = len(loose_e)
    entry["looseVerts"] = len(loose_v)
    # fill small holes, one loop at a time so the size cap is per hole
    filled, skipped = [], []
    for lp in boundary_loops(bm):
        if len(lp) <= hole_max_edges:
            res = bmesh.ops.holes_fill(bm, edges=lp, sides=len(lp))
            if res["faces"]:
                bmesh.ops.triangulate(bm, faces=res["faces"], quad_method="BEAUTY",
                                      ngon_method="BEAUTY")
                filled.append(len(lp))
            else:
                skipped.append(len(lp))
        else:
            skipped.append(len(lp))
    entry["holesFilled"] = filled            # boundary edges per filled hole
    entry["holesLeftOpen"] = skipped
    # normals outward. The audit found every source object outward-facing
    # once mirroring is allowed for, and recalc_face_normals can flip nested
    # shells (e.g. a pulp cavity) the wrong way. So only recalculate when the
    # winding is inconsistent across an edge or the volume is negative.
    vol_before = signed_volume(bm)
    bad_edges = inconsistent_edges(bm)
    recalc = not oriented and (bad_edges > 0 or vol_before < 0)
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    vol = signed_volume(bm)
    if vol < 0 and not oriented:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        vol = -vol
    entry["inconsistentWindingEdges"] = bad_edges
    entry["normalsRecalculated"] = recalc
    entry["signedVolumeBefore"] = round(vol_before, 9)
    entry["signedVolumeAfter"] = round(vol, 9)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="BEAUTY")
    nm = [e for e in bm.edges if not e.is_manifold]
    entry["nonManifoldEdges"] = len(nm)
    entry["boundaryEdges"] = sum(1 for e in bm.edges if e.is_boundary)
    entry["tris"] = len(bm.faces)
    entry["verts"] = len(bm.verts)
    return entry


def build_objects(geo, coll, merge_dist, hole_max_edges, repaired=None):
    """Make one cleaned object per ID in `coll`. Returns {id: obj}, cleanup log.
    `repaired`: the repair stage's log per ID (repair_lib.py), kept in the row."""
    objs, clog = {}, {}
    for sid, (co, faces) in geo.items():
        bm = bmesh.new()
        verts = [bm.verts.new(c) for c in co.tolist()]
        bad = 0
        for f in faces:
            try:
                bm.faces.new([verts[i] for i in f])
            except ValueError:  # face already exists / repeated vertex
                bad += 1
        entry = {"sourceTris": sum(len(f) - 2 for f in faces), "rejectedFaces": bad}
        log_r = (repaired or {}).get(sid)
        cleanup(bm, entry, merge_dist, hole_max_edges, oriented=log_r is not None)
        if log_r:  # the holes it closed count as filled ones
            entry["holesFilled"] = [n for v in log_r.get("closed", {}).values() for n in v] + entry["holesFilled"]
            entry["repairs"] = log_r
        for f in bm.faces:
            f.smooth = True
        me = bpy.data.meshes.new(sid)
        bm.to_mesh(me)
        bm.free()
        obj = bpy.data.objects.new(sid, me)
        coll.objects.link(obj)
        objs[sid] = obj
        clog[sid] = entry
    return objs, clog


# --------------------------------------------------------------------------
# 3. Origins and bounds
# --------------------------------------------------------------------------

def world_coords(obj):
    me = obj.data
    co = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    m = np.array(obj.matrix_world, dtype=np.float64)
    return co @ m[:3, :3].T + m[:3, 3]


def set_origin_to(obj, point):
    """Move obj's origin to a world point (an object with an identity rotation and
    scale, as every built object is); the vertices stay where they are in the world."""
    shift = np.asarray(point, dtype=np.float64) - np.array(obj.matrix_world.translation)
    obj.data.transform(Matrix.Translation(Vector((-shift).tolist())))
    obj.location = Vector(np.asarray(point, dtype=np.float64).tolist())
    bpy.context.view_layer.update()


def set_origin_to_bounds_centre(obj):
    co = world_coords(obj)
    set_origin_to(obj, (co.min(0) + co.max(0)) / 2.0)


def raw_bounds(co, faces):
    """bbox of all extracted vertices, and of the ones used by a face."""
    used = np.zeros(len(co), dtype=bool)
    for f in faces:
        used[f] = True
    return {"all": (co.min(0), co.max(0)), "faces": (co[used].min(0), co[used].max(0))}


def check_bounds(objs, raw, idmap, by_name, tol, what="structure", extra_tol=None, final_tol=None):
    """Fail loudly if any structure moved (tol in m, build.json `cleanup.bboxTol`).

    (a) The raw extraction (every vertex, loose ones included) must match the
        audit's bbox: the world transform was applied correctly. A structure
        rebuilt by the curve stage is compared with its source curve's
        evaluated bbox within tol + extra_tol[id] (`curves.boundsTol`: the
        bevel change).
    (b) The final object (after cleanup and the origin move) must match the
        raw bbox of face-connected vertices: cleanup and origins moved nothing.
        A structure the repair stage cut (a join at the midline) gets tol + final_tol[id].
    Loose stray vertices can sit outside the bone (one does in the body of
    the sternum), so (a) and (b) can legitimately differ; that is logged.
    """
    problems, shrunk = [], {}
    for sid, obj in objs.items():
        parts = [by_name[n] for n in idmap[sid]]
        lo = np.min([p["bboxMin"] for p in parts], axis=0)
        hi = np.max([p["bboxMax"] for p in parts], axis=0)
        (alo, ahi), (flo, fhi) = raw[sid]["all"], raw[sid]["faces"]
        da = max(np.abs(alo - lo).max(), np.abs(ahi - hi).max())
        ta = tol + (extra_tol or {}).get(sid, 0.0)
        if da > ta:
            problems.append(f"{sid}: extracted bbox differs from audit by {da:.6f} m (tol {ta} m)")
        co = world_coords(obj)
        db = max(np.abs(co.min(0) - flo).max(), np.abs(co.max(0) - fhi).max())
        if db > tol + (final_tol or {}).get(sid, 0.0):
            problems.append(f"{sid}: final bbox differs from source geometry by {db:.6f} m")
        dl = max(np.abs(alo - flo).max(), np.abs(ahi - fhi).max())
        if dl > tol:
            shrunk[sid] = round(float(dl), 6)
    if problems:
        raise SystemExit(f"BOUNDS CHECK FAILED (a {what} moved?):\n  " + "\n  ".join(problems))
    log(f"bounds check passed for {len(objs)} objects (tol {tol} m); "
        f"bbox reduced only by deleting stray loose vertices: {shrunk}")
    return shrunk


# --------------------------------------------------------------------------
# 4. Ambient occlusion
# --------------------------------------------------------------------------

def ensure_color_attr(obj):
    me = obj.data
    attr = me.color_attributes.get("AO") or me.color_attributes.new("AO", "BYTE_COLOR", "POINT")
    me.color_attributes.active_color = attr
    me.color_attributes.render_color_index = me.color_attributes.find("AO")
    return attr


def bake_ao_cycles(objs, scope, samples, distance, material):
    """Cycles CPU AO bake into the per-vertex "AO" colour attribute.

    scope "object": each structure is baked with every other one hidden from
    render, so it only occludes itself. The viewer isolates structures (spec
    §4), and with whole-layer AO enclosed bones such as the ossicles and the
    ethmoid would be black when shown on their own.
    scope "layer": one bake with every structure of the file visible (contact
    shading). `material` names the temporary bake material (exported without
    materials); samples are Cycles samples, distance the AO distance in m.
    """
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.world = scene.world or bpy.data.worlds.new("World")
    scene.world.light_settings.distance = distance
    mat = bpy.data.materials.get(material) or bpy.data.materials.new(material)
    for o in objs.values():
        ensure_color_attr(o)
        if not o.data.materials:
            o.data.materials.append(mat)
    allo = list(objs.values())
    if scope not in ("object", "layer"):
        raise SystemExit(f"unknown AO scope {scope!r}")
    if scope == "layer":
        for o in allo:
            o.hide_render = False
            o.select_set(True)
        bpy.context.view_layer.objects.active = allo[0]
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS", use_clear=True)
    else:
        # one object visible and selected at a time; toggling only the
        # current one keeps this linear in the object count
        for o in allo:
            o.hide_render = True
            o.select_set(False)
        for o in allo:
            o.hide_render = False
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.bake(type="AO", target="VERTEX_COLORS", use_clear=True)
            o.hide_render = True
            o.select_set(False)
    for o in objs.values():
        o.hide_render = False
        o.data.materials.clear()  # export without materials


def bake_ao_raycast(objs, scope, samples, dist):
    """Fallback: cosine-weighted hemisphere ray-cast AO with BVHTree.

    Rays hit every structure of the file (scope "layer") or only the structure
    itself (scope "object"). Slow (pure Python), so only used if Cycles fails.
    """
    # one BVH over every object in world space
    all_v, all_f, off = [], [], 0
    per = {}
    for sid, o in objs.items():
        co = world_coords(o)
        me = o.data
        tri = np.empty(len(me.polygons) * 3, dtype=np.int64)
        me.polygons.foreach_get("vertices", tri)
        all_v.append(co)
        all_f.append(tri.reshape(-1, 3) + off)
        off += len(co)
        per[sid] = co
    if scope == "layer":
        V = np.concatenate(all_v)
        F = np.concatenate(all_f)
        whole = BVHTree.FromPolygons(V.tolist(), F.tolist(), all_triangles=True, epsilon=0.0)
    local_f = dict(zip(objs, all_f))
    local_off = dict(zip(objs, np.cumsum([0] + [len(v) for v in all_v])[:-1]))
    # fixed cosine-weighted directions around +Z, rotated per vertex
    rng = np.random.default_rng(1234)
    golden = (1 + 5 ** 0.5) / 2
    k = np.arange(samples)
    u1 = (k + 0.5) / samples
    u2 = (k / golden) % 1.0
    r, phi = np.sqrt(u1), 2 * math.pi * u2
    local = np.stack([r * np.cos(phi), r * np.sin(phi), np.sqrt(1 - u1)], 1)
    for sid, o in objs.items():
        me = o.data
        n = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("normal", n)
        n = n.reshape(-1, 3)
        co = per[sid]
        bvh = whole if scope == "layer" else BVHTree.FromPolygons(
            co.tolist(), (local_f[sid] - local_off[sid]).tolist(), all_triangles=True, epsilon=0.0)
        ao = np.ones(len(co))
        twist = rng.uniform(0, 2 * math.pi, len(co))
        for i in range(len(co)):
            nz = n[i]
            a = np.array([1.0, 0, 0]) if abs(nz[0]) < 0.9 else np.array([0, 1.0, 0])
            tx = np.cross(nz, a); tx /= np.linalg.norm(tx)
            ty = np.cross(nz, tx)
            c, s = math.cos(twist[i]), math.sin(twist[i])
            tx, ty = c * tx + s * ty, -s * tx + c * ty
            dirs = local[:, :1] * tx + local[:, 1:2] * ty + local[:, 2:3] * nz
            origin = Vector((co[i] + nz * 1e-5).tolist())
            hit = 0
            for d in dirs.tolist():
                if bvh.ray_cast(origin, Vector(d), dist)[0] is not None:
                    hit += 1
            ao[i] = 1.0 - hit / samples
        attr = ensure_color_attr(o)
        rgba = np.repeat(ao[:, None], 4, 1)
        rgba[:, 3] = 1.0
        attr.data.foreach_set("color", rgba.ravel())


def ao_values(obj):
    attr = obj.data.color_attributes.get("AO")
    if attr is None:
        return np.zeros(0)
    v = np.empty(len(attr.data) * 4)
    attr.data.foreach_get("color", v)
    return v.reshape(-1, 4)[:, 0]


def transfer_ao(src, dst):
    """Give dst (the low LOD's rebuild of a curve-built structure, M21 DW) the AO
    of src (the same structure's high rebuild) at its nearest vertex in world
    space: the two are the same tube at two settings, so the occlusion carries over."""
    from mathutils.kdtree import KDTree
    sco, vals = world_coords(src), ao_values(src)
    tree = KDTree(len(sco))
    for i, c in enumerate(sco):
        tree.insert(c.tolist(), i)
    tree.balance()
    attr = ensure_color_attr(dst)
    out = np.empty((len(dst.data.vertices), 4))
    for j, c in enumerate(world_coords(dst)):
        v = vals[tree.find(c.tolist())[1]]
        out[j] = (v, v, v, 1.0)
    attr.data.foreach_set("color", out.ravel())
    dst.data.update()


def check_ao(objs, stage, min_spread):
    """Fail loudly if the AO is missing or flat (a silent bake failure).

    min_spread is the smallest allowed p95 - p5 (build.json `aoMinSpread`);
    thin sheets (insertion patches) are almost unoccluded, so their file
    passes a lower value.
    """
    vals = np.concatenate([ao_values(o) for o in objs.values()])
    missing = [sid for sid, o in objs.items() if o.data.color_attributes.get("AO") is None]
    stats = {"mean": round(float(vals.mean()), 3) if len(vals) else None,
             "p5": round(float(np.percentile(vals, 5)), 3) if len(vals) else None,
             "p95": round(float(np.percentile(vals, 95)), 3) if len(vals) else None}
    log(f"AO {stage}: {stats}, objects without AO: {len(missing)}")
    if missing or not len(vals) or stats["p95"] - stats["p5"] < min_spread or stats["mean"] < 0.2:
        raise SystemExit(f"AO CHECK FAILED at {stage}: {stats}, missing {missing[:5]}")
    return stats


def reverse_faces(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def fix_orientation_by_ao(objs, bake, clog, flip_below):
    """Reverse structures that bake (almost) black if that makes them lighter.

    build.json `cleanup.orient: "volume+ao"` (the M6 soft-tissue layers). Many
    ligaments and patches are thin sheets thickened by Solidify (0.1-2 mm);
    their signed volume is unreliable (the shells overlap), so the rule
    "reverse if the volume is negative" can turn a correctly wound sheet inside
    out, and its faces then look into the slab and bake black. A structure
    whose mean AO is below `flip_below` (`ao.flipBelow`) is reversed and baked
    again, and the orientation with the higher mean AO is kept (logged).
    """
    def bake_alone(sub):
        # the bake leaves every object render-visible; hide the rest of the
        # file so each structure still only occludes itself
        for sid, o in objs.items():
            o.hide_render = sid not in sub
        bake(sub)
        for o in objs.values():
            o.hide_render = False

    dark = {sid: float(ao_values(o).mean()) for sid, o in objs.items()}
    dark = {sid: v for sid, v in dark.items() if v < flip_below}
    if not dark:
        return {}
    sub = {sid: objs[sid] for sid in dark}
    for o in sub.values():
        reverse_faces(o)
    bake_alone(sub)
    fixed = {}
    for sid, o in sub.items():
        after = float(ao_values(o).mean())
        if after > dark[sid]:
            fixed[sid] = {"meanAoBefore": round(dark[sid], 3), "meanAoAfter": round(after, 3)}
            clog[sid]["reversedByAoCheck"] = True
        else:  # reversing didn't help: put it back as it was
            reverse_faces(o)
            bake_alone({sid: o})
            clog[sid]["reversedByAoCheck"] = False
    log(f"orientation fixed by AO check: {fixed}; still dark: "
        f"{sorted(set(dark) - set(fixed))}")
    return fixed


# --------------------------------------------------------------------------
# 5. LODs
# --------------------------------------------------------------------------

def lod_budget(counts, weights, target, alpha, min_tris):
    """Per-object triangle targets summing to ~target.

    t_i = clamp(k * w_i * n_i^alpha, min(n_i, min_tris), n_i), with k found by
    bisection so sum(t_i) == target. alpha < 1 shifts the cut towards big
    meshes; w_i is a per-object class weight.
    """
    def t(sid, n, k):
        return min(n, max(min(n, min_tris), k * weights[sid] * n ** alpha))

    def total(k):
        return sum(t(sid, n, k) for sid, n in counts.items())
    lo, hi = 0.0, 1e6
    for _ in range(200):
        mid = (lo + hi) / 2
        if total(mid) < target:
            lo = mid
        else:
            hi = mid
    k = (lo + hi) / 2
    return {sid: int(round(t(sid, n, k))) for sid, n in counts.items()}


def make_lod(objs, budget, coll):
    out = {}
    dg = bpy.context.evaluated_depsgraph_get()
    for sid, src in objs.items():
        n = len(src.data.polygons)
        tmp = src.copy()
        tmp.data = src.data
        bpy.context.scene.collection.objects.link(tmp)
        ratio = budget[sid] / n
        if ratio < 0.999:
            mod = tmp.modifiers.new("dec", "DECIMATE")
            mod.decimate_type = "COLLAPSE"
            mod.ratio = ratio
            mod.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg), preserve_all_data_layers=True,
                                             depsgraph=dg)
        bpy.data.objects.remove(tmp)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.to_mesh(me)
        bm.free()
        me.name = sid
        o = bpy.data.objects.new(sid, me)
        assert o.name == sid, f"name clash: {o.name}"
        o.matrix_world = src.matrix_world.copy()
        coll.objects.link(o)
        out[sid] = o
    return out


# --------------------------------------------------------------------------
# 6/7. Export and manifest
# --------------------------------------------------------------------------

def to_gltf(p):
    return [p[0], p[2], -p[1]]


def describe(obj):
    co = world_coords(obj)
    lo, hi = co.min(0), co.max(0)
    g_lo = [lo[0], lo[2], -hi[1]]
    g_hi = [hi[0], hi[2], -lo[1]]
    return {
        "tris": len(obj.data.polygons),
        "bboxMin": [round(float(v), 6) for v in g_lo],
        "bboxMax": [round(float(v), 6) for v in g_hi],
        "centroid": [round(float(v), 6) for v in to_gltf(co.mean(0))],
        "origin": [round(float(v), 6) for v in to_gltf(list(obj.location))],
    }


def export_glb(objs, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs.values():
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=False,
        export_normals=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
    )
