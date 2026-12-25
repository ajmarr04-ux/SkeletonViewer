"""Build the registry's model files from the pinned source (M15 plan decision 3).

One generic build for every layer whose build.json names a Blender source
(src/systems/<system>/<layer>/build.json, schema src/systems/buildSchema.ts).
It replaces the M1 bone build and the M6 soft-tissue build: every value they
held is a build.json field, and their differences are config switches
(`cleanup.orient`, `ao.scope`, `ao.flipBelow`), not code keyed by layer.

Usage (bpy as a Python module, see scripts/setup-blender.sh; normally run by
scripts/build-models.sh, which writes the plan with scripts/models/build-plan.ts):
    .cache/venv/bin/python -I scripts/blender/build_layer.py <Startup.blend> <out_dir> \
        --plan <plan.json> [--ao cycles|raycast] [--manifest-dir <dir>] [--only <stem> ...]

The plan lists, in registry order, each Blender layer's build.json and, per
model file, its stem, the layer or overlay it is (`name`) and its manifest's
file name (from the registry, scripts/lib/model-checks.ts `manifestFile`).
`--manifest-dir` defaults to <out_dir>; only build-models.sh's
`--write-manifests` points it at assets/build.

For each file (a layer's own, then its overlays), in a fresh empty Blender file:
 0. With a `curves` block (M16 CO, SPEC-organs.md §4.4): the mapped curve
    objects are rebuilt in the open source by the spike's rules (round bevel
    at `sides`, adaptive length at `maxAngle`, the `cap` schedule,
    `fillCaps`), in memory, so step 1 reads them as meshes and every later
    step treats them like any mesh. Their bounds are checked against the
    source curve's within `bboxTol + curves.boundsTol`. A curve object with
    no `curves` block fails the build.
    Per LOD (M21 DW, `curves.high` / `curves.low`): the curves are rebuilt
    again at the low setting and the curve-built IDs extracted a second
    time; those low objects are cleaned, given the high object's origin,
    checked against the source (the low setting's `boundsTol`) and given
    the high object's AO, and in step 5 every curve-built ID takes its own
    LOD's rebuild undecimated. With `centrelineStep`, each curve-built ID's
    path is sampled (step 7 writes centrelines-<layer>.json).
    With `source.drawn` (M24), the curves this project drew itself are first
    made in the open source as `drawn:<id>` and then treated like the rest.
 1. Per ID of `mapping[mapKey]` (the layer's own file: filtered by
    `source.filter` against the ids file): the viewport-evaluated mesh of each
    source object, in world space, winding flipped where the world matrix
    mirrors, parts joined. The source is read only and never saved.
 1b. With a `repairs` block (M26 FG, repair_lib.py): halves joined at the
    midline, inner sheets, floating specks and sleeves cut back, every gap closed but the real
    openings `keepOpen` names, and the winding judged on the closed surface.
    A mapping entry `mirror:<object>` is that object's mirror image.
 2. Clean up (`cleanup.mergeDist`, `holeMaxEdges`): merge by distance, loose
    geometry, duplicate faces, small holes, outward normals by volume.
 3. Origin to the bounds centre (origin only), then the bounds check against
    the audit within `cleanup.bboxTol`, failing loudly.
 4. AO (`ao.method`, `scope`, `samples`, `distance`) into COLOR_0; with
    `orient: "volume+ao"` structures darker than `ao.flipBelow` are reversed
    if that lightens them. Checked against the file's `aoMinSpread`.
 5. Two LODs by Decimate (collapse): t = k * w * n^alpha, floored at
    `minTris`, the target capped at the file's source total, `weights`
    first match wins (`kind`, `groupHas`, `idPrefix`, `partType` over the ids entry).
 6. Export <stem>-{high,low}.glb (+Y up, one node per ID, no materials).
 7. Write the manifest (triangles, bounds, centroid per ID per LOD, in glTF
    Y-up coordinates; AO, cleanup log).

Nothing is ever translated, rotated or re-posed: the world transform is baked
into the vertices exactly once, and only origins move afterwards.
"""
import json
import os
import sys
import time

