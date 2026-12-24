"""Tests of the build's curve stage on synthetic curves (M16 CO, plan decision 8;
SPEC-organs.md §4.4 and §10 "curve-stage tests on a synthetic curve").

The fixture's generator has no Blender, so the stage is tested here, in an
empty Blender file, on curves this script makes: triangle counts by sides,
adaptive length, the cap schedule, closed ends after clean-up, the bounds
check, an object (profile) bevel, linked duplicates with a mirroring matrix,
and the failures (a curve with no `curves` block). Nothing reads the source.
Since M26 FG also the repair stage (repair_lib.py) and `mirror:` sources, on synthetic meshes.

Usage (bpy as a Python module, see scripts/setup-blender.sh):
    npm run test:blender
    .cache/venv/bin/python -I scripts/blender/test_curve_stage.py
Exits non-zero on the first failure; not part of `npm run check` (no Blender there).
"""
import math
import os
import sys
import traceback

import bpy  # must be imported before bmesh/mathutils
import numpy as np
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pipeline_lib as pl  # noqa: E402
import repair_lib as rl  # noqa: E402

DEPTH = 0.005  # bevel radius (m)
CFG = {"sides": 8, "maxAngle": 10, "cap": 10000, "fillCaps": True, "boundsTol": 0.0005}
PER_LOD = {"high": {"sides": 8, "maxAngle": 10}, "low": {"sides": 6, "maxAngle": 20, "boundsTol": 0.001},
           "cap": 10000, "fillCaps": True, "boundsTol": 0.0005}
TESTS = []


