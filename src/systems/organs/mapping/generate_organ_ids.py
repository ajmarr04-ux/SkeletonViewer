"""Generate content/organ-ids.json and assets/mapping/organ-to-id.json (M16, session CM).

Usage: python3 src/systems/organs/mapping/generate_organ_ids.py   (npm run organ-ids)

Reads the organ audit (assets/audit/organs.json, from `npm run audit-organs`;
no Blender here) and, for the collision check, content/ids.json and
content/soft-ids.json. Writes:

  content/organ-ids.json            one entry per organs-system ID (spec §3, §4.3)
  assets/mapping/organ-to-id.json   map, merged, missing, missingNoId, excluded,
                                    curves, sourceParents, policies, notes

Fails (non-zero exit) if any geometry object of collection 8 is unaccounted for
or used twice, an ID repeats or collides with a musculoskeletal ID, a part's
parent is missing or doesn't list it, a named side disagrees with the geometry
(or a sided name loses its side) without a reason in NO_SIDE, a sided ID has
no twin and no reason in UNPAIRED, or an ID without a mesh is neither a parent
nor listed as missing.

Nothing here adds geometry or anatomy beyond names and grouping: IDs, sides
and parts come from the source's own objects and names; the whole-versus-part
policies are spec §4.2's defaults (WHOLE_PART, switchable after CN's report);
the objects the spec doesn't name take plan decision 6's defaults. Every
judgement call is a QUESTIONS.md entry ("Organs: mapping", 141 onwards).
"""
from __future__ import annotations

import collections
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
AUDIT = ROOT / "assets/audit/organs.json"
BONES = ROOT / "content/ids.json"
SOFT = ROOT / "content/soft-ids.json"
IDS_OUT = ROOT / "content/organ-ids.json"
MAP_OUT = ROOT / "assets/mapping/organ-to-id.json"

LAYER_ORDER = {"organs": 0, "membranes": 1}
SYSTEM_ORDER = {"respiratory": 0, "digestive": 1, "urinary": 2, "endocrine": 3}
KIND_LAYER = {"organ": "organs", "organ_part": "organs", "duct": "organs", "gland": "organs",
              "membrane": "membranes"}
PART_TYPES = {"lobe", "segment", "portion", "layer", "band"}
ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"]

errors: list[str] = []


def fail(msg: str) -> None:
    errors.append(msg)


# --- whole-versus-part policies (spec §4.2, plan decision 7) ------------------
# The defaults hold on CL's numbers (REPORT-organs.md §2); CN's pictures confirm
# them. Each has its alternative implemented, so the user's answer is a one-word
# change here.
WHOLE_PART = {
    # "segments": no-mesh `liver` with 8 segment parts, whole `Liver` excluded.
    # "whole":    `liver` is the whole mesh; the segments are excluded (QUESTIONS entry).
    "liver": "segments",
    # "part":     `stomach_mucosa` is an organ_part (partType layer) of the stomach.
    # "excluded": the mucosa is excluded (z-fighting).
    "stomach_mucosa": "part",
}
POLICY_NOTES = {
    "liver": {"segments": "segments are organ_parts of a no-mesh liver; the whole Liver mesh is excluded "
                          "(CL: the segments cover the whole surface within 3.2 mm, 96 % of its volume)",
              "whole": "the whole Liver mesh is liver; the 8 segments are excluded"},
    "stomach_mucosa": {"part": "the mucosa lies a constant 1.00 mm inside the wall, no coincident surface (CL): "
                               "kept as an organ_part (partType layer) of the stomach",
                       "excluded": "the mucosa coincides with the wall: excluded"},
}

# --- excluded objects (spec §3) ------------------------------------------------
MALE = "male genital organ (the organs system models a neutral body, SPEC-organs.md §3)"
EXCLUDED = {
    "Urethra": "its shape is male (SPEC-organs.md §3, §12)",
    **{n: MALE for n in (
        "Corpus cavernosum of penis", "Corpus spongiosum of penis", "Glans penis", "Prostate",
        "Ductus deferens.l", "Ductus deferens.r", "Ejaculatory duct.l", "Ejaculatory duct.r",
        "Epididymis.l", "Epididymis.r", "Seminal gland.l", "Seminal gland.r", "Testis.l", "Testis.r")},
    "Visceral systems.g": "lettering mesh (.g)",
    "Pharynx.j": "anchor mark (.j)",
}

