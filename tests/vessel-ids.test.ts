import { describe, expect, it } from "vitest";
import vesselIds from "../content/vessel-ids.json";
import lymphIds from "../content/lymph-ids.json";
import organIds from "../content/organ-ids.json";
import softIds from "../content/soft-ids.json";
import boneIds from "../content/ids.json";
import mapping from "../assets/mapping/vessel-to-id.json";
import vesselParents from "../assets/mapping/vessel-parents.json";
import keepList from "../content/vessels/keep.json";
import majorList from "../content/vessels/major.json";
import audit from "../assets/audit/vessels.json";

// M21 session DX: the cardiovascular system's ID list and its mapping to the source
// (SPEC-circulatory.md §3, §4.2, §6.2; docs/HANDOVER-M19.md §6).

type Vessel = {
  id: string;
  name: string;
  latin: string | null;
  kind: "heart" | "heart_part" | "artery" | "vein";
  layer: "heart" | "arteries" | "veins";
  side: "left" | "right" | "midline";
  group: string[];
  parent?: string;
  partType?: "chamber" | "papillary_muscle" | "leaflet";
  valve?: "mitral" | "tricuspid" | "aortic" | "pulmonary";
  parts?: string[];
  major?: boolean;
  meshAvailable: boolean;
};
type AuditRow = {
  name: string;
  type: string;
  place: string;
  class: string;
  parent: string;
  centroid: number[];
  sideFromX: string;
  rebuilt?: Record<string, { tris: number }>;
};

const entries = vesselIds as Vessel[];
const byId = new Map(entries.map((e) => [e.id, e]));
const map = mapping.map as Record<string, string[]>;
const excluded = mapping.excluded as Record<string, string>;
const missing = mapping.missing as Record<string, string>;
const major = mapping.major as Record<string, string[]>;
const parents = vesselParents.parents as Record<string, { sourceParent: string | null; parent: string | null; crossed?: boolean; sides?: Record<string, string | null> }>;
const objects = (audit as unknown as { objects: AuditRow[] }).objects;
const objectByName = new Map(objects.map((o) => [o.name, o]));
const twinOf = (id: string) => id.replace(/_(left|right)$/, (_, s: string) => (s === "left" ? "_right" : "_left"));