def test(fn):
    TESTS.append(fn)
    return fn


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def curve(name, points, depth=DEPTH, res_u=12, bevel_res=4, caps=False, handles="AUTO", cyclic=False):
    """A 3D Bezier curve object, round bevel, set up like the source's (12 sides, resolution 12, no caps)."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_mode = "ROUND"
    cu.bevel_depth = depth
    cu.bevel_resolution = bevel_res
    cu.use_fill_caps = caps
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(points) - 1)
    for p, co in zip(sp.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = handles
    sp.resolution_u = res_u
    sp.use_cyclic_u = cyclic
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    return ob


def quarter_circle(name, r=0.05):
    """One Bezier segment turning 90 degrees (the standard 0.5523 handle length)."""
    ob = curve(name, [(r, 0, 0), (0, r, 0)], handles="FREE")
    a, b = ob.data.splines[0].bezier_points
    k = 0.5523 * r
    a.handle_right = (r, k, 0)
    a.handle_left = (r, -k, 0)
    b.handle_left = (k, r, 0)
    b.handle_right = (-k, r, 0)
    bpy.context.view_layer.update()
    return ob


def helix(name, turns=6, pts_per_turn=8, r=0.03, pitch=0.01):
    pts = [(r * math.cos(t), r * math.sin(t), pitch * t / (2 * math.pi))
           for t in (2 * math.pi * i / pts_per_turn for i in range(turns * pts_per_turn + 1))]
    return curve(name, pts)


def evaluated_bounds(ob):
    """World bounds of the evaluated mesh (what the audit stores for a curve)."""
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = ev.to_mesh()
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", co)
    ev.to_mesh_clear()
    co = co.reshape(-1, 3) @ np.array(ob.matrix_world)[:3, :3].T + np.array(ob.matrix_world)[:3, 3]
    return co.min(0), co.max(0)


def build(names, idmap=None, hole_max=100):
    """extract_open + build_objects (the build's steps 1–2) into a new collection."""
    idmap = idmap or {n: [n] for n in names}
    geo = pl.extract_open(idmap)
    coll = bpy.data.collections.new("built")
    bpy.context.scene.collection.children.link(coll)
    raw = {sid: pl.raw_bounds(co, faces) for sid, (co, faces) in geo.items()}
    objs, clog = pl.build_objects(geo, coll, 1e-6, hole_max)
    return objs, clog, raw


def eq(a, b, what):
    assert a == b, f"{what}: {a!r} != {b!r}"


# ------------------------------------------------------------------- tests

@test
def calibration_gives_two_sides_per_bevel_resolution():
    fresh()
    sides_of = pl.calibrate_sides()
    eq(sides_of, {r: 4 + 2 * r for r in range(7)}, "sides by bevel_resolution")
    eq(pl.bevel_resolution_for(sides_of, 8), 2, "bevel_resolution for 8 sides")
    try:
        pl.bevel_resolution_for(sides_of, 7)
    except SystemExit as e:
        assert "7 sides" in str(e)
    else:
        raise AssertionError("7 sides should fail")


@test
def triangles_by_sides_on_a_straight_curve():
    """Straight: one length segment, so sides x 2 for the tube plus (sides - 2) per cap."""
    for sides in (6, 8, 12):
        for caps in (True, False):
            fresh()
            ob = curve("straight", [(0, 0, 0), (0, 0, 0.1)])
            rows = pl.rebuild_curves(["straight"], dict(CFG, sides=sides, fillCaps=caps))
            r = rows["straight"]
            expect = 2 * sides + (2 * (sides - 2) if caps else 0)
            eq(r["tris"], expect, f"tris at {sides} sides, caps {caps}")
            eq(pl.tris_of(ob, bpy.context.evaluated_depsgraph_get()), expect, "evaluated tris")
            eq((r["sides"], r["bevel"], r["capped"], r["overCap"]), (sides, "round", False, False), "row")
            eq(r["source"]["tris"], 2 * 12 * 12, "source tris (12 sides, resolution 12, no caps)")


@test
def adaptive_length_follows_the_turn():
    """A 90-degree segment at 10 degrees: 9 length segments (the sampled turn is just under 90)."""
    fresh()
    quarter_circle("arc")
    r = pl.rebuild_curves(["arc"], CFG)["arc"]
    eq(r["splineRes"], {"min": 9, "max": 9}, "spline resolution")
    eq(r["tris"], 9 * 8 * 2 + 2 * 6, "tris")
    # Never above the source's resolution
    fresh()
    ob = quarter_circle("arc")
    ob.data.splines[0].resolution_u = 4
    r = pl.rebuild_curves(["arc"], CFG)["arc"]
    eq(r["splineRes"]["max"], 4, "resolution capped at the source's")


@test
def the_cap_coarsens_the_angle_then_the_sides():
    fresh()
    helix("coil")
    # 48 segments turning 45 degrees each: resolution 5 at 10 degrees, 2 at 30, 1 from 45 on
    full = pl.rebuild_curves(["coil"], CFG)["coil"]
    eq((full["tris"], full["capped"]), (48 * 5 * 16 + 12, False), "uncapped")
    # A coarser angle is enough: 30 degrees (15 and 20 give resolution 3, 2316 tris)
    fresh()
    helix("coil")
    r = pl.rebuild_curves(["coil"], dict(CFG, cap=2000))["coil"]
    eq((r["tris"], r["maxAngle"], r["sides"], r["capped"], r["overCap"]), (48 * 2 * 16 + 12, 30, 8, True, False),
       "cap 2000")
    # 180 degrees still gives 780 at 8 sides: then 6 sides
    fresh()
    helix("coil")
    r = pl.rebuild_curves(["coil"], dict(CFG, cap=600))["coil"]
    eq((r["tris"], r["maxAngle"], r["sides"], r["capped"], r["overCap"]), (48 * 12 + 8, 180, 6, True, False),
       "cap 600")
    # A cap nothing meets: every angle, then fewer sides down to the fewest; flagged
    fresh()
    helix("coil")
    r = pl.rebuild_curves(["coil"], dict(CFG, cap=10))["coil"]
    eq((r["capped"], r["overCap"], r["sides"], r["maxAngle"]), (True, True, 4, 180), "unmeetable cap")


@test
def caps_close_the_tube_after_clean_up():
    fresh()
    quarter_circle("arc")
    pl.rebuild_curves(["arc"], CFG)
    objs, clog, _ = build(["arc"])
    e = clog["arc"]
    eq((e["nonManifoldEdges"], e["boundaryEdges"], e["holesFilled"]), (0, 0, []), "closed by the caps")
    assert e["signedVolumeAfter"] > 0, e
    # Volume close to the tube's: pi r^2 x arc length (8 sides: the octagon's area)
    octagon = 2 * math.sqrt(2) * DEPTH ** 2
    arc = math.pi / 2 * 0.05
    assert abs(e["signedVolumeAfter"] / (octagon * arc) - 1) < 0.05, e["signedVolumeAfter"]


@test
def open_ends_are_holes_the_clean_up_can_leave():
    fresh()
    quarter_circle("arc")
    pl.rebuild_curves(["arc"], dict(CFG, fillCaps=False))
    _, clog, _ = build(["arc"], hole_max=4)
    e = clog["arc"]
    eq((sorted(e["holesLeftOpen"]), e["boundaryEdges"]), ([8, 8], 16), "two open 8-edge ends")


@test
def bounds_check_against_the_source_curve():
    """The source curve's evaluated bounds (as the audit stores them) against the rebuilt structure."""
    fresh()
    ob = quarter_circle("arc")
    lo, hi = evaluated_bounds(ob)
    pl.rebuild_curves(["arc"], CFG)
    objs, _, raw = build(["arc"])
    for o in objs.values():
        pl.set_origin_to_bounds_centre(o)
    by_name = {"arc": {"bboxMin": lo.tolist(), "bboxMax": hi.tolist()}}
    change = max(np.abs(raw["arc"]["all"][0] - lo).max(), np.abs(raw["arc"]["all"][1] - hi).max())
    assert 0 < change < CFG["boundsTol"], change  # 12 -> 8 sides moves the bounds a little
    pl.check_bounds(objs, raw, {"arc": ["arc"]}, by_name, 1e-4, extra_tol={"arc": CFG["boundsTol"]})
    try:
        pl.check_bounds(objs, raw, {"arc": ["arc"]}, by_name, change / 2)
    except SystemExit as e:
        assert "extracted bbox differs" in str(e)
    else:
        raise AssertionError("without the allowance the check should fail")


@test
def a_profile_bevel_keeps_its_profile():
    """bevel_mode OBJECT (the oesophagus): sides don't apply; only the length adapts."""
    tris = {}
    for sides in (6, 12):
        fresh()
        prof = curve("profile", [(0.004, 0, 0), (0, 0.002, 0), (-0.004, 0, 0), (0, -0.002, 0)],
                     depth=0, cyclic=True, res_u=2)
        prof.data.dimensions = "2D"
        ob = quarter_circle("tube")
        ob.data.bevel_mode = "OBJECT"
        ob.data.bevel_object = prof
        bpy.context.view_layer.update()
        r = pl.rebuild_curves(["tube"], dict(CFG, sides=sides))["tube"]
        eq((r["bevel"], r["sides"], r["splineRes"]["max"]), ("profile", None, 9), "profile row")
        eq(ob.data.bevel_object.name, "profile", "profile kept")
        tris[sides] = r["tris"]
    eq(tris[6], tris[12], "same triangles whatever the sides")


@test
def linked_duplicates_are_rebuilt_once_and_mirrored_outward():
    fresh()
    a = quarter_circle("duct.r")
    b = bpy.data.objects.new("duct.l", a.data)
    b.matrix_world = Matrix.Scale(-1, 4, (1, 0, 0))
    bpy.context.scene.collection.objects.link(b)
    bpy.context.view_layer.update()
    rows = pl.rebuild_curves(["duct.r", "duct.l"], CFG)
    eq(rows["duct.l"]["sharedWith"], "duct.r", "shared data noted")
    eq(rows["duct.l"]["tris"], rows["duct.r"]["tris"], "same tris")
    _, clog, _ = build(["duct.r", "duct.l"])
    for n in ("duct.r", "duct.l"):
        assert clog[n]["signedVolumeBefore"] > 0, (n, clog[n])  # outward without a recalculation
        eq(clog[n]["normalsRecalculated"], False, f"{n} recalculated")


@test
def meshes_pass_through_and_a_curve_without_the_block_fails():
    fresh()
    bpy.ops.mesh.primitive_cube_add(size=0.02)
    cube = bpy.context.active_object
    cube.name = "cube"
    eq(pl.rebuild_curves(["cube"], None), {}, "no curves: nothing to do")
    eq(pl.rebuild_curves(["cube"], CFG), {}, "meshes untouched")
    curve("straight", [(0, 0, 0), (0, 0, 0.1)])
    try:
        pl.rebuild_curves(["cube", "straight"], None)
    except SystemExit as e:
        assert "no `curves` block" in str(e) and "straight" in str(e)
    else:
        raise AssertionError("a curve with no block should fail")


@test
def subdivision_goes_off_other_modifiers_stay():
    fresh()
    ob = curve("straight", [(0, 0, 0), (0, 0, 0.1)])
    ob.modifiers.new("sub", "SUBSURF")
    ob.modifiers.new("solid", "SOLIDIFY")
    r = pl.rebuild_curves(["straight"], CFG)["straight"]
    eq(r["modifiers"], ["SOLIDIFY"], "modifiers left on")


@test
def centreline_samples_every_step_with_both_ends():
    fresh()
    ob = curve("straight", [(0, 0, 0), (0, 0, 0.1)])
    (s,) = pl.centreline(ob, 0.005)
    eq(len(s), 21, "0.1 m at 5 mm: 21 points, both ends")
    eq(s[0], [0.0, 0.0, 0.0], "first end (glTF Y-up)")
    eq(s[-1], [0.0, 0.1, 0.0], "last end: source +Z is glTF +Y")
    # an uneven length keeps its end: 0.1 m at 30 mm gives 0, 30, 60, 90 and 100 mm
    eq([round(p[1], 4) for p in pl.centreline(ob, 0.03)[0]], [0.0, 0.03, 0.06, 0.09, 0.1], "end kept")
    # a quarter circle: spacing along the arc, every sample on the arc
    fresh()
    arc = quarter_circle("arc")
    (q,) = pl.centreline(arc, 0.005)
    pts = np.array(q)
    gaps = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    assert gaps.max() <= 0.005 + 2e-5, gaps.max()  # samples are rounded to 0.01 mm
    radii = np.hypot(pts[:, 0], pts[:, 2])  # source (x, y) is glTF (x, -z)
    assert np.abs(radii - 0.05).max() < 0.0005, np.abs(radii - 0.05).max()  # the Bezier circle's own error
    eq(len(q), math.ceil(math.pi / 2 * 0.05 / 0.005) + 1, "arc samples")
    # the samples come from the control points, so a rebuild changes nothing
    pl.rebuild_curves(["arc"], CFG)
    eq(pl.centreline(arc, 0.005), [q], "same after the curve stage")


@test
def centreline_of_a_mirrored_duplicate_and_of_several_splines():
    fresh()
    a = curve("v.r", [(0.02, 0, 0), (0.02, 0, 0.05)])
    b = bpy.data.objects.new("v.l", a.data)
    b.matrix_world = Matrix.Scale(-1, 4, (1, 0, 0))
    bpy.context.scene.collection.objects.link(b)
    bpy.context.view_layer.update()
    eq([p[0] for p in pl.centreline(b, 0.01)[0]], [-0.02] * 6, "mirrored in x")
    sp = a.data.splines.new("POLY")
    sp.points.add(1)
    sp.points[0].co = (0, 0, 0, 1)
    sp.points[1].co = (0, 0.02, 0, 1)
    eq([len(s) for s in pl.centreline(a, 0.01)], [6, 3], "one list per spline (Bezier, then poly)")
    eq(pl.centreline(a, 0.01)[1][-1], [0.0, 0.0, -0.02], "poly spline end: source +Y is glTF -Z")


@test
def a_spline_of_one_point_has_no_samples():
    """M21 EA: the source's stray one-point splines draw nothing, so they add no samples (they lay up to 15 cm off)."""
    fresh()
    a = curve("v", [(0.02, 0, 0), (0.02, 0, 0.05)])
    sp = a.data.splines.new("BEZIER")
    sp.bezier_points[0].co = (0.5, 0, 0)
    sp = a.data.splines.new("POLY")
    sp.points[0].co = (-0.5, 0, 0, 1)
    bpy.context.view_layer.update()
    eq([len(s) for s in pl.centreline(a, 0.01)], [6], "the one-point splines are skipped")
    me = a.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    xs = [v.co.x for v in me.vertices]
    assert len(xs) > 0 and max(xs) < 0.1 and min(xs) > -0.1, (min(xs), max(xs))  # and they draw nothing


@test
def a_second_setting_follows_the_source_rules():
    """The low LOD's rebuild of the same open file (memo): the source's resolution ceiling and row, not the first rebuild's."""
    fresh()
    quarter_circle("arc")
    memo = {}
    high = pl.rebuild_curves(["arc"], pl.curve_setting(PER_LOD, "high"), memo)["arc"]
    low = pl.rebuild_curves(["arc"], pl.curve_setting(PER_LOD, "low"), memo)["arc"]
    eq((high["sides"], high["splineRes"]["max"]), (8, 9), "high: 8 sides, 90/10")
    eq((low["sides"], low["splineRes"]["max"]), (6, 5), "low: 6 sides, 90/20 rounded up")
    eq(low["tris"], 5 * 6 * 2 + 2 * 4, "low tris")
    eq(low["source"], high["source"], "the source row is the untouched source's")
    eq(pl.curve_setting(CFG, "low"), CFG, "the single form is the same for both LODs")
    eq(pl.curve_setting(PER_LOD, "high")["boundsTol"], 0.0005, "shared boundsTol")
    eq(pl.curve_setting(PER_LOD, "low")["boundsTol"], 0.001, "a LOD's own boundsTol wins")
    eq(pl.curves_per_lod(CFG), False, "single form")
    eq(pl.curves_per_lod(None), False, "no block")


@test
def origin_moves_and_ao_carries_over():
    fresh()
    quarter_circle("arc")
    pl.rebuild_curves(["arc"], CFG)
    hi_objs, _, _ = build(["arc"])
    hi = hi_objs["arc"]
    pl.set_origin_to_bounds_centre(hi)
    before = pl.world_coords(hi).copy()
    pl.set_origin_to(hi, (0.01, 0.02, 0.03))
    assert np.abs(pl.world_coords(hi) - before).max() < 1e-7, "vertices stayed in the world (float32)"
    eq([round(v, 6) for v in hi.location], [0.01, 0.02, 0.03], "origin moved (float32)")
    attr = pl.ensure_color_attr(hi)
    vals = np.linspace(0.2, 1.0, len(hi.data.vertices))
    attr.data.foreach_set("color", np.repeat(vals, 4).tolist())
    pl.rebuild_curves(["arc"], dict(CFG, sides=6, maxAngle=20))
    lo_objs, _, _ = build(["arc"])
    lo = lo_objs["arc"]
    pl.transfer_ao(hi, lo)
    got = pl.ao_values(lo)
    eq(len(got), len(lo.data.vertices), "one value per vertex")
    assert set(np.round(got, 2)) <= set(np.round(pl.ao_values(hi), 2)), "values from the high LOD"
    assert got.max() - got.min() > 0.5, (got.min(), got.max())


@test
def a_per_lod_build_end_to_end():
    """build_layer.build_file on a saved synthetic file: two curve-built structures and a mesh, curves per LOD, centrelines."""
    import json
    import tempfile
    import build_layer as bl
    tmp = tempfile.mkdtemp(prefix="skv-curve-test-")
    fresh()
    quarter_circle("arc")
    curve("straight", [(0.1, 0, 0), (0.1, 0, 0.1)])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.02, location=(-0.1, 0, 0))
    bpy.context.active_object.name = "ball"
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    audit = {"objects": []}
    for o in bpy.data.objects:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        co = np.array([o.matrix_world @ v.co for v in me.vertices])
        ev.to_mesh_clear()
        audit["objects"].append({"name": o.name, "bboxMin": co.min(0).tolist(), "bboxMax": co.max(0).tolist()})
    src = os.path.join(tmp, "synthetic.blend")
    bpy.ops.wm.save_as_mainfile(filepath=src)
    ids = [{"id": i, "kind": "thing", "group": []} for i in ("arc_id", "straight_id", "ball_id")]
    files = {"mapping.json": {"map": {"arc_id": ["arc"], "straight_id": ["straight"], "ball_id": ["ball"]}},
             "ids.json": ids, "audit.json": audit}
    for n, v in files.items():
        with open(os.path.join(tmp, n), "w") as fh:
            json.dump(v, fh)
    cfg = {"source": {"mapping": os.path.join(tmp, "mapping.json"), "ids": os.path.join(tmp, "ids.json"),
                      "audit": os.path.join(tmp, "audit.json"), "filter": None},
           "curves": dict(PER_LOD, centrelineStep=0.005),
           "cleanup": {"mergeDist": 1e-6, "holeMaxEdges": 16, "bboxTol": 1e-4, "orient": "volume"},
           "ao": {"method": "raycast", "scope": "layer", "samples": 8, "distance": 0.05, "flipBelow": None},
           "material": "m"}
    f = {"stem": "things", "overlay": None, "mapKey": "map", "minTris": 50, "weights": [], "aoMinSpread": 0,
         "lods": {"high": {"targetTris": 100000, "alpha": 1}, "low": {"targetTris": 300, "alpha": 1}}}
    bl.build_file(src, tmp, tmp, "things", "synthetic build.json", cfg, f,
                  {"name": "things", "manifest": "manifest-things.json"}, "raycast")
    with open(os.path.join(tmp, "manifest-things.json")) as fh:
        man = json.load(fh)
    lods = {sid: {lod: o["lods"][lod]["tris"] for lod in ("high", "low")} for sid, o in man["objects"].items()}
    eq(lods["arc_id"], {"high": 9 * 8 * 2 + 2 * 6, "low": 5 * 6 * 2 + 2 * 4}, "arc: each LOD its own rebuild")
    eq(lods["straight_id"], {"high": 2 * 8 + 2 * 6, "low": 2 * 6 + 2 * 4}, "straight: each LOD its own rebuild")
    eq(man["lods"]["low"]["curveBuiltTris"], 68 + 20, "low curve-built triangles")
    assert lods["ball_id"]["low"] < lods["ball_id"]["high"], lods["ball_id"]  # the mesh takes the rest of the target
    eq(man["lods"]["low"]["tris"], sum(v["low"] for v in lods.values()), "low total")
    for sid in ("arc_id", "straight_id"):
        h, l = (man["objects"][sid]["lods"][k] for k in ("high", "low"))
        eq(h["origin"], l["origin"], f"{sid}: one origin for both LODs")
    eq(set(man["curves"]["lowObjects"]), {"arc", "straight"}, "low rows")
    eq(man["centrelines"], {"file": "centrelines-things.json", "stepM": 0.005, "structures": 2}, "manifest entry")
    with open(os.path.join(tmp, "centrelines-things.json")) as fh:
        cl = json.load(fh)
    eq(sorted(cl["structures"]), ["arc_id", "straight_id"], "curve-built structures only")
    eq(len(cl["structures"]["straight_id"][0]), 21, "straight: 21 samples")
    for lod in ("high", "low"):
        assert os.path.getsize(os.path.join(tmp, f"things-{lod}.glb")) > 0