# --- names → IDs ----------------------------------------------------------------
# Explicit rows for everything that isn't a lung lobe or a bronchus (those follow
# the rules in `airway`). Value: (id base, display name, kind, parent base,
# partType, organ systems). The side comes from the source name (.l/.r, or the
# lung named), never from this table. Parent bases are side-free; a sided part's
# parent takes the part's side.
TABLE = {
    # respiratory
    "Trachea": ("trachea", "Trachea", "duct", None, None, ["respiratory"]),
    "Nasopharynx": ("nasopharynx", "Nasopharynx", "organ_part", "pharynx", "portion", ["respiratory", "digestive"]),
    "Oropharynx": ("oropharynx", "Oropharynx", "organ_part", "pharynx", "portion", ["respiratory", "digestive"]),
    "Laryngopharynx": ("laryngopharynx", "Laryngopharynx", "organ_part", "pharynx", "portion", ["respiratory", "digestive"]),
    "Epiglottis": ("epiglottis", "Epiglottis", "organ", None, None, ["respiratory"]),
    "Mucosa of nasal cavity": ("nasal_cavity_mucosa", "Mucosa of nasal cavity", "organ", None, None, ["respiratory"]),
    # digestive: mouth and salivary glands
    "Tongue": ("tongue", "Tongue", "organ", None, None, ["digestive"]),
    "Soft palate": ("soft_palate", "Soft palate", "organ", None, None, ["digestive"]),
    "Uvula of palate": ("uvula", "Uvula", "organ_part", "soft_palate", "portion", ["digestive"]),
    "Gingiva": ("gingiva", "Gingiva", "organ", None, None, ["digestive"]),
    "Parotid gland": ("parotid_gland", "Parotid gland", "organ", None, None, ["digestive"]),
    "Accessory parotid gland": ("accessory_parotid_gland", "Accessory parotid gland", "organ", None, None, ["digestive"]),
    "Submandibular gland": ("submandibular_gland", "Submandibular gland", "organ", None, None, ["digestive"]),
    "Sublingual gland": ("sublingual_gland", "Sublingual gland", "organ", None, None, ["digestive"]),
    "Parotid duct": ("parotid_duct", "Parotid duct", "duct", None, None, ["digestive"]),
    "Submandibular duct": ("submandibular_duct", "Submandibular duct", "duct", None, None, ["digestive"]),
    # digestive: canal
    "Oesophagus": ("oesophagus", "Oesophagus", "organ", None, None, ["digestive"]),
    "Stomach": ("stomach", "Stomach", "organ", None, None, ["digestive"]),
    "Mucosa of stomach": ("stomach_mucosa", "Mucosa of stomach", "organ_part", "stomach", "layer", ["digestive"]),
    "Duodenum": ("duodenum", "Duodenum", "organ", None, None, ["digestive"]),
    "Jejunum": ("jejunum", "Jejunum", "organ", None, None, ["digestive"]),
    "Ascending colon": ("ascending_colon", "Ascending colon", "organ_part", "colon", "portion", ["digestive"]),
    "Transverse colon": ("transverse_colon", "Transverse colon", "organ_part", "colon", "portion", ["digestive"]),
    "Descending colon": ("descending_colon", "Descending colon", "organ_part", "colon", "portion", ["digestive"]),
    "Sigmoid colon": ("sigmoid_colon", "Sigmoid colon", "organ_part", "colon", "portion", ["digestive"]),
    "Vermiform appendix": ("vermiform_appendix", "Vermiform appendix", "organ_part", "colon", "portion", ["digestive"]),
    "Free taenia": ("free_taenia", "Free taenia", "organ_part", "colon", "band", ["digestive"]),
    "Mesocolic taenia": ("mesocolic_taenia", "Mesocolic taenia", "organ_part", "colon", "band", ["digestive"]),
    "Omental taenia": ("omental_taenia", "Omental taenia", "organ_part", "colon", "band", ["digestive"]),
    # digestive: liver, gallbladder, pancreas
    "Liver": ("liver", "Liver", "organ", None, None, ["digestive"]),
    "Gallbladder": ("gallbladder", "Gallbladder", "organ", None, None, ["digestive"]),
    "Bile duct": ("bile_duct", "Bile duct", "duct", None, None, ["digestive"]),
    "Pancreas": ("pancreas", "Pancreas", "organ", None, None, ["digestive"]),
    "Pancreatic duct": ("pancreatic_duct", "Pancreatic duct", "duct", None, None, ["digestive"]),
    "Accessory pancreatic duct": ("accessory_pancreatic_duct", "Accessory pancreatic duct", "duct", None, None, ["digestive"]),
    # urinary
    "Kidney": ("kidney", "Kidney", "organ", None, None, ["urinary"]),
    "Renal pelvis": ("renal_pelvis", "Renal pelvis", "organ_part", "kidney", "portion", ["urinary"]),
    "Ureter": ("ureter", "Ureter", "duct", None, None, ["urinary"]),
    "Urinary bladder": ("urinary_bladder", "Urinary bladder", "organ", None, None, ["urinary"]),
    # endocrine
    "Thyroid gland": ("thyroid_gland", "Thyroid gland", "gland", None, None, ["endocrine"]),
    "Superior parathyroid gland": ("superior_parathyroid_gland", "Superior parathyroid gland", "gland", None, None, ["endocrine"]),
    "Inferior parathyroid gland": ("inferior_parathyroid_gland", "Inferior parathyroid gland", "gland", None, None, ["endocrine"]),
    "Suprarenal gland": ("suprarenal_gland", "Suprarenal gland", "gland", None, None, ["endocrine"]),
    "Pineal gland": ("pineal_gland", "Pineal gland", "gland", None, None, ["endocrine"]),
    "Adenohypophysis": ("adenohypophysis", "Adenohypophysis", "gland", None, None, ["endocrine"]),
    "Neurohypophysis": ("neurohypophysis", "Neurohypophysis", "gland", None, None, ["endocrine"]),
    # membranes (grouped by the organ system whose cavity they line or hang in)
    "Pleura": ("pleura", "Pleura", "membrane", None, None, ["respiratory"]),
    "Greater omentum": ("greater_omentum", "Greater omentum", "membrane", None, None, ["digestive"]),
    "Lesser omentum": ("lesser_omentum", "Lesser omentum", "membrane", None, None, ["digestive"]),
    "Mesocolon": ("mesocolon", "Mesocolon", "membrane", None, None, ["digestive"]),
    "Meso-appendix": ("meso_appendix", "Meso-appendix", "membrane", None, None, ["digestive"]),
}

