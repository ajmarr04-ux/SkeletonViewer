// M22 ED: the cardiovascular relationships (SPEC-circulatory.md §6.2, §7.1–7.2).
// The edge types, the heart's parts from the ID table (with their groups), the
// measured `heart_adjacent_to`, and a small arterial and venous tree written
// here in memory as the content sessions will write it (no cardiovascular
// content file exists until EE); the tier rules on those edges; the schemas and
// the cross-file checks.
import { describe, expect, it } from "vitest";
import { readIds, readJson, readSoftIds } from "../scripts/lib/content-files";
import { summaryLengthErrors } from "../src/content/entryLength";
import { edgeTypeIndex } from "../src/graph/edgeTypes";
import { createGraph } from "../src/graph/graph";
import { tierEngine, type LayerModes } from "../src/graph/query";
import { heartGroupOf } from "../src/systems/cardiovascular/groups";
import {
  arteryLoops,
  arterySchema,
  checkArtery,
  checkHeart,
  checkHeartPart,
  checkVein,
  heartPartSchema,
  veinLoops,
  veinSchema,
  WORDS,
  type ArteryFm,
  type HeartPartFm,
  type VeinFm,
} from "../src/systems/cardiovascular/schema";
import type { EntryCheck, IdRow, LayerCheck } from "../src/systems/contentTypes";
import { EDGE_TYPES, indexRank, LAYER_IDS, maxPartsOf, tierContext, tierWording } from "../src/systems/registry";
import { compileContentGraph } from "../src/systems/registry.content";

const entries = [...readIds(), ...readSoftIds()].map((e) => ({ id: e.id, kind: e.kind as string }));
const kinds = new Map(entries.map((e) => [e.id, e.kind]));
const ROWS = new Map((readJson("content/vessel-ids.json") as IdRow[]).map((r) => [r.id, r]));
const shared = (id: string, kind: string) => ({ id, kind, name: ROWS.get(id)!.name, latin: null, commonName: null, side: ROWS.get(id)!.side, clinicalNote: null, reviewed: false });
const entry = (id: string) => (ROWS.get(id)!.major ? "full" : "brief");
const artery = (id: string, f: Partial<ArteryFm> = {}): ArteryFm => ({ ...shared(id, "artery"), entry: entry(id), supplies: [], ...f }) as ArteryFm;
const vein = (id: string, f: Partial<VeinFm> = {}): VeinFm => ({ ...shared(id, "vein"), entry: entry(id), drains: [], ...f }) as VeinFm;

/** The aorta, its first branches and the left upper limb's line; the superior vena cava's left tributaries; the coronary sinus. */
const FM: Record<string, ArteryFm | VeinFm> = {
  ascending_aorta: artery("ascending_aorta", { arisesFrom: "left_ventricle", continuesAs: "aortic_arch" }),
  left_coronary_artery: artery("left_coronary_artery", { branchOf: "ascending_aorta", supplies: ["left_ventricle", "left_atrium"] }),
  aortic_arch: artery("aortic_arch", { continuesAs: "thoracic_aorta" }),
  thoracic_aorta: artery("thoracic_aorta"),
  common_carotid_artery_left: artery("common_carotid_artery_left", { branchOf: "aortic_arch", supplies: ["sternocleidomastoid_left"] }),
  subclavian_artery_left: artery("subclavian_artery_left", { branchOf: "aortic_arch", continuesAs: "axillary_artery_left" }),
  axillary_artery_left: artery("axillary_artery_left", { continuesAs: "brachial_artery_left", supplies: ["pectoralis_minor_left"] }),
  brachial_artery_left: artery("brachial_artery_left", { supplies: ["biceps_brachii_left"] }),
  deep_brachial_artery_left: artery("deep_brachial_artery_left", { branchOf: "brachial_artery_left", supplies: ["triceps_brachii_left"] }),
  superior_vena_cava: vein("superior_vena_cava", { opensInto: "right_atrium" }),
  brachiocephalic_vein_left: vein("brachiocephalic_vein_left", { tributaryOf: "superior_vena_cava" }),
  subclavian_vein_left: vein("subclavian_vein_left", { tributaryOf: "brachiocephalic_vein_left" }),
  axillary_vein_left: vein("axillary_vein_left", { continuesAs: "subclavian_vein_left", drains: ["pectoralis_minor_left"] }),
  internal_jugular_vein_left: vein("internal_jugular_vein_left", { tributaryOf: "brachiocephalic_vein_left", drains: ["sternocleidomastoid_left"] }),
  coronary_sinus: vein("coronary_sinus", { opensInto: "right_atrium", drains: ["left_ventricle"] }),
  great_cardiac_vein: vein("great_cardiac_vein", { tributaryOf: "coronary_sinus", drains: ["left_ventricle", "left_atrium"] }),
};