@test
def drawn_curves_follow_their_points_and_build_like_the_source():
    fresh()
    pts = [[0, 0, 0], [0, 6, 0], [3, 12, 1], [9, 15, 2]]
    rows = pl.add_drawn_curves({"n": {"radiusMm": 0.5, "splines": [pts]}, "unused": {"radiusMm": 1, "splines": [pts]}}, {"drawn:n", "other"})
    eq(list(rows), ["drawn:n"], "only the mapped ones")
    o = bpy.data.objects["drawn:n"]
    line = np.array(pl.centreline(o, 0.0001)[0]) * 1000
    for p in pts:  # glTF millimetres back out, through every control point
        assert np.linalg.norm(line - np.array(p), axis=1).min() < 0.06, p
    built = pl.rebuild_curves(["drawn:n"], CFG)["drawn:n"]
    eq(built["sides"], 8, "sides")
    co = pl.extract_open({"n": ["drawn:n"]})["n"][0]
    assert np.abs(co.min(0) - rows["drawn:n"]["bboxMin"]).max() < CFG["boundsTol"]
    try:
        pl.add_drawn_curves({}, {"drawn:gone"})
    except SystemExit:
        return
    raise AssertionError("a mapped curve that doesn't exist must fail")


# --- The repair stage (M26 FG) -----------------------------------------------