# Liver segments (Couinaud I–VIII): "left"/"right" in their names are the liver's
# halves, not body sides (segment IV's centroid is right of the midline), so no side.
LIVER_SEGMENT = re.compile(r"^(?P<name>.+ segment of liver) \((?P<code>[IV]+)\)$")

# Parents with no mesh of their own (spec §3): drawn as their parts.
PARENTS = {
    "lung": ("Lung", "organ", ["respiratory"], True),        # sided
    "liver": ("Liver", "organ", ["digestive"], False),
    "colon": ("Colon", "organ", ["digestive"], False),
    "pharynx": ("Pharynx", "organ", ["respiratory", "digestive"], False),
}

# Structures the spec names (or the continuity chain needs) that the source lacks:
# an ID with no mesh, like the wisdom teeth (spec §3; caecum: plan decision 6).
MISSING_WITH_ID = {
    "ileum": dict(name="Ileum", kind="organ", group=["digestive"],
                  reason="not in the source (REPORT-organs.md §1: no object named ileum)"),
    "caecum": dict(name="Caecum", kind="organ_part", parent="colon", partType="portion", group=["digestive"],
                   reason="not in the source (REPORT-organs.md §1); kept as a no-mesh part of the colon so the "
                          "gut reads as continuous (plan decision 6, QUESTIONS 145)"),
    "rectum": dict(name="Rectum", kind="organ", group=["digestive"],
                   reason="not in the source (REPORT-organs.md §1: no object named rectum)"),
    "anal_canal": dict(name="Anal canal", kind="organ", group=["digestive"],
                       reason="not in the source (REPORT-organs.md §1: only the anal region and sphincter, "
                              "which belong to the skin and muscles)"),
}
MISSING_RECORD = [
    ("Larynx", "organs", "not an object in the source (only lettering and anchors); its cartilages are "
                         "laryngeal cartilage, excluded since M6; the epiglottis is kept (QUESTIONS 143)"),
]

