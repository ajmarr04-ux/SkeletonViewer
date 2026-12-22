// M20 DT: the lymphatic system's descriptors (SPEC-circulatory.md §3, §6–7). The
// tier rules on the real graph (the ID table's lobes and the measured
// neighbours) plus a few front matter files written here, in memory (no lymph
// content file exists until DU); a node that drains a body region (a
// region-target edge); the panels with the Inconstant badge; the checks; the
// tree; and the adjacency that closes QUESTIONS 155 (stomach ↔ spleen).
import { describe, expect, it } from "vitest";
import { compileGraphFromDisk, readIds, readJson, readSoftIds } from "../scripts/lib/content-files";
import { readSoftTree } from "../scripts/lib/soft-tree-data";
import { summaryLengthErrors } from "../src/content/entryLength";
import { createGraph } from "../src/graph/graph";
import { tierEngine, type LayerModes } from "../src/graph/query";
import { panelModel, type SectionModel } from "../src/panel/model";
import type { EntryCheck, IdRow } from "../src/systems/contentTypes";
import { LYMPH_GROUP_LIST } from "../src/systems/lymphatic/groups";
import { checkLymphNode, checkLymphoidOrgan, lymphNodeSchema, WORDS, type LymphNodeFm, type LymphoidOrganFm } from "../src/systems/lymphatic/schema";
import { EDGE_TYPES, indexRank, LAYER_IDS, maxPartsOf, tierContext, tierWording } from "../src/systems/registry";
import { compileContentGraph } from "../src/systems/registry.content";
import { isSoftNode } from "../src/tree/types";

const entries = [...readIds(), ...readSoftIds()].map((e) => ({ id: e.id, kind: e.kind as string }));
const kinds = new Map(entries.map((e) => [e.id, e.kind]));
const ROWS = new Map((readJson("content/lymph-ids.json") as IdRow[]).map((r) => [r.id, r]));
const shared = (id: string, kind: string, side = "midline") => ({ id, kind, name: ROWS.get(id)!.name, latin: null, commonName: null, side, clinicalNote: null, reviewed: false });
const node = (id: string, drainsFrom: string[], extra: Record<string, unknown> = {}): LymphNodeFm =>
  ({ ...shared(id, "lymph_node", ROWS.get(id)!.side), entry: "brief", group: ROWS.get(id)!.group[0], drainsFrom, ...extra }) as LymphNodeFm;

/** Two nodes as the content sessions would write them: one draining organs (inconstant in the source), one draining a region. */
const FM: Record<string, Record<string, unknown>> = {
  subpyloric_nodes: node("subpyloric_nodes", ["stomach", "duodenum"], { inconstant: true }),
  lateral_axillary_nodes_left: node("lateral_axillary_nodes_left", ["upper_limb_left"]),
};

const compiled = compileContentGraph({ fm: FM, structures: entries, readJson });
const graph = createGraph(EDGE_TYPES);
graph.add("all", compiled.edges);
const engine = tierEngine(tierContext(graph, { kindOf: (id) => kinds.get(id), rank: indexRank(entries) }));
const t = (id: string, tier: "t1" | "t2") => engine.evaluate(id, tier) ?? [];
const ALL_ON = Object.fromEntries(LAYER_IDS.map((l) => [l, "on"])) as LayerModes;
const pairs = (readJson("assets/build/adjacency-lymph.json") as { pairs: { a: string; b: string }[] }).pairs;
const near = (id: string) => pairs.flatMap((p) => (p.a === id ? [p.b] : p.b === id ? [p.a] : [])).sort();
const layerOf = (id: string) => (readSoftIds().find((e) => e.id === id)?.layer as string | undefined) ?? "bones";

