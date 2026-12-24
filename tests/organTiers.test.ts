// M17 CX: the organs system's runtime descriptors (SPEC-organs.md §6.2, §7.2;
// plan step 4). The tier rules on the real graph (the ID table's parts and the
// measured neighbours) plus a few front matter files written here, in memory
// (no organ content file exists yet): a lobe, a segmental bronchus, the
// thyroid, the pleura. Then the panels, the tree's groups and the presets.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compileGraphFromDisk, readIds, readJson, readSoftIds } from "../scripts/lib/content-files";
import { readSoftTree } from "../scripts/lib/soft-tree-data";
import { createGraph } from "../src/graph/graph";
import { tierEngine } from "../src/graph/query";
import { panelModel, type SectionModel } from "../src/panel/model";
import { ORGAN_PART_TYPE_LIST, ORGAN_SYSTEM_LIST } from "../src/systems/organs/systems";
import { EDGE_TYPES, indexRank, LAYER_IDS, maxPartsOf, presetDescriptor, presetModes, tierContext, tierWording } from "../src/systems/registry";
import { compileContentGraph } from "../src/systems/registry.content";
import { isSoftNode } from "../src/tree/types";

type Row = { id: string; kind: string; parent?: string | null; parts?: string[]; group?: string[]; meshAvailable: boolean };
const ORGAN_IDS = JSON.parse(readFileSync("content/organ-ids.json", "utf8")) as Row[];

const entries = [...readIds(), ...readSoftIds()].map((e) => ({ id: e.id, kind: e.kind as string }));
const kinds = new Map(entries.map((e) => [e.id, e.kind]));
const shared = (id: string, kind: string, name: string, side = "left") => ({ id, kind, name, latin: null, commonName: null, side, clinicalNote: null, reviewed: false });
const duct = (id: string, name: string, branchesFrom: string[], extra: Record<string, unknown> = {}) => ({
  ...shared(id, "duct", name),
  organSystem: ["respiratory"],
  branchesFrom,
  functions: ["Carries air"],
  ...extra,
});
/** A corner of the left bronchial tree and the pleura, as the content sessions would write them. */
const FM: Record<string, Record<string, unknown>> = {
  main_bronchus_left: duct("main_bronchus_left", "Left main bronchus", [], { continuousWith: ["trachea"] }),
  superior_lobar_bronchus_left: duct("superior_lobar_bronchus_left", "Left superior lobar bronchus", ["main_bronchus_left"]),
  inferior_lobar_bronchus_left: duct("inferior_lobar_bronchus_left", "Left inferior lobar bronchus", ["main_bronchus_left"]),
  anterior_segmental_bronchus_left: duct("anterior_segmental_bronchus_left", "Left anterior segmental bronchus", ["superior_lobar_bronchus_left"]),
  apicoposterior_segmental_bronchus_left: duct("apicoposterior_segmental_bronchus_left", "Left apicoposterior segmental bronchus", ["superior_lobar_bronchus_left"]),
  pleura: { ...shared("pleura", "membrane", "Pleura", "midline"), covers: ["lung_left", "lung_right"], functions: ["Lets the lungs slide"] },
};

const engineOf = (fm: Record<string, Record<string, unknown>>) => {
  const compiled = compileContentGraph({ fm, structures: entries, readJson });
  expect(compiled.errors).toEqual([]);
  const graph = createGraph(EDGE_TYPES);
  graph.add("all", compiled.edges);
  return tierEngine(tierContext(graph, { kindOf: (id) => kinds.get(id), rank: indexRank(entries) }));
};
const engine = engineOf(FM);
const bare = engineOf({});
const t = (id: string, tier: "t1" | "t2", e = engine) => e.evaluate(id, tier) ?? [];
const near = (id: string) => {
  const pairs = (readJson("assets/build/adjacency-organs.json") as { pairs: { a: string; b: string }[] }).pairs;
  return pairs.flatMap((p) => (p.a === id ? [p.b] : p.b === id ? [p.a] : [])).sort();
};

