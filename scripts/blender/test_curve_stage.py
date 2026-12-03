"""Tests of the build's curve stage on synthetic curves (M16 CO, plan decision 8;
SPEC-organs.md §4.4 and §10 "curve-stage tests on a synthetic curve").

The fixture's generator has no Blender, so the stage is tested here, in an
empty Blender file, on curves this script makes: triangle counts by sides,
adaptive length, the cap schedule, closed ends after clean-up, the bounds
check, an object (profile) bevel, linked duplicates with a mirroring matrix,
and the failures (a curve with no `curves` block). Nothing reads the source.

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

DEPTH = 0.005  # bevel radius (m)
CFG = {"sides": 8, "maxAngle": 10, "cap": 10000, "fillCaps": True, "boundsTol": 0.0005}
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
