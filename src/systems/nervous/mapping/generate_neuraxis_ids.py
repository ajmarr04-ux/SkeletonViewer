"""Generate the ID list and mapping of the brain, spinal cord, eye and ear (M26, session FD).

Usage: python3 src/systems/nervous/mapping/generate_neuraxis_ids.py   (npm run neuraxis-ids)

Reads the collection-7 audit (assets/audit/nervous.json, `place: neuraxis`; no Blender here), the display names
(content/neuraxis/names.json) and, for the collision check, every other ID file. Writes:

  content/neuraxis-ids.json             one entry per structure (SPEC-nervous §3)
  assets/mapping/neuraxis-to-id.json    map, joins, missing, missingNoId, excluded, policies (the lobe table), notes

Fails (non-zero exit) if an object is unaccounted for, has no name or no place, an ID repeats or collides, a named side
disagrees with the geometry, a sided ID has no matching twin, or a table names an object the audit doesn't have.

A mapped source is an object's name, or `mirror:<object>` (the left zonular fibres, QUESTIONS 220; the right retina, 229). An ID with two
sources is a join; `joins` says how (`midline`: the inner walls come off, neuraxis/trial_join.py; `plain`: as the sternum).
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
AUDIT = ROOT / "assets/audit/nervous.json"
NAMES = ROOT / "content/neuraxis/names.json"
OTHER_IDS = [ROOT / "content" / f for f in ("ids.json", "soft-ids.json", "organ-ids.json", "lymph-ids.json", "vessel-ids.json", "nerve-ids.json")]
IDS_OUT = ROOT / "content/neuraxis-ids.json"
MAP_OUT = ROOT / "assets/mapping/neuraxis-to-id.json"
EXPECT = 329
LAYER = "neuraxis"
SUFFIX = re.compile(r"\.([lr])$")

GROUPS = ["cortex", "deep", "cerebellum", "brainstem", "spinal_cord", "meninges", "eye", "ear"]
EXCLUDED = {
    "Interpeduncular fossa": "a space, not a structure: the hollow between the cerebral peduncles (58 triangles)",
    "Ciliary body-curve": "a curve with no surface (0 triangles), a leftover guide; the ciliary body's mesh is `Anterior segment of eyeball`",
}
# Halves of one midline structure (QUESTIONS 221).
JOIN_MIDLINE = ["Midbrain", "Pons", "Medulla oblongata", "Optic chiasm"]
JOIN_PLAIN = ["Tentorium cerebelli"]
# Two pieces of one structure: piece -> the object it joins.
PIECE_OF = {"Central canal'": "Central canal"}
# The left object is a single fibre at a point (its array has lost its curve); the right one is the full ring.
MIRROR = {"Zonular fibres.l": "Zonular fibres.r", "Retina.r": "Retina.l"}

# --- the lobe table (spec §6.1). Patch -> lobe, by the source's own groups but for the rows with a reason (QUESTIONS 222).
LOBES = ["frontal", "parietal", "temporal", "occipital", "insular", "limbic"]
LOBE_OF_GROUP = {"Frontal lobe.g": "frontal", "Parietal lobe.g": "parietal", "Temporal lobe.g": "temporal", "Occipital lobe.g": "occipital", "Limbic lobe.g": "limbic"}
LOBE = {
    "Central sulcus": ("frontal", "the border of the frontal and parietal lobes; either would do"),
    "Insula (Subcentral gyrus and ant. and post. sulci*)": ("frontal", "the source files it under the insula, but it is the fold on the outer face that joins the precentral and postcentral gyri below the central sulcus; frontal and parietal both claim it"),
    "Circular sulcus of insula": ("insular", "the groove round the insula"),
    "Lat_Fis-post": ("parietal", "the border of the parietal and temporal lobes; either would do"),
    "Sulcus interm_prim-Jensen": ("parietal", "between the supramarginal and angular gyri"),
    "Subparietal sulcus": ("parietal", "the lower border of the precuneus"),
    "Parieto-occipital sulcus": ("occipital", "the border of the parietal and occipital lobes; either would do"),
    "Anterior occipital sulcus*": ("occipital", "the border of the occipital and temporal lobes; either would do"),
    "Collateral sulcus": ("temporal", "runs mostly along the underside of the temporal lobe"),
    " Posterior transverse collateral sulcus": ("occipital", "at the back of the collateral sulcus, under the occipital lobe"),
    "Medial occipitotemporal gyrus (Parahippocampal*)": ("limbic", "the source files it under the temporal lobe; Terminologia Anatomica lists the parahippocampal gyrus in the limbic lobe"),
}
SULCUS = re.compile(r"sulc(us|i)\b|^Lat_Fis", re.I)

# --- everything that isn't a cortex patch: names without their side.
# (kind, group, parent, partType) -> names. A parent on a side takes the part's side.
BP, CP = "brain_part", "spinal_cord_part"
PLACES: list[tuple[tuple[str, str, str | None, str | None], list[str]]] = [
    (("brain_division", "brainstem", None, None), ["Midbrain", "Pons", "Medulla oblongata"]),
    ((BP, "cortex", "limbic_lobe", None), ["Hippocampus"]),
    ((BP, "deep", None, "white_matter"), ["White matter of telencephalon"]),
    ((BP, "deep", None, "tract"), ["Lentiform nucleus", "Fornix", "Stria terminalis", "Corpus callosum", "Anterior commissure", "Posterior commissure", "Hippocampal commissure", "Stria medullaris thalami", "Optic chiasm", "Optic tract"]),
    ((BP, "deep", None, "nucleus"), ["Caudate nucleus", "Amygdaloid body", "Septal nuclei", "Thalamus", "Hypothalamus", "Habenula", "Mamillary body", "Lateral geniculate body", "Medial geniculate body"]),
    ((BP, "deep", "lentiform_nucleus", "nucleus"), ["Putamen", "Globus pallidus"]),
    ((BP, "deep", None, "cavity"), ["Lateral ventricle", "Third ventricle", "Fourth ventricle"]),
    ((BP, "deep", None, None), ["Septum pellucidum", "Choroid plexus"]),
    ((BP, "brainstem", "midbrain", "nucleus"), ["Superior colliculus", "Inferior colliculus", "Red nucleus", "Nucleus of oculomotor nerve", "Accessory nucleus of oculomotor nerve", "Nucleus of trochlear nerve"]),
    ((BP, "brainstem", "midbrain", "tract"), ["Base of peduncle"]),
    ((BP, "brainstem", "midbrain", "cavity"), ["Aqueduct of midbrain"]),
    ((BP, "brainstem", "pons", "nucleus"), ["Nucleus of abducens nerve", "Motor nucleus of facial nerve", "Superior salivatory nucleus", "Vestibular nuclei"]),
    ((BP, "brainstem", "medulla_oblongata", "nucleus"), ["Olive", "Anterior cochlear nucleus", "Posterior cochlear nucleus", "Inferior salivatory nucleus", "Nucleus ambiguus", "Nucleus of hypoglossal nerve", "Nucleus of solitary tract", "Posterior nucleus of vagus nerve"]),
    ((BP, "brainstem", "medulla_oblongata", "tract"), ["Pyramid of medulla oblongata"]),
    ((BP, "cerebellum", "cerebellum", "lobule"), ["Lingula of cerebellum", "Central lobule", "Wing of central lobule", "Culmen", "Anterior quadrangular lobule", "Declive", "Posterior quadrangular lobule", "Folium of vermis", "Superior semilunar lobule", "Tuber of vermis", "Inferior semilunar lobule", "Gracile lobule", "Pyramis of vermis", "Biventral lobule", "Uvula of vermis", "Tonsil of cerebellum", "Nodule of vermis", "Flocculus"]),
    ((BP, "cerebellum", "cerebellum", "tract"), ["Peduncle of flocculus", "Superior cerebellar peduncle"]),
    ((CP, "spinal_cord", "spinal_cord", "white_matter"), ["White matter of spinal cord"]),
    ((CP, "spinal_cord", "spinal_cord", "grey_matter"), ["Anterior horn of spinal cord", "Posterior horn of spinal cord", "Lateral intermediate substance", "Spinal reticular process"]),
    ((CP, "spinal_cord", "spinal_cord", "nucleus"), ["Intermediolateral nucleus", "Intermediomedial nucleus", "Nucleus proprius", "Nucleus of accessory nerve"]),
    ((CP, "spinal_cord", "spinal_cord", "cavity"), ["Central canal"]),
    ((CP, "spinal_cord", "spinal_cord", "tract"), ["Anterior corticospinal tract", "Lateral corticospinal tract", "Anterior fasciculus proprius", "Lateral fasciculus proprius", "Posterior fasciculus proprius", "Anterior spinocerebellar tract", "Posterior spinocerebellar tract", "Anterior spinothalamic tract", "Lateral spinothalamic tract", "Cuneate fasciculus", "Gracile fasciculus", "Lateral vestibulospinal tract", "Medial vestibulospinal tract", "Lateral reticulospinal tract", "Medial reticulospinal tract", "Rubrospinal tract", "Tectospinal tract", "Spinotectal tract", "Posterolateral tract"]),
    (("meninx", "meninges", None, None), ["Falx cerebri", "Tentorium cerebelli", "Spinal dura"]),
    (("eye_part", "eye", "eye", None), ["Sclera", "Cornea", "Posterior segment of eyeball", "Anterior segment of eyeball", "Iris", "Lens", "Zonular fibres", "Vitreous body", "Retina", "Anterior chamber of eyeball", "Suspensory ligament of eyeball", "Lacrimal gland", "Lacrimal canaliculus", "Ampulla of lacrimal canaliculus", "Lacrimal sac", "Nasolacrimal duct"]),
    (("ear_part", "ear", "ear", None), ["Tympanic membrane", "Auditory tube", "Cochlea", "Vestibule"]),
]
PLACE = {n: spec for spec, names in PLACES for n in names}

# --- IDs with no mesh. name: (kind, group, parent, sided, latin, why)
DIV = "brain_division"
NO_MESH = {
    **{f"{x.capitalize()} lobe": (DIV, "cortex", None, True, f"Lobus {la}", "drawn as its gyri and sulci") for x, la in zip(LOBES, ("frontalis", "parietalis", "temporalis", "occipitalis", "insularis", "limbicus"))},
    "Lentiform nucleus": (DIV, "deep", None, True, "Nucleus lentiformis", "drawn as the putamen and globus pallidus; the source's mesh of this name is the internal capsule (QUESTIONS 216)"),
    "Cerebellum": (DIV, "cerebellum", None, False, "Cerebellum", "drawn as its lobules and peduncles; the source has no mesh of the whole"),
    "Spinal cord": (DIV, "spinal_cord", None, False, "Medulla spinalis", "drawn as its white matter, grey matter and tracts"),
    "Eye": (DIV, "eye", None, True, "Oculus", "drawn as its parts"),
    "Ear": (DIV, "ear", None, True, "Auris", "drawn as its parts"),
    **{f"{x} semicircular canal": ("ear_part", "ear", "ear", True, f"Canalis semicircularis {la}", "drawn within the mesh of the vestibule, which holds all three canals (QUESTIONS 218)") for x, la in (("Anterior", "anterior"), ("Posterior", "posterior"), ("Lateral", "lateralis"))},
}
# What the source lacks and we give no ID (QUESTIONS 223): never drawn, never guessed.
MISSING_NO_ID = [
    "The front of the cingulate gyrus and sulcus, the gyri of the insula, the subcallosal area, the polar plane of the temporal lobe, the pericallosal and suborbital sulci, the anterior transverse collateral sulcus and the transverse temporal sulcus: cortex patches of the same atlas with no mesh, so the white matter shows there",
    "Substantia nigra, subthalamic nucleus, claustrum, the trigeminal nuclei and the nuclei of the pons and cerebellum",
    "The middle and inferior cerebellar peduncles",
    "The cranial dura (but for the falx and tentorium), the arachnoid and the pia; the filum terminale",
    "The olfactory bulb and tract: no mesh of their own (the olfactory nerve's curve is in the nerves layer)",
    "The external ear's auricle (excluded with its cartilage) and the endolymphatic parts of the inner ear; the ear ossicles are bones here",
]

NOTES = {
    "scope": "Every `neuraxis` object of collection 7 in the M24 audit. The cauda equina, the spinal and cranial nerve roots and ganglia and the cochlear nerve are in the nerves layer (M24); the pineal gland and the hypophysis are organs (M16).",
    "brain_division": "The one kind of a whole with parts, the eye, ear and spinal cord included (spec §3; its label on screen follows the structure).",
    "midline": "The hypothalamus, the ventricles, the commissures and the cord's tracts are one mesh for both sides in the source, and stay so. A cord tract's ID stands for the pair.",
    "nucleus_of_accessory_nerve": "Part of the cord's upper neck segments; the source draws it a little high, at the medulla's lower end.",
    "retina": "mirror: the right retina as the left one's mirror image (QUESTIONS 229): the source's is about 1 mm larger and coincides with the choroid.",
    "zonular": "mirror: the left ring as the right one's mirror image (QUESTIONS 220), as the two sides of the brainstem are in the source.",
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
    objs = {o["name"]: o for o in audit["objects"] if o["place"] == "neuraxis"}
    names = json.loads(NAMES.read_text())["names"]
    if len(objs) != EXPECT:
        fail(f"{len(objs)} neuraxis objects in the audit, expected {EXPECT}")

    rows: dict[str, dict] = {}
    source: dict[str, list[str]] = {}
    excluded: dict[str, str] = {}
    lobe_table: dict[str, dict] = {}
    joins: dict[str, str] = {}
    bases = {SUFFIX.sub("", n) for n in objs}
    for name, o in objs.items():
        m = SUFFIX.search(name)
        base = name[: m.start()] if m else name
        if base in EXCLUDED:
            excluded[name] = EXCLUDED[base]
            continue
        if base not in names:
            fail(f"{name!r}: no row in names.json")
            continue
        side = {"l": "left", "r": "right"}[m.group(1)] if m else "midline"
        x = o["centroid"][0]
        if side == "midline":
            if o["sideFromX"] != "midline":
                fail(f"{name!r}: no side suffix, but it lies on the {o['sideFromX']}")
        elif (x > 0) != (side == "left"):
            fail(f"{name!r}: side {side} by name, centroid x {x * 1000:.1f} mm")
        if base in JOIN_MIDLINE + JOIN_PLAIN:
            side = "midline"
        label = names[base]
        key = PIECE_OF.get(base, base)
        lobe = LOBE[base][0] if base in LOBE else next((LOBE_OF_GROUP[g] for g in o["groups"] if g in LOBE_OF_GROUP), None)
        if key in PLACE:
            kind, group, parent, part_type = PLACE[key]
        elif lobe:
            kind, group, parent = BP, "cortex", f"{lobe}_lobe"
            part_type = "sulcus" if SULCUS.search(label["name"]) and not re.search("gyr|lobule", label["name"]) else "gyrus"
            lobe_table[base] = {"name": label["name"], "lobe": lobe, **({"why": LOBE[base][1]} if base in LOBE else {})}
        else:
            fail(f"{name!r}: no place")
            continue
        tail = "" if side == "midline" else f"_{side}"
        id_ = snake(label["name"]) + tail
        if parent and f"{parent.replace('_', ' ').capitalize()}" in NO_MESH and NO_MESH[parent.replace("_", " ").capitalize()][3]:
            parent += tail
        row = {"id": id_, "name": label["name"], "latin": label["latin"], "kind": kind, "layer": LAYER, "side": side, "group": [group],
               **({"parent": parent} if parent else {}), **({"partType": part_type} if part_type else {}), "meshAvailable": True}
        if id_ in rows and (rows[id_] != row or not (base in JOIN_MIDLINE + JOIN_PLAIN or base in PIECE_OF or key in PIECE_OF.values())):
            fail(f"{id_}: made twice")
        rows[id_] = row
        source.setdefault(id_, []).append(f"mirror:{MIRROR[name]}" if name in MIRROR else name)
        if base in JOIN_MIDLINE:
            joins[id_] = "midline"
        elif base in JOIN_PLAIN or base in PIECE_OF:
            joins[id_] = "plain"

    missing: dict[str, str] = {}
    for name, (kind, group, parent, sided, latin, why) in NO_MESH.items():
        for tail, side in ((("_left", "left"), ("_right", "right")) if sided else (("", "midline"),)):
            id_ = snake(name) + tail
            if id_ in rows:
                fail(f"{id_}: made twice")
            rows[id_] = {"id": id_, "name": name, "latin": latin, "kind": kind, "layer": LAYER, "side": side, "group": [group],
                         **({"parent": parent + tail} if parent else {}), "meshAvailable": False}
            missing[id_] = why

    # --- checks
    used = set(names) - bases
    if used:
        fail(f"names.json names objects the audit doesn't have: {sorted(used)}")
    for table in (EXCLUDED, JOIN_MIDLINE, JOIN_PLAIN, PIECE_OF, LOBE, PLACE):
        for n in table:
            if n not in bases:
                fail(f"{n!r} is named in a table but is not in the audit")
    for n in MIRROR:
        if n not in objs or MIRROR[n] not in objs:
            fail(f"{n!r} is named in MIRROR but is not in the audit")
    if len(PLACE) != sum(len(n) for _, n in PLACES):
        fail("PLACES names an object twice")
    taken = {e["id"] for f in OTHER_IDS for e in json.loads(f.read_text())}
    if set(rows) & taken:
        fail(f"IDs collide with another layer's: {sorted(set(rows) & taken)}")
    shared = lambda r: {k: (re.sub(r"_(left|right)$", "", v) if k == "parent" else v) for k, v in r.items() if k not in ("id", "side")}  # noqa: E731
    for id_, r in rows.items():
        if not re.fullmatch(r"[a-z0-9]+(_[a-z0-9]+)*", id_):
            fail(f"{id_}: not snake_case")
        if r["side"] != "midline" and (twin_of(id_) not in rows or shared(rows[twin_of(id_)]) != shared(r)):
            fail(f"{id_}: its twin is missing or differs")
        p = r.get("parent")
        if p and (p not in rows or rows[p]["kind"] != DIV or "parent" in rows[p]):
            fail(f"{id_}: its parent {p} isn't a top-level brain_division")

    side_rank = {"midline": 0, "left": 1, "right": 2}
    order = sorted(rows.values(), key=lambda r: (GROUPS.index(r["group"][0]), r["kind"] != DIV, r["name"].lower(), side_rank[r["side"]]))
    out_rows = []
    for r in order:
        parts = [c["id"] for c in order if c.get("parent") == r["id"]]
        if r["kind"] == DIV and not parts:
            fail(f"{r['id']}: a division with no parts")
        r = dict(r)
        mesh = r.pop("meshAvailable")
        out_rows.append({**r, **({"parts": parts} if parts else {}), "meshAvailable": mesh})

    if errors:
        print("generate_neuraxis_ids: " + "\n  ".join(["problems:", *errors]), file=sys.stderr)
        return 1

    IDS_OUT.write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in out_rows) + "\n]\n")
    MAP_OUT.write_text(json.dumps({
        "source": f"Z-Anatomy Startup.blend, commit 71919ee: {audit['source'].split(', ')[-1]}",
        "readme": "Generated by src/systems/nervous/mapping/generate_neuraxis_ids.py from assets/audit/nervous.json and content/neuraxis/names.json. map: ID -> source objects (`mirror:<object>`: that object's mirror image). joins: how an ID with more than one source is put together. missing: no-mesh IDs, with the reason. missingNoId: what the source lacks and we name nowhere. excluded: source objects left out, with the reason. policies: the lobe table and the renamed meshes. notes: the rules.",
        "map": {r["id"]: source[r["id"]] for r in out_rows if r["id"] in source},
        "joins": joins,
        "missing": {r["id"]: missing[r["id"]] for r in out_rows if r["id"] in missing},
        "missingNoId": MISSING_NO_ID,
        "excluded": excluded,
        "policies": {
            "lobes": dict(sorted(lobe_table.items(), key=lambda t: (LOBES.index(t[1]["lobe"]), t[1]["name"]))),
            "renamed": {n: {"name": r["name"], "why": r["why"]} for n, r in names.items() if "why" in r},
        },
        "notes": NOTES,
    }, indent=1, ensure_ascii=False) + "\n")
    count = lambda k: sum(r["kind"] == k for r in out_rows)  # noqa: E731
    print(f"generate_neuraxis_ids: {len(out_rows)} IDs ({len(source)} with a mesh, {len(missing)} without; {len(joins)} joined; {len(excluded)} objects excluded; "
          f"{', '.join(f'{count(k)} {k}' for k in (DIV, BP, CP, 'meninx', 'eye_part', 'ear_part'))}; {sum(r['side'] != 'right' for r in out_rows)} left or midline)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