describe("the cardiovascular ID list (M21 DX)", () => {
  it("has 632 IDs: the heart, 20 parts, 396 arteries and 215 veins; 625 with a mesh", () => {
    expect(entries).toHaveLength(632);
    const counts: Record<string, number> = {};
    for (const e of entries) counts[e.kind] = (counts[e.kind] ?? 0) + 1;
    expect(counts).toEqual({ heart: 1, heart_part: 20, artery: 396, vein: 215 });
    expect(entries.filter((e) => e.meshAvailable)).toHaveLength(625);
    const layerOf = { heart: "heart", heart_part: "heart", artery: "arteries", vein: "veins" } as const;
    for (const e of entries) expect(e.layer, e.id).toBe(layerOf[e.kind]);
  });

  it("IDs are unique snake_case, and collide with no other system's", () => {
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
    const taken = new Set(
      [...(boneIds as { id: string }[]), ...(softIds as { id: string }[]), ...(organIds as { id: string }[]), ...(lymphIds as { id: string }[])].map((e) => e.id),
    );
    for (const e of entries) {
      expect(e.id).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/);
      expect(taken.has(e.id), e.id).toBe(false);
      if (e.kind === "artery" || e.kind === "vein") expect(e.name, e.id).not.toMatch(/^(Left|Right) (?!colic|coronary|gastric|gastro-omental|inferolateral)/);
    }
  });

  it("the heart is a no-mesh parent of its 20 parts: 4 chambers, 5 papillary muscles, 11 leaflets by valve", () => {
    const heart = byId.get("heart")!;
    expect(heart).toMatchObject({ kind: "heart", meshAvailable: false, side: "midline" });
    const parts = heart.parts!.map((id) => byId.get(id)!);
    expect(parts).toHaveLength(20);
    for (const p of parts) expect(p).toMatchObject({ kind: "heart_part", parent: "heart", side: "midline" });
    const byType = (t: string) => parts.filter((p) => p.partType === t);
    expect(byType("chamber").map((p) => p.id).sort()).toEqual(["left_atrium", "left_ventricle", "right_atrium", "right_ventricle"]);
    expect(byType("papillary_muscle")).toHaveLength(5);
    const valves: Record<string, number> = {};
    for (const p of byType("leaflet")) valves[p.valve!] = (valves[p.valve!] ?? 0) + 1;
    expect(valves).toEqual({ tricuspid: 3, pulmonary: 3, mitral: 2, aortic: 3 });
    for (const p of parts) expect(p.valve !== undefined, p.id).toBe(p.partType === "leaflet");
    // The misfiled leaflet is the mitral valve's (QUESTIONS 174).
    expect(byId.get("posterior_leaflet_of_left_atrioventricular_valve")!.valve).toBe("mitral");
    expect(objectByName.get("Posterior leaflet of left atrioventricular valve")!.parent).toBe("Right atrioventricular valve.g");
    // The three parts the source lacks.
    expect(parts.filter((p) => !p.meshAvailable).map((p) => p.id).sort()).toEqual([
      "anterior_leaflet_of_left_atrioventricular_valve",
      "anterior_leaflet_of_right_atrioventricular_valve",
      "anterior_papillary_muscle_of_left_ventricle",
    ]);
    expect(entries.filter((e) => e.parent || e.parts).length).toBe(21);
  });

  it("a sided ID ends in its side and has a twin of the same name and kind, unless unpaired or missing", () => {
    const unpaired = mapping.policies.unpaired as Record<string, string>;
    for (const e of entries.filter((x) => x.side !== "midline")) {
      expect(e.id.endsWith(`_${e.side}`), e.id).toBe(true);
      const twin = byId.get(twinOf(e.id));
      if (e.id in unpaired) {
        expect(twin, e.id).toBeUndefined();
        continue;
      }
      expect(twin?.name, e.id).toBe(e.name);
      expect(twin?.kind, e.id).toBe(e.kind);
    }
    expect(Object.keys(unpaired)).toHaveLength(13);
  });

  it("the no-mesh vessels are the sides the source lacks, each with a reason", () => {
    const noMesh = entries.filter((e) => !e.meshAvailable && (e.kind === "artery" || e.kind === "vein")).map((e) => e.id).sort();
    expect(noMesh).toEqual([
      "descending_branch_of_lateral_circumflex_femoral_artery_right",
      "inferior_lobar_artery_of_lung_left",
      "superior_lobar_artery_of_lung_left",
    ]);
    for (const id of noMesh) expect(byId.get(twinOf(id))!.meshAvailable, id).toBe(true);
    expect(Object.keys(missing).sort()).toEqual(entries.filter((e) => !e.meshAvailable && e.id !== "heart").map((e) => e.id).sort());
    for (const reason of Object.values(missing)) expect(reason.length).toBeGreaterThan(20);
  });

  it("major vessels: the heart's, the branchy, the organ-named and major.json's, both sides alike", () => {
    expect(Object.keys(major).sort()).toEqual(entries.filter((e) => e.major).map((e) => e.id).sort());
    expect(Object.keys(major)).toHaveLength(173);
    for (const id of ["ascending_aorta", "pulmonary_trunk", "superior_vena_cava", "coronary_sinus", "right_coronary_artery", "superior_pulmonary_vein_left"])
      expect(major[id]!.join(" "), id).toMatch(/arises from|opens into/);
    expect(major.abdominal_aorta).toEqual(["10 vessel branches in the source"]);
    expect(major.renal_artery_left).toContain("names the kidney");
    for (const id of Object.keys(majorList.add)) expect(byId.get(id)?.major, id).toBe(true);
    for (const e of entries.filter((x) => x.side !== "midline" && byId.has(twinOf(x.id)))) expect(!!e.major, e.id).toBe(!!byId.get(twinOf(e.id))!.major);
    for (const e of entries.filter((x) => x.kind === "heart" || x.kind === "heart_part")) expect(e.major, e.id).toBeUndefined();
  });

  it("groups: the vessel's circuit, the heart's own", () => {
    const counts: Record<string, number> = {};
    for (const e of entries) counts[`${e.layer}:${e.group[0]}`] = (counts[`${e.layer}:${e.group[0]}`] ?? 0) + 1;
    expect(counts).toEqual({
      "heart:heart": 21,
      "arteries:coronary": 5,
      "arteries:pulmonary": 29,
      "arteries:systemic": 362,
      "veins:cardiac": 4,
      "veins:pulmonary": 20,
      "veins:systemic": 183,
      "veins:portal": 8,
    });
  });
});

