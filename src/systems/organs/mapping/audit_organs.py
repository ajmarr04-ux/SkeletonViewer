"""Organ audit additions (M16 session CL; SPEC-organs.md §4.1, plan step 1).

Usage:
    .cache/venv/bin/python -I src/systems/organs/mapping/audit_organs.py \\
        <Startup.blend> assets/audit/organs.json [--report assets/audit/REPORT-organs.md]
    python3 src/systems/organs/mapping/audit_organs.py --report-only \\
        assets/audit/organs.json [--report assets/audit/REPORT-organs.md]

`npm run audit-organs` runs the first form (about a minute); `--report-only`
rewrites the report from the committed JSON without Blender.

What it measures, for collection "8: Visceral systems" (read-only: the source
is never saved):
 1. Every geometry object (a mesh with faces or a curve with evaluated faces):
    type, triangles, parent, collection path, side by name and by centroid x,
    negative scale, shared mesh data, non-manifold and boundary edges, loose
    vertices, signed volume (normals outward or inward), bounds and centroid,
    from the evaluated mesh in world space (`mesh_stats`, as every audit).
    The M10 rows in `assets/audit/body-systems.json` are the cross-check: any
    difference in triangles, non-manifold edges, side by x or negative scale
    is listed in the report.
 2. Every curve: splines, Bezier segments, bevel depth and resolution, length
    resolution, caps, and the triangles the M15 rules give at 8 sides
    (`scripts/blender/rebuild_curves.py`: adaptive length at 10 degrees per
    segment, a 10k-triangle cap, end caps), with the change in bounds that the
    rebuild causes (input to the bounds check of the curve stage, session CO).
 3. The overlap of each whole-versus-part pair (spec §4.2, plan decision 7):
    `Liver` against the union of its 8 segments, `Stomach` against `Mucosa of
    stomach`. Both directions: distance from each surface's vertices to the
    other surface (min, median, 95th percentile, max), the share of
    coincident vertices (within 0.1 mm), whether one encloses the other (ray
    parity from sample points, three directions, majority), the area of one
    surface lying farther than 1, 2 and 5 mm from the other; for the liver,
    the gap faces between segments (segment surface far from both the whole
    liver and every other segment) and the volumes.
 4. Where each object belongs (the `PLACE` table below): an organ system the
    spec names, excluded by the spec, a lettering or anchor mark, or an
    object the spec doesn't name (plan decision 6). An object missing from
    the table fails the run, so a source change can't slip past.

The curve rebuild changes curve data in memory, so it runs last.
"""
import argparse
import json
import math
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
BLENDER_SCRIPTS = os.path.join(REPO, "scripts", "blender")
COLLECTION = "8: Visceral systems"
M10_ROWS = os.path.join(REPO, "assets", "audit", "body-systems.json")
MIDLINE_TOL = 0.005  # m: |centroid x| below this counts as midline (as audit_soft_tissue.py)
COINCIDENT = 0.0001  # m: 0.1 mm
FAR = [0.001, 0.002, 0.005]  # m: area farther than these from the other surface
GAPS = [0.001, 0.002, 0.005]  # m: liver segment faces this far from the whole and from every other segment
PARITY_SAMPLES = 1500
PARITY_DIRS = [(0.0, 0.0, 1.0), (0.57735, 0.57735, -0.57735), (-0.70711, 0.0, -0.70711)]
CURVE_SIDES = 8
CURVE_MAX_ANGLE = 10.0
CURVE_CAP = 10000

PAIRS = [
    {"key": "liver", "whole": ["Liver"], "parts": [
        "Posterior segment of liver (I)",
        "Left posterior lateral segment of liver (II)",
        "Left anterior lateral segment of liver (III)",
        "Left medial segment of liver (IV)",
        "Anterior medial segment of liver (V)",
        "Anterior lateral segment of liver (VI)",
        "Posterior lateral segment of liver (VII)",
        "Posterior medial segment of liver (VIII)",
    ], "gaps": True},
    {"key": "stomach", "whole": ["Stomach"], "parts": ["Mucosa of stomach"], "gaps": False},
]