REPAIRS = {"joinCut": 0.0002, "innerSheets": 0.0003, "specks": 1e-7, "trimSleeves": ["tube"], "recess": {"cup": 0.001}, "keepOpen": ["bowl"]}


def box(lo, hi, skip=()):
    """A closed box of six quads, wound outwards, without the faces `skip` names (x0, x1, y0, y1, z0, z1)."""
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    co = np.array([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], dtype=np.float64)
    faces = {"x0": [0, 1, 3, 2], "x1": [4, 6, 7, 5], "y0": [0, 4, 5, 1], "y1": [2, 3, 7, 6], "z0": [0, 2, 6, 4], "z1": [1, 5, 7, 3]}
    return co, [f for k, f in faces.items() if k not in skip]


def fixed(sid, parts, how=None):
    (co, faces), log = rl.repair(sid, parts, REPAIRS, how, 1e-6)
    bm = rl.mesh_of(co, faces)
    return bm, log, co


@test
def repair_joins_two_walled_halves_into_one_body():
    fresh()
    bm, log, co = fixed("mid", [box((-0.02, 0, 0), (0, 0.01, 0.01)), box((0, 0, 0), (0.02, 0.01, 0.01))], "midline")
    assert not any(e.is_boundary or len(e.link_faces) > 2 for e in bm.edges), "closed, with no wall inside"
    eq(len(rl.midline_wall(bm, 0.0002)), 0, "no wall left")
    assert abs(pl.signed_volume(bm) - 4e-6) < 1e-10, pl.signed_volume(bm)
    assert np.allclose([co.min(0), co.max(0)], [(-0.02, 0, 0), (0.02, 0.01, 0.01)], atol=1e-7), "nothing moved"
    assert log["join"]["wallAreaCm2"] > 1.9


