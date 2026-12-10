"""Lymphatic audit (M20 session DS; SPEC-circulatory.md §4.1, docs/HANDOVER-M19.md §6).

Usage:
    .cache/venv/bin/python -I src/systems/lymphatic/mapping/audit_lymph.py \\
        <Startup.blend> assets/audit/lymph.json [--report assets/audit/REPORT-lymph.md]
    python3 src/systems/lymphatic/mapping/audit_lymph.py --report-only \\
        assets/audit/lymph.json [--report assets/audit/REPORT-lymph.md]

`npm run audit-lymph` runs the first form (about 15 s); `--report-only`
rewrites the report from the committed JSON without Blender.

What it measures, for collection "6: Lymphoid organs" (read-only: the source
is never saved):
 1. Every geometry object (a mesh whose *evaluated* mesh has faces: five
    nodes are built by modifiers from empty meshes): triangles, parent and the
    chain of source group objects (`.g`) above it, modifiers, negative scale,
    shared mesh data, non-manifold and boundary edges, loose vertices, signed
    volume, bounds and centroid (`mesh_stats`, as every audit), side by name
    and by centroid x, whether it crosses the midline, its connected
    components (a node group is several separate blobs) and the smallest
    component's triangles (the build's decimation floor).
 2. Where each object belongs (`place`): a lymphoid organ the spec names
    (`ORGANS`), a lymph node (anything under the source's `Lymph nodes.g`),
    or the lettering mesh. Anything else fails the run, and so does a change in
    the counts the spec relies on (`EXPECTED`), so a source change can't slip
    past.
 3. The objects whose parent is itself a node mesh (a sub-group filed under a
    group): the distance from each child vertex to the parent's surface (min,
    median, max) and whether their boxes overlap, so the mapping can tell a
    separate structure from a duplicate.
 4. Everything else in the collection: text labels, anchors (`.j`) and group
    objects (`.g`) without faces, counted.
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
COLLECTION = "6: Lymphoid organs"
NODES_ROOT = "Lymph nodes.g"
MIDLINE_TOL = 0.005  # m: |centroid x| below this counts as midline (as the other audits)

# The lymphoid organs the spec names (§3): source object -> what it is.
ORGANS = {
    "Spleen": "spleen",
    "Left lobe of thymus": "thymus lobe",
    "Right lobe of thymus": "thymus lobe",
    "Palatine tonsil.l": "palatine tonsil",
    "Palatine tonsil.r": "palatine tonsil",
}
LETTERING = {"Lymphoid organs.g": "the collection's title lettering (HANDOVER §6)"}
# The counts SPEC-circulatory §4.1 and HANDOVER §6 rely on: a change fails the run.
EXPECTED = {"geometry": 164, "lymph node": 158, "lymphoid organ": 5, "lettering": 1, "bracketed": 19}
# The region groups directly under `Lymph nodes.g` (HANDOVER §6's table).
REGION_GROUPS = [
    "Lymph nodes of head.g", "Lymph nodes of neck.g", "Lymph nodes of upper limb.g", "Thoracic lymph nodes.g",
    "Abdominal lymph nodes.g", "Pelvic lymph nodes.g", "Lymph nodes of lower limb.g",
]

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


# ----------------------------------------------------------------- measuring

def measure(blend):
    sys.path.insert(0, BLENDER_SCRIPTS)
    import bpy  # noqa: F401  (must be imported before bmesh/mathutils)
    import bmesh
    from mathutils.bvhtree import BVHTree
    from audit_source import collection_paths, mesh_stats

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
        if obj.type != "MESH":
            return 0
        ev = obj.evaluated_get(dg)
        me = ev.to_mesh()
        n = len(me.polygons)
        ev.to_mesh_clear()
        return n

    def components(bm):
        """Connected components (by shared edges): count and the smallest one's triangles."""
        seen, sizes = set(), []
        for f in bm.faces:
            if f.index in seen:
                continue
            stack, n = [f], 0
            seen.add(f.index)
            while stack:
                g = stack.pop()
                n += 1
                for e in g.edges:
                    for h in e.link_faces:
                        if h.index not in seen:
                            seen.add(h.index)
                            stack.append(h)
            sizes.append(n)
        return len(sizes), min(sizes) if sizes else 0

    def chain(obj):
        out, p = [], obj.parent
        while p is not None:
            out.append(p.name)
            p = p.parent
        return out

    others = {"font": 0, "anchor": 0, "group": 0, "empty mesh": 0, "other": 0}
    rows = []
    for name in sorted(paths):
        obj = bpy.data.objects[name]
        if faces_of(obj) == 0:
            kind = ("font" if obj.type == "FONT" else "anchor" if name.endswith(".j") else
                    "group" if name.endswith(".g") else "empty mesh" if obj.type == "MESH" else "other")
            others[kind] += 1
            continue
        up = chain(obj)
        if name in LETTERING:
            place, note = "lettering", LETTERING[name]
        elif name in ORGANS:
            place, note = "lymphoid organ", ORGANS[name]
        elif NODES_ROOT in up:
            place, note = "lymph node", None
        else:
            raise SystemExit(f"[audit-lymph] {name!r}: not a named lymphoid organ, not lettering and not under {NODES_ROOT}: classify it first")
        row = {
            "name": name,
            "parent": obj.parent.name if obj.parent else None,
            "groups": [g for g in up if g.endswith(".g")],
            "modifiers": [m.type for m in obj.modifiers],
            "polygonsInData": len(obj.data.polygons),
            "negativeScale": obj.matrix_world.determinant() < 0,
            "dataUsers": obj.data.users,
        }
        row.update(mesh_stats(obj, dg))
        bm = world_bm(obj)
        row["components"], row["smallestComponentTris"] = components(bm)
        bm.free()
        row["sideFromName"] = side_from_name(name)
        row["sideFromX"] = side_from_x(row["centroid"][0])
        row["crossesMidline"] = row["bboxMin"][0] < -MIDLINE_TOL and row["bboxMax"][0] > MIDLINE_TOL
        row["bracketed"] = name.startswith("(")
        row["regionGroup"] = next((g for g in up if g in REGION_GROUPS), None)
        row["place"], row["placeNote"] = place, note
        rows.append(row)
    print(f"[audit-lymph] {len(rows)} geometry objects", flush=True)

    # --- 3. objects filed under another node mesh
    by_name = {r["name"]: r for r in rows}
    nested = []
    for r in rows:
        if r["parent"] in by_name and r["place"] == "lymph node":
            child, parent = bpy.data.objects[r["name"]], bpy.data.objects[r["parent"]]
            pb = world_bm(parent)
            tree = BVHTree.FromBMesh(pb)
            cb = world_bm(child)
            d = sorted(tree.find_nearest(v.co)[3] for v in cb.verts)
            cb.free()
            pb.free()
            p = by_name[r["parent"]]
            overlap = all(r["bboxMin"][i] <= p["bboxMax"][i] and p["bboxMin"][i] <= r["bboxMax"][i] for i in range(3))
            nested.append({"child": r["name"], "parent": r["parent"], "distMm": {
                "min": round(d[0] * 1000, 2), "median": round(pct(d, 0.5) * 1000, 2), "max": round(d[-1] * 1000, 2)},
                "boxesOverlap": overlap})

    counts = {"geometry": len(rows)}
    for r in rows:
        counts[r["place"]] = counts.get(r["place"], 0) + 1
    counts["bracketed"] = sum(1 for r in rows if r["bracketed"])
    bad = {k: (counts.get(k, 0), v) for k, v in EXPECTED.items() if counts.get(k, 0) != v}
    if bad:
        raise SystemExit(f"[audit-lymph] counts differ from the spec's (found, expected): {bad}")
    return {
        "source": f"Z-Anatomy Startup.blend, collection {COLLECTION}",
        "readme": "Generated by src/systems/lymphatic/mapping/audit_lymph.py (npm run audit-lymph). Coordinates are the source's: metres, Z up, patient's right is -X.",
        "seconds": round(time.time() - t0, 1),
        "counts": counts,
        "others": others,
        "objects": rows,
        "nested": nested,
    }