import bpy  # must be imported before bmesh/mathutils
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pipeline_lib import (  # noqa: E402
    bake_ao_cycles, bake_ao_raycast, build_objects, centreline, check_ao, check_bounds, curve_setting,
    add_drawn_curves, curves_per_lod, describe, export_glb, extract_open, fix_orientation_by_ao, lod_budget, log, make_lod,
    mirrored_rows, raw_bounds, rebuild_curves, set_origin_to, set_origin_to_bounds_centre,
    source_name, transfer_ao, world_coords,
)
from repair_lib import repair, used_names  # noqa: E402

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ORIENTS = ("volume", "volume+ao")
MATCHERS = ("kind", "groupHas", "idPrefix", "partType")


def req(d, key, where):
    """d[key], failing with the config's name (build.json has no defaults)."""
    if key not in d:
        raise SystemExit(f"{where}: missing key {key!r}")
    return d[key]


def read_json(rel):
    with open(os.path.join(REPO, rel)) as fh:
        return json.load(fh)


def idmap_for(cfg, f, mapping, ids, where):
    """{id: [source object names]} for one file of a layer.

    A map value is a list of names, or one entry with a `source` (an
    overlay's patches). The layer's own file keeps the IDs whose ids-file entry
    matches every `source.filter` field; an overlay's file takes its whole key.
    """
    flt = req(cfg["source"], "filter", where)
    out = {}
    for sid, v in req(mapping, req(f, "mapKey", where), where).items():
        if f["overlay"] is None and flt is not None:
            e = ids[sid]
            if any(e[k] != val for k, val in flt.items()):
                continue
        out[sid] = list(v) if isinstance(v, list) else [v["source"]]
    return out


def rule_matches(rule, e):
    keys = [k for k in MATCHERS if k in rule]
    if len(keys) != 1:
        raise SystemExit(f"weight rule needs exactly one of {MATCHERS}: {rule}")
    k = keys[0]
    if k == "kind":
        return e["kind"] == rule[k]
    if k == "groupHas":
        return rule[k] in e["group"]
    if k == "partType":
        return e.get("partType") == rule[k]
    return e["id"].startswith(rule[k])


def weight_of(sid, rules, ids):
    if not rules:
        return 1.0
    for r in rules:
        if rule_matches(r, ids[sid]):
            return r["weight"]
    return 1.0


def class_weights(rules):
    """The manifest's summary of the weight rules: matched values grouped by weight."""
    if not rules:
        return {"all": 1.0}
    out = {}
    for r in rules:
        label = next(r[k] for k in MATCHERS if k in r)
        out.setdefault(r["weight"], []).append(label)
    summary = {"/".join(labels): w for w, labels in out.items()}
    summary["other"] = 1.0
    return summary