@test
def repair_closes_a_gap_keeps_a_real_opening_and_settles_the_winding():
    fresh()
    co, faces = box((0.01, 0, 0), (0.02, 0.01, 0.01), skip=("z1",))
    inside_out = [f[::-1] for f in faces]
    bm, log, _ = fixed("plain", [(co, inside_out)])
    eq(sum(e.is_boundary for e in bm.edges), 0, "a gap is closed")
    eq(log["closed"], {"fill": [4]}, "closed loops")
    assert pl.signed_volume(bm) > 0 and log["winding"]["inwards"], "turned outwards"
    bm, log, _ = fixed("bowl_left", [(co, inside_out)])
    eq(sum(e.is_boundary for e in bm.edges), 4, "a real opening stays")
    eq(log["leftOpen"], [4], "left open")
    floor = min(bm.faces, key=lambda f: f.calc_center_median().z)
    assert floor.normal.z < 0, "judged on the closed surface, then opened again"


@test
def repair_recesses_a_lid_and_removes_an_inner_sheet():
    fresh()
    bm, log, _ = fixed("cup", [box((0.01, 0, 0), (0.02, 0.01, 0.01), skip=("z1",))])
    eq(sum(e.is_boundary for e in bm.edges), 0, "closed")
    lid = [f for f in bm.faces if f.normal.z > 0.99]
    eq([round(f.calc_center_median().z, 6) for f in lid], [0.009], "1 mm below the rim")
    co, faces = box((-0.01, 0, 0), (0.01, 0.01, 0.01), skip=("z0", "z1", "y0", "y1"))
    # A box across the midline whose front and back split at x = 0, with a sheet from the front edge that ends half way.
    extra = np.array([(0, 0, 0), (0, 0, 0.01), (0, 0.01, 0), (0, 0.01, 0.01), (0, 0.005, 0), (0, 0.005, 0.01)])
    co = np.concatenate([co, extra])
    a, b, c, d, e, f = range(8, 14)
    faces = faces + [[0, a, b, 1], [a, 4, 5, b], [2, 3, d, c], [c, d, 7, 6], [0, 2, c, a], [a, c, 6, 4], [1, b, d, 3], [b, 5, 7, d], [a, e, f, b]]
    bm, log, _ = fixed("body", [(co, faces)])
    eq(log["innerSheetFaces"], 1, "the sheet")
    assert not any(e.is_boundary or len(e.link_faces) > 2 for e in bm.edges), "a plain closed body is left"


