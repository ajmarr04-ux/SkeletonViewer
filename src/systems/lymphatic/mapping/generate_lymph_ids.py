"""Generate content/lymph-ids.json and assets/mapping/lymph-to-id.json (M20, session DS).

Usage: python3 src/systems/lymphatic/mapping/generate_lymph_ids.py   (npm run lymph-ids)

Reads the lymphatic audit (assets/audit/lymph.json, from `npm run audit-lymph`;
no Blender here) and, for the collision check, every other system's ID file.
Writes:

  content/lymph-ids.json            one entry per lymphatic-system ID (SPEC-circulatory §3)
  assets/mapping/lymph-to-id.json   map, missing, missingNoId, excluded, sourceGroups, notes

Fails (non-zero exit) if any geometry object of collection 6 is unaccounted for
or used twice, an ID repeats or collides with another system's ID, a part's
parent is missing or doesn't list it, a named side disagrees with the geometry
without a reason in NO_SIDE_CHECK, a sided ID has no twin, or a name the rules
don't cover turns up.

Nothing here adds geometry or anatomy beyond names and grouping (CLAUDE.md
ground rules): every node group is one ID, as the source has it (spec §3);
sides come from the source's `.l`/`.r` suffixes only (a "left"/"right" inside a
name, "Right colic nodes", names the vessel the nodes follow, not a body side);
bracketed names are the source's inconstant nodes (`inconstant: true`, the
panel's badge); the group is the source's region group. Judgement calls are
QUESTIONS.md entries ("Lymphatic: mapping", 160 onwards).
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
AUDIT = ROOT / "assets/audit/lymph.json"
OTHER_IDS = [ROOT / "content/ids.json", ROOT / "content/soft-ids.json", ROOT / "content/organ-ids.json"]
IDS_OUT = ROOT / "content/lymph-ids.json"
MAP_OUT = ROOT / "assets/mapping/lymph-to-id.json"
LAYER = "lymph_nodes"

# The source's region groups under `Lymph nodes.g` -> the `group` key (the tree's branches), in body order.
REGION_GROUP = {
    "Lymph nodes of head.g": "head",
    "Lymph nodes of neck.g": "neck",
    "Thoracic lymph nodes.g": "thorax",
    "Lymph nodes of upper limb.g": "upper_limb",
    "Abdominal lymph nodes.g": "abdomen",
    "Pelvic lymph nodes.g": "pelvis",
    "Lymph nodes of lower limb.g": "lower_limb",
}
GROUP_ORDER = ["lymphoid_organs", *REGION_GROUP.values()]

# The lymphoid organs (spec §3): source object -> (ID, name, kind fields). The thymus is a
# no-mesh parent drawn as its two lobes (`parentOf`, nested selection, partType `lobe`).
ORGANS = {
    "Left lobe of thymus": {"id": "lobe_of_thymus_left", "name": "Lobe of thymus", "side": "left", "parent": "thymus", "partType": "lobe"},
    "Right lobe of thymus": {"id": "lobe_of_thymus_right", "name": "Lobe of thymus", "side": "right", "parent": "thymus", "partType": "lobe"},
    "Spleen": {"id": "spleen", "name": "Spleen", "side": "midline"},
    "Palatine tonsil.l": {"id": "palatine_tonsil_left", "name": "Palatine tonsil", "side": "left"},
    "Palatine tonsil.r": {"id": "palatine_tonsil_right", "name": "Palatine tonsil", "side": "right"},
}
NO_MESH_PARENTS = [{"id": "thymus", "name": "Thymus", "side": "midline", "parts": ["lobe_of_thymus_left", "lobe_of_thymus_right"]}]

EXCLUDED = {"Lymphoid organs.g": "lettering: the collection's title as a mesh (HANDOVER §6), not anatomy"}

# A named side the centroid doesn't confirm, with the reason it stands.
NO_SIDE_CHECK = {
    "Right lobe of thymus": "the two thymic lobes meet in front of the great vessels; the right lobe's centroid lies within 5 mm of the midline (audit §4), and the source names it right",
}

NOTES = {
    "sides": "Sides come from the source's .l/.r suffixes only. A name without one is `midline`, as the organs' unsided names are (the liver, the stomach), even where the group lies to one side (the splenic, sigmoid or precaecal nodes; REPORT-lymph.md §4). A 'left' or 'right' inside a name (Left colic, Right gastric, Right gastro-omental nodes) names the vessel the nodes follow, not a body side.",
    "inconstant": "Bracketed source names (19: REPORT-lymph.md §1) are inconstant nodes, present in some bodies only. They keep their ID, lose the brackets in `name`, and carry `inconstant: true` for the panel's badge (spec §3, §12).",
    "nested": "Two sub-groups are filed under a group's own mesh in the source: the supratrochlear nodes under the cubital nodes, the anterior inferior jugular nodes under the inferior deep lateral cervical nodes. Their blobs are separate (8-50 mm from the parent's surface, boxes apart: REPORT-lymph.md §5), so each is its own ID with no part relation (QUESTIONS 160).",
    "modifiers": "Five nodes are built by geometry nodes from empty meshes (the four bracketed lacunar nodes and the median sacral nodes); the audit and the build read the evaluated mesh, so they are drawn like the rest.",
    "groups": "`group` is the source's region group (head, neck, thorax, upper limb, abdomen, pelvis, lower limb) for a node; `lymphoid_organs` for the spleen, the thymus and its lobes and the palatine tonsils. `sourceGroups` keeps each ID's full chain of source groups (axillary, inguinal, mesenteric...) for the tree.",
}

errors: list[str] = []


def fail(msg: str) -> None:
    errors.append(msg)


def snake(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")


def strip_suffix(name: str) -> tuple[str, str | None]:
    if name.endswith(".l"):
        return name[:-2], "left"
    if name.endswith(".r"):
        return name[:-2], "right"
    return name, None


GROUP_NAME = re.compile(r"\.(g|[lr])$")


def node_row(o: dict) -> tuple[dict, list[str]]:
    base, side = strip_suffix(o["name"])
    inconstant = base.startswith("(") and base.endswith(")")
    if inconstant:
        base = base[1:-1]
    if "(" in base or ")" in base:
        fail(f"{o['name']!r}: a bracket inside the name the rules don't cover")
    id_ = snake(base) + (f"_{side}" if side else "")
    group = REGION_GROUP.get(o["regionGroup"] or "")
    if group is None:
        fail(f"{o['name']!r}: not under a known region group ({o['regionGroup']})")
    row = {"id": id_, "name": base, "latin": None, "kind": "lymph_node", "layer": LAYER, "side": side or "midline",
           "group": [group], "meshAvailable": True}
    if inconstant:
        row["inconstant"] = True
    chain = [GROUP_NAME.sub("", g) for g in reversed(o["groups"]) if g not in ("Lymphoid organs.g", "Secondary lymphoid organs.g", "Lymph nodes.g")]
    return row, chain


def main() -> int:
    audit = json.loads(AUDIT.read_text())
    objs = audit["objects"]
    rows: list[dict] = []
    mapping: dict[str, list[str]] = {}
    source_groups: dict[str, list[str]] = {}
    excluded: dict[str, str] = {}
    used: set[str] = set()

    for o in objs:
        name = o["name"]
        if name in used:
            fail(f"{name!r} used twice")
        used.add(name)
        if o["place"] == "lettering":
            if name not in EXCLUDED:
                fail(f"{name!r}: lettering without a reason in EXCLUDED")
            else:
                excluded[name] = EXCLUDED[name]
            continue
        if o["place"] == "lymphoid organ":
            spec = ORGANS.get(name)
            if spec is None:
                fail(f"{name!r}: a lymphoid organ missing from ORGANS")
                continue
            row = {"id": spec["id"], "name": spec["name"], "latin": None, "kind": "lymphoid_organ", "layer": LAYER,
                   "side": spec["side"], "group": ["lymphoid_organs"], "meshAvailable": True}
            if "parent" in spec:
                row["parent"], row["partType"] = spec["parent"], spec["partType"]
            chain = []
        elif o["place"] == "lymph node":
            row, chain = node_row(o)
        else:
            fail(f"{name!r}: unknown place {o['place']!r}")
            continue
        # A named side the geometry must confirm.
        if row["side"] != "midline" and o["sideFromX"] != row["side"] and name not in NO_SIDE_CHECK:
            fail(f"{name!r}: side {row['side']} by name, {o['sideFromX']} by x, and no reason in NO_SIDE_CHECK")
        rows.append(row)
        mapping[row["id"]] = [name]
        source_groups[row["id"]] = chain
    for name in set(ORGANS) | set(EXCLUDED) | set(NO_SIDE_CHECK):
        if name not in used:
            fail(f"{name!r} is named in the tables but is not geometry in the audit")

    for p in NO_MESH_PARENTS:
        rows.append({"id": p["id"], "name": p["name"], "latin": None, "kind": "lymphoid_organ", "layer": LAYER, "side": p["side"],
                     "group": ["lymphoid_organs"], "parts": p["parts"], "meshAvailable": False})
        source_groups[p["id"]] = []

    # --- checks
    ids = [r["id"] for r in rows]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    if dupes:
        fail(f"IDs repeat: {dupes}")
    taken = set()
    for f in OTHER_IDS:
        data = json.loads(f.read_text())
        taken |= {e["id"] for e in (data if isinstance(data, list) else data["ids"])}
    clash = sorted(set(ids) & taken)
    if clash:
        fail(f"IDs collide with another system's: {clash}")
    by_id = {r["id"]: r for r in rows}
    for r in rows:
        if not re.fullmatch(r"[a-z0-9]+(_[a-z0-9]+)*", r["id"]):
            fail(f"{r['id']}: not snake_case")
        if r["side"] in ("left", "right"):
            if not r["id"].endswith("_" + r["side"]):
                fail(f"{r['id']}: a sided ID must end in _{r['side']}")
            twin = r["id"][: -len(r["side"])] + ("right" if r["side"] == "left" else "left")
            if twin not in by_id:
                fail(f"{r['id']}: no twin {twin}")
        if "parent" in r and r["id"] not in by_id.get(r["parent"], {}).get("parts", []):
            fail(f"{r['id']}: parent {r['parent']} missing or doesn't list it")
        for part in r.get("parts", []):
            if by_id.get(part, {}).get("parent") != r["id"]:
                fail(f"{r['id']}: part {part} missing or names another parent")
        if not r["meshAvailable"] and not r.get("parts"):
            fail(f"{r['id']}: no mesh, not a parent")
    if errors:
        print("generate_lymph_ids: " + "\n  ".join(["problems:", *errors]), file=sys.stderr)
        return 1

    # Order: group (body order), then kind (organ before part), then name, left before right.
    side_rank = {"midline": 0, "left": 1, "right": 2}
    rows.sort(key=lambda r: (GROUP_ORDER.index(r["group"][0]), 0 if r.get("parts") else 1 if r["kind"] == "lymphoid_organ" else 2,
                             r["name"].lower(), side_rank[r["side"]]))
    IDS_OUT.write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n]\n")
    out = {
        "source": f"Z-Anatomy Startup.blend, commit 71919ee: {audit['source'].split(', ')[-1]}",
        "readme": "Generated by src/systems/lymphatic/mapping/generate_lymph_ids.py from assets/audit/lymph.json. map: ID -> source objects (one each; nothing is joined). missing, missingNoId: none (the source lacks no structure the spec names; the no-mesh thymus is drawn as its lobes). excluded: source geometry not mapped, with the reason. sourceGroups: each ID's chain of source groups below `Lymph nodes.g`, outermost first. notes: the rules.",
        "map": {r["id"]: mapping[r["id"]] for r in rows if r["id"] in mapping},
        "missing": [],
        "missingNoId": [],
        "excluded": excluded,
        "sourceGroups": {r["id"]: source_groups[r["id"]] for r in rows},
        "notes": {**NOTES, "sideChecks": NO_SIDE_CHECK},
    }
    MAP_OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    nodes = sum(1 for r in rows if r["kind"] == "lymph_node")
    print(f"generate_lymph_ids: {len(rows)} IDs ({nodes} lymph nodes, {len(rows) - nodes} lymphoid organs; "
          f"{sum(1 for r in rows if r['meshAvailable'])} with a mesh, {sum(1 for r in rows if r.get('inconstant'))} inconstant), "
          f"{len(excluded)} excluded -> {IDS_OUT.relative_to(ROOT)}, {MAP_OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