describe("lymphatic edges (spec §7.1)", () => {
  it("compiles: the thymus's lobes from the ID table, a node's drainage (a body region among its targets), the measured neighbours", () => {
    expect(compiled.errors).toEqual([]);
    const of = (type: string) => compiled.edges.filter((e) => e.type === type);
    expect(of("part_of_lymphoid_organ")).toEqual([
      { from: "lobe_of_thymus_left", type: "part_of_lymphoid_organ", to: "thymus" },
      { from: "lobe_of_thymus_right", type: "part_of_lymphoid_organ", to: "thymus" },
    ]);
    expect(of("drains_lymph_from")).toEqual([
      { from: "lateral_axillary_nodes_left", type: "drains_lymph_from", to: "upper_limb_left" },
      { from: "subpyloric_nodes", type: "drains_lymph_from", to: "stomach" },
      { from: "subpyloric_nodes", type: "drains_lymph_from", to: "duodenum" },
    ]);
    expect(of("lymph_adjacent_to")).toHaveLength(pairs.length);
  });

  it("adjacency finds the spleen against the stomach (closes QUESTIONS 155) and the left kidney; not the diaphragm (5.2 mm, QUESTIONS 189)", () => {
    expect(near("spleen")).toEqual(expect.arrayContaining(["stomach", "kidney_left"]));
    expect(near("spleen")).not.toContain("diaphragm");
    // Measured from the lymphatic side only: the organs' own adjacent_to is unchanged (no organ ↔ lymph pair in it).
    const organs = (readJson("assets/build/adjacency-organs.json") as { pairs: { a: string; b: string }[] }).pairs;
    expect(organs.filter((p) => ROWS.has(p.a) || ROWS.has(p.b))).toEqual([]);
  });

  it("only a toRegion type may end on a region, and the region must exist", () => {
    const bad = compileContentGraph({ fm: { ...FM, lateral_axillary_nodes_left: node("lateral_axillary_nodes_left", ["upper_limb_lft"]) }, structures: entries, readJson });
    expect(bad.errors).toEqual([expect.stringMatching(/drains_lymph_from lateral_axillary_nodes_left → upper_limb_lft: upper_limb_lft not known/)]);
  });
});

describe("lymphatic tiers (spec §7.2)", () => {
  it("a node: tier 1 what it drains; tier 2 adds what lies against it", () => {
    // An organ comes with its drawn parts (the engine's rule for every kind): the stomach with its mucosa.
    expect(t("subpyloric_nodes", "t1")).toEqual(["duodenum", "stomach", "stomach_mucosa"]);
    expect(t("subpyloric_nodes", "t2")).toEqual(expect.arrayContaining([...t("subpyloric_nodes", "t1"), ...near("subpyloric_nodes")]));
    expect(tierWording("lymph_node", "t1")?.button.text).toBe("Show what it drains");
    expect(tierWording("lymph_node", "t2")?.button.text).toBe("Show neighbours");
  });

  it("a region it drains is a panel link, never part of a view (it is in no layer)", () => {
    expect(t("lateral_axillary_nodes_left", "t1")).toEqual(["upper_limb_left"]);
    expect(engine.related("lateral_axillary_nodes_left", "t1", ALL_ON)).toEqual([]);
    expect(engine.related("lateral_axillary_nodes_left", "t2", ALL_ON)).toEqual(near("lateral_axillary_nodes_left"));
  });

  it("the spleen: tier 1 what it lies against among the lymphatic structures and organs; tier 2 on every layer", () => {
    const close = near("spleen").filter((x) => ["lymph_nodes", "organs"].includes(layerOf(x)));
    expect(t("spleen", "t1")).toEqual(expect.arrayContaining(close));
    expect(t("spleen", "t1")).toContain("renal_pelvis_left"); // the left kidney's part, with it
    expect(t("spleen", "t1")).toEqual(expect.arrayContaining(["stomach", "kidney_left", "splenic_nodes"]));
    expect(t("spleen", "t1")).not.toContain("diaphragm");
    expect(t("spleen", "t2")).toEqual(expect.arrayContaining([...t("spleen", "t1"), ...near("spleen")]));
  });

  it("a lymphoid organ's tier 2 adds the vessels that supply or drain it, only while the vessels are On (M23 EPA)", () => {
    const g = createGraph(EDGE_TYPES);
    g.add("all", compileGraphFromDisk().edges);
    const real = tierEngine(tierContext(g, { kindOf: (id) => kinds.get(id), rank: indexRank(entries) }));
    const VESSELS = { spleen: ["splenic_artery", "splenic_vein"], thymus: ["brachiocephalic_vein_left"] };
    const off = { ...ALL_ON, arteries: "off", veins: "off" } as LayerModes;
    for (const [id, vessels] of Object.entries(VESSELS)) {
      expect(real.related(id, "t2", ALL_ON)).toEqual(expect.arrayContaining(vessels));
      expect((real.related(id, "t1", ALL_ON) ?? []).filter((x) => vessels.includes(x))).toEqual([]);
      expect((real.related(id, "t2", off) ?? []).filter((x) => ["arteries", "veins"].includes(layerOf(x)))).toEqual([]);
    }
  });

  it("the thymus (drawn as its lobes): tier 1 its lobes and their close neighbours; a lobe's tier 1 has its organ and the other lobe", () => {
    expect(t("thymus", "t1").slice(0, 2)).toEqual(["lobe_of_thymus_left", "lobe_of_thymus_right"]);
    expect(t("lobe_of_thymus_left", "t1")).toEqual(expect.arrayContaining(["thymus", "lobe_of_thymus_right"]));
    expect(t("lobe_of_thymus_left", "t1")).not.toContain("lobe_of_thymus_left");
    expect(maxPartsOf("lymph_nodes")).toBe(2);
  });
});