# A name with a side whose ID has none, with the reason (checked: nothing else may lose its side).
NO_SIDE = {f"liver_segment_{r}": "'left'/'right' name the liver's halves, not body sides" for r in ROMAN}

# Sided IDs with no twin on the other side, and why (the two lungs differ).
UNPAIRED = {
    "middle_lobe_lung_right": "the left lung has no middle lobe (its lingula belongs to the superior lobe)",
    "intermediate_bronchus_right": "the right lung only (between the superior and middle lobar bronchi)",
    "middle_lobar_bronchus_right": "the left lung has no middle lobe",
    "apical_segmental_bronchus_right": "the left lung's apical and posterior bronchi share one trunk (apicoposterior)",
    "posterior_segmental_bronchus_right": "the left lung's apical and posterior bronchi share one trunk (apicoposterior)",
    "apicoposterior_segmental_bronchus_left": "the right lung has separate apical and posterior bronchi",
    "lateral_segmental_bronchus_right": "a middle-lobe bronchus; the left lung has the lingular bronchi instead",
    "medial_segmental_bronchus_right": "a middle-lobe bronchus; the left lung has the lingular bronchi instead",
    "superior_lingular_segmental_bronchus_left": "the lingula is the left lung's only",
    "inferior_lingular_segmental_bronchus_left": "the lingula is the left lung's only",
    "anteromedial_basal_segmental_bronchus_left": "an inconstant left-lung trunk of the medial and anterior basal "
                                                 "bronchi (bracketed in the source)",
}

# Per-ID notes for the mapping file (each a QUESTIONS entry where it is a call).
NOTES = {
    "pleura": "one source object for both pleurae; not split by side (plan decision 6, QUESTIONS 147)",
    "oesophagus": "an object-bevel curve with Solidify (REPORT-organs.md §3): session CO's curve stage",
    "epiglottis": "laryngeal cartilage kept in the organs layer: there is no larynx here (QUESTIONS 143)",
    "accessory_parotid_gland_left": "inconstant (bracketed in the source)",
    "accessory_parotid_gland_right": "inconstant (bracketed in the source)",
    "anteromedial_basal_segmental_bronchus_left": "the source also has separate medial and anterior basal "
                                                  "bronchi on the left (QUESTIONS 149)",
    "stomach": "has a mesh of its own and a part (the mucosa), unlike the muscle parents",
    "kidney_left": "has a mesh of its own and a part (the renal pelvis), unlike the muscle parents",
    "kidney_right": "has a mesh of its own and a part (the renal pelvis), unlike the muscle parents",
    "soft_palate": "has a mesh of its own and a part (the uvula), unlike the muscle parents",
}


# --- names --------------------------------------------------------------------

def strip_side_suffix(name: str) -> tuple[str, str | None]:
    if name[-2:] == ".l":
        return name[:-2], "left"
    if name[-2:] == ".r":
        return name[:-2], "right"
    return name, None


def snake(text: str) -> str:
    return "_".join(w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in {"of", "the"})


def sided(id_: str, side: str) -> str:
    return id_ if side == "midline" else f"{id_}_{side}"


AIRWAY = re.compile(r"^(?P<what>.+?) (?:of (?P<lung>left|right) lung)(?: \(B[IVX]+(?:\+B[IVX]+)?\))?$")
LOBAR = re.compile(r"^(?P<lung>Left|Right) (?P<what>(?:main|superior lobar|inferior lobar) bronchus)$")