const compiled = compileContentGraph({ fm: FM, structures: entries, readJson });
const graph = createGraph(EDGE_TYPES);
graph.add("all", compiled.edges);
const engine = tierEngine(tierContext(graph, { kindOf: (id) => kinds.get(id), rank: indexRank(entries) }));
const t = (id: string, tier: "t1" | "t2") => engine.evaluate(id, tier) ?? [];
const ALL_ON = Object.fromEntries(LAYER_IDS.map((l) => [l, "on"])) as LayerModes;
const pairs = (readJson("assets/build/adjacency-heart.json") as { pairs: { a: string; b: string }[] }).pairs;
const near = (id: string) => pairs.flatMap((p) => (p.a === id ? [p.b] : p.b === id ? [p.a] : [])).sort();
const HEART_PARTS = ROWS.get("heart")!.parts!;

describe("cardiovascular edge types (spec §7.1)", () => {
  it("nine types, every name unique across the systems (the branches and tributaries are 'has branch' and 'has tributary')", () => {
    const index = edgeTypeIndex(EDGE_TYPES);
    for (const id of ["part_of_heart", "branch_of", "tributary_of", "continues_as", "arises_from", "opens_into", "supplies", "drains_blood_from", "heart_adjacent_to"])
      expect(index.edgeType(id)?.shipsWithOwnSystem).toBe(true);
    expect(index.byLabel("has branch")?.type.id).toBe("branch_of");
    expect(index.byLabel("has tributary")?.type.id).toBe("tributary_of");
    // The organs keep "gives off" and "receives".
    expect(index.byLabel("gives off")?.type.id).toBe("branches_from");
    expect(index.byLabel("receives")?.type.id).toBe("drains_into");
  });

  it("compiles: the heart's 20 parts from the ID table with their group, the written vessels, the measured neighbours", () => {
    expect(compiled.errors).toEqual([]);
    const of = (type: string) => compiled.edges.filter((e) => e.type === type);
    expect(of("part_of_heart").map((e) => e.from).sort()).toEqual([...HEART_PARTS].sort());
    const group = (id: string) => of("part_of_heart").find((e) => e.from === id)!.meta!.group;
    expect(group("left_ventricle")).toBe("chambers");
    expect(group("posterior_leaflet_of_left_atrioventricular_valve")).toBe("mitral"); // QUESTIONS 174: misfiled in the source
    expect(group("inferior_papillary_muscle_of_left_ventricle")).toBe("mitral"); // QUESTIONS 186
    expect(group("septal_papillary_muscle_of_right_ventricle")).toBe("tricuspid");
    expect(group("non_coronary_leaflet")).toBe("aortic");
    expect(of("branch_of")).toContainEqual({ from: "subclavian_artery_left", type: "branch_of", to: "aortic_arch" });
    expect(of("arises_from")).toEqual([{ from: "ascending_aorta", type: "arises_from", to: "left_ventricle" }]);
    expect(of("opens_into").map((e) => e.from).sort()).toEqual(["coronary_sinus", "superior_vena_cava"]);
    expect(of("drains_blood_from")).toContainEqual({ from: "great_cardiac_vein", type: "drains_blood_from", to: "left_atrium" });
    expect(of("heart_adjacent_to")).toHaveLength(pairs.length);
  });

  it("every heart part has a group; a row without one is the ID table's error", () => {
    for (const id of HEART_PARTS) expect(heartGroupOf(ROWS.get(id)!), id).not.toBeNull();
    expect(heartGroupOf({ id: "x", partType: "leaflet" })).toBeNull();
  });

  it("the heart is measured against every layer, its parts against each other, and nothing else is a source", () => {
    expect(near("left_atrium")).toEqual(expect.arrayContaining(["oesophagus", "pleura", "left_ventricle"]));
    expect(near("left_ventricle")).toEqual(expect.arrayContaining(["diaphragm", "right_ventricle", "ascending_aorta"]));
    const heart = new Set(HEART_PARTS);
    expect(pairs.filter((p) => !heart.has(p.a) && !heart.has(p.b))).toEqual([]);
  });
});