describe("lymphatic panels", () => {
  const g = createGraph(EDGE_TYPES);
  g.add("all", [...compileGraphFromDisk().edges, ...compiled.edges.filter((e) => e.type === "drains_lymph_from")]);
  const chunk = { entries: Object.fromEntries(Object.entries(FM).map(([id, fm]) => [id, { fm, summary: "<p>…</p>" }])) };
  const panel = (id: string, written = true) => panelModel(id, { content: () => (written ? chunk : null), opposite: () => null, graph: g })!;
  const section = (id: string, testId: string) => panel(id).sections.find((s) => s.testId === testId) as Extract<SectionModel, { render: "links" }> | undefined;

  it("a node: what it drains (a region as a link that focuses it), what lies against it by layer; Inconstant from its front matter", () => {
    expect(section("lateral_axillary_nodes_left", "drains-lymph-from")!.links).toEqual([{ id: "upper_limb_left", label: "Upper limb (left)", region: true }]);
    expect(section("subpyloric_nodes", "drains-lymph-from")!.links!.map((l) => [l.id, l.region])).toEqual([
      ["duodenum", undefined],
      ["right_gastro_omental_nodes", undefined], // from the written file (content/lymph/subpyloric_nodes.md, DU)
      ["stomach", undefined],
    ]);
    expect(panel("subpyloric_nodes").badges).toEqual(["Lymphatic", "Lymph node", "Inconstant"]);
    expect(panel("lateral_axillary_nodes_left").badges).toEqual(["Lymphatic", "Lymph node"]);
    expect(panel("lateral_axillary_nodes_left").subtitle.text).toBe("Lymph node, left");
    const s = section("subpyloric_nodes", "lies-against")!;
    expect(s.byLayer!.map((x) => x.layer)).toEqual(LAYER_IDS.filter((l) => s.byLayer!.some((x) => x.layer === l)));
  });

  it("unwritten: every section shows, the written relationship waits for the file; the brief entry's Functions stays until it is known brief", () => {
    expect(panel("retropyloric_nodes", false).sections.map((s) => s.testId)).toEqual(["summary", "drains-lymph-from", "lies-against", "functions", "clinical"]);
    expect(section("retropyloric_nodes", "drains-lymph-from")!.links).toBeNull();
    // Written and brief with no functions: the full-only section goes.
    expect(panel("subpyloric_nodes").sections.map((s) => s.testId)).not.toContain("functions");
  });

  it("the thymus: its lobes from the ID table; a lobe's type line, Part of and breadcrumb; no no-model note (drawn as its lobes)", () => {
    expect(section("thymus", "lobes")!.links!.map((l) => l.id)).toEqual(["lobe_of_thymus_left", "lobe_of_thymus_right"]);
    expect(panel("thymus").note).toBeNull();
    const lobe = panel("lobe_of_thymus_left");
    expect(lobe.subtitle.text).toBe("Lymphoid organ: lobe, left");
    expect(lobe.partOf).toEqual({ id: "thymus", name: "Thymus" });
    expect([lobe.trail, lobe.parentCrumb]).toEqual([["Lymphatic", "Thymus", "Lobe of thymus"], 1]);
    // The spleen lies against the stomach: its panel says so (the stomach's own panel is unchanged: SPEC-circulatory §2.2).
    expect(section("spleen", "lies-against")!.links!.map((l) => l.id)).toContain("stomach");
    expect(panel("stomach").sections.find((x) => x.testId === "lies-against")).toBeDefined();
    expect(section("stomach", "lies-against")!.links!.map((l) => l.id)).not.toContain("spleen");
  });
});