@test
def repair_removes_a_floating_speck():
    fresh()
    co, faces = box((0.01, 0, 0), (0.02, 0.01, 0.01))
    co = np.concatenate([co, [(0.03, 0, 0), (0.0301, 0, 0), (0.03, 0.0001, 0)]])
    bm, log, out = fixed("plain", [(co, faces + [[8, 9, 10]])])
    eq(log["specks"], 1, "one scrap")
    eq((len(bm.faces), round(out[:, 0].max(), 6)), (len(faces), 0.02), "only the box is left")


@test
def repair_trims_a_sleeve_back_to_its_tube():
    fresh()
    tube, sleeve = box((-0.005, -0.005, 0), (0.005, 0.005, 0.05), skip=("z0", "z1")), box((0, -0.001, 0.02), (0.02, 0.001, 0.022), skip=("x0", "x1"))
    # The tube is the part with the most vertices: give it a second ring.
    co, faces = tube
    co = np.concatenate([co, co + (0, 0, 0.05)])
    faces = faces + [[i + 8 for i in f] for f in faces]
    bm, log, out = fixed("tube", [(co, faces), sleeve])
    eq(log["sleeves"]["sleeves"], 1, "one sleeve")
    inside = [v for v in bm.verts if abs(v.co.x) < 0.00499 and abs(v.co.y) < 0.00499]
    eq(len(inside), 0, "nothing left inside the tube")
    assert abs(out[:, 0].max() - 0.02) < 1e-6, "the outer end didn't move"


