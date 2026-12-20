"""Generate the cardiovascular system's ID list and mapping (M21, session DX).

Usage: python3 src/systems/cardiovascular/mapping/generate_vessel_ids.py   (npm run vessel-ids)

Reads the collection-5 audit (assets/audit/vessels.json, from `npm run audit-vessels`;
no Blender here), the keep-list and the major-vessel additions, and, for the
collision check and the organ words, every other system's ID file. Writes:

  content/vessel-ids.json            one entry per cardiovascular ID (SPEC-circulatory §3): the
                                     heart and its parts, the arteries, the veins
  assets/mapping/vessel-to-id.json   map, missing, missingNoId, excluded, fine, policies, major,
                                     sourceGroups, notes
  assets/mapping/vessel-parents.json each kept vessel's source parent, as an ID, and both sides'
                                     (spec §4.2: a seed for `branch_of`, never copied blindly)

Fails (non-zero exit) if a geometry object of collection 5 is unaccounted for or
used twice, an ID repeats or collides with another system's, a named side
disagrees with the geometry, a sided ID has no twin and isn't in UNPAIRED or
MISSING, a part's parent is missing or doesn't list it, a table names an object
the audit doesn't have, or a name the rules don't cover turns up (an unknown
place or class, a bracket or another odd character).

Nothing here adds geometry or anatomy beyond names and grouping (CLAUDE.md ground
rules). The rules (spec §4.2, HANDOVER §6):

- **Class** by the spike's name rules (vein, then artery, else other); the only
  "other" curves are the garbled names, which are excluded.
- **Layer** by class: arteries, veins; the heart's meshes (under `Heart.g`) form the heart layer.
- **Side**, three ways: the `.l`/`.r` suffix; a `Left …`/`Right …` prefix, unless the word is
  part of the vessel's own name (PREFIX_IS_NAME: the left and right colic, coronary, gastric and
  gastro-omental vessels, which are distinct vessels, not twins); "of left/right lung|kidney",
  written "of lung|kidney" in the name. A suffix wins over a prefix. The centroid must agree
  (or lie within 5 mm of the midline on the named side). A curve with no suffix that lies
  clearly off the midline is sided by its centroid when UNSUFFIXED_SIDE names it (QUESTIONS 190).
- **Rule B**: every curve with a real name (rule A: minus the garbled and male-genital ones),
  minus the fine sets matched as whole words (FINE). `content/vessels/keep.json` adds back.
- **Defects** (DEFECTS, each with a QUESTIONS number): garbled names excluded; children filed
  under the opposite side (sides by name and x, never by parent); one canonical spelling for
  the M2/M3 segments; vessels with one side only (the other side `missing`).
- **Major** (spec §6.2): arises from or opens into the heart (HEART_VESSELS), five or more
  vessel branches parented to it in the source, a name that names an organ it supplies or
  drains (ORGAN_WORDS, each checked against an ID in the organ or lymph files), plus
  `content/vessels/major.json`.
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
AUDIT = ROOT / "assets/audit/vessels.json"
KEEP = ROOT / "content/vessels/keep.json"
MAJOR = ROOT / "content/vessels/major.json"
OTHER_IDS = [ROOT / "content/ids.json", ROOT / "content/soft-ids.json", ROOT / "content/organ-ids.json", ROOT / "content/lymph-ids.json"]
IDS_OUT = ROOT / "content/vessel-ids.json"
MAP_OUT = ROOT / "assets/mapping/vessel-to-id.json"
PARENTS_OUT = ROOT / "assets/mapping/vessel-parents.json"
EXPECT_GEOMETRY = 676

LAYER_OF = {"artery": "arteries", "vein": "veins"}

# --- the heart (spec §3, §4.3): one no-mesh parent drawn as its parts.
HEART = {"id": "heart", "name": "Heart"}
HEART_PARTS = {
    "Right atrium": ("chamber", None),
    "Right ventricle": ("chamber", None),
    "Left atrium": ("chamber", None),
    "Left ventricle": ("chamber", None),
    "Anterior papillary muscle of right ventricle": ("papillary_muscle", None),
    "Inferior papillary muscle of right ventricle": ("papillary_muscle", None),
    "Septal papillary muscle of right ventricle": ("papillary_muscle", None),
    "Inferior papillary muscle of left ventricle": ("papillary_muscle", None),
    "Septal leaflet of right atrioventricular valve": ("leaflet", "tricuspid"),
    "Inferior leaflet of right atrioventricular valve": ("leaflet", "tricuspid"),
    # Filed under `Right atrioventricular valve.g` in the source; the name and the geometry
    # (centroid left of the septum) are the mitral valve's (QUESTIONS 174).
    "Posterior leaflet of left atrioventricular valve": ("leaflet", "mitral"),
    "Right coronary leaflet": ("leaflet", "aortic"),
    "Left coronary leaflet": ("leaflet", "aortic"),
    "Non-coronary leaflet": ("leaflet", "aortic"),
    "Anterior semilunar leaflet of pulmonary valve": ("leaflet", "pulmonary"),
    "Right semilunar leaflet of pulmonary valve": ("leaflet", "pulmonary"),
    "Left semilunar leaflet of pulmonary valve": ("leaflet", "pulmonary"),
}
# Parts the source lacks: no-mesh IDs, named in the source's own pattern (QUESTIONS 174).
HEART_MISSING = {
    "Anterior leaflet of left atrioventricular valve": ("leaflet", "mitral", "the source has the mitral valve's posterior leaflet only"),
    "Anterior leaflet of right atrioventricular valve": ("leaflet", "tricuspid", "the source has the tricuspid valve's septal and inferior leaflets only"),
    "Anterior papillary muscle of left ventricle": ("papillary_muscle", None, "the source has the left ventricle's inferior papillary muscle only"),
}
PART_ORDER = ["chamber", "papillary_muscle", "leaflet"]
VALVE_ORDER = [None, "tricuspid", "pulmonary", "mitral", "aortic"]

# --- names
GARBLED = {
    "????????": "a curve under the coronary sinus whose name is lost; nothing in its course names it for sure",
    "?x.l": "a curve under the artery of the pterygoid canal whose name is lost",
    "?x.r": "a curve under the artery of the pterygoid canal whose name is lost",
    "Inferior vein of left ventricle (//Posterior '')": "a second, different curve beside `Inferior vein of left ventricle` with a garbled name (TA's synonym 'posterior vein'?): which of the two is the vein is not certain",
}
MALE_GENITAL = re.compile(r"\b(penis|testicular)\b", re.I)
# Rule B's fine sets (HANDOVER §6), as whole words: `lumbar` catches the lumbar arteries and
# veins, the ascending lumbar veins and the iliolumbar artery's lumbar branch, but not the
# iliolumbar vessels themselves; `phrenic` not the musculophrenic; `marginal` not the
# callosomarginal (QUESTIONS 175).
FINE = re.compile(r"\b(intercostal|intrarenal|lumbar|subcostal|phrenic|septal|marginal)\b", re.I)

# A `Left …`/`Right …` prefix that is part of the vessel's own name: these are different
# vessels, not left and right twins (QUESTIONS 177).
PREFIX_IS_NAME = re.compile(r"^(Left|Right) (colic|coronary|gastric|gastro-omental|inferolateral branch of right coronary)\b")
SUFFIX = re.compile(r"\.([lr])$")
PREFIX = re.compile(r"^(Left|Right) ")
OF_SIDE = re.compile(r"\bof (left|right) (lung|kidney)\b")

# One canonical spelling for the middle cerebral artery's segments (QUESTIONS 171).
SPELLING = {
    "Insular branches of middle cerebral artery (M2)": "Insular branches of middle cerebral artery (M2 segment)",
    "Insular branches of middle cerebral artery (M2-segment)": "Insular branches of middle cerebral artery (M2 segment)",
    "Middle cerebral artery (M1-segment)": "Middle cerebral artery (M1 segment)",
    "Middle cerebral artery (M3 segment)": "Middle cerebral artery (M3 segment)",
    "Middle cerebral artery (M3-segment)": "Middle cerebral artery (M3 segment)",
    "Posterior lateral nasal branches of sphenopalatine artery.": "Posterior lateral nasal branches of sphenopalatine artery",
}
# Qualifiers in brackets kept in the name.
BRACKET_OK = re.compile(r" \((M[123] segment|abdominal part|thoracic part)\)$")

# Sided vessels with no twin, because the anatomy isn't symmetric (QUESTIONS 176).
UNPAIRED = {
    "middle_lobar_artery_of_lung_right": "the left lung has no middle lobe",
    "lateral_segmental_artery_of_lung_right": "a middle-lobe artery (the left lung's lingula has the lingular arteries)",
    "medial_segmental_artery_of_lung_right": "a middle-lobe artery",
    "lateral_vein_of_lung_right": "a middle-lobe vein",
    "medial_vein_of_lung_right": "a middle-lobe vein",
    "apical_vein_of_lung_right": "the left upper lobe's apical and posterior veins join as the apicoposterior vein",
    "posterior_vein_of_lung_right": "the left upper lobe's apical and posterior veins join as the apicoposterior vein",
    "apicoposterior_vein_of_lung_left": "the right upper lobe has separate apical and posterior veins",
    "superior_lingular_artery_of_lung_left": "the lingula is the left lung's",
    "inferior_lingular_artery_of_lung_left": "the lingula is the left lung's",
    "lingular_vein_of_lung_left": "the lingula is the left lung's",
    "superior_lingular_vein_of_lung_left": "the lingula is the left lung's",
    "inferior_lingular_vein_of_lung_left": "the lingula is the left lung's",
}
# Sided vessels the source draws on one side only: the other side is a no-mesh ID (spec §4.2).
MISSING = {
    "superior_lobar_artery_of_lung_left": ("Superior lobar artery of lung", "artery", "left",
        "the source has only a group, `Superior lobar artery of left lung.g`, holding the left upper lobe's segmental arteries, and no curve for the artery itself (QUESTIONS 173)"),
    "inferior_lobar_artery_of_lung_left": ("Inferior lobar artery of lung", "artery", "left",
        "the source has only a group, `Inferior lobar artery of left lung.g`, holding the left lower lobe's segmental arteries (QUESTIONS 173)"),
}

# Curves with no suffix that lie clearly off the midline: the side from the centroid
# (QUESTIONS 190, the user's answer (a): the source's right twin has no `.r`).
UNSUFFIXED_SIDE = {
    "Descending branch of lateral circumflex femoral artery": ("right", "no `.r` in the source; its centroid mirrors the `.l` curve's (x -116 mm) and its centreline lies 92 % in the right thigh (QUESTIONS 190)"),
}

# Children the source files under the opposite side's vessel (QUESTIONS 170): sides come
# from the name and x, never from the parent; vessel-parents.json marks them `crossed`.
CROSSED = {
    "Anterior cerebral artery.l": "filed under `Internal carotid artery.r`",
    "Obturator artery.l": "filed under `Anterior division of internal iliac artery.r`",
    "Cavernous sinus.l": "a mesh filed under `Inferior petrosal sinus.r` (with the right sinus and the basilar plexus)",
}

# --- major vessels (spec §6.2)
HEART_VESSELS = {
    "Ascending aorta": "arises from the left ventricle",
    "Pulmonary trunk": "arises from the right ventricle",
    "Superior vena cava": "opens into the right atrium",
    "Inferior vena cava (thoracic part)": "opens into the right atrium",
    "Coronary sinus": "opens into the right atrium",
    "Left superior pulmonary vein": "opens into the left atrium",
    "Left inferior pulmonary vein": "opens into the left atrium",
    "Right superior pulmonary vein": "opens into the left atrium",
    "Right inferior pulmonary vein": "opens into the left atrium",
    "Right coronary artery": "arises from the aortic sinus, at the root of the aorta",
    "Left coronary artery": "arises from the aortic sinus, at the root of the aorta",
}
MAJOR_BRANCHES = 5
# Words that name an organ: (pattern, an ID that must exist, the organ in words). The eye's
# vessels (ophthalmic, retinal, lacrimal) name no organ of the app's (QUESTIONS 179).
ORGAN_WORDS = [
    (r"\b(renal|intrarenal)\b|\bof kidney\b", "kidney_left", "the kidney"),
    (r"\bhepatic\b", "liver", "the liver"),
    (r"\bsplenic\b", "spleen", "the spleen"),
    (r"\bgastr(ic|o-omental|oduodenal)\b", "stomach", "the stomach"),
    (r"\bpancreatic(oduodenal)?\b|\bpancreaticoduodenal\b", "pancreas", "the pancreas"),
    (r"\b(gastro|pancreatico)?duodenal\b", "duodenum", "the duodenum"),
    (r"\b(ileal|ileocolic)\b", "ileum", "the ileum"),
    (r"\b(colic|ileocolic)\b", "colon", "the colon"),
    (r"\bappendicular\b", "vermiform_appendix", "the appendix"),
    (r"^sigmoid (arteries|veins)\b", "sigmoid_colon", "the sigmoid colon"),
    (r"\banorectal\b", "rectum", "the rectum"),
    (r"\bsuprarenal\b", "suprarenal_gland_left", "the suprarenal gland"),
    (r"\bthyroid\b", "thyroid_gland", "the thyroid gland"),
    (r"\bpulmonary\b|\bof lung\b|\blingular\b", "lung_left", "the lung"),
    (r"\bpharyngeal\b", "pharynx", "the pharynx"),
    (r"\blingual\b", "tongue", "the tongue"),
    (r"\b(coronary|cardiac)\b", "heart", "the heart"),
]

NOTES = {
    "classes": "Class by the spike's name rules (scripts/blender/rebuild_curves.py CLASS_RULES): `vein|vena|venous|sinus` is a vein, then `arter|aort|trunk|arch|anastomosis|branch` an artery, else other. The 3 'other' curves are garbled names (excluded); the heart's meshes are placed by their source group (`Heart.g`), not by name. Pulmonary arteries are arteries and pulmonary veins veins: the layer is the vessel type, not the blood's oxygen (spec §3).",
    "sides": "Three ways (spec §4.2): the `.l`/`.r` suffix; a `Left`/`Right` prefix, dropped from the name, unless it is part of the vessel's own name (`prefixIsName`); 'of left/right lung|kidney', written 'of lung|kidney'. A suffix wins over a prefix; UNSUFFIXED_SIDE sides a curve with no suffix by its centroid (QUESTIONS 190). A named side must agree with the centroid, or the centroid lie within 5 mm of the midline on that side. Every other ID is `midline`, including the heart's parts (the left atrium is a part of one midline heart). The source's parent is never used for a side (`crossed` in vessel-parents.json).",
    "ruleB": "Rule A (every curve with a real name: minus the 4 garbled and the 10 male-genital ones, as the organs did) minus the fine sets matched as whole words (`fine`: kept as a list for a later 'fine vessels' option). `content/vessels/keep.json` adds a curve back, with a reason; it adds none by default (spec §4.2). HANDOVER §6 counted 41 fine curves and 114,320 triangles; no reading of its words reproduces both, and whole words give 37 and 104,716 (QUESTIONS 175).",
    "brackets": "Three bracketed source names, `(Deep branch of transverse cervical artery)`, `(Superficial branch of transverse cervical artery)` and `(Ulnar recurrent artery)`, lose the brackets. The lymph nodes' brackets mean inconstant; whether these do is not certain, so no badge (QUESTIONS 178). Bracketed qualifiers (M1-M3 segment, abdominal or thoracic part) stay in the name.",
    "major": "Major (spec §6.2: a full entry rather than a brief one): every vessel that arises from or opens into the heart; every vessel the source parents five or more vessel objects to (on either side); every vessel whose name names an organ it supplies or drains; plus content/vessels/major.json. `major` lists the reasons per ID.",
    "groups": "`group` is the vessel's circuit from its source group: arteries pulmonary, coronary or systemic; veins pulmonary, cardiac, portal (the hepatic portal vein's tributaries group) or systemic; the heart and its parts `heart`. sourceGroups keeps each ID's chain of source groups, outermost last.",
}

errors: list[str] = []


def fail(msg: str) -> None:
    errors.append(msg)


def snake(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")


def load_list(path: pathlib.Path, key: str) -> dict[str, str]:
    data = json.loads(path.read_text())
    out = data.get(key, {})
    for k, reason in out.items():
        if not isinstance(reason, str) or len(reason) < 10:
            fail(f"{path.relative_to(ROOT)}: {k!r} needs a reason")
    return out


def name_and_side(name: str) -> tuple[str, str, str | None]:
    """The display name, the side and how the side was read (suffix, prefix, of)."""
    base, side, how = name, "midline", None
    m = SUFFIX.search(base)
    if m:
        base, side, how = base[: m.start()], "left" if m.group(1) == "l" else "right", "suffix"
    elif base in UNSUFFIXED_SIDE:
        side, how = UNSUFFIXED_SIDE[base][0], "centroid"
    base = SPELLING.get(base, base)
    if base.startswith("(") and base.endswith(")"):
        base = base[1:-1]
    if PREFIX.match(base) and not PREFIX_IS_NAME.match(base):
        word = PREFIX.match(base).group(1).lower()
        if how is None:
            side, how = word, "prefix"
        base = base[len(word) + 1:]
        base = base[0].upper() + base[1:]
    m = OF_SIDE.search(base)
    if m:
        if how is None:
            side, how = m.group(1), "of"
        base = base[: m.start()] + f"of {m.group(2)}" + base[m.end():]
    if re.search(r"[()]", base) and not BRACKET_OK.search(base):
        fail(f"{name!r}: a bracket the rules don't cover")
    if re.search(r"[^A-Za-z0-9 ()\-]", base):
        fail(f"{name!r}: a character the rules don't cover")
    return base, side, how


def vessel_group(o: dict, cls: str) -> str:
    g = set(o["groups"])
    if cls == "artery":
        return "pulmonary" if "Pulmonary arteries.g" in g else "coronary" if "Arteries of heart.g" in g else "systemic"
    if "Pulmonary veins.g" in g:
        return "pulmonary"
    if "Cardiac veins.g" in g:
        return "cardiac"
    return "portal" if "Hepatic portal vein.g" in g else "systemic"


def main() -> int:
    audit = json.loads(AUDIT.read_text())
    objs = audit["objects"]
    by_name = {o["name"]: o for o in objs}
    keep = load_list(KEEP, "keep")
    major_add = load_list(MAJOR, "add")
    if len(objs) != EXPECT_GEOMETRY:
        fail(f"{len(objs)} geometry objects in the audit, expected {EXPECT_GEOMETRY}")

    rows: list[dict] = []
    mapping: dict[str, list[str]] = {}
    source_of: dict[str, str] = {}
    source_groups: dict[str, list[str]] = {}
    excluded: dict[str, str] = {}
    fine: dict[str, int] = {}
    prefix_is_name: list[str] = []
    side_how: dict[str, str] = {}
    used: set[str] = set()

    for o in objs:
        name = o["name"]
        if name in used:
            fail(f"{name!r} used twice")
        used.add(name)
        if o["place"] == "heart":
            spec = HEART_PARTS.get(name)
            if spec is None:
                fail(f"{name!r}: a heart mesh missing from HEART_PARTS")
                continue
            part_type, valve = spec
            row = {"id": snake(name), "name": name, "latin": None, "kind": "heart_part", "layer": "heart", "side": "midline",
                   "group": ["heart"], "parent": HEART["id"], "partType": part_type, "meshAvailable": True}
            if valve:
                row["valve"] = valve
        elif o["place"] == "vessel":
            if name in GARBLED:
                excluded[name] = "garbled name: " + GARBLED[name] + " (QUESTIONS 169)"
                continue
            if MALE_GENITAL.search(name):
                excluded[name] = "male-genital vessel: left out, as the organs left out the male genital organs (spec §3)"
                continue
            if o["type"] == "CURVE" and FINE.search(name) and name not in keep:
                excluded[name] = "rule B: a fine set (intercostal, intrarenal, lumbar, subcostal, phrenic, septal, marginal); content/vessels/keep.json can add it back (spec §4.2)"
                fine[name] = o["rebuilt"]["8/10"]["tris"]
                continue
            cls = o["class"]
            if cls not in LAYER_OF:
                fail(f"{name!r}: class {cls!r} with no layer")
                continue
            base, side, how = name_and_side(name)
            if PREFIX_IS_NAME.match(SUFFIX.sub("", name)):
                prefix_is_name.append(name)
            row = {"id": snake(base) + (f"_{side}" if side != "midline" else ""), "name": base, "latin": None, "kind": cls,
                   "layer": LAYER_OF[cls], "side": side, "group": [vessel_group(o, cls)], "meshAvailable": True}
            if how:
                side_how[row["id"]] = how
            if side != "midline":
                x = o["centroid"][0]
                ok = o["sideFromX"] == side or (o["sideFromX"] == "midline" and (x > 0) == (side == "left"))
                if not ok:
                    fail(f"{name!r}: side {side} by name, {o['sideFromX']} by x")
        else:
            fail(f"{name!r}: unknown place {o['place']!r}")
            continue
        rows.append(row)
        mapping[row["id"]] = [name]
        source_of[row["id"]] = name
        source_groups[row["id"]] = [g.removesuffix(".g") for g in o["groups"]]

    for name in set(HEART_PARTS) | set(GARBLED) | set(keep) | set(CROSSED) | set(HEART_VESSELS):
        if name not in by_name:
            fail(f"{name!r} is named in the tables but is not geometry in the audit")
    for name in keep:
        if not FINE.search(name):
            fail(f"keep.json: {name!r} isn't excluded by rule B")

    # No-mesh IDs: the heart, its missing parts, the vessels with one side drawn.
    heart_parts = [r for r in rows if r["kind"] == "heart_part"]
    for name, (part_type, valve, _) in HEART_MISSING.items():
        row = {"id": snake(name), "name": name, "latin": None, "kind": "heart_part", "layer": "heart", "side": "midline",
               "group": ["heart"], "parent": HEART["id"], "partType": part_type, "meshAvailable": False}
        if valve:
            row["valve"] = valve
        rows.append(row)
        heart_parts.append(row)
        source_groups[row["id"]] = []
    heart_parts.sort(key=lambda r: (PART_ORDER.index(r["partType"]), VALVE_ORDER.index(r.get("valve")), r["name"].lower()))
    rows.append({"id": HEART["id"], "name": HEART["name"], "latin": None, "kind": "heart", "layer": "heart", "side": "midline",
                 "group": ["heart"], "parts": [r["id"] for r in heart_parts], "meshAvailable": False})
    source_groups[HEART["id"]] = []
    for id_, (name, cls, side, _) in MISSING.items():
        rows.append({"id": id_, "name": name, "latin": None, "kind": cls, "layer": LAYER_OF[cls], "side": side,
                     "group": [rows_group(rows, id_)], "meshAvailable": False})
        source_groups[id_] = []

    # --- checks
    ids = [r["id"] for r in rows]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    if dupes:
        fail(f"IDs repeat: {dupes}")
    taken: set[str] = set()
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
            if twin in by_id:
                if by_id[twin]["name"] != r["name"] or by_id[twin]["kind"] != r["kind"]:
                    fail(f"{r['id']}: its twin {twin} has another name or kind")
                if r["id"] in UNPAIRED:
                    fail(f"{r['id']}: in UNPAIRED but has a twin")
            elif r["id"] not in UNPAIRED:
                fail(f"{r['id']}: no twin {twin} (UNPAIRED or MISSING?)")
        if "parent" in r and r["id"] not in by_id.get(r["parent"], {}).get("parts", []):
            fail(f"{r['id']}: parent {r['parent']} missing or doesn't list it")
        for part in r.get("parts", []):
            if by_id.get(part, {}).get("parent") != r["id"]:
                fail(f"{r['id']}: part {part} missing or names another parent")
    for id_ in UNPAIRED:
        if id_ not in by_id:
            fail(f"UNPAIRED names {id_}, which isn't an ID")

    # --- parents (spec §4.2): the source parent as an ID, and both sides'
    id_of_source = {s: i for i, s in source_of.items()}
    children: dict[str, int] = {}
    for o in objs:
        if o["place"] == "vessel" and o["parent"] in by_name:
            children[o["parent"]] = children.get(o["parent"], 0) + 1
    parents: dict[str, dict] = {}
    crossed_found = []
    for r in rows:
        if r["kind"] not in LAYER_OF or r["id"] not in source_of:
            continue
        o = by_name[source_of[r["id"]]]
        p = o["parent"]
        entry: dict = {"sourceParent": p if p in by_name else None, "parent": id_of_source.get(p)}
        if p in by_name and p not in id_of_source:
            entry["parentExcluded"] = excluded.get(p, "not mapped")
        if p not in by_name:
            entry["sourceGroup"] = p.removesuffix(".g")
        pid = entry["parent"]
        if pid and r["side"] != "midline" and by_id[pid]["side"] not in ("midline", r["side"]):
            entry["crossed"] = True
            crossed_found.append(o["name"])
        parents[r["id"]] = entry
    for r in rows:
        if r["id"] in parents and r["side"] != "midline":
            twin = r["id"][: -len(r["side"])] + ("right" if r["side"] == "left" else "left")
            sides = {r["side"]: parents[r["id"]]["parent"]}
            if twin in parents:
                sides[by_id[twin]["side"]] = parents[twin]["parent"]
            parents[r["id"]]["sides"] = {k: sides.get(k) for k in ("left", "right") if k in sides}
    if sorted(crossed_found) != sorted(CROSSED):
        fail(f"children under the opposite side: found {sorted(crossed_found)}, CROSSED lists {sorted(CROSSED)}")

    # --- major
    major: dict[str, list[str]] = {}
    organ_ids = taken | set(ids)
    for pattern, organ, _ in ORGAN_WORDS:
        if organ not in organ_ids:
            fail(f"ORGAN_WORDS: {organ} is not an ID")
    for r in rows:
        if r["kind"] not in LAYER_OF:
            continue
        why = []
        src = source_of.get(r["id"])
        if src in HEART_VESSELS:
            why.append(HEART_VESSELS[src])
        if src and children.get(src, 0) >= MAJOR_BRANCHES:
            why.append(f"{children[src]} vessel branches in the source")
        words = [w for p, _, w in ORGAN_WORDS if re.search(p, r["name"], re.I)]
        if words:
            why.append("names " + " and ".join(dict.fromkeys(words)))
        if r["id"] in major_add:
            why.append(major_add[r["id"]])
        if why:
            major[r["id"]] = why
    # A twin of a major vessel is major (the mirror writes one entry for both sides).
    for r in rows:
        if r["side"] in ("left", "right") and r["id"] not in major:
            twin = r["id"][: -len(r["side"])] + ("right" if r["side"] == "left" else "left")
            if twin in major:
                major[r["id"]] = [f"twin of {twin}"]
    for id_ in major_add:
        if id_ not in by_id:
            fail(f"major.json names {id_}, which isn't an ID")
    for r in rows:
        if r["id"] in major:
            r["major"] = True

    if errors:
        print("generate_vessel_ids: " + "\n  ".join(["problems:", *errors]), file=sys.stderr)
        return 1

    # Order: layer (heart, arteries, veins), group, the heart before its parts, name, left before right.
    layer_rank = {"heart": 0, "arteries": 1, "veins": 2}
    group_rank = {g: i for i, g in enumerate(["heart", "coronary", "cardiac", "pulmonary", "systemic", "portal"])}
    side_rank = {"midline": 0, "left": 1, "right": 2}
    part_rank = {id_: i for i, id_ in enumerate(by_id[HEART["id"]]["parts"])}
    rows.sort(key=lambda r: (layer_rank[r["layer"]], group_rank[r["group"][0]], 0 if r.get("parts") else 1,
                             part_rank.get(r["id"], 0), r["name"].lower(), side_rank[r["side"]]))
    IDS_OUT.write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n]\n")

    kept_curves = [s for s in source_of.values() if by_name[s]["type"] == "CURVE"]
    tris = lambda names, key: sum(by_name[n]["rebuilt"][key]["tris"] for n in names)
    out = {
        "source": f"Z-Anatomy Startup.blend, commit 71919ee: {audit['source'].split(', ')[-1]}",
        "readme": "Generated by src/systems/cardiovascular/mapping/generate_vessel_ids.py from assets/audit/vessels.json. map: ID -> source objects (one each; nothing is joined). missing: no-mesh IDs the source lacks, with the reason. missingNoId: none. excluded: source geometry not mapped, with the reason. fine: rule B's excluded curves with their triangles at 8 sides (a later 'fine vessels' option). policies: the rules' choices (prefixIsName, sides read by prefix or 'of', the defect table, rule B's totals). major: the reasons each major vessel gets a full entry (spec §6.2). sourceGroups: each ID's chain of source groups, innermost first. notes: the rules.",
        "map": {r["id"]: mapping[r["id"]] for r in rows if r["id"] in mapping},
        "missing": {**{snake(n): reason for n, (_, _, reason) in HEART_MISSING.items()}, **{i: v[3] for i, v in MISSING.items()}},
        "missingNoId": [],
        "excluded": dict(sorted(excluded.items())),
        "fine": dict(sorted(fine.items())),
        "policies": {
            "prefixIsName": sorted(prefix_is_name),
            "sideRead": {k: side_how[k] for k in sorted(side_how) if side_how[k] != "suffix"},
            "spelling": SPELLING,
            "crossed": CROSSED,
            "unpaired": UNPAIRED,
            "ruleB": {"ruleA": {"curves": len(kept_curves) + len(fine) - len(keep), "tris8": tris(kept_curves, "8/10") + sum(fine.values())},
                      "fine": {"curves": len(fine), "tris8": sum(fine.values())},
                      "kept": {"curves": len(kept_curves), "tris8": tris(kept_curves, "8/10"), "tris6": tris(kept_curves, "6/20")},
                      "keepList": len(keep)},
        },
        "major": major,
        "sourceGroups": {r["id"]: source_groups[r["id"]] for r in rows},
        "notes": NOTES,
    }
    MAP_OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    PARENTS_OUT.write_text(json.dumps({
        "readme": "Generated by src/systems/cardiovascular/mapping/generate_vessel_ids.py. For each vessel with a mesh: its source parent object, that parent as an ID (null when the parent is excluded: `parentExcluded` says why; a vessel at the top of a source group has `sourceGroup` instead), and for a sided vessel both sides' parent IDs. `crossed`: filed under the opposite side's vessel (QUESTIONS 170). A seed for `branch_of`/`tributary_of` in M22, confirmed per item and never copied blindly (spec §4.2).",
        "parents": parents,
    }, indent=1, ensure_ascii=False) + "\n")

    counts = {k: sum(1 for r in rows if r["kind"] == k) for k in ("heart", "heart_part", "artery", "vein")}
    print(f"generate_vessel_ids: {len(rows)} IDs ({counts}; {sum(1 for r in rows if r['meshAvailable'])} with a mesh, "
          f"{len(major)} major), {len(excluded)} excluded ({len(fine)} by rule B); kept curves {len(kept_curves)}, "
          f"{tris(kept_curves, '8/10'):,} triangles at 8 sides, {tris(kept_curves, '6/20'):,} at 6 "
          f"-> {IDS_OUT.relative_to(ROOT)}, {MAP_OUT.relative_to(ROOT)}, {PARENTS_OUT.relative_to(ROOT)}")
    return 0


def rows_group(rows: list[dict], id_: str) -> str:
    """A missing twin's group: its drawn twin's."""
    side = "left" if id_.endswith("_left") else "right"
    twin = id_[: -len(side)] + ("right" if side == "left" else "left")
    for r in rows:
        if r["id"] == twin:
            return r["group"][0]
    if "lobar_artery_of_lung" in id_:
        return "pulmonary"
    fail(f"{id_}: no twin to take a group from")
    return "systemic"


if __name__ == "__main__":
    sys.exit(main())
