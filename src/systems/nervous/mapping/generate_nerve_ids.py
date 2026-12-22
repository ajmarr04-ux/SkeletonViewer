"""Generate the nerves' ID list and mapping (M24, session ER).

Usage: python3 src/systems/nervous/mapping/generate_nerve_ids.py   (npm run nerve-ids)

Reads the collection-7 audit (assets/audit/nervous.json, from `npm run audit-nervous`;
no Blender here), content/nerves/major.json, content/nerves/drawn.json (the nerves this
project drew because the source has none, QUESTIONS 204; `npm run draw-nerves`) and, for the collision check, every
other system's ID file. Writes:

  content/nerve-ids.json            one entry per nerve and ganglion (SPEC-nervous §3)
  assets/mapping/nerve-to-id.json   map, drawn, missing, missingNoId, excluded, policies, major,
                                    sourceGroups, notes
  assets/mapping/nerve-parents.json each drawn nerve's source parent, as an ID, and both
                                    sides' (spec §4.1: a seed for M25's branching, never
                                    copied blindly)

Fails (non-zero exit) if a nerve curve or peripheral mesh is unaccounted for, an ID
repeats or collides with another system's, a named side disagrees with the geometry
outside SIDE_OK, a sided ID has no twin or a different name on the other side, a
table names an object the audit doesn't have, or a name has a character no rule covers.

Nothing here adds geometry (the drawn nerves' is drawn/route.ts's), or anatomy beyond names and grouping (CLAUDE.md ground
rules). The brain, cord, eye and ear (`place: neuraxis`) are M26's and are only counted.
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
AUDIT = ROOT / "assets/audit/nervous.json"
MAJOR = ROOT / "content/nerves/major.json"
DRAWN = ROOT / "content/nerves/drawn.json"
OTHER_IDS = [ROOT / "content" / f for f in ("ids.json", "soft-ids.json", "organ-ids.json", "lymph-ids.json", "vessel-ids.json")]
IDS_OUT = ROOT / "content/nerve-ids.json"
MAP_OUT = ROOT / "assets/mapping/nerve-to-id.json"
PARENTS_OUT = ROOT / "assets/mapping/nerve-parents.json"
EXPECT = {"nerve": 246, "peripheral": 9}
LAYER = "nerves"

SUFFIX = re.compile(r"\.([lr])$")
ROMAN = re.compile(r" \((I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\)$")

# Objects with no suffix that lie clearly off the midline: the side from the centroid,
# checked against the drawn twin (QUESTIONS 197).
UNSUFFIXED_SIDE = {
    "Common plantar digital branches of medial plantar nerve": ("right", "no `.r` in the source; centroid x -78 mm, filed under `Medial plantar nerve.r`"),
    "Cochlear nerve": ("right", "no `.r` in the source; centroid x -27 mm, filed under `Vestibulocochlear nerve (VIII).r`. A mesh; its left twin is a curve"),
}
# No suffix, and in the midline.
MIDLINE = {"Cauda equina"}
# A suffix that the centroid contradicts, for a known reason (QUESTIONS 198).
SIDE_OK = {
    "Vagus nerve (X).r": "the source draws the vagal trunks' abdominal part and the gastric branches (14 of its 21 splines, 7 on the left curve) on this curve only; the stomach pulls the centroid 20 mm to the left. The neck and chest part runs on the right",
}
# Filed in the wrong source group (QUESTIONS 199): the group the nerve belongs to.
MISFILED = {
    "Superior subscapular nerve.r": ("brachial_plexus", "filed under `Branches of posterior part of lumbar plexus.g`; its left twin is under the posterior cord"),
    "Accessory nerve (XI).l": ("cranial", "filed under `Cervical nerves.g`; it is the eleventh cranial nerve"),
    "Accessory nerve (XI).r": ("cranial", "filed under `Cervical nerves.g`; it is the eleventh cranial nerve"),
}
# Display names that differ from the source's, side removed (QUESTIONS 200).
RENAME = {
    "(Communicating branch of median nerve with ulnar nerve)": ("Communicating branch of median nerve with ulnar nerve", "brackets dropped"),
    "Anterior root of spinal nerve": ("Anterior roots of spinal nerves", "one object of 21 separate roots"),
    "Posterior root of spinal nerve": ("Posterior roots of spinal nerves", "one object of 21 separate roots"),
    "Spinal ganglion": ("Spinal ganglia", "one object of several ganglia"),
}
GANGLIA = {"Spinal ganglion", "Ganglia of sympathetic trunk"}

GROUPS = ["cranial", "cervical_plexus", "brachial_plexus", "thoracic", "lumbar_plexus", "sacral_plexus", "spinal_nerves", "autonomic"]
# The first source group in an object's chain that decides its group.
GROUP_OF = {
    "Cranial nerves.g": "cranial",
    "Brachial plexus.g": "brachial_plexus",
    "Thoracic nerves.g": "thoracic",
    "Anterior rami of lumbar nerves.g": "lumbar_plexus",
    "Lumbar plexus.g": "lumbar_plexus",
    "Sacral plexus.g": "sacral_plexus",
    "Thoracolumbar part of autonomic division.g": "autonomic",
    "Ganglia.g": "spinal_nerves",
    "Roots of nerves.g": "spinal_nerves",
    "Spinal nerves.g": "spinal_nerves",
}
# Source groups that stand for a nerve the source doesn't draw, or draws beside them:
# the parent of the objects filed directly under them (a seed, as every parent here).
GROUP_PARENT = {
    "Mandibular nerve.g": "mandibular_nerve",
    "Branches of lateral cord of brachial plexus.g": "lateral_cord_of_brachial_plexus",
    "Branches of medial cord of brachial plexus.g": "medial_cord_of_brachial_plexus",
    "Branches of posterior cord of brachial plexus.g": "posterior_cord_of_brachial_plexus",
}

# Nerves the source doesn't draw (spec §0 D3, §4.1; QUESTIONS 201 for the spec's own list,
# 202 for the ones this mapping adds). Those in content/nerves/drawn.json have our own curve
# (`drawn: true`, mapped to `drawn:<id>`, which the build makes; QUESTIONS 204, the user's
# decision); the other seven stay no-mesh IDs, UNDRAWN saying why.
# name: (kind, group, from, why)
SPEC, ADDED = "spec", "added"
MISSING = {
    "Phrenic nerve": ("nerve", "cervical_plexus", SPEC, "the motor nerve of the diaphragm"),
    "Lesser occipital nerve": ("nerve", "cervical_plexus", SPEC, "a skin nerve of the cervical plexus"),
    "Great auricular nerve": ("nerve", "cervical_plexus", SPEC, "a skin nerve of the cervical plexus"),
    "Ansa cervicalis": ("nerve", "cervical_plexus", SPEC, "supplies three infrahyoid muscles"),
    "Greater occipital nerve": ("nerve", "spinal_nerves", SPEC, "the posterior ramus of the second cervical nerve"),
    "Superior laryngeal nerve": ("nerve", "cranial", SPEC, "a branch of the vagus nerve; its external branch supplies the cricothyroid"),
    "Recurrent laryngeal nerve": ("nerve", "cranial", SPEC, "a branch of the vagus nerve; supplies the other laryngeal muscles"),
    "Supraorbital nerve": ("nerve", "cranial", SPEC, "a branch of the ophthalmic nerve's frontal nerve"),
    "Nasociliary nerve": ("nerve", "cranial", SPEC, "a branch of the ophthalmic nerve"),
    "Lacrimal nerve": ("nerve", "cranial", SPEC, "a branch of the ophthalmic nerve"),
    "Infraorbital nerve": ("nerve", "cranial", SPEC, "the maxillary nerve's continuation"),
    "Subcostal nerve": ("nerve", "thoracic", SPEC, "the anterior ramus of the twelfth thoracic nerve; named by 6 muscles"),
    "Inferior gluteal nerve": ("nerve", "sacral_plexus", SPEC, "the motor nerve of the gluteus maximus"),
    "Inferior rectal nerve": ("nerve", "sacral_plexus", SPEC, "a branch of the pudendal nerve; named by 4 muscles"),
    "Perineal nerve": ("nerve", "sacral_plexus", SPEC, "a branch of the pudendal nerve"),
    "Greater splanchnic nerve": ("nerve", "autonomic", SPEC, "the spec's 'splanchnic', as the textbooks' three nerves"),
    "Lesser splanchnic nerve": ("nerve", "autonomic", SPEC, "the spec's 'splanchnic', as the textbooks' three nerves"),
    "Pelvic splanchnic nerves": ("nerve", "autonomic", SPEC, "the spec's 'splanchnic', as the textbooks' three nerves"),
    "Mandibular nerve": ("nerve", "cranial", ADDED, "the source has only a group, `Mandibular nerve.g`, holding its anterior and posterior divisions; named by 6 muscles"),
    "Trigeminal ganglion": ("ganglion", "cranial", ADDED, "named in the spec's kinds (§3); the source has the nerve's two roots only"),
    "Pharyngeal plexus": ("nerve", "cranial", ADDED, "named by 4 muscles of the pharynx and palate"),
    "Cervical plexus": ("nerve", "cervical_plexus", ADDED, "the source has an empty group of this name; the parent of the phrenic nerve and four others here"),
    "Lateral cord of brachial plexus": ("nerve", "brachial_plexus", ADDED, "the source has only a group for its branches; it draws the posterior cord"),
    "Medial cord of brachial plexus": ("nerve", "brachial_plexus", ADDED, "the source has only a group for its branches; it draws the posterior cord"),
    "Posterior rami of spinal nerves": ("nerve", "spinal_nerves", ADDED, "named by 22 deep back muscles, more than any other missing nerve"),
    "Suboccipital nerve": ("nerve", "spinal_nerves", ADDED, "the posterior ramus of the first cervical nerve; named by 4 muscles"),
    "Nerve to obturator internus": ("nerve", "sacral_plexus", ADDED, "named by 2 muscles"),
    "Nerve to levator ani": ("nerve", "sacral_plexus", ADDED, "named by 3 muscles"),
}

UNDRAWN = {
    **dict.fromkeys(["Supraorbital nerve", "Nasociliary nerve", "Lacrimal nerve"], "probably part of the source's ophthalmic nerve curve already"),
    "Infraorbital nerve": "probably part of the source's maxillary nerve curve already",
    **dict.fromkeys(["Cervical plexus", "Pharyngeal plexus", "Pelvic splanchnic nerves"], "a network, which one drawn course would misstate"),
}

NOTES = {
    "scope": "Every nerve curve and every mesh of the peripheral nervous system in collection 7. `neuraxis` objects (the brain, the cord, the meninges, the eye and the ear, the central canal and the two ciliary body curves among them) are M26's: counted in `policies.neuraxis`, not listed as excluded.",
    "kinds": "`ganglion` is the spinal and sympathetic ganglia. The trigeminal nerve's motor and sensory roots and the right cochlear nerve are meshes too, but they are nerves, not ganglia, so they are kind `nerve` (SPEC-nervous §3 put them with the ganglia because they are meshes; QUESTIONS 203).",
    "roots": "The spinal nerves' anterior and posterior roots and the cauda equina are nerve curves in the peripheral nervous system's group, so they are in the nerves layer (§4.1: every named nerve curve), not in the brain and cord's (§3 lists 'the cauda equina and roots' there; QUESTIONS 203).",
    "ids": "A cranial nerve's number stays in the display name (Vagus nerve (X)) and is left out of the ID (vagus_nerve_left).",
    "sides": "The `.l`/`.r` suffix; no name uses a `Left`/`Right` prefix or 'of left/right'. UNSUFFIXED_SIDE sides two objects by their centroid. The source's parent is never used for a side.",
    "groups": "`group` is the plexus or division from the source group: cranial, cervical_plexus, brachial_plexus, thoracic, lumbar_plexus, sacral_plexus, spinal_nerves (roots, ganglia, posterior rami) or autonomic.",
    "major": "A full entry rather than a brief one (spec §5.4): the twelve cranial nerves by rule, plus content/nerves/major.json, both sides alike. M25 adds any nerve whose confirmed links reach five structures.",
}

errors: list[str] = []


def fail(msg: str) -> None:
    errors.append(msg)


def snake(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")


def twin_of(id_: str) -> str:
    return id_[:-5] + "_right" if id_.endswith("_left") else id_[:-6] + "_left"


def main() -> int:
    audit = json.loads(AUDIT.read_text())
    objs = [o for o in audit["objects"] if o["place"] in EXPECT]
    by_name = {o["name"]: o for o in objs}
    for place, n in EXPECT.items():
        found = sum(1 for o in objs if o["place"] == place)
        if found != n:
            fail(f"{found} {place} objects in the audit, expected {n}")

    rows: list[dict] = []
    source_of: dict[str, str] = {}
    source_groups: dict[str, list[str]] = {}
    cranial: dict[str, list[str]] = {}
    side_read: dict[str, str] = {}
    for o in objs:
        name = o["name"]
        m = SUFFIX.search(name)
        base = name[: m.start()] if m else name
        if m:
            side = "left" if m.group(1) == "l" else "right"
        elif name in UNSUFFIXED_SIDE:
            side = UNSUFFIXED_SIDE[name][0]
        elif name in MIDLINE:
            side = "midline"
        else:
            fail(f"{name!r}: no side suffix, and not in UNSUFFIXED_SIDE or MIDLINE")
            continue
        x = o["centroid"][0]
        agrees = o["sideFromX"] == side or (o["sideFromX"] == "midline" and side != "midline" and (x > 0) == (side == "left"))
        if agrees == (name in SIDE_OK):
            fail(f"{name!r}: side {side} by name, {o['sideFromX']} by x" + (" (listed in SIDE_OK, but it agrees)" if agrees else ""))
        shown = RENAME[base][0] if base in RENAME else base
        if re.search(r"[^A-Za-z0-9 \-]", ROMAN.sub("", shown)):
            fail(f"{name!r}: a character the rules don't cover")
        group = MISFILED[name][0] if name in MISFILED else next((GROUP_OF[g] for g in o["groups"] if g in GROUP_OF), None)
        if group is None:
            fail(f"{name!r}: no source group decides its group ({o['groups']})")
        id_ = snake(ROMAN.sub("", shown)) + ("" if side == "midline" else f"_{side}")
        rows.append({"id": id_, "name": shown, "latin": None, "kind": "ganglion" if base in GANGLIA else "nerve",
                     "layer": LAYER, "side": side, "group": [group], "meshAvailable": True})
        if ROMAN.search(shown):
            cranial[id_] = [f"cranial nerve {ROMAN.search(shown).group(1)}"]
        if not m and side != "midline":
            side_read[id_] = "centroid"
        source_of[id_] = name
        source_groups[id_] = [g.removesuffix(".g") for g in o["groups"]]

    missing: dict[str, str] = {}
    drawn: dict[str, str] = {}
    curves_drawn = json.loads(DRAWN.read_text())["nerves"]
    for name, (kind, group, origin, why) in MISSING.items():
        for side in ("left", "right"):
            id_ = f"{snake(name)}_{side}"
            ours = id_ in curves_drawn
            if ours == (name in UNDRAWN):
                fail(f"{id_}: must be in drawn.json or in UNDRAWN, and not in both")
            rows.append({"id": id_, "name": name, "latin": None, "kind": kind, "layer": LAYER, "side": side, "group": [group],
                         "meshAvailable": ours, **({"drawn": True} if ours else {})})
            reason = f"not in the source: {why} (QUESTIONS {201 if origin == SPEC else 202})"
            if ours:
                drawn[id_] = reason
            else:
                missing[id_] = f"{reason}; not drawn: {UNDRAWN[name]} (QUESTIONS 204)"
            source_groups[id_] = []

    # --- checks
    if set(curves_drawn) - set(drawn):
        fail(f"drawn.json: not missing from the source: {sorted(set(curves_drawn) - set(drawn))}")
    for table in (UNSUFFIXED_SIDE, MIDLINE, SIDE_OK, MISFILED):
        for name in table:
            if name not in by_name:
                fail(f"{name!r} is named in a table but is not in the audit")
    bases = {SUFFIX.sub("", n) for n in by_name}
    for base in set(RENAME) | GANGLIA:
        if base not in bases:
            fail(f"{base!r} is named in a table but is not in the audit")
    ids = [r["id"] for r in rows]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    if dupes:
        fail(f"IDs repeat: {dupes}")
    taken: set[str] = set()
    for f in OTHER_IDS:
        taken |= {e["id"] for e in json.loads(f.read_text())}
    if set(ids) & taken:
        fail(f"IDs collide with another system's: {sorted(set(ids) & taken)}")
    by_id = {r["id"]: r for r in rows}
    for r in rows:
        if not re.fullmatch(r"[a-z0-9]+(_[a-z0-9]+)*", r["id"]):
            fail(f"{r['id']}: not snake_case")
        if r["side"] != "midline":
            t = by_id.get(twin_of(r["id"]))
            if t is None or any(t.get(k) != r.get(k) for k in ("name", "kind", "group", "meshAvailable", "drawn")):
                fail(f"{r['id']}: its twin is missing or differs")
    for g, p in GROUP_PARENT.items():
        if f"{p}_left" not in by_id:
            fail(f"GROUP_PARENT: {p} is not an ID")

    # --- parents: a seed for M25 (spec §4.1)
    id_of_source = {s: i for i, s in source_of.items()}
    parents: dict[str, dict] = {}
    for r in rows:
        if r["id"] not in source_of:
            continue
        p = by_name[source_of[r["id"]]]["parent"]
        entry: dict = {"sourceParent": p if p in by_name else None, "parent": id_of_source.get(p)}
        if p not in by_name:
            entry["sourceGroup"] = p.removesuffix(".g")
            if p in GROUP_PARENT:
                entry["parent"], entry["byGroup"] = f"{GROUP_PARENT[p]}_{r['side']}", True
        if entry["parent"] and by_id[entry["parent"]]["side"] not in ("midline", r["side"]):
            fail(f"{r['id']}: filed under the opposite side's {entry['parent']}")
        parents[r["id"]] = entry
    for id_, e in parents.items():
        if by_id[id_]["side"] == "left":
            other = parents[twin_of(id_)]["parent"]
            if (e["parent"] and twin_of(e["parent"])) != other and source_of[id_] != "Superior subscapular nerve.l":
                fail(f"{id_}: the two sides have different parents ({e['parent']}, {other})")

    # --- major
    major = dict(cranial)
    for id_, why in json.loads(MAJOR.read_text())["add"].items():
        if id_ not in by_id or by_id[id_]["side"] == "right":
            fail(f"major.json: {id_} isn't a left or midline ID")
            continue
        if id_ in cranial:
            fail(f"major.json: {id_} is major by rule already")
        for i in {id_, twin_of(id_)} if by_id[id_]["side"] == "left" else {id_}:
            major[i] = [why]
    for r in rows:
        if r["id"] in major:
            r["major"] = True

    if errors:
        print("generate_nerve_ids: " + "\n  ".join(["problems:", *errors]), file=sys.stderr)
        return 1

    side_rank = {"midline": 0, "left": 1, "right": 2}
    rows.sort(key=lambda r: (GROUPS.index(r["group"][0]), r["name"].lower(), side_rank[r["side"]]))
    IDS_OUT.write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n]\n")
    curves = [o for o in objs if o["type"] == "CURVE"]
    out = {
        "source": f"Z-Anatomy Startup.blend, commit 71919ee: {audit['source'].split(', ')[-1]}",
        "readme": "Generated by src/systems/nervous/mapping/generate_nerve_ids.py from assets/audit/nervous.json. map: ID -> source object (one each; nothing is joined), or `drawn:<id>` for a nerve this project drew (content/nerves/drawn.json). drawn: those, and why they had to be. missing: nerves neither the source nor we draw, as no-mesh IDs, with the reason. excluded: none (no nerve object is left out). policies: the defect tables and totals. major: why each major nerve gets a full entry (spec §5.4). sourceGroups: each ID's chain of source groups, innermost first. notes: the rules.",
        "map": {r["id"]: [source_of.get(r["id"], f"drawn:{r['id']}")] for r in rows if r["meshAvailable"]},
        "drawn": {r["id"]: drawn[r["id"]] for r in rows if r["id"] in drawn},
        "missing": {r["id"]: missing[r["id"]] for r in rows if r["id"] in missing},
        "missingNoId": [],
        "excluded": {},
        "policies": {
            "unsuffixedSide": {k: v[1] for k, v in UNSUFFIXED_SIDE.items()},
            "sideByNameNotX": SIDE_OK,
            "misfiled": {k: v[1] for k, v in MISFILED.items()},
            "renamed": {k: {"name": v[0], "why": v[1]} for k, v in RENAME.items()},
            "sideRead": side_read,
            "curves": {"count": len(curves), **{f"tris {s}": sum(o["rebuilt"][s]["tris"] for o in curves) for s in curves[0]["rebuilt"]}},
            "neuraxis": sum(1 for o in audit["objects"] if o["place"] == "neuraxis"),
        },
        "major": {r["id"]: major[r["id"]] for r in rows if r["id"] in major},
        "sourceGroups": {r["id"]: source_groups[r["id"]] for r in rows},
        "notes": NOTES,
    }
    MAP_OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    PARENTS_OUT.write_text(json.dumps({
        "readme": "Generated by src/systems/nervous/mapping/generate_nerve_ids.py. For each nerve and ganglion the source draws: its source parent object, and that parent as an ID; at the top of a source group, `sourceGroup` instead, with a parent only where the group stands for a nerve (`byGroup`: the mandibular nerve, the three cords). A seed for M25's `nerve_branch_of`, confirmed per item and never copied blindly (SPEC-nervous §4.1).",
        "parents": {r["id"]: parents[r["id"]] for r in rows if r["id"] in parents},
    }, indent=1, ensure_ascii=False) + "\n")
    print(f"generate_nerve_ids: {len(rows)} IDs ({sum(r['meshAvailable'] for r in rows)} with a mesh, {len(drawn)} of them drawn by us, {len(missing)} without; "
          f"{sum(r['kind'] == 'ganglion' for r in rows)} ganglia; {len(major)} major; "
          f"{sum(r['side'] != 'right' for r in rows)} left or midline)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