# Where each geometry object of collection 8 belongs. Values:
#   ("system", <organ system>)       named by SPEC-organs.md §1/§3
#   ("unnamed", <organ system>)      not named by the spec: plan decision 6 (QUESTIONS from 141)
#   ("excluded", <reason>)           left out by the spec
#   ("mark", <reason>)               lettering (.g) or anchor (.j) geometry
RESP, DIG, URI, END = "respiratory", "digestive", "urinary", "endocrine"
MALE = "male genital organ (neutral body: SPEC-organs.md scope)"
BRONCHI = [
    "Right main bronchus", "Left main bronchus", "Intermediate bronchus.r",
    "Right superior lobar bronchus", "Middle lobar bronchus.r", "Right inferior lobar bronchus",
    "Left superior lobar bronchus", "Left inferior lobar bronchus",
    "Apical segmental bronchus of right lung (BI)", "Posterior segmental bronchus of right lung (BII)",
    "Anterior segmental bronchus of right lung (BIII)", "Lateral segmental bronchus of right lung (BIV)",
    "Medial segmental bronchus of right lung (BV)", "Superior segmental bronchus of right lung (BVI)",
    "Medial basal segmental bronchus of right lung (BVII)",
    "Anterior basal segmental bronchus of right lung (BVIII)",
    "Lateral basal segmental bronchus of right lung (BIX)",
    "Posterior basal segmental bronchus of right lung (BX)",
    "Apicoposterior segmental bronchus of left lung (BI+BII)",
    "Anterior segmental bronchus of left lung (BIII)",
    "Superior lingular segmental bronchus of left lung (BIV)",
    "Inferior lingular segmental bronchus of left lung (BV)",
    "Superior segmental bronchus of left lung (BVI)",
    "Medial basal segmental bronchus of left lung (BVII)",
    "Anterior basal segmental bronchus of left lung (BVIII)",
    "(Anteromedial basal segmental bronchus of left lung)",
    "Lateral basal segmental bronchus of left lung (BIX)",
    "Posterior basal segmental bronchus of left lung (BX)",
]
PLACE = {
    **{n: ("system", RESP) for n in BRONCHI + [
        "Trachea", "Superior lobe of right lung", "Middle lobe of right lung",
        "Inferior lobe of right lung", "Superior lobe of left lung", "Inferior lobe of left lung",
        "Nasopharynx", "Oropharynx", "Laryngopharynx"]},
    **{n: ("system", DIG) for n in [
        "Oesophagus", "Stomach", "Mucosa of stomach", "Duodenum", "Jejunum",
        "Ascending colon", "Transverse colon", "Descending colon", "Sigmoid colon",
        "Free taenia", "Mesocolic taenia", "Omental taenia", "Vermiform appendix",
        "Liver", "Gallbladder", "Bile duct", "Pancreas", "Pancreatic duct",
        "Accessory pancreatic duct"] + PAIRS[0]["parts"]},
    **{n: ("system", URI) for n in [
        "Kidney.l", "Kidney.r", "Renal pelvis.l", "Renal pelvis.r", "Ureter.l", "Ureter.r",
        "Urinary bladder"]},
    **{n: ("system", END) for n in [
        "Thyroid gland", "Inferior parathyroid gland.l", "Inferior parathyroid gland.r",
        "Superior parathyroid gland.l", "Superior parathyroid gland.r",
        "Suprarenal gland.l", "Suprarenal gland.r", "Pineal gland",
        "Adenohypophysis", "Neurohypophysis"]},
    **{n: ("system", "membrane") for n in [
        "Pleura", "Greater omentum", "Lesser omentum", "Mesocolon"]},
    **{n: ("unnamed", DIG) for n in [
        "Parotid gland.l", "Parotid gland.r",
        "(Accessory parotid gland).l", "(Accessory parotid gland).r",
        "Submandibular gland.l", "Submandibular gland.r",
        "Sublingual gland.l", "Sublingual gland.r",
        "Parotid duct.l", "Parotid duct.r", "Submandibular duct.l", "Submandibular duct.r",
        "Tongue", "Soft palate", "Uvula of palate", "Gingiva"]},
    "Meso-appendix": ("unnamed", "membrane"),
    "Epiglottis": ("unnamed", RESP),
    "Mucosa of nasal cavity": ("unnamed", RESP),
    "Urethra": ("excluded", "its shape is male (SPEC-organs.md §3, §12)"),
    **{n: ("excluded", MALE) for n in [
        "Testis.l", "Testis.r", "Epididymis.l", "Epididymis.r",
        "Ductus deferens.l", "Ductus deferens.r", "Seminal gland.l", "Seminal gland.r",
        "Ejaculatory duct.l", "Ejaculatory duct.r", "Prostate",
        "Glans penis", "Corpus cavernosum of penis", "Corpus spongiosum of penis"]},
    "Visceral systems.g": ("mark", "lettering mesh (.g)"),
    "Pharynx.j": ("mark", "anchor mark (.j)"),
}
# Named by the spec but absent from the source (REPORT-body-systems §8). Each term is
# searched for in every object name of the whole file (case-insensitive), so the
# report shows what does exist under that name (labels, other collections).
ABSENT = {"ileum": r"\bile(um|al)\b", "caecum": r"c(a)?ecum|cecal|caecal",
          "rectum": r"\brect(um|al)\b", "anal canal": r"\banal\b",
          "lung (whole)": r"^(left|right) lung\b|^lung\b", "larynx": r"\blaryn"}

SIDE_WORD = re.compile(r"\b(left|right)\b", re.I)


def side_from_name(name):
    if name.endswith(".l"):
        return "left"
    if name.endswith(".r"):
        return "right"
    m = SIDE_WORD.search(name)
    return m.group(1).lower() if m else None


def side_from_x(x):
    # Source: patient's right is -X.
    if x > MIDLINE_TOL:
        return "left"
    if x < -MIDLINE_TOL:
        return "right"
    return "midline"


def pct(vals, q):
    if not vals:
        return None
    i = min(len(vals) - 1, int(round(q * (len(vals) - 1))))
    return vals[i]


def r6(v):
    return None if v is None else round(v, 6)


# ----------------------------------------------------------------- measuring

