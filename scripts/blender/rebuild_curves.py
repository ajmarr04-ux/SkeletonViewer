"""Curve rebuild spike: re-tessellate bevelled curves and count what it costs
(M15 session CG, plan step 5 and decision 5; SPEC-platform.md §9.2).

Measure only. Nothing here writes to public/, and no descriptor or layer reads
the output. It names source collections (source facts), never registry IDs.

Usage (bpy as a Python module, see scripts/setup-blender.sh):
    .cache/venv/bin/python -I scripts/blender/rebuild_curves.py <Startup.blend> <out_dir> \\
        --collection "5: Cardiovascular system" --collection "7: Nervous system & Sense organs" \\
        --sides 6 8 12 [--region upper_limb_left] [--cap 10000] [--max-angle 10] \\
        [--only <name substring> ...] [--no-export] [--json <path>]

What it does, per curve object of each collection (the source is never saved):
 1. Source: the viewport-evaluated mesh as the file has it (round bevel,
    bevel_resolution 4, resolution_u 12, the few Subdivision modifiers on).
 2. Per setting N sides: a round bevel with bevel_resolution chosen so Blender
    gives N sides (calibrated on a scratch curve, the table is in the output);
    adaptive length: each spline's resolution_u = max over its Bezier segments
    of ceil(turn / max-angle), at least 1, at most the source's resolution_u
    (Blender's length resolution is per spline, not per segment); end caps on
    (use_fill_caps), and the same counted with them off, so closing's cost is
    known; Subdivision modifiers off (their objects are listed); others kept.
 3. Cap: an object over --cap triangles gets a coarser angle limit (15, 20,
    30, 45, 60, 90, 180 degrees: lower length resolution), then fewer sides,
    until it fits; objects still over it are flagged.
 4. Region: an object is in --region if at least the volumes file's threshold
    (0.15) of its source vertices lie inside the union of that coarse region's
    fine volumes (assets/build/region-volumes.json, glTF Y-up), the same rule
    as body-region membership (src/regions/membership.ts).
 5. Class from the source name (the rule is CLASS_RULES below): collection 5
    curves are arteries or veins, collection 7 curves nerves, else "other".
 6. Unless --no-export: the region's objects, per class and per setting (and
    the source), exported to <out_dir>/raw/<region>-<class>-<setting>.glb in
    world space (+Y up, one node per source object, winding flipped where the
    world matrix mirrors, smooth normals, no materials), then packed with the
    build's gltfpack flags (-cc -kn -kv -vp 14) into <out_dir>/packed/.

The rules (calibration, adaptive length, the cap schedule) live in
pipeline_lib.py since M16 CO, where the build's curve stage uses them; this
script must still reproduce the committed assets/audit/curve-spike.json.

Output: <out_dir>/curve-spike.json (per object rows, totals, region files and
their bytes), also written to --json if given.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import time

import bpy  # must be imported before bmesh/mathutils
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pipeline_lib import (  # noqa: E402  (the curve rules live there since M16 CO)
    CAP_ANGLES, apply_curve, bevel_resolution_for, calibrate_sides, curve_state, export_glb,
    extract_open, log, settle_curve, tris_of,
)

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VOLUMES = os.path.join(REPO, "assets", "build", "region-volumes.json")
GLTFPACK = ["npx", "gltfpack", "-cc", "-kn", "-kv", "-vp", "14"]

# The class of a curve from its collection's number and its source name: the
# first rule whose collection matches and whose pattern is found wins.
CLASS_RULES = [
    ("5", r"vein|vena|venous|sinus", "vein"),
    ("5", r"arter|aort|trunk|arch|anastomosis|branch", "artery"),
    ("7", r"nerve|plexus|trunk|cord|cauda equina|chorda tympani|roots", "nerve"),
]


def classify(collection, name):
    num = collection.split(":")[0].strip()
    for c, pat, cls in CLASS_RULES:
        if c == num and re.search(pat, name, re.I):
            return cls
    return "other"


def world_verts(obj, dg):
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    co = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get("co", co)
    ev.to_mesh_clear()
    co = co.reshape(-1, 3)
    m = np.array(obj.matrix_world, dtype=np.float64)
    return co @ m[:3, :3].T + m[:3, 3]


# ------------------------------------------------------------------- regions

def region_shapes(key):
    vol = json.load(open(VOLUMES))
    if key not in {c["key"] for c in vol["coarse"]}:
        raise SystemExit(f"unknown coarse region {key!r} in {VOLUMES}")
    shapes = [s for r in vol["regions"] if r["coarse"] == key for s in r["shapes"]]
    return shapes, vol["threshold"]


def inside_any(shapes, pts):
    """pts: Nx3 glTF Y-up. Inside or on any shape (as src/regions/volume.ts inShape)."""
    hit = np.zeros(len(pts), dtype=bool)
    for s in shapes:
        if s["type"] == "box":
            d = pts - np.array(s["center"])
            ok = np.ones(len(pts), dtype=bool)
            for k in range(3):
                ok &= np.abs(d @ np.array(s["axes"][k])) <= s["half"][k] + 1e-9
        else:
            a, b = np.array(s["a"]), np.array(s["b"])
            ab = b - a
            l2 = ab @ ab
            t = np.zeros(len(pts)) if l2 == 0 else np.clip((pts - a) @ ab / l2, 0, 1)
            q = a + t[:, None] * ab
            ok = np.linalg.norm(pts - q, axis=1) <= s["radius"] + 1e-9
        hit |= ok
    return hit


def to_gltf_np(co):
    return np.stack([co[:, 0], co[:, 2], -co[:, 1]], axis=1)


def dump(out):
    """Indented JSON, except one line per object row (the rows are most of the file)."""
    rows = {k: out[k] for k in ("objects", "meshObjects")}
    head = json.dumps({k: v for k, v in out.items() if k not in rows}, indent=1)[:-2]
    parts = [head]
    for k, v in rows.items():
        parts.append(f',\n "{k}": [\n' + ",\n".join("  " + json.dumps(r) for r in v) + "\n ]")
    return "".join(parts) + "\n}\n"


# --------------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("blend")
    ap.add_argument("out_dir")
    ap.add_argument("--collection", action="append", required=True)
    ap.add_argument("--sides", type=int, nargs="+", default=[6, 8, 12])
    ap.add_argument("--region", default=None)
    ap.add_argument("--cap", type=int, default=10000)
    ap.add_argument("--max-angle", type=float, default=10.0)
    ap.add_argument("--only", nargs="*", default=None)
    ap.add_argument("--no-export", action="store_true")
    ap.add_argument("--json", default=None)
    args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    t0 = time.time()
    os.makedirs(args.out_dir, exist_ok=True)

    bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args.blend))
    sides_of = calibrate_sides()
    res_for = {n: bevel_resolution_for(sides_of, n) for n in args.sides}
    log("sides by bevel_resolution:", sides_of)

    shapes, threshold = region_shapes(args.region) if args.region else (None, None)

    objs = []
    for cname in args.collection:
        coll = bpy.data.collections[cname]
        for o in coll.all_objects:
            if args.only and not any(s.lower() in o.name.lower() for s in args.only):
                continue
            objs.append((cname, o))
    curves = [(c, o) for c, o in objs if o.type == "CURVE"]
    meshes = [(c, o) for c, o in objs if o.type == "MESH"]
    log(f"{len(curves)} curves, {len(meshes)} meshes")

    dg = bpy.context.evaluated_depsgraph_get()
    rows = []
    # Source pass first: nothing has been changed yet.
    for cname, o in curves:
        cu = o.data
        share = None
        if shapes is not None:
            co = world_verts(o, dg)
            share = float(inside_any(shapes, to_gltf_np(co)).mean()) if len(co) else 0.0
        rows.append({
            "name": o.name, "collection": cname, "class": classify(cname, o.name),
            "splines": len(cu.splines),
            "segments": sum(len(s.bezier_points) - (0 if s.use_cyclic_u else 1) for s in cu.splines),
            "source": {"tris": tris_of(o, dg), "bevelResolution": cu.bevel_resolution,
                       "sides": sides_of.get(cu.bevel_resolution), "resolutionU": cu.resolution_u,
                       "fillCaps": cu.use_fill_caps},
            "modifiersOff": [m.type for m in o.modifiers if m.type == "SUBSURF"],
            "modifiersKept": [m.type for m in o.modifiers if m.type != "SUBSURF"],
            "regionShare": None if share is None else round(share, 4),
            "inRegion": None if share is None else share >= threshold,
            "settings": {},
        })
    mesh_rows = [{"name": o.name, "collection": c, "tris": tris_of(o, dg)} for c, o in meshes]

    # What the rules read, from the untouched source (linked duplicates share their data).
    states = {}
    for _, o in curves:
        if o.data.name not in states:
            states[o.data.name] = curve_state(o)

    def apply(o, bevel_res, max_angle, caps):
        return apply_curve(o, states[o.data.name], bevel_res, max_angle, caps)

    def settle(o, n):
        """The cheapest-first schedule for one object at n sides; returns its record."""
        tris, br, angle, step, res = settle_curve(o, states[o.data.name], res_for[n], args.max_angle,
                                                  args.cap, True)
        open_res = apply(o, br, angle, False)
        assert open_res == res
        tris_open = tris_of(o, bpy.context.evaluated_depsgraph_get())
        return {"tris": tris, "trisOpen": tris_open, "capTris": tris - tris_open,
                "sides": sides_of[br], "maxAngle": angle,
                "splineRes": {"min": min(res), "max": max(res), "mean": round(sum(res) / len(res), 2)},
                "capped": step > 0, "overCap": tris > args.cap}

    geometry = {}  # (setting, class) -> {name: (verts, faces)}
    region_names = [r["name"] for r in rows if r["inRegion"]]
    by_name = {r["name"]: r for r in rows}

    def grab(setting):
        if args.no_export or not region_names:
            return
        bpy.context.view_layer.update()
        geo = extract_open({n: [n] for n in region_names})
        for n, g in geo.items():
            geometry.setdefault((setting, by_name[n]["class"]), {})[n] = g

    grab("source")
    for n in args.sides:
        log(f"{n} sides …")
        for row, (_, o) in zip(rows, curves):
            row["settings"][str(n)] = settle(o, n)
        # Re-apply the capped (closed) result for the region's objects before grabbing them.
        for row, (_, o) in zip(rows, curves):
            if row["inRegion"]:
                s = row["settings"][str(n)]
                br = [r for r, v in sides_of.items() if v == s["sides"]][0]
                apply(o, br, s["maxAngle"], True)
        grab(f"{n}")

    # ------------------------------------------------------------ totals
    def total(pred, key):
        return sum(key(r) for r in rows if pred(r))

    classes = sorted({r["class"] for r in rows})
    groups = {"all": lambda r: True}
    for c in args.collection:
        groups[c] = (lambda c: lambda r: r["collection"] == c)(c)
    for c in classes:
        groups[f"class:{c}"] = (lambda c: lambda r: r["class"] == c)(c)
    if shapes is not None:
        for c in classes:
            groups[f"region:{c}"] = (lambda c: lambda r: r["inRegion"] and r["class"] == c)(c)
        groups["region:all"] = lambda r: r["inRegion"]
    totals = {}
    for g, pred in groups.items():
        t = {"objects": total(pred, lambda r: 1), "source": total(pred, lambda r: r["source"]["tris"])}
        for n in args.sides:
            k = str(n)
            t[k] = {"tris": total(pred, lambda r: r["settings"][k]["tris"]),
                    "trisOpen": total(pred, lambda r: r["settings"][k]["trisOpen"]),
                    "capped": total(pred, lambda r: r["settings"][k]["capped"]),
                    "overCap": total(pred, lambda r: r["settings"][k]["overCap"])}
        totals[g] = t

    # ------------------------------------------------------------ export
    files = []
    if geometry:
        raw = os.path.join(args.out_dir, "raw")
        packed = os.path.join(args.out_dir, "packed")
        os.makedirs(raw, exist_ok=True)
        os.makedirs(packed, exist_ok=True)
        bpy.ops.wm.read_homefile(use_empty=True)
        for (setting, cls), geo in sorted(geometry.items()):
            stem = f"{args.region}-{cls}-{setting}"
            made = {}
            for name, (co, faces) in geo.items():
                me = bpy.data.meshes.new(name)
                me.from_pydata(co.tolist(), [], faces)
                me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
                me.update()
                ob = bpy.data.objects.new(name, me)
                bpy.context.scene.collection.objects.link(ob)
                made[name] = ob
            rp = os.path.join(raw, stem + ".glb")
            export_glb(made, rp)
            pp = os.path.join(packed, stem + ".glb")
            subprocess.run(GLTFPACK[:2] + ["-i", rp, "-o", pp] + GLTFPACK[2:], check=True, cwd=REPO,
                           stdout=subprocess.DEVNULL)
            tris = sum(sum(len(f) - 2 for f in faces) for _, faces in geo.values())
            files.append({"file": stem + ".glb", "setting": setting, "class": cls, "objects": len(geo),
                          "tris": tris, "rawBytes": os.path.getsize(rp), "packedBytes": os.path.getsize(pp)})
            for ob in made.values():
                me = ob.data
                bpy.data.objects.remove(ob)
                bpy.data.meshes.remove(me)
            log(stem, tris, "tris", files[-1]["packedBytes"], "B packed")

    out = {
        "generatedBy": "scripts/blender/rebuild_curves.py",
        "source": os.path.relpath(os.path.abspath(args.blend), REPO),
        "collections": args.collection,
        "settings": {"sides": args.sides, "bevelResolution": {str(n): res_for[n] for n in args.sides},
                     "maxAngle": args.max_angle, "capAngles": CAP_ANGLES, "cap": args.cap,
                     "fillCaps": True, "subdivisionOff": True, "gltfpack": " ".join(GLTFPACK[2:])},
        "sidesByBevelResolution": {str(k): v for k, v in sides_of.items()},
        "region": args.region and {"key": args.region, "threshold": threshold,
                                   "volumes": os.path.relpath(VOLUMES, REPO)},
        "classRules": [{"collection": c, "pattern": p, "class": k} for c, p, k in CLASS_RULES],
        "totals": totals,
        "meshes": {"objects": len(mesh_rows), "tris": sum(r["tris"] for r in mesh_rows),
                   "byCollection": {c: sum(r["tris"] for r in mesh_rows if r["collection"] == c)
                                    for c in args.collection}},
        "files": files,
        "seconds": round(time.time() - t0, 1),
        "objects": rows,
        "meshObjects": mesh_rows,
    }
    text = dump(out)
    for p in [os.path.join(args.out_dir, "curve-spike.json")] + ([args.json] if args.json else []):
        with open(p, "w") as f:
            f.write(text)
    log(f"done in {out['seconds']} s")
    for g, t in totals.items():
        log(g, json.dumps(t))


if __name__ == "__main__":
    main()