describe("cardiovascular tiers (spec §7.2)", () => {
  it("the heart: tier 1 the vessels from or into its chambers; tier 2 + its coronary vessels and what lies against it, not its own parts", () => {
    expect(t("heart", "t1")).toEqual(["ascending_aorta", "coronary_sinus", "superior_vena_cava"]);
    const t2 = t("heart", "t2");
    expect(t2.slice(0, 3)).toEqual(t("heart", "t1"));
    expect(t2).toEqual(expect.arrayContaining(["left_coronary_artery", "great_cardiac_vein", "oesophagus", "diaphragm"]));
    for (const p of HEART_PARTS) expect(t2).not.toContain(p);
    expect(maxPartsOf("heart")).toBe(20);
    expect(tierWording("heart", "t1")?.button.text).toBe("Show great vessels");
  });

  it("a heart part: tier 1 its group and its vessels; tier 2 + what lies against it", () => {
    expect(t("left_ventricle", "t1")).toEqual(["ascending_aorta", "left_atrium", "right_atrium", "right_ventricle"]);
    expect(t("right_atrium", "t1")).toEqual(["coronary_sinus", "left_atrium", "left_ventricle", "right_ventricle", "superior_vena_cava"]);
    expect(t("anterior_leaflet_of_left_atrioventricular_valve", "t1")).toEqual([
      "anterior_papillary_muscle_of_left_ventricle",
      "inferior_papillary_muscle_of_left_ventricle",
      "posterior_leaflet_of_left_atrioventricular_valve",
    ]);
    expect(t("non_coronary_leaflet", "t1")).toEqual(["left_coronary_leaflet", "right_coronary_leaflet"]);
    expect(t("left_atrium", "t2")).toEqual(expect.arrayContaining([...t("left_atrium", "t1"), ...near("left_atrium")]));
    expect(t("left_atrium", "t2")).not.toContain("heart");
  });

  it("an artery: tier 1 'Show branches' (its parent or chamber, its branches, its continuation both ways)", () => {
    expect(t("subclavian_artery_left", "t1")).toEqual(["aortic_arch", "axillary_artery_left"]);
    expect(t("aortic_arch", "t1")).toEqual(["ascending_aorta", "common_carotid_artery_left", "subclavian_artery_left", "thoracic_aorta"]);
    expect(t("ascending_aorta", "t1")).toEqual(["aortic_arch", "left_coronary_artery", "left_ventricle"]);
    expect(tierWording("artery", "t1")?.button.text).toBe("Show branches");
    expect(tierWording("artery", "t2")?.button.text).toBe("Show territory");
  });

  it("an artery: tier 2 'Show territory' (the whole downstream tree and everything it and the tree supply), never upstream", () => {
    const t2 = t("subclavian_artery_left", "t2");
    expect(t2.slice(0, 2)).toEqual(t("subclavian_artery_left", "t1"));
    expect(t2.slice(2)).toEqual(["biceps_brachii_left", "brachial_artery_left", "deep_brachial_artery_left", "pectoralis_minor_left", "triceps_brachii_left"]);
    // The aorta's tier 2 is the whole arterial tree written here (spec §7.2's cap check is EL's).
    expect(t("ascending_aorta", "t2")).toEqual(expect.arrayContaining(["thoracic_aorta", "deep_brachial_artery_left", "triceps_brachii_left", "left_atrium"]));
    // What it supplies is drawn when its layer shows; the muscles Off leave them out.
    expect(engine.related("subclavian_artery_left", "t2", { ...ALL_ON, muscles: "off" })).not.toContain("biceps_brachii_left");
  });

  it("a vein: tier 1 'Show tributaries'; tier 2 'Show drainage area' (the whole upstream tree and what it drains)", () => {
    expect(t("subclavian_vein_left", "t1")).toEqual(["axillary_vein_left", "brachiocephalic_vein_left"]);
    expect(t("superior_vena_cava", "t1")).toEqual(["brachiocephalic_vein_left", "right_atrium"]);
    const t2 = t("brachiocephalic_vein_left", "t2");
    expect(t2.slice(0, 3)).toEqual(t("brachiocephalic_vein_left", "t1"));
    expect(t2.slice(3)).toEqual(["axillary_vein_left", "pectoralis_minor_left", "sternocleidomastoid_left"]);
    expect(t("great_cardiac_vein", "t2")).toEqual(["coronary_sinus", "left_atrium", "left_ventricle"]);
    expect(tierWording("vein", "t1")?.button.text).toBe("Show tributaries");
    expect(tierWording("vein", "t2")?.button.text).toBe("Show drainage area");
  });
});

