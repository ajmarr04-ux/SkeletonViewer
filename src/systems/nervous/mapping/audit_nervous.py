"""Nervous system audit (M24 session ER; SPEC-nervous.md §3, §4.1, docs/HANDOVER-M23.md §6).

Usage:
    .cache/venv/bin/python -I src/systems/nervous/mapping/audit_nervous.py \\
        <Startup.blend> assets/audit/nervous.json [--report assets/audit/REPORT-nervous.md]
    python3 src/systems/nervous/mapping/audit_nervous.py --report-only \\
        assets/audit/nervous.json [--report assets/audit/REPORT-nervous.md]

`npm run audit-nervous` runs the first form; `--report-only` rewrites the report
from the committed JSON without Blender. The same measurements as the vessels'
audit (src/systems/cardiovascular/mapping/audit_vessels.py), for the whole of
collection "7: Nervous system & Sense organs" (read-only: the source is never
saved), so the brain's mapping (M26) reads it too:
 1. Every geometry object: type, parent, the chain of source groups (`.g`),
    modifiers, negative scale, and the evaluated mesh's `mesh_stats`.
 2. For each curve: splines, bevel, radius, path length, and both ends of its
    longest spline (glTF coordinates).
 3. The side by name (the `.l`/`.r` suffix; the prefix and "of left/right"
    rules, reported if any name uses them) and by centroid x; whether the
    object crosses the midline.
 4. Where each object belongs (`place`): `nerve` (a nerve curve), `peripheral`
    (a mesh of the peripheral nervous system: ganglia, roots, the cochlear
    nerve), `lettering`, or `neuraxis` (brain, cord, eye, ear: M26). A change
    in the counts HANDOVER-M23 §6 gives (`EXPECTED`) fails the run.
 5. Last (it changes curve data in memory): every curve rebuilt by the build's
    rules at the candidate settings (`SETTINGS`).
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
COLLECTION = "7: Nervous system & Sense organs"
LETTERING = {"Nervous system & Sense organs.g"}
# The meshes that belong to the peripheral nervous system (the rest of the meshes are the neuraxis: M26).
PERIPHERAL = re.compile(r"^(Ganglia of sympathetic trunk|Spinal ganglion|(Sensory|Motor) root of trigeminal nerve|Cochlear nerve|.*ganglion)(\.[lr])?$", re.I)
# Curves that aren't nerves.
NOT_NERVES = {"Central canal'", "Ciliary body-curve.l", "Ciliary body-curve.r"}
MIDLINE_TOL = 0.005  # m: |centroid x| below this counts as midline (as the other audits)
# Candidate settings: high at 8 sides / 10° (SPEC-nervous §4.2) and two coarser angles; low at the vessels' two.
SETTINGS = {f"{n}/{a}": {"sides": n, "maxAngle": a} for n, a in ((8, 10), (8, 12), (8, 15), (6, 20), (6, 30))}
CAP = 10000
# The counts HANDOVER-M23 §6 gives: a change fails the run.
EXPECTED = {"geometry": 585, "curve": 249, "nerve": 246, "lettering": 1}

SUFFIX = re.compile(r"\.([lr])$")
PREFIX = re.compile(r"^(Left|Right)\b")
# Only "of left/right lung|kidney" names a body side; "of left ventricle",
# "of right coronary artery" and the like name a part of something else.
OF_SIDE = re.compile(r"\bof (left|right) (lung|kidney)\b", re.I)
SIDE_WORD = re.compile(r"\b(left|right)\b", re.I)


def place_of(name, typ):
    if name in LETTERING:
        return "lettering"
    if typ == "CURVE":
        return "neuraxis" if name in NOT_NERVES else "nerve"
    return "peripheral" if PERIPHERAL.match(name) else "neuraxis"


def sides_by_name(name):
    """The three naming rules (the vessels'), each on its own, plus any other side word."""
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
            "place": place_of(name, obj.type),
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
    print(f"[audit-nervous] {len(rows)} geometry objects ({len(curves)} curves) in {time.time() - t0:.0f} s", flush=True)

    # --- 5. the curves at the two starting settings (changes curve data: last)
    names = [r["name"] for r in curves]
    memo = {}
    for label, s in SETTINGS.items():
        built = pl.rebuild_curves(names, {**s, "cap": CAP, "fillCaps": True}, memo)
        for r in curves:
            b = built[r["name"]]
            r.setdefault("rebuilt", {})[label] = {"tris": b["tris"], "capped": b["capped"]}
        print(f"[audit-nervous] rebuilt at {label}: {sum(b['tris'] for b in built.values()):,} triangles", flush=True)

    counts = {"geometry": len(rows), "curve": len(curves),
              **{p: sum(1 for r in rows if r["place"] == p) for p in ("nerve", "peripheral", "neuraxis", "lettering")}}
    bad = {k: (counts.get(k, 0), v) for k, v in EXPECTED.items() if counts.get(k, 0) != v}
    if bad:
        raise SystemExit(f"[audit-nervous] counts differ from HANDOVER-M23 §6's (found, expected): {bad}")
    return {
        "source": f"Z-Anatomy Startup.blend, collection {COLLECTION}",
        "readme": "Generated by src/systems/nervous/mapping/audit_nervous.py (npm run audit-nervous). "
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
    nerves = [r for r in rows if r["place"] == "nerve"]
    c = data["counts"]
    L = ["# Nervous system audit (M24 ER)", "",
         "Generated by `npm run audit-nervous` (`src/systems/nervous/mapping/audit_nervous.py`) from the source's "
         f"collection `{COLLECTION}`; `--report-only` rewrites this file from `assets/audit/nervous.json`. Read-only: the source is never saved.", "",
         "## 1. Totals", "",
         f"- **{len(rows)} geometry objects:** {len(curves)} curves ({len(nerves)} nerves) and {len(rows) - len(curves)} meshes.",
         f"- **Where they belong:** nerve curves {c['nerve']}, peripheral meshes {c['peripheral']}, brain, cord, eye and ear {c['neuraxis']} (M26), lettering {c['lettering']}.",
         f"- **Source triangles:** nerve curves {sum(r['tris'] for r in nerves):,}, peripheral meshes "
         f"{sum(r['tris'] for r in rows if r['place'] == 'peripheral'):,}, the rest {sum(r['tris'] for r in rows if r['place'] == 'neuraxis'):,}.",
         f"- **Not geometry** (counted, not mapped): {', '.join(f'{v} {k}' for k, v in data['others'].items() if v)}.", "",
         "## 2. The nerve curves rebuilt", "",
         "Build rules, cap 10,000, closed ends.", "",
         "| Sides / largest angle | Triangles | Of 8 / 10 | At the cap |", "| --- | ---: | ---: | ---: |"]
    base = sum(r["rebuilt"]["8/10"]["tris"] for r in nerves)
    for label in SETTINGS:
        t = sum(r["rebuilt"][label]["tris"] for r in nerves)
        L.append(f"| {label.replace('/', ' / ')}° | {t:,} | {100 * t / base:.0f} % | {sum(1 for r in nerves if r['rebuilt'][label]['capped'])} |")
    big = sorted(nerves, key=lambda r: -r["rebuilt"]["8/10"]["tris"])[:8]
    L += ["", "Largest at 8 / 10°: " + "; ".join(f"`{r['name']}` {r['rebuilt']['8/10']['tris']:,} ({r['splines']} splines)" for r in big) + ".", "",
          "## 3. Sides", "",
          f"`.l`: {sum(1 for r in nerves if r['sideByName']['suffix'] == 'left')}, `.r`: {sum(1 for r in nerves if r['sideByName']['suffix'] == 'right')}, "
          f"none: {sum(1 for r in nerves if not r['sideByName']['suffix'])}.", "",
          "Nerves and peripheral meshes with no suffix, another side word, or a suffix that disagrees with the geometry:", ""]
    for r in rows:
        if r["place"] not in ("nerve", "peripheral"):
            continue
        s = r["sideByName"]
        if not s["suffix"] or s["prefix"] or s["ofSide"] or s["otherWord"] or (r["sideFromX"] not in ("midline", s["suffix"])):
            L.append(f"- `{r['name']}` ({r['type'].lower()}): by name {', '.join(f'{k} {v}' for k, v in s.items() if v) or 'none'}; by x {r['sideFromX']}"
                     f" (centroid x {r['centroid'][0] * 1000:.0f} mm)")
    L += ["", "## 4. Peripheral meshes", "", "| Object | Triangles | Boundary edges | Parent |", "| --- | ---: | ---: | --- |"]
    for r in rows:
        if r["place"] == "peripheral":
            L.append(f"| `{r['name']}` | {r['tris']:,} | {r['boundaryEdges']} | `{r['parent']}` |")
    rad = sorted(r["radiusMm"] for r in nerves)
    L += ["", "## 5. Radii and lengths of the nerve curves", "",
          "Bevel radius in the world (mm): " + ", ".join(f"{q} % {rad[min(len(rad) - 1, int(q / 100 * len(rad)))]}" for q in (10, 25, 50, 75, 90))
          + f", largest {rad[-1]} (`{max(nerves, key=lambda r: r['radiusMm'])['name']}`).",
          f"Total path length: {sum(r['lengthMm'] for r in nerves) / 1000:.1f} m."]
    return "\n".join(L) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--report-only", action="store_true")
    ap.add_argument("--report", default=os.path.join(REPO, "assets", "audit", "REPORT-nervous.md"))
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
        print(f"[audit-nervous] wrote {out} ({data['seconds']} s)")
    with open(a.report, "w") as f:
        f.write(report(data))
    print(f"[audit-nervous] wrote {a.report}")


if __name__ == "__main__":
    main()
