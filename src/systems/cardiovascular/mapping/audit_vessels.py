"""Cardiovascular audit (M21 session DX; SPEC-circulatory.md §3, §4.2–4.4, docs/HANDOVER-M19.md §6).

Usage:
    .cache/venv/bin/python -I src/systems/cardiovascular/mapping/audit_vessels.py \\
        <Startup.blend> assets/audit/vessels.json [--report assets/audit/REPORT-vessels.md]
    python3 src/systems/cardiovascular/mapping/audit_vessels.py --report-only \\
        assets/audit/vessels.json [--report assets/audit/REPORT-vessels.md]

`npm run audit-vessels` runs the first form (a few minutes: every curve is
rebuilt twice); `--report-only` rewrites the report from the committed JSON
without Blender.

What it measures, for collection "5: Cardiovascular system" (read-only: the
source is never saved):
 1. Every geometry object (a curve, or a mesh whose evaluated mesh has faces):
    type, parent and the chain of source group objects (`.g`) above it,
    modifiers, negative scale, shared data, and the evaluated mesh's
    `mesh_stats` (triangles, bounds, centroid, non-manifold and boundary
    edges) as the source has it: the bounds the build's check compares with.
 2. For each curve: splines, round or profile bevel, the bevel radius in the
    world (bevel depth × the mean point radius × object scale), the path length (the splines'
    centre, `pipeline_lib.centreline`), and the two ends of its longest
    spline (glTF coordinates), so a mapping can identify a garbled name
    by where it runs.
 3. The class by name (the spike's `CLASS_RULES`: artery, vein or other),
    the side three ways by name (the `.l`/`.r` suffix, a `Left …`/`Right …`
    prefix, "of left/right <organ>") and by centroid x, and whether the
    object crosses the midline.
 4. Where each object belongs (`place`): the heart (under `Heart.g`) or a
    vessel. A change in the counts the spec relies on (`EXPECTED`) fails the run.
 5. Last (it changes curve data in memory): every curve rebuilt by the build's
    rules at the spec's two starting settings, 8 sides / 10° and 6 / 20°
    (cap 10,000, closed ends), with the triangles at each.
 6. Everything else in the collection (text, anchors, empty groups), counted.
"""
import argparse
import json
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
BLENDER_SCRIPTS = os.path.join(REPO, "scripts", "blender")
COLLECTION = "5: Cardiovascular system"
HEART_ROOT = "Heart.g"
MIDLINE_TOL = 0.005  # m: |centroid x| below this counts as midline (as the other audits)
# The spike's name rules (scripts/blender/rebuild_curves.py CLASS_RULES, collection 5): first match wins.
CLASS_RULES = [(r"vein|vena|venous|sinus", "vein"), (r"arter|aort|trunk|arch|anastomosis|branch", "artery")]
# The two settings SPEC-circulatory §4.4 starts from.
SETTINGS = {"8/10": {"sides": 8, "maxAngle": 10}, "6/20": {"sides": 6, "maxAngle": 20}}
CAP = 10000
# The counts HANDOVER §6 measured: a change fails the run.
EXPECTED = {"geometry": 676, "curve": 654, "heart": 17, "vessel mesh": 5}

SUFFIX = re.compile(r"\.([lr])$")
PREFIX = re.compile(r"^(Left|Right)\b")
# Only "of left/right lung|kidney" names a body side; "of left ventricle",
# "of right coronary artery" and the like name a part of something else.
OF_SIDE = re.compile(r"\bof (left|right) (lung|kidney)\b", re.I)
SIDE_WORD = re.compile(r"\b(left|right)\b", re.I)


def classify(name):
    for pat, cls in CLASS_RULES:
        if re.search(pat, name, re.I):
            return cls
    return "other"


def sides_by_name(name):
    """The three naming rules of HANDOVER §6, each on its own, plus any other side word."""
    m = SUFFIX.search(name)
    p = PREFIX.search(name)
    o = OF_SIDE.search(name)
    base = SUFFIX.sub("", name)
    rest = SIDE_WORD.findall(PREFIX.sub("", OF_SIDE.sub("", base)))
    return {
        "suffix": {"l": "left", "r": "right"}[m.group(1)] if m else None,
        "prefix": p.group(1).lower() if p else None,
        "ofSide": o.group(1).lower() if o else None,
        "otherWord": [w.lower() for w in rest] or None,
    }


def side_from_x(x):
    # Source: patient's right is -X.
    if x > MIDLINE_TOL:
        return "left"
    if x < -MIDLINE_TOL:
        return "right"
    return "midline"


# ----------------------------------------------------------------- measuring