describe("cardiovascular front matter (spec §6.2)", () => {
  const ref = (where: string, self: string) => (field: string, x: string) =>
    !kinds.has(x) ? [`${where}: ${field} ${x} doesn't exist`] : x.endsWith("_right") && self.endsWith("_left") ? [`${where}: ${field} ${x} is on the other side`] : [];
  const ctx = (id: string, folder = "arteries"): EntryCheck => ({
    where: `content/${folder}/${id}.md`,
    entry: ROWS.get(id)!,
    row: (x) => ROWS.get(x),
    known: (x) => kinds.has(x),
    ref: ref(`content/${folder}/${id}.md`, id),
    isJoint: () => false,
    isRegion: () => false,
    eager: () => false,
    landmarksOf: () => undefined,
    movements: new Set(),
    questions: "",
  });

  it("the schemas: an artery supplies, a vein drains; a heart part's valve is one of four; brief or full for the vessels", () => {
    expect(arterySchema.safeParse(FM.subclavian_artery_left).success).toBe(true);
    expect(veinSchema.safeParse(FM.subclavian_vein_left).success).toBe(true);
    expect(arterySchema.safeParse({ ...FM.subclavian_artery_left, drains: [] }).success).toBe(false);
    expect(veinSchema.safeParse({ ...FM.subclavian_vein_left, supplies: [] }).success).toBe(false);
    expect(arterySchema.safeParse({ ...FM.subclavian_artery_left, entry: undefined }).success).toBe(false);
    const leaflet = { ...shared("non_coronary_leaflet", "heart_part"), partType: "leaflet", valve: "aortic", functions: ["Closes the aortic valve"] };
    expect(heartPartSchema.safeParse(leaflet).success).toBe(true);
    expect(heartPartSchema.safeParse({ ...leaflet, valve: "bicuspid" }).success).toBe(false);
    expect(summaryLengthErrors("x.md", "artery", WORDS.artery, { entry: "brief" }, 20)).toEqual([]);
    expect(summaryLengthErrors("x.md", "artery", WORDS.artery, { entry: "brief" }, 50)).not.toEqual([]);
  });

  it("checks: every written vessel above passes", () => {
    for (const [id, fm] of Object.entries(FM)) expect((fm.kind === "artery" ? checkArtery(fm as ArteryFm, ctx(id)) : checkVein(fm as VeinFm, ctx(id, "veins"))), id).toEqual([]);
  });

  it("checks: the entry length follows `major`; targets of the right kind, side and number", () => {
    const where = "content/arteries/deep_brachial_artery_left.md";
    const bad = (f: Partial<ArteryFm>) => checkArtery(artery("deep_brachial_artery_left", f), ctx("deep_brachial_artery_left"));
    expect(bad({ entry: "full" })).toEqual([`${where}: entry is full; a minor vessel's is brief (vessel-ids.json)`]);
    expect(bad({ branchOf: "axillary_vein_left" })).toEqual([`${where}: branchOf axillary_vein_left is a vein, not an artery`]);
    expect(bad({ branchOf: "deep_brachial_artery_left" })).toEqual([`${where}: branchOf names the vessel itself`]);
    expect(bad({ branchOf: "brachial_artery_right" })).toEqual([`${where}: branchOf brachial_artery_right is on the other side`]);
    expect(bad({ branchOf: "brachial_artery_left", arisesFrom: "left_ventricle" })[0]).toMatch(/not both/);
    expect(bad({ arisesFrom: "non_coronary_leaflet" })).toEqual([`${where}: arisesFrom non_coronary_leaflet is not a chamber of the heart`]);
    expect(bad({ continuesAs: "biceps_brachii_left" })).toEqual([`${where}: continuesAs biceps_brachii_left is not a vessel, not an artery`]);
    expect(bad({ supplies: ["triceps_brachii_left", "triceps_brachii_left"] })).toEqual([`${where}: supplies lists triceps_brachii_left twice`]);
    expect(bad({ supplies: ["brachial_artery_left"] })[0]).toMatch(/supplies brachial_artery_left is an artery/);
    expect(bad({ supplies: ["triceps_brachi_left"] })).toEqual([`${where}: supplies triceps_brachi_left doesn't exist`]);
    // The coronary arteries supply the heart's parts.
    expect(checkArtery(FM.left_coronary_artery as ArteryFm, ctx("left_coronary_artery"))).toEqual([]);
    const v = checkVein(vein("coronary_sinus", { opensInto: "right_atrium", tributaryOf: "great_cardiac_vein" }), ctx("coronary_sinus", "veins"));
    expect(v[0]).toMatch(/not both/);
  });

  it("checks: the heart's parts and a part's type and valve are the ID table's", () => {
    const heart = { ...shared("heart", "heart"), parts: HEART_PARTS.slice(1), functions: ["Pumps blood"] };
    expect(checkHeart(heart as never, ctx("heart", "heart"))[0]).toMatch(/parts is/);
    expect(checkHeart({ ...heart, parts: [...HEART_PARTS].reverse() } as never, ctx("heart", "heart"))).toEqual([]);
    const part = { ...shared("left_coronary_leaflet", "heart_part"), partType: "leaflet", valve: "pulmonary", functions: ["x"] } as HeartPartFm;
    expect(checkHeartPart(part, ctx("left_coronary_leaflet", "heart"))).toEqual(["content/heart/left_coronary_leaflet.md: valve is pulmonary; vessel-ids.json says aortic"]);
    expect(checkHeartPart({ ...part, valve: "aortic" }, ctx("left_coronary_leaflet", "heart"))).toEqual([]);
  });

  it("the layer checks: branching and continuation never loop", () => {
    const layer = (fm: Record<string, unknown>): LayerCheck => ({ rows: [], parsed: new Map(Object.entries(fm)), allowMissing: true, opposite: () => null, input: {} });
    expect(arteryLoops(layer(FM))).toEqual([]);
    expect(veinLoops(layer(FM))).toEqual([]);
    const loop = { ...FM, aortic_arch: artery("aortic_arch", { continuesAs: "thoracic_aorta", branchOf: "subclavian_artery_left" }) };
    expect(arteryLoops(layer(loop))).toEqual(["artery: branchOf / continuesAs loop: aortic_arch → subclavian_artery_left → aortic_arch"]);
    expect(veinLoops(layer({ ...FM, superior_vena_cava: vein("superior_vena_cava", { tributaryOf: "subclavian_vein_left" }) }))).toHaveLength(1);
  });
});