def measure(blend):
    sys.path.insert(0, BLENDER_SCRIPTS)
    import bpy  # noqa: F401  (must be imported before bmesh/mathutils)
    import bmesh
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from audit_source import collection_paths, mesh_stats
    import rebuild_curves as rc

    t0 = time.time()
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath(blend))
    dg = bpy.context.evaluated_depsgraph_get()
    coll = bpy.data.collections[COLLECTION]
    paths = collection_paths(coll)

    def world_bm(obj):
        ev = obj.evaluated_get(dg)
        me = ev.to_mesh()
        bm = bmesh.new()
        bm.from_mesh(me)
        ev.to_mesh_clear()
        bm.transform(obj.matrix_world)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        return bm

    def faces_of(obj):
        ev = obj.evaluated_get(dg)
        me = ev.to_mesh()
        n = len(me.polygons)
        ev.to_mesh_clear()
        return n

    # --- 1. rows
    type_counts = {}
    rows = []
    for name in sorted(paths):
        obj = bpy.data.objects[name]
        type_counts[obj.type] = type_counts.get(obj.type, 0) + 1
        if obj.type not in ("MESH", "CURVE") or faces_of(obj) == 0:
            continue
        row = {
            "name": name,
            "type": obj.type,
            "collectionPath": paths[name][1:],
            "parent": obj.parent.name if obj.parent else None,
            "modifiers": [m.type for m in obj.modifiers],
            "negativeScale": obj.matrix_world.determinant() < 0,
            "dataUsers": obj.data.users,
        }
        row.update(mesh_stats(obj, dg))
        row["sideFromName"] = side_from_name(name)
        row["sideFromX"] = side_from_x(row["centroid"][0])
        row["crossesMidline"] = row["bboxMin"][0] < -MIDLINE_TOL and row["bboxMax"][0] > MIDLINE_TOL
        place = PLACE.get(name)
        if place is None:
            raise SystemExit(f"[audit-organs] {name!r} is not in PLACE: classify it first")
        row["place"], row["placeNote"] = place
        rows.append(row)
    absent = {}
    for term, pat in ABSENT.items():
        rx = re.compile(pat, re.I)
        absent[term] = sorted(f"{o.name} ({o.type.lower()}{', no faces' if o.type == 'MESH' and not o.data.polygons else ''})"
                              for o in bpy.data.objects if rx.search(o.name))
    missing = sorted(set(PLACE) - {r["name"] for r in rows})
    if missing:
        raise SystemExit(f"[audit-organs] in PLACE but not geometry in the source: {missing}")
    print(f"[audit-organs] {len(rows)} geometry objects of {sum(type_counts.values())}", flush=True)

    # --- 3. overlaps (before the curves are touched)
    def tree_of(names):
        bm = bmesh.new()
        for n in names:
            part = world_bm(bpy.data.objects[n])
            me = bpy.data.meshes.new("_tmp")
            part.to_mesh(me)
            part.free()
            bm.from_mesh(me)
            bpy.data.meshes.remove(me)
        return BVHTree.FromBMesh(bm), bm

    def summary(bm, tree):
        pairs = [(tree.find_nearest(v.co)[3], v.is_boundary) for v in bm.verts]
        d = sorted(x for x, _ in pairs)
        co = [b for x, b in pairs if x <= COINCIDENT]
        return {"n": len(d), "min": r6(d[0]), "median": r6(pct(d, 0.5)), "p95": r6(pct(d, 0.95)),
                "max": r6(d[-1]),
                "coincidentShare": round(len(co) / len(d), 4),
                "coincidentOnBoundaryShare": round(sum(co) / len(co), 4) if co else None}

    def far_area(bm, tree):
        tot = near = 0.0
        far = {str(f): 0.0 for f in FAR}
        for f in bm.faces:
            a = f.calc_area()
            tot += a
            dd = tree.find_nearest(f.calc_center_median())[3]
            near += a if dd <= COINCIDENT else 0.0
            for t in FAR:
                if dd > t:
                    far[str(t)] += a
        return {"areaM2": round(tot, 6), "coincidentAreaShare": round(near / tot, 4) if tot else 0,
                "farShare": {k: round(v / tot, 4) if tot else 0 for k, v in far.items()},
                "farAreaM2": {k: round(v, 6) for k, v in far.items()}}

    def inside(points, tree):
        """Share of points inside the tree's surface by ray parity (majority of 3)."""
        step = max(1, len(points) // PARITY_SAMPLES)
        sample = points[::step]
        n_in = 0
        for p in sample:
            votes = 0
            for d in PARITY_DIRS:
                d = Vector(d)
                o, hits = p.copy(), 0
                while hits < 1000:
                    loc, _, _, _ = tree.ray_cast(o, d)
                    if loc is None:
                        break
                    hits += 1
                    o = loc + d * 1e-6
                votes += hits % 2
            n_in += votes >= 2
        return {"samples": len(sample), "insideShare": round(n_in / len(sample), 4)}

    overlaps = []
    for pair in PAIRS:
        w_tree, w_bm = tree_of(pair["whole"])
        p_tree, p_bm = tree_of(pair["parts"])
        w_pts = [v.co.copy() for v in w_bm.verts]
        p_pts = [v.co.copy() for v in p_bm.verts]
        # |signed volume| per object: an inward-facing part (the mucosa) still has its size.
        w_vol = sum(abs(r["signedVolumeM3"]) for r in rows if r["name"] in pair["whole"])
        p_vol = sum(abs(r["signedVolumeM3"]) for r in rows if r["name"] in pair["parts"])
        o = {
            "key": pair["key"], "whole": pair["whole"], "parts": pair["parts"],
            "wholeToParts": {**summary(w_bm, p_tree), **far_area(w_bm, p_tree),
                             "inside": inside(w_pts, p_tree)},
            "partsToWhole": {**summary(p_bm, w_tree), **far_area(p_bm, w_tree),
                             "inside": inside(p_pts, w_tree)},
            "volumeM3": {"whole": round(w_vol, 9), "parts": round(p_vol, 9),
                         "ratio": round(p_vol / w_vol, 4) if w_vol else None},
        }
        if pair["gaps"]:
            seg = []
            for n in pair["parts"]:
                own = world_bm(bpy.data.objects[n])
                others, ob = tree_of([m for m in pair["parts"] if m != n])
                ob.free()
                area = 0.0
                gap = {str(t): 0.0 for t in GAPS}
                for f in own.faces:
                    a = f.calc_area()
                    c = f.calc_center_median()
                    area += a
                    d = min(w_tree.find_nearest(c)[3], others.find_nearest(c)[3])
                    for t in GAPS:
                        if d > t:
                            gap[str(t)] += a
                own.free()
                seg.append({"name": n, "areaM2": round(area, 6),
                            "gapAreaM2": {k: round(v, 6) for k, v in gap.items()}})
            tot = sum(s["areaM2"] for s in seg)
            o["segmentGaps"] = {"thresholdsM": GAPS, "segments": seg, "areaM2": round(tot, 6),
                                "gapAreaM2": {str(t): round(sum(s["gapAreaM2"][str(t)] for s in seg), 6)
                                              for t in GAPS},
                                "gapShare": {str(t): round(sum(s["gapAreaM2"][str(t)] for s in seg) / tot, 4)
                                             for t in GAPS}}
        w_bm.free()
        p_bm.free()
        overlaps.append(o)
        print(f"[audit-organs] overlap {pair['key']} measured", flush=True)

    # --- 2. curves (changes curve data in memory: last)
    sides_of = rc.calibrate_sides()
    bevel_res = [r for r, s in sides_of.items() if s == CURVE_SIDES][0]
    curves = []
    for row in rows:
        if row["type"] != "CURVE":
            continue
        o = bpy.data.objects[row["name"]]
        cu = o.data
        src = {"tris": row["tris"], "bevelMode": cu.bevel_mode, "bevelDepthM": r6(cu.bevel_depth),
               "bevelResolution": cu.bevel_resolution, "sides": sides_of.get(cu.bevel_resolution),
               "resolutionU": cu.resolution_u, "fillCaps": cu.use_fill_caps,
               "bevelObject": cu.bevel_object.name if cu.bevel_object else None,
               "bevelObjectPoints": (sum(len(s.bezier_points) + len(s.points) for s in cu.bevel_object.data.splines)
                                     if cu.bevel_object and cu.bevel_object.type == "CURVE" else None),
               "taperObject": cu.taper_object.name if cu.taper_object else None}
        curves.append({"name": row["name"], "splines": len(cu.splines),
                       "splineTypes": sorted({s.type for s in cu.splines}),
                       "segments": sum(len(s.bezier_points) - (0 if s.use_cyclic_u else 1)
                                       for s in cu.splines),
                       "source": src, "_obj": o, "_row": row})
    turns = {c["name"]: [rc.segment_turns(s) for s in c["_obj"].data.splines] for c in curves}
    ceilings = {c["name"]: [s.resolution_u for s in c["_obj"].data.splines] for c in curves}

    def apply(c, br, angle, caps):
        o = c["_obj"]
        cu = o.data
        res = [rc.spline_res(t, angle, ceilings[c["name"]][i]) for i, t in enumerate(turns[c["name"]])]
        cu.bevel_resolution = br
        cu.use_fill_caps = caps
        for s, r in zip(cu.splines, res):
            s.resolution_u = r
        for m in o.modifiers:
            if m.type == "SUBSURF":
                m.show_viewport = False
        cu.update_tag()
        bpy.context.view_layer.update()
        return res

    def tris_now(o):
        return rc.tris_of(o, bpy.context.evaluated_depsgraph_get())

    for c in curves:
        # The spike's schedule (rebuild_curves.py `settle`): coarser angle, then fewer sides.
        angles = [CURVE_MAX_ANGLE] + [a for a in rc.CAP_ANGLES if a > CURVE_MAX_ANGLE]
        br, step = bevel_res, 0
        res = apply(c, br, angles[0], True)
        tris = tris_now(c["_obj"])
        while tris > CURVE_CAP:
            step += 1
            if step < len(angles):
                res = apply(c, br, angles[step], True)
            else:
                br -= 1
                if br < 0:
                    br = 0
                    break
                res = apply(c, br, angles[-1], True)
            tris = tris_now(c["_obj"])
        angle = angles[min(step, len(angles) - 1)]
        dg2 = bpy.context.evaluated_depsgraph_get()
        stats = mesh_stats(c["_obj"], dg2)
        mbm = world_bm(c["_obj"])
        bmesh.ops.remove_doubles(mbm, verts=mbm.verts, dist=1e-6)
        nm_merged = sum(1 for e in mbm.edges if not e.is_manifold)
        mbm.free()
        apply(c, br, angle, False)
        tris_open = tris_now(c["_obj"])
        apply(c, br, angle, True)
        src_row = c["_row"]
        d_bounds = max(max(abs(a - b) for a, b in zip(stats["bboxMin"], src_row["bboxMin"])),
                       max(abs(a - b) for a, b in zip(stats["bboxMax"], src_row["bboxMax"])))
        c["rebuilt"] = {"sides": sides_of[br], "maxAngle": angle, "tris": tris,
                        "trisOpen": tris_open, "capTris": tris - tris_open,
                        "splineRes": {"min": min(res), "max": max(res)},
                        "capped": step > 0, "overCap": tris > CURVE_CAP,
                        "nonManifoldEdges": stats["nonManifoldEdges"],
                        "nonManifoldAfterMerge": nm_merged,
                        "normalsOutward": stats["normalsOutward"],
                        "boundsChangeM": r6(d_bounds)}
        del c["_obj"], c["_row"]
    print(f"[audit-organs] {len(curves)} curves rebuilt at {CURVE_SIDES} sides", flush=True)

    return {
        "generatedBy": "src/systems/organs/mapping/audit_organs.py",
        "source": "Z-Anatomy Startup.blend (github.com/Z-Anatomy/Models-of-human-anatomy), commit 71919ee",
        "blenderVersion": bpy.app.version_string,
        "collection": COLLECTION,
        "settings": {"midlineTolM": MIDLINE_TOL, "coincidentM": COINCIDENT, "farM": FAR, "gapM": GAPS,
                     "paritySamples": PARITY_SAMPLES, "parityDirections": PARITY_DIRS,
                     "curves": {"sides": CURVE_SIDES, "bevelResolution": bevel_res,
                                "maxAngle": CURVE_MAX_ANGLE, "capAngles": rc.CAP_ANGLES,
                                "cap": CURVE_CAP, "fillCaps": True}},
        "objectTypes": dict(sorted(type_counts.items())),
        "absentFromSource": absent,
        "seconds": round(time.time() - t0, 1),
        "objects": rows,
        "curves": curves,
        "overlaps": overlaps,
    }


def dump(out):
    """Indented JSON, one line per object and curve row."""
    rows = {k: out[k] for k in ("objects", "curves")}
    head = json.dumps({k: v for k, v in out.items() if k not in rows}, indent=1)[:-2]
    parts = [head]
    for k, v in rows.items():
        parts.append(f',\n "{k}": [\n' + ",\n".join("  " + json.dumps(r) for r in v) + "\n ]")
    return "".join(parts) + "\n}\n"


# -------------------------------------------------------------------- report

def cross_check(data):
    """Differences from the M10 rows (assets/audit/body-systems.json)."""
    m10 = json.load(open(M10_ROWS))
    cols = m10["columns"]
    old = {r[0]: dict(zip(cols, r)) for r in m10["collections"][COLLECTION]["objects"]
           if r[cols.index("tris")]}
    diffs = []
    new = {r["name"]: r for r in data["objects"]}
    for n in sorted(set(old) | set(new)):
        a, b = old.get(n), new.get(n)
        if a is None or b is None:
            diffs.append((n, "only in " + ("CL" if a is None else "M10"), "", ""))
            continue
        for k_old, k_new in [("tris", "tris"), ("nonManifoldEdges", "nonManifoldEdges"),
                             ("sideFromX", "sideFromX"), ("negativeScale", "negativeScale")]:
            if a[k_old] != b[k_new]:
                diffs.append((n, k_new, a[k_old], b[k_new]))
    return len(old), diffs


def bevel(s):
    return s["bevelMode"].lower() + (" + taper" if s["taperObject"] else "")


def mm(v):
    return "–" if v is None else f"{v * 1000:.2f}"


def report(data):
    objs = data["objects"]
    curves = data["curves"]
    by_place = {}
    for r in objs:
        by_place.setdefault(r["place"], []).append(r)
    L = []
    w = L.append
    w("# Organ audit additions (collection 8)")
    w("")
    w(f"Generated by `{data['generatedBy']}` (`npm run audit-organs`; `--report-only` rewrites this "
      f"file from `assets/audit/organs.json`). Source: {data['source']}, collection "
      f"`{data['collection']}`, Blender {data['blenderVersion']}, {data['seconds']} s. "
      "Spec: `SPEC-organs.md` §4.1; plan: `docs/PLAN-milestone-16.md` step 1 and decision 7. "
      "Coordinates are the source's: metres, Z up, patient's right is −X.")
    w("")
    w("## 1. Summary")
    w("")
    n_mesh = sum(r["type"] == "MESH" for r in objs)
    n_curve = sum(r["type"] == "CURVE" for r in objs)
    tri_mesh = sum(r["tris"] for r in objs if r["type"] == "MESH")
    tri_curve = sum(r["tris"] for r in objs if r["type"] == "CURVE")
    reb = sum(c["rebuilt"]["tris"] for c in curves)
    types = ", ".join(f"{k} {v}" for k, v in data["objectTypes"].items())
    w(f"- **{sum(data['objectTypes'].values())} objects** in the collection ({types}); "
      f"**{len(objs)} with geometry: {n_mesh} meshes ({tri_mesh:,} triangles) and {n_curve} curves "
      f"({tri_curve:,} triangles as the file has them, {reb:,} rebuilt at {CURVE_SIDES} sides).**")
    kept = [r for r in objs if r["place"] in ("system", "unnamed")]
    kept_curves = {r["name"] for r in kept if r["type"] == "CURVE"}
    kept_mesh_tris = sum(r["tris"] for r in kept if r["type"] == "MESH")
    kept_curve_tris = sum(c["rebuilt"]["tris"] for c in curves if c["name"] in kept_curves)
    memb = [r for r in kept if r["placeNote"] == "membrane"]
    w(f"- Kept for mapping (named by the spec, or not named but defaulted in by plan decision 6): "
      f"**{len(kept)} objects**, {kept_mesh_tris:,} mesh triangles + {kept_curve_tris:,} rebuilt curve "
      f"triangles. Of these the membranes are {len(memb)} objects, "
      f"{sum(r['tris'] for r in memb):,} triangles (spec §4.5 budgets: organs 250k/75k, membranes 60k/18k). "
      "The whole `Liver` is counted here; the default excludes it (§4).")
    w(f"- Excluded by the spec: {len(by_place.get('excluded', []))}; lettering and anchor marks: "
      f"{len(by_place.get('mark', []))}.")
    ab = data["absentFromSource"]
    w("- Named by the spec but **absent from the source** (every object name in the file searched; what "
      "matches is listed): " + "; ".join(f"{k}: " + (", ".join(v) if v else "nothing") for k, v in ab.items()) + ".")
    nm = [r for r in kept if r["nonManifoldEdges"]]
    inward = [r for r in kept if not r["normalsOutward"]]
    neg = [r for r in kept if r["negativeScale"]]
    w(f"- Of the kept objects: {len(nm)} non-manifold as the file has them, {len(inward)} with "
      f"inward normals (negative signed volume), {len(neg)} negative-scale linked duplicates, "
      f"{sum(r['looseVerts'] for r in kept)} loose vertices in all.")
    n_old, diffs = cross_check(data)
    w(f"- Cross-check with the M10 rows ({n_old} geometry rows in `assets/audit/body-systems.json`): "
      + ("**no differences** in triangles, non-manifold edges, side by x or negative scale."
         if not diffs else f"{len(diffs)} differences, listed in §6."))
    w("")

    # ---- overlaps
    w("## 2. Whole versus part (spec §4.2, plan decision 7)")
    w("")
    w("Distances are from each vertex of one surface to the nearest point of the other (mm). "
      "*Coincident* = within 0.1 mm. *Inside* = share of sampled vertices inside the other surface by ray "
      "parity (three directions, majority; meaningful only where the other surface is closed). "
      "*Far* = share of the surface's area whose faces lie farther than 1 / 2 / 5 mm from the other.")
    w("")
    w("| Pair | Direction | Vertices | Min | Median | p95 | Max | Coincident vertices (on a boundary) | Coincident area | Inside | Far 1 / 2 / 5 mm |")
    w("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |")
    for o in data["overlaps"]:
        for label, k in [("whole → parts", "wholeToParts"), ("parts → whole", "partsToWhole")]:
            s = o[k]
            far = " / ".join(f"{s['farShare'][str(t)] * 100:.1f} %" for t in FAR)
            ob = s["coincidentOnBoundaryShare"]
            w(f"| {o['key']} | {label} | {s['n']:,} | {mm(s['min'])} | {mm(s['median'])} | {mm(s['p95'])} | "
              f"{mm(s['max'])} | {s['coincidentShare'] * 100:.1f} % ({'–' if ob is None else f'{ob * 100:.0f} %'}) | "
              f"{s['coincidentAreaShare'] * 100:.2f} % | {s['inside']['insideShare'] * 100:.1f} % | {far} |")
    w("")
    for o in data["overlaps"]:
        v = o["volumeM3"]
        w(f"- **{o['key']}** volumes: whole {v['whole'] * 1e6:.1f} cm³, parts {v['parts'] * 1e6:.1f} cm³ "
          f"(ratio {v['ratio']}; absolute signed volumes, so an inward-facing surface still counts).")
        if "segmentGaps" in o:
            g = o["segmentGaps"]
            ts = [str(t) for t in g["thresholdsM"]]
            mms = " / ".join(f"{t * 1000:g}" for t in g["thresholdsM"])
            w(f"  Gap faces between segments: segment surface farther than {mms} mm from both the whole liver "
              f"and every other segment, i.e. a face of one segment that neither lies on the liver's outer "
              f"surface nor meets a neighbouring segment: "
              + " / ".join(f"{g['gapAreaM2'][t] * 1e4:.1f} cm² ({g['gapShare'][t] * 100:.1f} %)" for t in ts)
              + " of the segments' surface.")
            w("")
            w(f"  | Segment | Area cm² | Gap cm² at {mms} mm |")
            w("  | --- | ---: | --- |")
            for s in g["segments"]:
                w(f"  | {s['name']} | {s['areaM2'] * 1e4:.1f} | "
                  + " / ".join(f"{s['gapAreaM2'][t] * 1e4:.2f}" for t in ts) + " |")
            w("")
    w("")
    w(reading(data))
    w("")

    # ---- curves
    w(f"## 3. Curves ({len(curves)})")
    w("")
    w(f"Rebuilt with the M15 spike's rules (`scripts/blender/rebuild_curves.py`): round bevel at "
      f"{CURVE_SIDES} sides, adaptive length at {CURVE_MAX_ANGLE:g}° per Bezier segment (never above the "
      f"source's length resolution), end caps on, Subdivision off, a {CURVE_CAP:,}-triangle cap (coarser "
      "angle first, then fewer sides). *Bounds Δ* is the largest change of any bounding-box face against the "
      "source curve's evaluated bounds: the curve stage's bounds check (session CO) needs that allowance.")
    w("")
    w("*Non-manifold after* is counted as the rebuild leaves it, then after merging vertices within 1 µm "
      "(the build's clean step merges). On a one-spline tube the open count is the caps' separate rings and "
      "merging closes it; on a branched curve whose spline ends meet another spline, merging can join the "
      "tubes into edges shared by more than two faces, so the merged count goes up (pancreatic ducts, "
      "oesophagus).")
    w("")
    w("| Curve | Place | Splines | Segments | Bevel | Bevel mm | Source sides × res | Source tris | Rebuilt tris (caps) | Angle | Bounds Δ mm | Non-manifold after (merged) |")
    w("| --- | --- | ---: | ---: | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |")
    place_of = {r["name"]: r for r in objs}
    for c in sorted(curves, key=lambda c: c["name"]):
        s, b = c["source"], c["rebuilt"]
        p = place_of[c["name"]]
        w(f"| {c['name']} | {p['placeNote'] if p['place'] != 'excluded' else 'excluded'} | {c['splines']} | "
          f"{c['segments']} | {bevel(s)} | {s['bevelDepthM'] * 1000:.2f} | {s['sides']} × {s['resolutionU']} | {s['tris']:,} | "
          f"{b['tris']:,} ({b['capTris']}) | {b['maxAngle']:g}° | {mm(b['boundsChangeM'])} | "
          f"{b['nonManifoldEdges']} ({b['nonManifoldAfterMerge']}) |")
    odd = [c for c in curves if c["source"]["bevelMode"] != "ROUND" or c["source"]["taperObject"]]
    if odd:
        w("")
        w("**Not a round bevel** (the spike's rules set `bevel_resolution`, which a profile object ignores, so "
          "the rebuilt count is not an 8-sided tube; the curve stage needs a rule for these): "
          + "; ".join(f"`{c['name']}` ({c['source']['bevelMode'].lower()} bevel, profile `{c['source']['bevelObject']}` "
                      f"with {c['source']['bevelObjectPoints']} points, modifiers "
                      f"{', '.join(place_of[c['name']]['modifiers']) or 'none'})" for c in odd) + ".")
    tot_src = sum(c["source"]["tris"] for c in curves)
    w("")
    w(f"Totals: {tot_src:,} source triangles → {reb:,} rebuilt (all curves); kept curves "
      f"{sum(c['source']['tris'] for c in curves if c['name'] in kept_curves):,} → {kept_curve_tris:,}. "
      f"Capped: {sum(c['rebuilt']['capped'] for c in curves)}; over the cap: "
      f"{sum(c['rebuilt']['overCap'] for c in curves)}. Bevel objects or tapers: "
      f"{sum(1 for c in curves if c['source']['bevelObject'] or c['source']['taperObject'])}. "
      f"Largest bounds change: {mm(max(c['rebuilt']['boundsChangeM'] for c in curves))} mm.")
    w("")

    # ---- place
    w("## 4. Where each object belongs")
    w("")
    w("The `PLACE` table in the script; an object missing from it fails the run. Nothing in collection 8 "
      "turned out to belong to another system (vessels, nerves, lymphoid): there is nothing to record for "
      "a later spec.")
    w("")
    groups = {}
    for r in objs:
        groups.setdefault((r["place"], r["placeNote"]), []).append(r["name"])
    order = {"system": 0, "unnamed": 1, "excluded": 2, "mark": 3}
    heads = {"system": "Named by the spec", "unnamed": "**Not named by the spec** (plan decision 6; QUESTIONS from 141)",
             "excluded": "Excluded by the spec", "mark": "Lettering and anchor marks"}
    w("| Place | Group | Objects |")
    w("| --- | --- | --- |")
    for (pl, note), names in sorted(groups.items(), key=lambda kv: (order[kv[0][0]], kv[0][1])):
        w(f"| {heads[pl]} | {note} | {len(names)}: {', '.join(sorted(names))} |")
    w("")

    # ---- sides
    w("## 5. Sides")
    w("")
    w(f"Side by name: a `.l`/`.r` suffix, else the word *left* or *right* in the name. Side by x: the "
      f"centroid, midline within ±{MIDLINE_TOL * 1000:.0f} mm. Rows where the two disagree, an object "
      "without a side in its name lies off the midline, or a named side crosses the midline:")
    w("")
    w("| Object | Place | By name | By x | Centroid x mm | Crosses midline | Negative scale | Data users |")
    w("| --- | --- | --- | --- | ---: | --- | --- | ---: |")
    for r in objs:
        n, x = r["sideFromName"], r["sideFromX"]
        odd = (n and n != x) or (not n and x != "midline") or (n and r["crossesMidline"])
        if odd and r["place"] in ("system", "unnamed"):
            w(f"| {r['name']} | {r['placeNote']} | {n or '–'} | {x} | {r['centroid'][0] * 1000:.1f} | "
              f"{'yes' if r['crossesMidline'] else 'no'} | {'yes' if r['negativeScale'] else 'no'} | {r['dataUsers']} |")
    w("")
    paired = sorted(r["name"] for r in kept if r["sideFromName"] and r["name"][-2:] in (".l", ".r"))
    w(f"Paired by suffix ({len(paired)}): " + ", ".join(paired) + ". Negative-scale linked duplicates among the "
      "kept objects: " + (", ".join(sorted(r["name"] for r in neg)) or "none") + ".")
    w("")

    # ---- all rows
    w("## 6. Every geometry object")
    w("")
    w("| Object | Type | Place | Parent | Tris | Non-manifold | Boundary | Loose | Normals | Side (name / x) |")
    w("| --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |")
    for r in sorted(objs, key=lambda r: (order[r["place"]], r["placeNote"], r["name"])):
        w(f"| {r['name']} | {r['type'].lower()} | {r['placeNote'] if r['place'] in ('system', 'unnamed') else r['place']} | "
          f"{r['parent'] or '–'} | {r['tris']:,} | {r['nonManifoldEdges']} | {r['boundaryEdges']} | "
          f"{r['looseVerts']} | {'out' if r['normalsOutward'] else '**in**'} | "
          f"{r['sideFromName'] or '–'} / {r['sideFromX']} |")
    if diffs:
        w("")
        w("Differences from the M10 rows:")
        w("")
        w("| Object | Field | M10 | CL |")
        w("| --- | --- | --- | --- |")
        for d in diffs:
            w(f"| {d[0]} | {d[1]} | {d[2]} | {d[3]} |")
    w("")
    return "\n".join(L)


def reading(data):
    """What the overlap numbers say against spec §4.2's defaults. Session CN confirms with pictures."""
    ov = {o["key"]: o for o in data["overlaps"]}
    out = ["**Reading against the spec's defaults** (CN confirms with screenshots):", ""]
    lv = ov["liver"]
    g = lv["segmentGaps"]["gapShare"]
    far = lv["wholeToParts"]["farShare"][str(0.002)]
    mx = lv["wholeToParts"]["max"]
    out.append(f"- **Liver.** The segments cover the whole liver's surface: {far * 100:.1f} % of it lies more "
               f"than 2 mm from a segment (largest distance {mm(mx)} mm), and the segments' volume is "
               f"{lv['volumeM3']['ratio'] * 100:.1f} % of the whole's. Between the segments, "
               f"{g['0.001'] * 100:.1f} / {g['0.002'] * 100:.1f} / {g['0.005'] * 100:.1f} % of their surface is "
               "gap faces at 1 / 2 / 5 mm: cracks inside the organ, which show from outside only where they "
               "reach the surface. "
               + ("On the numbers the surface is not misshaped; whether the cracks show as visible seams is for "
                  "CN's pictures (default: segments as parts of a no-mesh `liver`, whole mesh excluded)."
                  if far < 0.05 else
                  "The segments leave part of the surface uncovered: the fallback (whole mesh as `liver`) is "
                  "likely; CN's pictures decide."))
    st = ov["stomach"]
    pw = st["partsToWhole"]
    mods = next((r["modifiers"] for r in data["objects"] if r["name"] == st["parts"][0]), [])
    co, ca, ob = pw["coincidentShare"], pw["coincidentAreaShare"], pw["coincidentOnBoundaryShare"]
    ins = pw["inside"]["insideShare"]
    out.append(f"- **Stomach.** The mucosa lies {mm(pw['median'])} mm inside the wall (median; p95 {mm(pw['p95'])} mm), "
               f"{ins * 100:.1f} % of its sampled vertices inside the wall's surface. {co * 100:.1f} % of its "
               f"vertices coincide with the wall (within 0.1 mm), {'–' if ob is None else f'{ob * 100:.0f} %'} of "
               f"them on the open rims (cardia and pylorus), where the two surfaces meet; coincident face area "
               f"{ca * 100:.2f} %. The mucosa carries a Geometry Nodes modifier ({', '.join(mods) or 'none'}) and "
               f"keeps a constant distance from the wall, which reads as an inward offset of the wall. "
               + ("No coincident surface, so no z-fighting: the default (keep it as an `organ_part`, "
                  "`partType: layer`) holds on the numbers; CN's cut-away confirms."
                  if ca < 0.01 and ins > 0.9 else
                  "The surfaces coincide over more than 1 % of the area or the mucosa is not enclosed: by spec "
                  "§4.2 the mucosa is excluded unless CN's pictures show otherwise."))
    return "\n".join(out)


REPORT_BACK_START = "<!-- report-back:start (hand-written, kept by --report-only) -->"
REPORT_BACK_END = "<!-- report-back:end -->"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("paths", nargs="+", help="<Startup.blend> <organs.json>, or <organs.json> with --report-only")
    ap.add_argument("--report", default=os.path.join(REPO, "assets", "audit", "REPORT-organs.md"))
    ap.add_argument("--report-only", action="store_true")
    args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    if args.report_only:
        (json_path,) = args.paths
        data = json.load(open(json_path))
    else:
        blend, json_path = args.paths
        data = measure(blend)
        with open(json_path, "w") as f:
            f.write(dump(data))
        print(f"[audit-organs] wrote {json_path}")
    text = report(data)
    # Keep the hand-written report-back section (M16 CN) above §1 when rewriting.
    if os.path.exists(args.report):
        old = open(args.report).read()
        a, b = old.find(REPORT_BACK_START), old.find(REPORT_BACK_END)
        if a >= 0 and b > a:
            block = old[a:b + len(REPORT_BACK_END)]
            text = text.replace("\n## 1. Summary", "\n" + block + "\n\n## 1. Summary", 1)
    with open(args.report, "w") as f:
        f.write(text)
    print(f"[audit-organs] wrote {args.report}")


if __name__ == "__main__":
    main()