describe("organ tiers (spec §6.2)", () => {
  it("a lobe: tier 1 is its lung and the lung's other lobes; tier 2 adds what it lies against (its bronchi among them)", () => {
    expect(t("superior_lobe_lung_left", "t1")).toEqual(["inferior_lobe_lung_left", "lung_left"]);
    const t2 = t("superior_lobe_lung_left", "t2");
    expect(t2.slice(0, 2)).toEqual(["inferior_lobe_lung_left", "lung_left"]);
    expect(new Set(t2.slice(2))).toEqual(new Set(near("superior_lobe_lung_left").filter((x) => x !== "inferior_lobe_lung_left")));
    expect(t2).toEqual(expect.arrayContaining(["anterior_segmental_bronchus_left", "rib_3_left", "pleura"]));
  });

  it("a lung (drawn as its lobes): tier 1 its lobes; tier 2 adds its lobes' neighbours and the pleura that covers it", () => {
    expect(t("lung_left", "t1")).toEqual(["inferior_lobe_lung_left", "superior_lobe_lung_left"]);
    const t2 = t("lung_left", "t2");
    expect(t2).toContain("pleura");
    expect(t2).toContain("diaphragm");
    expect(new Set(t2.slice(2))).toEqual(new Set([...near("inferior_lobe_lung_left"), ...near("superior_lobe_lung_left"), "pleura"].filter((x) => !x.endsWith("lobe_lung_left"))));
  });

  it("a segmental bronchus: tier 1 one level up and down; tier 2 the line up to the main bronchus, never across to its siblings", () => {
    expect(t("anterior_segmental_bronchus_left", "t1")).toEqual(["superior_lobar_bronchus_left"]);
    expect(t("superior_lobar_bronchus_left", "t1")).toEqual(["anterior_segmental_bronchus_left", "apicoposterior_segmental_bronchus_left", "main_bronchus_left"]);
    const t2 = t("anterior_segmental_bronchus_left", "t2");
    expect(t2).toContain("main_bronchus_left");
    // One walk both ways would come back down the main bronchus to the inferior lobar bronchus and the sibling.
    for (const x of ["inferior_lobar_bronchus_left", "apicoposterior_segmental_bronchus_left"]) if (!near("anterior_segmental_bronchus_left").includes(x)) expect(t2).not.toContain(x);
    // The main bronchus's tier 2: its whole tree below it, and the trachea it's continuous with (tier 1).
    expect(t("main_bronchus_left", "t1")).toEqual(["inferior_lobar_bronchus_left", "superior_lobar_bronchus_left", "trachea"]);
    expect(t("main_bronchus_left", "t2")).toEqual(expect.arrayContaining(["anterior_segmental_bronchus_left", "apicoposterior_segmental_bronchus_left"]));
  });

  it("the thyroid: tier 1 its neighbours on the organs layer; tier 2 adds them on every layer", () => {
    const t1 = t("thyroid_gland", "t1");
    expect(t1).toEqual(near("thyroid_gland").filter((x) => kinds.get(x) && ["organ", "organ_part", "duct", "gland"].includes(kinds.get(x)!)));
    expect(t1).toContain("trachea");
    const t2 = t("thyroid_gland", "t2");
    expect(t2.slice(0, t1.length)).toEqual(t1);
    expect(new Set(t2)).toEqual(new Set(near("thyroid_gland")));
  });

  it("the pleura: tier 1 what it covers (the lungs, with their lobes); tier 2 adds what they lie against", () => {
    expect(t("pleura", "t1")).toEqual(["inferior_lobe_lung_left", "inferior_lobe_lung_right", "lung_left", "lung_right", "middle_lobe_lung_right", "superior_lobe_lung_left", "superior_lobe_lung_right"]);
    const t2 = t("pleura", "t2");
    expect(t2).toEqual(expect.arrayContaining(["diaphragm", "rib_5_left", "rib_5_right"]));
    expect(t("pleura", "t1", bare)).toEqual([]);
  });

  it("an organ's connections are its parts' too (the pharynx's portions)", () => {
    const fm = { laryngopharynx: { ...shared("laryngopharynx", "organ_part", "Laryngopharynx", "midline"), partType: "portion", parent: "pharynx", continuousWith: ["oesophagus"], functions: ["x"] } };
    expect(t("pharynx", "t1", engineOf(fm))).toEqual(["laryngopharynx", "nasopharynx", "oesophagus", "oropharynx"]);
  });

  it("is worded Show connections / Show neighbours for every organ kind", () => {
    for (const k of ["organ", "organ_part", "duct", "gland", "membrane"]) {
      expect(tierWording(k, "t1")!.button.text, k).toBe("Show connections");
      expect(tierWording(k, "t2")!.button.text, k).toBe("Show neighbours");
    }
  });

  it("nested parts: the most parts any organ has (the colon's 9) is the selection's outline count", () => {
    expect(Math.max(...ORGAN_IDS.map((e) => e.parts?.length ?? 0))).toBe(maxPartsOf("organs"));
    // Every part's partType has a label.
    const labels = new Set<string>(ORGAN_PART_TYPE_LIST.map((p) => p.id));
    for (const e of ORGAN_IDS) if (e.kind === "organ_part") expect(labels.has((e as { partType?: string }).partType!), e.id).toBe(true);
  });
});