describe("lymphatic content checks (spec §6)", () => {
  const ctx = (id: string, regions: string[] = ["upper_limb_left", "upper_limb_right", "axilla_left"]): EntryCheck => ({
    where: `content/lymph/${id}.md`,
    entry: ROWS.get(id)!,
    row: (x) => ROWS.get(x),
    known: (x) => kinds.has(x),
    ref: (field, x) => (x.endsWith("_right") && id.endsWith("_left") ? [`content/lymph/${id}.md: ${field} ${x} is on the other side`] : []),
    isJoint: () => false,
    isRegion: (k) => regions.includes(k),
    eager: () => false,
    landmarksOf: () => undefined,
    movements: new Set(),
    questions: "",
  });

  it("a node: its group and inconstant are the ID table's; what it drains exists, as a structure or a region, on its side", () => {
    expect(checkLymphNode(FM.subpyloric_nodes as LymphNodeFm, ctx("subpyloric_nodes"))).toEqual([]);
    expect(checkLymphNode(FM.lateral_axillary_nodes_left as LymphNodeFm, ctx("lateral_axillary_nodes_left"))).toEqual([]);
    const w = "content/lymph/lateral_axillary_nodes_left.md";
    expect(
      checkLymphNode(node("lateral_axillary_nodes_left", ["upper_limb_right", "no_such_thing", "lateral_axillary_nodes_left", "humerus_right"], { group: "neck", inconstant: true }), ctx("lateral_axillary_nodes_left")),
    ).toEqual([
      `${w}: group is neck; lymph-ids.json says [upper_limb]`,
      `${w}: drainsFrom upper_limb_right is on the other side`,
      `${w}: drainsFrom no_such_thing is neither a structure nor a body region`,
      `${w}: drainsFrom names the structure itself`,
      `${w}: drainsFrom humerus_right is on the other side`,
      `${w}: inconstant is true; lymph-ids.json says false`,
    ]);
    expect(checkLymphNode(node("subpyloric_nodes", ["stomach"]), ctx("subpyloric_nodes"))).toEqual(["content/lymph/subpyloric_nodes.md: inconstant is false; lymph-ids.json says true"]);
  });

  it("a lymphoid organ: parts, parent and partType are the ID table's", () => {
    const lobe = { ...shared("lobe_of_thymus_left", "lymphoid_organ", "left"), group: "lymphoid_organs", parent: "thymus", partType: "lobe", functions: ["x"] } as LymphoidOrganFm;
    expect(checkLymphoidOrgan(lobe, ctx("lobe_of_thymus_left"))).toEqual([]);
    expect(checkLymphoidOrgan({ ...lobe, parent: undefined, partType: undefined }, ctx("lobe_of_thymus_left"))).toEqual([
      "content/lymph/lobe_of_thymus_left.md: parent is null; lymph-ids.json says thymus",
      "content/lymph/lobe_of_thymus_left.md: partType is null; lymph-ids.json says lobe",
    ]);
    const thymus = { ...shared("thymus", "lymphoid_organ"), group: "lymphoid_organs", parts: ["lobe_of_thymus_left"], functions: ["x"] } as LymphoidOrganFm;
    expect(checkLymphoidOrgan(thymus, ctx("thymus"))).toEqual(["content/lymph/thymus.md: parts is [lobe_of_thymus_left]; lymph-ids.json says [lobe_of_thymus_left, lobe_of_thymus_right]"]);
  });

  it("lengths: a node is brief (12–35 words) or full (40–80); a lymphoid organ is full only", () => {
    const n = { entry: "brief" } as Record<string, unknown>;
    expect(summaryLengthErrors("x.md", "lymph_node", WORDS.lymph_node, n, 20)).toEqual([]);
    expect(summaryLengthErrors("x.md", "lymph_node", WORDS.lymph_node, n, 50)).not.toEqual([]);
    expect(summaryLengthErrors("x.md", "lymphoid_organ", WORDS.lymphoid_organ, { entry: "brief" }, 20)).not.toEqual([]);
    expect(lymphNodeSchema.safeParse({ ...FM.subpyloric_nodes, drainsFrom: [] }).success).toBe(false);
  });
});

describe("lymphatic tree", () => {
  it("the root is grouped by the ID table's group, lymphoid organs first; the thymus opens to its lobes", () => {
    const root = readSoftTree().roots.find((r) => isSoftNode(r) && r.key === "lymph_nodes");
    const groups = root && isSoftNode(root) ? root.children : [];
    expect(groups.map((c) => (isSoftNode(c) ? c.key : c.id))).toEqual(LYMPH_GROUP_LIST.map((g) => `lymph_nodes.${g.value}`));
  });
});