describe("the mapping (M21 DX)", () => {
  it("every geometry object of collection 5 is mapped once or excluded with a reason", () => {
    const mapped = Object.values(map).flat();
    expect(new Set(mapped).size).toBe(mapped.length);
    for (const ids of Object.values(map)) expect(ids).toHaveLength(1);
    const accounted = new Set([...mapped, ...Object.keys(excluded)]);
    expect([...accounted].sort()).toEqual(objects.map((o) => o.name).sort());
    expect(objects).toHaveLength(676);
    for (const reason of Object.values(excluded)) expect(reason.length).toBeGreaterThan(20);
    expect(Object.keys(map).sort()).toEqual(entries.filter((e) => e.meshAvailable).map((e) => e.id).sort());
    expect(mapping.missingNoId).toEqual([]);
  });

  it("excludes the 4 garbled names, the 10 male-genital vessels and rule B's 37 fine curves", () => {
    const reasons = Object.entries(excluded);
    const garbled = reasons.filter(([, r]) => r.startsWith("garbled")).map(([n]) => n).sort();
    expect(garbled).toEqual(["????????", "?x.l", "?x.r", "Inferior vein of left ventricle (//Posterior '')"]);
    expect(reasons.filter(([, r]) => r.startsWith("male-genital"))).toHaveLength(10);
    const fine = reasons.filter(([, r]) => r.startsWith("rule B")).map(([n]) => n);
    expect(fine.sort()).toEqual(Object.keys(mapping.fine).sort());
    expect(fine).toHaveLength(37);
    for (const name of fine) expect(name).toMatch(/\b(intercostal|intrarenal|lumbar|subcostal|phrenic|septal|marginal)\b/i);
    // Whole words: the iliolumbar, musculophrenic and callosomarginal vessels stay.
    for (const id of ["iliolumbar_artery_left", "musculophrenic_artery_left", "callosomarginal_artery_left"]) expect(byId.has(id), id).toBe(true);
    expect(Object.keys(keepList.keep)).toEqual([]);
  });

  it("rule B's totals at 8 sides: rule A 640 curves and 851,208 triangles; 603 kept, 746,492", () => {
    const b = mapping.policies.ruleB;
    expect(b.ruleA).toEqual({ curves: 640, tris8: 851_208 });
    expect(b.fine).toEqual({ curves: 37, tris8: 104_716 });
    expect(b.kept.curves).toBe(603);
    expect(b.kept.tris8).toBe(746_492);
    const curves = Object.values(map).map(([s]) => objectByName.get(s!)!).filter((o) => o.type === "CURVE");
    expect(curves).toHaveLength(603);
    expect(curves.reduce((s, o) => s + o.rebuilt!["8/10"]!.tris, 0)).toBe(746_492);
    expect(curves.reduce((s, o) => s + o.rebuilt!["6/20"]!.tris, 0)).toBe(b.kept.tris6);
  });

  it("a named side agrees with the geometry (within 5 mm of the midline, on the named side)", () => {
    for (const [id, [source]] of Object.entries(map)) {
      const e = byId.get(id)!;
      if (e.side === "midline") continue;
      const o = objectByName.get(source!)!;
      // Source x: the patient's left is +X.
      expect(o.sideFromX === e.side || (o.sideFromX === "midline" && o.centroid[0]! > 0 === (e.side === "left")), id).toBe(true);
    }
    // Suffixes win; the class decides the layer, the heart's group the heart.
    for (const [id, [source]] of Object.entries(map)) {
      const side = /\.l$/.test(source!) ? "left" : /\.r$/.test(source!) ? "right" : null;
      if (side) expect(byId.get(id)!.side, id).toBe(side);
      const o = objectByName.get(source!)!;
      if (o.place === "vessel") expect(byId.get(id)!.kind).toBe(o.class);
      else expect(byId.get(id)!.kind).toBe("heart_part");
    }
  });

  it("the defect table: one spelling per segment, the prefix names, the crossed parents", () => {
    expect(map.insular_branches_of_middle_cerebral_artery_m2_segment_left).toEqual(["Insular branches of middle cerebral artery (M2-segment).l"]);
    expect(map.insular_branches_of_middle_cerebral_artery_m2_segment_right).toEqual(["Insular branches of middle cerebral artery (M2).r"]);
    expect(map.middle_cerebral_artery_m3_segment_left).toEqual(["Middle cerebral artery (M3 segment).l"]);
    expect(map.posterior_lateral_nasal_branches_of_sphenopalatine_artery_left).toEqual(["Posterior lateral nasal branches of sphenopalatine artery..l"]);
    expect(byId.get("left_colic_artery")!.side).toBe("midline");
    expect(byId.get("right_coronary_artery")!.side).toBe("midline");
    expect(byId.get("common_carotid_artery_left")!.name).toBe("Common carotid artery");
    expect(byId.get("anterior_segmental_artery_of_lung_left")!.name).toBe("Anterior segmental artery of lung");
    const crossed = Object.entries(parents).filter(([, p]) => p.crossed).map(([id]) => id).sort();
    expect(crossed).toEqual(["anterior_cerebral_artery_left", "cavernous_sinus_left", "obturator_artery_left"]);
    expect(Object.keys(mapping.policies.crossed).sort()).toEqual(["Anterior cerebral artery.l", "Cavernous sinus.l", "Obturator artery.l"]);
  });

  it("vessel-parents.json: every vessel with a mesh, its source parent as an ID, both sides for a sided one", () => {
    const vessels = entries.filter((e) => (e.kind === "artery" || e.kind === "vein") && e.meshAvailable);
    expect(Object.keys(parents).sort()).toEqual(vessels.map((e) => e.id).sort());
    for (const [id, p] of Object.entries(parents)) {
      const o = objectByName.get(map[id]![0]!)!;
      if (objectByName.has(o.parent)) {
        expect(p.sourceParent).toBe(o.parent);
        expect(p.parent === null || map[p.parent]![0] === o.parent, id).toBe(true);
      } else expect(p.parent, id).toBeNull();
      if (byId.get(id)!.side !== "midline") expect(p.sides, id).toBeDefined();
    }
  });
});