# ----------------------------------------------------------------- report

def mm(v):
    return f"{v * 1000:.0f}"


def report(data):
    rows = data["objects"]
    nodes = [r for r in rows if r["place"] == "lymph node"]
    organs = [r for r in rows if r["place"] == "lymphoid organ"]
    L = ["# Lymphatic audit (M20 DS)", "",
         "Generated by `npm run audit-lymph` (`src/systems/lymphatic/mapping/audit_lymph.py`) from the source's collection "
         f"`{COLLECTION}`; `--report-only` rewrites this file from `assets/audit/lymph.json`. Read-only: the source is never saved.", "",
         "## 1. Totals", "",
         f"- **{data['counts']['geometry']} geometry objects, {sum(r['tris'] for r in rows):,} triangles** "
         f"(HANDOVER §6: 164, 128,353): {len(nodes)} lymph-node meshes ({sum(r['tris'] for r in nodes):,} triangles), "
         f"{len(organs)} lymphoid organs ({sum(r['tris'] for r in organs):,}), 1 lettering mesh.",
         f"- **Closed:** {sum(1 for r in rows if r['place'] != 'lettering' and r['boundaryEdges'] == 0)} of {len(rows) - 1} "
         f"(boundary edges 0); non-manifold edges in {sum(1 for r in rows if r['place'] != 'lettering' and r['nonManifoldEdges'])}; "
         f"normals inward in {sum(1 for r in rows if r['place'] != 'lettering' and not r['normalsOutward'])}; "
         f"loose vertices in {sum(1 for r in rows if r['looseVerts'])}.",
         f"- **Bracketed (inconstant) names:** {data['counts']['bracketed']}.",
         f"- **Built by modifiers** (no polygons in the mesh data; the evaluated mesh has them): "
         + ", ".join(f"`{r['name']}` ({'+'.join(r['modifiers'])})" for r in rows if r["polygonsInData"] == 0) + ".",
         f"- **Negative scale:** {sum(1 for r in rows if r['negativeScale'])}; **shared mesh data:** "
         f"{sum(1 for r in rows if r['dataUsers'] > 1)} objects.",
         f"- **Not geometry** (counted, not mapped): {', '.join(f'{v} {k}' for k, v in data['others'].items() if v)}.", "",
         "## 2. Lymph nodes per region group", "",
         "| Source group | Objects | Sided | Midline | Triangles | Components | Smallest component |",
         "| --- | ---: | ---: | ---: | ---: | ---: | ---: |"]
    for g in REGION_GROUPS + [None]:
        rs = [r for r in nodes if r["regionGroup"] == g]
        if not rs:
            continue
        L.append(f"| {g or '(none)'} | {len(rs)} | {sum(1 for r in rs if r['sideFromName'])} | {sum(1 for r in rs if not r['sideFromName'])} | "
                 f"{sum(r['tris'] for r in rs):,} | {sum(r['components'] for r in rs)} | {min(r['smallestComponentTris'] for r in rs)} |")
    comp = sorted({r["smallestComponentTris"] for r in nodes})
    L += ["", f"Every node mesh is made of separate blobs (components); the smallest blob sizes, in triangles: {', '.join(map(str, comp))}. "
          "The build's per-object floor must keep each blob a closed shape.", "",
          "## 3. Lymphoid organs", "",
          "| Object | Triangles | Components | Closed | Size (mm, x × y × z) | Side by name / by x |",
          "| --- | ---: | ---: | --- | --- | --- |"]
    for r in organs:
        size = " × ".join(mm(r["bboxMax"][i] - r["bboxMin"][i]) for i in range(3))
        L.append(f"| `{r['name']}` | {r['tris']:,} | {r['components']} | {'yes' if r['boundaryEdges'] == 0 else 'no'} | {size} | {r['sideFromName'] or '-'} / {r['sideFromX']} |")
    L += ["", "## 4. Sides", ""]
    off = [r for r in rows if r["place"] != "lettering" and r["sideFromName"] and r["sideFromName"] != r["sideFromX"]]
    L.append("Named side against the centroid's side: " + ("every sided name agrees." if not off else
             "disagree: " + ", ".join(f"`{r['name']}` ({r['sideFromName']} by name, {r['sideFromX']} by x)" for r in off) + "."))
    unsided = [r for r in rows if r["place"] != "lettering" and not r["sideFromName"]]
    L += ["", f"Names without a side ({len(unsided)}), by where the centroid lies:", "",
          "| Object | Side by x | Crosses the midline | Centroid x (mm) |", "| --- | --- | --- | ---: |"]
    for r in unsided:
        L.append(f"| `{r['name']}` | {r['sideFromX']} | {'yes' if r['crossesMidline'] else 'no'} | {r['centroid'][0] * 1000:.0f} |")
    L += ["", "## 5. Node meshes filed under another node mesh", "",
          "The source parents these sub-groups to a group's own mesh. Distance from the child's vertices to the parent's surface:", "",
          "| Child | Parent | Min (mm) | Median (mm) | Max (mm) | Boxes overlap |", "| --- | --- | ---: | ---: | ---: | --- |"]
    for n in data["nested"]:
        d = n["distMm"]
        L.append(f"| `{n['child']}` | `{n['parent']}` | {d['min']} | {d['median']} | {d['max']} | {'yes' if n['boxesOverlap'] else 'no'} |")
    return "\n".join(L) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--report-only", action="store_true")
    ap.add_argument("--report", default=os.path.join(REPO, "assets", "audit", "REPORT-lymph.md"))
    ap.add_argument("args", nargs="+")
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    if a.report_only:
        with open(a.args[0]) as f:
            data = json.load(f)
    else:
        blend, out = a.args
        data = measure(blend)
        with open(out, "w") as f:
            f.write(json.dumps(data, indent=1) + "\n")
        print(f"[audit-lymph] wrote {out} ({data['seconds']} s)")
    with open(a.report, "w") as f:
        f.write(report(data))
    print(f"[audit-lymph] wrote {a.report}")


if __name__ == "__main__":
    main()