def measure(blend):
    sys.path.insert(0, BLENDER_SCRIPTS)
    import bpy  # noqa: F401  (must be imported before bmesh/mathutils)
    import numpy as np
    import pipeline_lib as pl
    from audit_source import collection_paths, mesh_stats

    t0 = time.time()
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath(blend))
    dg = bpy.context.evaluated_depsgraph_get()
    coll = bpy.data.collections[COLLECTION]
    paths = collection_paths(coll)

    def faces_of(obj):
        if obj.type != "MESH":
            return 0
        ev = obj.evaluated_get(dg)
        me = ev.to_mesh()
        n = len(me.polygons)
        ev.to_mesh_clear()
        return n

    def chain(obj):
        out, p = [], obj.parent
        while p is not None:
            out.append(p.name)
            p = p.parent
        return out

    others = {"font": 0, "anchor": 0, "group": 0, "empty mesh": 0, "other": 0}
    rows, curves = [], []
    for name in sorted(paths):
        obj = bpy.data.objects[name]
        if obj.type != "CURVE" and faces_of(obj) == 0:
            kind = ("font" if obj.type == "FONT" else "anchor" if name.endswith(".j") else
                    "group" if name.endswith(".g") else "empty mesh" if obj.type == "MESH" else "other")
            others[kind] += 1
            continue
        up = chain(obj)
        row = {
            "name": name,
            "type": obj.type,
            "parent": obj.parent.name if obj.parent else None,
            "groups": [g for g in up if g.endswith(".g")],
            "modifiers": [m.type for m in obj.modifiers],
            "negativeScale": obj.matrix_world.determinant() < 0,
            "dataUsers": obj.data.users,
            "place": "heart" if HEART_ROOT in up else "vessel",
            "class": classify(name),
        }
        row.update(mesh_stats(obj, dg))
        row["sideByName"] = sides_by_name(name)
        row["sideFromX"] = side_from_x(row["centroid"][0])
        row["crossesMidline"] = row["bboxMin"][0] < -MIDLINE_TOL and row["bboxMax"][0] > MIDLINE_TOL
        if obj.type == "CURVE":
            cu = obj.data
            scale = sum(obj.matrix_world.to_scale()) / 3
            lines = pl.centreline(obj, 0.005)
            lengths = [float(np.linalg.norm(np.diff(np.array(s), axis=0), axis=1).sum()) if len(s) > 1 else 0.0 for s in lines]
            longest = lines[int(np.argmax(lengths))]
            prad = [p.radius for sp in cu.splines for p in (sp.bezier_points if sp.type == "BEZIER" else sp.points)]
            mean_r = sum(prad) / len(prad) if prad else 1.0
            row.update({
                "splines": len(cu.splines),
                "bevel": "round" if cu.bevel_mode == "ROUND" else "profile",
                "radiusMm": round(abs(cu.bevel_depth * scale * mean_r) * 1000, 3),
                "lengthMm": round(sum(lengths) * 1000, 1),
                "ends": [longest[0], longest[-1]],
            })
            curves.append(row)
        rows.append(row)
    print(f"[audit-vessels] {len(rows)} geometry objects ({len(curves)} curves) in {time.time() - t0:.0f} s", flush=True)

    # --- 5. the curves at the two starting settings (changes curve data: last)
    names = [r["name"] for r in curves]
    memo = {}
    for label, s in SETTINGS.items():
        built = pl.rebuild_curves(names, {**s, "cap": CAP, "fillCaps": True}, memo)
        for r in curves:
            b = built[r["name"]]
            r.setdefault("rebuilt", {})[label] = {"tris": b["tris"], "capped": b["capped"]}
        print(f"[audit-vessels] rebuilt at {label}: {sum(b['tris'] for b in built.values()):,} triangles", flush=True)

    counts = {"geometry": len(rows), "curve": len(curves),
              "heart": sum(1 for r in rows if r["place"] == "heart"),
              "vessel mesh": sum(1 for r in rows if r["place"] == "vessel" and r["type"] == "MESH")}
    bad = {k: (counts.get(k, 0), v) for k, v in EXPECTED.items() if counts.get(k, 0) != v}
    if bad:
        raise SystemExit(f"[audit-vessels] counts differ from HANDOVER §6's (found, expected): {bad}")
    return {
        "source": f"Z-Anatomy Startup.blend, collection {COLLECTION}",
        "readme": "Generated by src/systems/cardiovascular/mapping/audit_vessels.py (npm run audit-vessels). "
                  "Coordinates are the source's (metres, Z up, patient's right is -X), except `ends`, which are glTF "
                  "(+Y up, as the centreline samples). Bounds and triangles are the source's evaluated mesh; "
                  "`rebuilt` is the build's curve stage at each setting.",
        "seconds": round(time.time() - t0, 1),
        "counts": counts,
        "others": others,
        "objects": rows,
    }


# ----------------------------------------------------------------- report