@test
def a_mirrored_source_is_the_objects_mirror_image():
    fresh()
    bpy.ops.mesh.primitive_cone_add(radius1=0.01, depth=0.03, location=(0.05, 0.01, 0))
    bpy.context.active_object.name = "horn"
    bpy.context.view_layer.update()
    geo = pl.extract_open({"r": ["horn"], "l": ["mirror:horn"]})
    assert np.allclose(geo["l"][0], geo["r"][0] * (-1, 1, 1))
    for co, faces in geo.values():
        assert pl.signed_volume(rl.mesh_of(co, faces)) > 0, "wound outwards"
    row = {"name": "horn", "bboxMin": [0.04, 0, -0.015], "bboxMax": [0.06, 0.02, 0.015]}
    eq(pl.mirrored_rows(["mirror:horn", "horn"], {"horn": row})["mirror:horn"]["bboxMin"], [-0.06, 0, -0.015], "mirrored bounds")


@test
def repair_names_must_exist():
    try:
        rl.used_names(REPAIRS, ["tube", "cup_left"], {})
    except SystemExit as e:
        assert "bowl" in str(e)
        return
    raise AssertionError("a name the file doesn't have must fail")


def main():
    failed = 0
    for fn in TESTS:
        try:
            fn()
            print(f"  ok    {fn.__name__}", flush=True)
        except Exception:  # noqa: BLE001
            failed += 1
            print(f"  FAIL  {fn.__name__}", flush=True)
            traceback.print_exc()
    print(f"{len(TESTS) - failed} passed, {failed} failed", flush=True)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