describe("organ panels (spec §7.2)", () => {
  const g = createGraph(EDGE_TYPES);
  g.add("all", compileGraphFromDisk().edges);
  const panel = (id: string) => panelModel(id, { content: () => null, opposite: () => null, graph: g })!;
  const section = (id: string, testId: string) => panel(id).sections.find((s) => s.testId === testId) as Extract<SectionModel, { render: "links" }> | undefined;

  it("shows every section while unwritten: the parts and the measured neighbours are real, written relationships wait for the file", () => {
    const lung = panel("lung_left");
    // "Covered by" is a reverse relationship, shown once the pleura's file says it covers the lung (M17 DA); so is "Nerve supply" (M25 FB).
    expect(lung.sections.map((s) => s.testId)).toEqual(["summary", "parts", "organ-system", "continuous-with", "drains-into", "covered-by", "lies-against", "nerve-supply", "functions", "clinical"]);
    expect(section("lung_left", "covered-by")!.links!.map((l) => l.id)).toEqual(["pleura"]);
    expect(section("lung_left", "parts")!.links!.map((l) => l.id)).toEqual(["inferior_lobe_lung_left", "superior_lobe_lung_left"]);
    expect(section("lung_left", "continuous-with")!.links).toBeNull();
  });

  it("lies against, grouped by layer in registry order", () => {
    const s = section("kidney_left", "lies-against")!;
    const layers = s.byLayer!.map((x) => x.layer);
    expect(layers).toEqual(LAYER_IDS.filter((l) => layers.includes(l)));
    expect(s.byLayer!.find((x) => x.layer === "muscles")!.links.map((l) => l.id)).toEqual(expect.arrayContaining(["psoas_major_left", "quadratus_lumborum_left"]));
    expect(s.links).toEqual(s.byLayer!.flatMap((x) => x.links));
  });

  it("the no-model note: the ileum (no mesh) has it, a lung (drawn as its lobes) doesn't", () => {
    expect(panel("ileum").note).toMatch(/No 3D model/);
    expect(panel("lung_left").note).toBeNull();
    expect(panel("lung_left").meshAvailable).toBe(true);
  });

  it("chrome: a part's type line and breadcrumb name its organ", () => {
    const lobe = panel("superior_lobe_lung_left");
    expect(lobe.subtitle.text).toBe("Organ part: lobe, left");
    expect(lobe.partOf).toEqual({ id: "lung_left", name: expect.any(String) });
    expect(lobe.trail[0]).toBe("Organs");
    expect(lobe.parentCrumb).toBe(1);
    expect(panel("trachea").badges).toEqual(["Organs", "Duct or airway"]);
  });
});

describe("tree and presets (spec §7.2)", () => {
  it("the organs' root is grouped by organ system, in the spec's order; the pharynx is under two", () => {
    const root = readSoftTree().roots.find((r) => isSoftNode(r) && r.key === "organs");
    expect(root && isSoftNode(root) ? root.children.map((c) => (isSoftNode(c) ? c.key : c.id)) : []).toEqual(ORGAN_SYSTEM_LIST.map((s) => `organs.${s.value}`));
  });

  it("Organs turns the organs On and the membranes Off; each organ system isolates its group with the organs On", () => {
    expect(Object.entries(presetModes("organs")).filter(([, m]) => m !== "off")).toEqual([["organs", "on"]]);
    for (const s of ORGAN_SYSTEM_LIST) {
      const p = presetDescriptor(s.value);
      expect({ label: p.label, group: p.group }).toEqual({ label: s.label, group: `organs.${s.value}` });
      expect(Object.entries(presetModes(s.value)).filter(([, m]) => m !== "off")).toEqual([["organs", "on"]]);
    }
  });
});