def build_file(src, out_dir, manifest_dir, layer_id, cfg_path, cfg, f, plan_file, ao_override):
    where = f"{cfg_path} ({f['stem']})"
    source, cleanup, ao = cfg["source"], req(cfg, "cleanup", where), req(cfg, "ao", where)
    orient = req(cleanup, "orient", where)
    if orient not in ORIENTS:
        raise SystemExit(f"{where}: cleanup.orient {orient!r} not in {ORIENTS}")
    name = plan_file["name"]
    mapping = read_json(req(source, "mapping", where))
    ids = {e["id"]: e for e in read_json(req(source, "ids", where))}
    by_name = {o["name"]: o for o in read_json(req(source, "audit", where))["objects"]}
    idmap = idmap_for(cfg, f, mapping, ids, where)
    min_tris, rules = req(f, "minTris", where), req(f, "weights", where)
    min_spread = req(f, "aoMinSpread", where)
    scope, samples, distance = req(ao, "scope", where), req(ao, "samples", where), req(ao, "distance", where)
    flip_below = req(ao, "flipBelow", where)
    material = req(cfg, "material", where)
    tol = req(cleanup, "bboxTol", where)

    t_file = time.time()
    curves_cfg = cfg.get("curves")  # optional block: absent = no curve stage
    per_lod = curves_per_lod(curves_cfg)
    if curves_cfg is not None:
        for key in ("cap", "fillCaps", "boundsTol"):
            req(curves_cfg, key, f"{where} curves")
        for lod in ("high", "low") if per_lod else ("",):
            for key in ("sides", "maxAngle"):
                req(curve_setting(curves_cfg, lod) if per_lod else curves_cfg, key, f"{where} curves {lod}".rstrip())
    step = (curves_cfg or {}).get("centrelineStep")  # optional: absent = no centreline samples

    t0 = time.time()
    bpy.ops.wm.open_mainfile(filepath=src)
    by_name.update(mirrored_rows([n for parts in idmap.values() for n in parts], by_name))
    names = [source_name(n) for parts in idmap.values() for n in parts]
    if source.get("drawn"):  # our own curves (M24): their audit row is their bounds as made
        by_name.update(add_drawn_curves(read_json(source["drawn"])["curves"], set(names)))
    memo = {}
    curve_rows = rebuild_curves(names, curve_setting(curves_cfg, "high"), memo)
    geo = extract_open(idmap)
    curve_ids = {sid for sid, parts in idmap.items() if any(n in curve_rows for n in parts)}
    centrelines = {}
    if step is not None:  # read from the control points, so the same whatever the rebuild
        for sid in sorted(curve_ids):
            centrelines[sid] = [s for n in idmap[sid] if n in curve_rows
                                for s in centreline(bpy.data.objects[n], step)]
    geo_low, low_rows = {}, {}
    if per_lod and curve_ids:  # the low LOD's curves: rebuilt from the source at their own setting
        low_rows = rebuild_curves(names, curve_setting(curves_cfg, "low"), memo)
        geo_low = extract_open({sid: idmap[sid] for sid in curve_ids})
    repairs, joins, parts_of = cfg.get("repairs"), {}, {}
    if repairs is not None:  # optional block: absent = no repair stage
        for key in ("joinCut", "innerSheets", "specks", "trimSleeves", "recess", "keepOpen"):
            req(repairs, key, f"{where} repairs")
        if per_lod:
            raise SystemExit(f"{where}: repairs can't be combined with curves set per LOD")
        joins = {sid: how for sid, how in mapping["joins"].items() if sid in idmap}
        used_names(repairs, idmap, joins)
        for sid, how in joins.items():
            if how == "midline":
                each = extract_open({str(i): [n] for i, n in enumerate(idmap[sid])})
                parts_of[sid] = [each[str(i)] for i in range(len(each))]
    log(f"[{name}] extracted {len(geo)} IDs in {time.time() - t0:.1f}s"
        + (f" (and {len(geo_low)} curve-built IDs at the low setting)" if geo_low else ""))

    # fresh, empty file: the source is gone from memory and never saved
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    base_coll = bpy.data.collections.new("base")
    scene.collection.children.link(base_coll)

    t0 = time.time()
    raw = {sid: raw_bounds(co, faces) for sid, (co, faces) in geo.items()}
    repaired = {}
    if repairs is not None:
        for sid in geo:
            geo[sid], repaired[sid] = repair(sid, parts_of.get(sid, [geo[sid]]), repairs, joins.get(sid), req(cleanup, "mergeDist", where))
        for sid, r in repaired.items():
            if "boundsWithoutSheets" in r:
                raw[sid]["faces"] = tuple(np.array(b) for b in r["boundsWithoutSheets"])
        log(f"[{name}] repaired {sum(map(bool, repaired.values()))} of {len(repaired)} in {time.time() - t0:.1f}s")
    objs, clog = build_objects(geo, base_coll, req(cleanup, "mergeDist", where),
                               req(cleanup, "holeMaxEdges", where), repaired)
    del geo
    log(f"[{name}] built and cleaned {len(objs)} objects in {time.time() - t0:.1f}s")

    for o in objs.values():
        set_origin_to_bounds_centre(o)
    extra_tol = {sid: curve_setting(curves_cfg, "high")["boundsTol"] for sid in curve_ids}
    shrunk = check_bounds(objs, raw, idmap, by_name, tol, what=f"{name} structure", extra_tol=extra_tol,
                          final_tol={sid: repairs["joinCut"] for sid in parts_of})
    low_objs, low_clog = {}, {}
    if geo_low:  # cleaned and checked like the high ones; origin where the high LOD's is
        low_coll = bpy.data.collections.new("low-curves")
        scene.collection.children.link(low_coll)
        raw_low = {sid: raw_bounds(co, faces) for sid, (co, faces) in geo_low.items()}
        low_objs, low_clog = build_objects(geo_low, low_coll, req(cleanup, "mergeDist", where),
                                           req(cleanup, "holeMaxEdges", where))
        del geo_low
        for sid, o in low_objs.items():
            set_origin_to(o, objs[sid].matrix_world.translation)
        low_tol = curve_setting(curves_cfg, "low")["boundsTol"]
        check_bounds(low_objs, raw_low, idmap, by_name, tol, what=f"{name} low-LOD curve",
                     extra_tol={sid: low_tol for sid in low_objs})

    t0 = time.time()
    ao_used = ao_override or req(ao, "method", where)
    if ao_used not in ("cycles", "raycast"):
        raise SystemExit(f"{where}: unknown AO method {ao_used!r}")
    if ao_used == "cycles":
        try:
            bake_ao_cycles(objs, scope, samples, distance, material)
        except Exception as exc:  # noqa: BLE001
            log(f"[{name}] Cycles AO bake failed ({exc}); falling back to ray-cast AO")
            ao_used = "raycast"
    if ao_used == "raycast":
        bake_ao_raycast(objs, scope, samples, distance)
    flipped = {}
    if orient == "volume+ao":
        bake = (lambda sub: bake_ao_cycles(sub, scope, samples, distance, material)) \
            if ao_used == "cycles" else (lambda sub: bake_ao_raycast(sub, scope, samples, distance))
        flipped = fix_orientation_by_ao(objs, bake, clog, flip_below)
    ao_secs = time.time() - t0
    log(f"[{name}] AO ({ao_used}) in {ao_secs:.1f}s")
    ao_stats = check_ao(objs, f"{name} after bake", min_spread)
    for sid, o in low_objs.items():
        transfer_ao(objs[sid], o)

    counts = {sid: len(o.data.polygons) for sid, o in objs.items()}
    source_tris = sum(counts.values())
    weights = {sid: weight_of(sid, rules, ids) for sid in objs}
    # free the stable IDs for the exported LOD objects (Blender names are unique)
    for sid, o in objs.items():
        o.name = o.data.name = f"{sid}__base"
    for sid, o in low_objs.items():
        o.name = o.data.name = f"{sid}__low"
    # With curves set per LOD, a curve-built structure is never decimated: each LOD
    # takes its own rebuild as it is, and the LOD's target is shared by the rest.
    fixed = curve_ids if per_lod else set()
    manifest = {
        "generator": "scripts/blender/build_layer.py",
        "layer": name,
        "config": cfg_path,
        "blenderVersion": bpy.app.version_string,
        "coordinateSystem": "glTF: metres, +Y up, facing +Z, patient's right is -X",
        "ao": {
            "method": ao_used,
            "engine": "Cycles CPU bake (bpy.ops.object.bake type=AO, target=VERTEX_COLORS)"
            if ao_used == "cycles" else "scripted BVHTree hemisphere ray-cast",
            "scope": scope,
            "attribute": "COLOR_0 (greyscale, 1 = unoccluded)",
            "samples": samples,
            "distanceM": distance,
            "seconds": round(ao_secs, 1),
            "stats": ao_stats,
        },
        "lods": {},
        "objects": {sid: {"lods": {}} for sid in sorted(objs)},
        "orientationFixedByAo": flipped,
        "boundsCheck": {"toleranceM": tol, "bboxShrunkByLooseVertexRemovalM": shrunk},
        "sourceTris": source_tris,
        "cleanup": clog,
    }
    if curve_rows:  # only files with curves carry the key (parity for the others)
        manifest["curves"] = {"settings": curves_cfg, "objects": curve_rows}
        if per_lod:
            manifest["curves"]["lowObjects"] = low_rows
            manifest["curves"]["lowCleanup"] = low_clog
    if centrelines:
        cl_name = plan_file["manifest"].replace("manifest", "centrelines", 1)
        manifest["centrelines"] = {"file": cl_name, "stepM": step, "structures": len(centrelines)}
    for lod in ("high", "low"):
        spec = req(req(f, "lods", where), lod, where)
        target, alpha = req(spec, "targetTris", where), req(spec, "alpha", where)
        srcs = {sid: (low_objs[sid] if lod == "low" and sid in low_objs else o) for sid, o in objs.items()}
        fixed_tris = sum(len(srcs[sid].data.polygons) for sid in fixed)
        rest = {sid: n for sid, n in counts.items() if sid not in fixed}
        eff = min(target, fixed_tris + sum(rest.values()))
        if rest and eff - fixed_tris <= 0:
            raise SystemExit(f"{where}: {lod} target {target} leaves nothing for the meshes after "
                             f"{fixed_tris} curve-built triangles")
        budget = lod_budget(rest, weights, eff - fixed_tris, alpha, min_tris) if rest else {}
        budget.update({sid: len(srcs[sid].data.polygons) for sid in fixed})
        coll = bpy.data.collections.new(lod)
        scene.collection.children.link(coll)
        lobjs = make_lod(srcs, budget, coll)
        check_ao(lobjs, f"{name} {lod} LOD", min_spread)
        path = os.path.join(out_dir, f"{f['stem']}-{lod}.glb")
        export_glb(lobjs, path)
        tris = 0
        for sid, o in lobjs.items():
            d = describe(o)
            tris += d["tris"]
            manifest["objects"][sid]["lods"][lod] = d
        manifest["lods"][lod] = {"file": os.path.basename(path), "targetTris": eff,
                                 "plannedTargetTris": target, "tris": tris,
                                 "alpha": alpha, "minTrisPerObject": min_tris,
                                 **({"curveBuiltTris": fixed_tris} if fixed else {}),
                                 "classWeights": class_weights(rules),
                                 "bytesUncompressed": os.path.getsize(path)}
        log(f"[{name}] {lod}: {tris} tris (target {eff}) -> {path} "
            f"({os.path.getsize(path) / 1e6:.1f} MB)")
        for o in list(lobjs.values()):
            me = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
        bpy.data.collections.remove(coll)
    manifest["seconds"] = round(time.time() - t_file, 1)
    if centrelines:  # compact, one structure per line (thousands of points: kept out of the manifest)
        cl_path = os.path.join(manifest_dir, manifest["centrelines"]["file"])
        rows = [f"{json.dumps(sid)}: {json.dumps(v, separators=(',', ':'))}" for sid, v in centrelines.items()]
        head = {"generator": "scripts/blender/build_layer.py", "layer": name, "stepM": step,
                "coordinateSystem": manifest["coordinateSystem"],
                "format": "per structure, one list of [x, y, z] samples per spline (m)"}
        with open(cl_path, "w") as fh:
            fh.write("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v)}" for k, v in head.items())
                     + ',\n"structures": {\n' + ",\n".join(rows) + "\n}}\n")
        log(f"[{name}] wrote {cl_path} ({len(centrelines)} structures, step {step} m)")
    path = os.path.join(manifest_dir, plan_file["manifest"])
    with open(path, "w") as fh:
        json.dump(manifest, fh, indent=1)
    log(f"[{name}] wrote {path} ({manifest['seconds']} s)")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    plan_path, ao_override, manifest_dir, only = None, None, None, []
    pos = []
    i = 0
    while i < len(argv):
        if argv[i] == "--plan":
            plan_path = argv[i + 1]; i += 2
        elif argv[i] == "--ao":
            ao_override = argv[i + 1]; i += 2
        elif argv[i] == "--manifest-dir":
            manifest_dir = argv[i + 1]; i += 2
        elif argv[i] == "--only":
            only.append(argv[i + 1]); i += 2
        else:
            pos.append(argv[i]); i += 1
    if len(pos) != 2 or not plan_path:
        raise SystemExit("usage: build_layer.py <Startup.blend> <out_dir> --plan <plan.json> "
                         "[--ao cycles|raycast] [--manifest-dir <dir>] [--only <stem> ...]")
    src, out_dir = pos
    manifest_dir = manifest_dir or out_dir
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(manifest_dir, exist_ok=True)
    with open(plan_path) as fh:
        plan = json.load(fh)
    jobs = []
    for layer in plan["layers"]:
        cfg = read_json(layer["config"])
        if "blend" not in req(cfg, "source", layer["config"]):
            raise SystemExit(f"{layer['config']}: not a Blender build (source.blend)")
        by_stem = {f["stem"]: f for f in req(cfg, "files", layer["config"])}
        for pf in layer["files"]:
            if pf["stem"] not in by_stem:
                raise SystemExit(f"{layer['config']}: no file {pf['stem']!r}")
            jobs.append((layer, cfg, by_stem[pf["stem"]], pf))
    known = {pf["stem"] for _, _, _, pf in jobs}
    bad = [s for s in only if s not in known]
    if bad:
        raise SystemExit(f"--only: unknown file stem(s) {bad}; the plan has {sorted(known)}")
    for layer, cfg, f, pf in jobs:
        if only and pf["stem"] not in only:
            continue
        build_file(src, out_dir, manifest_dir, layer["id"], layer["config"], cfg, f, pf, ao_override)


if __name__ == "__main__":
    main()