def report(data):
    rows = data["objects"]
    curves = [r for r in rows if r["type"] == "CURVE"]
    meshes = [r for r in rows if r["type"] == "MESH"]
    L = ["# Cardiovascular audit (M21 DX)", "",
         "Generated by `npm run audit-vessels` (`src/systems/cardiovascular/mapping/audit_vessels.py`) from the source's "
         f"collection `{COLLECTION}`; `--report-only` rewrites this file from `assets/audit/vessels.json`. Read-only: the source is never saved.", "",
         "## 1. Totals", "",
         f"- **{len(rows)} geometry objects:** {len(curves)} curves and {len(meshes)} meshes "
         f"({data['counts']['heart']} in the heart, {data['counts']['vessel mesh']} vessel meshes). HANDOVER §6: 654 curves, 22 meshes.",
         f"- **Curves by class** (name rules): " + ", ".join(f"{c} {sum(1 for r in curves if r['class'] == c)}" for c in ("artery", "vein", "other")) + ".",
         f"- **Source triangles:** curves {sum(r['tris'] for r in curves):,}, meshes {sum(r['tris'] for r in meshes):,}.",
         "- **Curves rebuilt** (build rules, cap 10,000, closed ends): " + "; ".join(
             f"{label}: {sum(r['rebuilt'][label]['tris'] for r in curves):,} triangles "
             f"(arteries {sum(r['rebuilt'][label]['tris'] for r in curves if r['class'] == 'artery'):,}, "
             f"veins {sum(r['rebuilt'][label]['tris'] for r in curves if r['class'] == 'vein'):,}; "
             f"{sum(1 for r in curves if r['rebuilt'][label]['capped'])} capped)" for label in SETTINGS) + ".",
         f"- **Bevels:** {sum(1 for r in curves if r['bevel'] == 'round')} round, {sum(1 for r in curves if r['bevel'] == 'profile')} profile; "
         f"splines per curve up to {max(r['splines'] for r in curves)}.",
         f"- **Not geometry** (counted, not mapped): {', '.join(f'{v} {k}' for k, v in data['others'].items() if v)}.", "",
         "## 2. Sides by name", "",
         "| Rule | Objects |", "| --- | ---: |"]
    sb = [r["sideByName"] for r in rows]
    L += [f"| `.l` / `.r` suffix | {sum(1 for s in sb if s['suffix'])} |",
          f"| `Left …` / `Right …` prefix | {sum(1 for s in sb if s['prefix'])} |",
          f"| \"of left/right <organ>\" | {sum(1 for s in sb if s['ofSide'])} |",
          f"| other side word | {sum(1 for s in sb if s['otherWord'])} |",
          f"| none | {sum(1 for s in sb if not any(s.values()))} |", "",
          "Names with more than one rule, or a side word no rule covers:", ""]
    for r in rows:
        s = r["sideByName"]
        if sum(1 for k in ("suffix", "prefix", "ofSide") if s[k]) > 1 or s["otherWord"]:
            L.append(f"- `{r['name']}`: {', '.join(f'{k} {v}' for k, v in s.items() if v)}; by x {r['sideFromX']}")
    L += ["", "## 3. Garbled names and the class \"other\"", ""]
    for r in rows:
        if "?" in r["name"] or "//" in r["name"] or r["class"] == "other":
            L.append(f"- `{r['name']}` ({r['type'].lower()}, class {r['class']}): parent `{r['parent']}`, centroid "
                     f"{', '.join(f'{v * 1000:.0f}' for v in r['centroid'])} mm, side by x {r['sideFromX']}"
                     + (f", radius {r['radiusMm']} mm, length {r['lengthMm']} mm" if r["type"] == "CURVE" else ""))
    L += ["", "## 4. Meshes", "", "| Object | Place | Class | Triangles | Boundary edges | Parent |", "| --- | --- | --- | ---: | ---: | --- |"]
    for r in meshes:
        L.append(f"| `{r['name']}` | {r['place']} | {r['class']} | {r['tris']:,} | {r['boundaryEdges']} | `{r['parent']}` |")
    rad = sorted(r["radiusMm"] for r in curves)
    L += ["", "## 5. Curve radii and lengths", "",
          "Bevel radius in the world (mm): " + ", ".join(f"{q} % {rad[min(len(rad) - 1, int(q / 100 * len(rad)))]}" for q in (10, 25, 50, 75, 90))
          + f", largest {rad[-1]} (`{max(curves, key=lambda r: r['radiusMm'])['name']}`).",
          f"Total path length: {sum(r['lengthMm'] for r in curves) / 1000:.1f} m (at 5 mm a sample, about "
          f"{int(sum(r['lengthMm'] for r in curves) / 5) + 2 * sum(r['splines'] for r in curves):,} centreline samples)."]
    return "\n".join(L) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--report-only", action="store_true")
    ap.add_argument("--report", default=os.path.join(REPO, "assets", "audit", "REPORT-vessels.md"))
    ap.add_argument("args", nargs="+")
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    if a.report_only:
        with open(a.args[0]) as f:
            data = json.load(f)
    else:
        blend, out = a.args
        data = measure(blend)
        with open(out, "w") as f:
            f.write("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in data.items() if k != "objects")
                    + ',\n"objects": [\n' + ",\n".join(json.dumps(r, ensure_ascii=False) for r in data["objects"]) + "\n]\n}\n")
        print(f"[audit-vessels] wrote {out} ({data['seconds']} s)")
    with open(a.report, "w") as f:
        f.write(report(data))
    print(f"[audit-vessels] wrote {a.report}")


if __name__ == "__main__":
    main()