def airway(raw: str, side_suffix: str | None) -> tuple[str, str, str, str | None, str | None] | None:
    """Lobes and bronchi → (id base, name, kind, parent base, partType); the side comes back via the caller."""
    m = AIRWAY.match(raw)
    if m:
        what = m["what"]
        if what.endswith(" lobe"):
            return snake(what) + "_lung", f"{what} of lung", "organ_part", "lung", "lobe"
        if what.endswith(" bronchus"):
            return snake(what), what, "duct", None, None
    m = LOBAR.match(raw)
    if m:
        what = m["what"]
        return snake(what), what[0].upper() + what[1:], "duct", None, None
    if raw in ("Intermediate bronchus", "Middle lobar bronchus") and side_suffix == "right":
        return snake(raw), raw, "duct", None, None
    return None


def side_by_name(raw: str, suffix_side: str | None) -> str | None:
    if suffix_side:
        return suffix_side
    m = re.search(r"\b(left|right)\b", raw, re.I)
    return m[1].lower() if m else None


# --- main -----------------------------------------------------------------------

def main() -> int:
    audit = json.loads(AUDIT.read_text())
    objects = audit["objects"]
    by_name = {o["name"]: o for o in objects}
    curve_names = {c["name"] for c in audit["curves"]}
    taken = {e["id"] for e in json.loads(BONES.read_text())} | {e["id"] for e in json.loads(SOFT.read_text())}

    entries: dict[str, dict] = {}
    mapping: dict[str, list[str]] = {}
    excluded: dict[str, str] = {}
    notes: dict[str, list[str]] = collections.defaultdict(list)
    source_to_id: dict[str, str] = {}
    used = collections.Counter()

    def add(id_: str, entry: dict, sources: list[str]) -> None:
        if id_ in entries:
            fail(f"duplicate ID {id_}")
            return
        if id_ in taken:
            fail(f"{id_} collides with a musculoskeletal ID")
        entries[id_] = {"id": id_, **entry}
        if sources:
            mapping[id_] = sources
            for s in sources:
                source_to_id[s] = id_
                used[s] += 1

    def exclude(name: str, reason: str) -> None:
        excluded[name] = reason
        used[name] += 1

    # no-mesh parents
    for pid, (nm, kind, group, is_sided) in PARENTS.items():
        if pid == "liver" and WHOLE_PART["liver"] == "whole":
            continue
        for side in (["left", "right"] if is_sided else ["midline"]):
            add(sided(pid, side), {"name": nm, "kind": kind, "side": side, "group": group,
                                   "meshAvailable": False}, [])

    for o in sorted(objects, key=lambda o: o["name"]):
        name = o["name"]
        if name in EXCLUDED:
            exclude(name, EXCLUDED[name])
            continue
        if o["place"] not in ("system", "unnamed"):
            fail(f"{name}: the audit places it '{o['place']}' ({o['placeNote']}) but EXCLUDED has no reason")
            continue

        raw, suffix_side = strip_side_suffix(name)
        bracketed = raw.startswith("(") and raw.endswith(")")
        if bracketed:
            raw = raw[1:-1]
        named_side = side_by_name(raw, suffix_side)
        inconstant = bracketed

        seg = LIVER_SEGMENT.match(raw)
        if seg:
            if WHOLE_PART["liver"] == "whole":
                exclude(name, "a liver segment; the whole Liver mesh is used (WHOLE_PART liver = whole)")
                continue
            code = seg["code"].lower()
            if code not in ROMAN:
                fail(f"{name}: unknown segment code")
                continue
            id_base, nm, kind, parent, ptype, group = (f"liver_segment_{code}", raw, "organ_part", "liver",
                                                       "segment", ["digestive"])
        elif raw == "Liver":
            if WHOLE_PART["liver"] == "segments":
                exclude(name, "the whole liver overlaps its 8 segments, which are used as its parts "
                              "(spec §4.2 default; WHOLE_PART liver = segments)")
                continue
            id_base, nm, kind, parent, ptype, group = TABLE[raw]
        elif raw == "Mucosa of stomach" and WHOLE_PART["stomach_mucosa"] == "excluded":
            exclude(name, "coincides with the stomach wall (WHOLE_PART stomach_mucosa = excluded)")
            continue
        elif (a := airway(raw, suffix_side)) is not None:
            id_base, nm, kind, parent, ptype = a
            group = ["respiratory"]
        elif raw in TABLE:
            id_base, nm, kind, parent, ptype, group = TABLE[raw]
        else:
            fail(f"{name}: no row in TABLE and no airway rule")
            continue

        side = "midline" if (id_base in NO_SIDE or not named_side) else named_side
        id_ = sided(id_base, side)
        if named_side and side == "midline" and id_ not in NO_SIDE:
            fail(f"{name}: named side {named_side} dropped without a NO_SIDE reason")
        if side != "midline" and o["sideFromX"] != side:
            fail(f"{name}: named {side} but its centroid is {o['sideFromX']} ({o['centroid'][0] * 1000:.1f} mm)")

        entry = {"name": nm, "kind": kind, "side": side, "group": group, "meshAvailable": True}
        if parent:
            entry["parent"] = sided(parent, side)
            entry["partType"] = ptype
        if inconstant:
            entry["inconstant"] = True
        add(id_, entry, [name])

    # missing structures with an ID
    for mid, m in MISSING_WITH_ID.items():
        e = {"name": m["name"], "kind": m["kind"], "side": "midline", "group": m["group"], "meshAvailable": False}
        if m.get("parent"):
            e.update(parent=m["parent"], partType=m["partType"])
        add(mid, e, [])
    missing = {k: v["reason"] for k, v in MISSING_WITH_ID.items()}

    # parts lists, from the parts' parents
    for e in entries.values():
        if e.get("parent"):
            par = entries.get(e["parent"])
            if par is None:
                fail(f"part {e['id']}: no parent {e['parent']}")
                continue
            par.setdefault("parts", []).append(e["id"])

    # --- checks -------------------------------------------------------------------
    geometry = {o["name"] for o in objects}
    for n in geometry:
        if used[n] != 1:
            fail(f"{n} used {used[n]} times")
    for n in EXCLUDED:
        if n not in by_name:
            fail(f"EXCLUDED names {n}, which the audit doesn't have")
    for n in TABLE:
        if not any(re.sub(r"^\((.*)\)$", r"\1", strip_side_suffix(o)[0]) == n for o in geometry):
            fail(f"TABLE row {n} matches no audited object")
    for e in entries.values():
        i = e["id"]
        if not re.fullmatch(r"[a-z][a-z0-9]*(_[a-z0-9]+)*", i):
            fail(f"bad ID {i}")
        if e["side"] != "midline" and not i.endswith("_" + e["side"]):
            fail(f"{i}: side suffix")
        if e["side"] == "midline" and re.search(r"_(left|right)$", i):
            fail(f"{i}: a midline ID ends in a side")
        if e["kind"] not in KIND_LAYER:
            fail(f"{i}: unknown kind {e['kind']}")
        if e["kind"] == "organ_part":
            par = entries.get(e.get("parent"))
            if not par or par["kind"] != "organ" or i not in par.get("parts", []) or par["side"] != e["side"]:
                fail(f"part {i} has a bad parent {e.get('parent')}")
            if e.get("partType") not in PART_TYPES:
                fail(f"part {i}: partType {e.get('partType')}")
        elif e.get("parent"):
            fail(f"{i}: only an organ_part has a parent")
        if e.get("parts") and e["kind"] != "organ":
            fail(f"{i}: only an organ has parts")
        if not e["meshAvailable"]:
            has_drawn_part = any(entries[p]["meshAvailable"] for p in e.get("parts", []))
            if i not in missing and not has_drawn_part:
                fail(f"{i} has no mesh, isn't missing and has no part with a mesh")
            if i in missing and e.get("parts"):
                fail(f"{i} is missing but has parts")
    for i, e in entries.items():
        m = re.match(r"^(.*)_(left|right)$", i)
        if m and e["side"] != "midline":
            twin = f"{m[1]}_{'right' if m[2] == 'left' else 'left'}"
            if twin not in entries and i not in UNPAIRED:
                fail(f"{i} has no twin {twin} and no UNPAIRED reason")
            if twin in entries and i in UNPAIRED:
                fail(f"{i} is in UNPAIRED but has a twin")
    for i in list(UNPAIRED) + list(NO_SIDE) + list(NOTES):
        if i not in entries:
            fail(f"table key {i} is not an ID")

    if errors:
        for e in errors:
            print("ERROR:", e, file=sys.stderr)
        return 1

    # --- write ----------------------------------------------------------------------
    def natural(i: str) -> tuple:
        return tuple(i.replace("_right", "_~").split("_"))

    def order(e: dict) -> tuple:
        # layer, organ system, then organs (with their parts) before ducts, by name
        family = entries[e["parent"]] if e.get("parent") else e
        return (LAYER_ORDER[KIND_LAYER[e["kind"]]], SYSTEM_ORDER[e["group"][0]], family["kind"] == "duct",
                natural(family["id"]), e["kind"] == "organ_part", natural(e["id"]))

    out = []
    for e in sorted(entries.values(), key=order):
        r = {"id": e["id"], "name": e["name"], "latin": None, "kind": e["kind"], "layer": KIND_LAYER[e["kind"]],
             "side": e["side"], "group": e["group"]}
        if e.get("parent"):
            r.update(parent=e["parent"], partType=e["partType"])
        if e.get("parts"):
            r["parts"] = sorted(e["parts"], key=natural)
        if e.get("inconstant"):
            r["inconstant"] = True
        r["meshAvailable"] = e["meshAvailable"]
        out.append(r)
    IDS_OUT.write_text("[\n" + ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in out) + "\n]\n")

    for i, n in NOTES.items():
        notes[i].append(n)
    for i, r in NO_SIDE.items():
        if i in entries:
            notes[i].append(f"no side: {r}")
    for i, r in UNPAIRED.items():
        notes[i].append(f"no twin: {r}")

    # The source's own object tree among mapped objects (e.g. a segmental bronchus under its lobar
    # bronchus): data for M17's branches_from edges, not an edge list.
    source_parents = {}
    for s, i in source_to_id.items():
        p = by_name[s]["parent"]
        if p in source_to_id and source_to_id[p] != i:
            source_parents[i] = source_to_id[p]

    doc = {
        "source": f"Z-Anatomy Startup.blend, commit 71919ee: collection {audit['collection']}",
        "readme": ("Generated by src/systems/organs/mapping/generate_organ_ids.py from assets/audit/organs.json. "
                   "map: ID -> source objects (one each; nothing is joined). missing: IDs with no mesh because "
                   "the source lacks the structure; the no-mesh parents (lungs, liver, colon, pharynx) are drawn "
                   "as their parts and are not listed. curves: IDs built from curve objects (the curve stage, "
                   "session CO). sourceParents: the source's object tree between mapped objects. policies: "
                   "the whole-versus-part choices in force (spec §4.2)."),
        "map": {i: mapping[i] for i in sorted(mapping)},
        "merged": {},
        "missing": dict(sorted(missing.items())),
        "missingNoId": [{"structure": s, "layer": l, "reason": r} for s, l, r in MISSING_RECORD],
        "excluded": dict(sorted(excluded.items())),
        "curves": sorted(source_to_id[n] for n in curve_names if n in source_to_id),
        "sourceParents": dict(sorted(source_parents.items())),
        "policies": {k: {"choice": v, "note": POLICY_NOTES[k][v]} for k, v in WHOLE_PART.items()},
        "notes": {k: "; ".join(v) for k, v in sorted(notes.items())},
    }
    MAP_OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")

    cnt = collections.Counter((r["layer"], r["kind"], r["meshAvailable"]) for r in out)
    print(f"wrote {len(out)} IDs to {IDS_OUT.relative_to(ROOT)} "
          f"({sum(r['meshAvailable'] for r in out)} with a mesh); {len(excluded)} objects excluded")
    for k, v in sorted(cnt.items()):
        print(f"  {k}: {v}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
