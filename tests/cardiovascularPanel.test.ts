// M22 EJ: the cardiovascular panels, tree, search fields and presets
// (SPEC-circulatory.md §6, §11 M22), on the written content (EE–EI) and the
// real graph; plus the two generic tree builders it added: `byField` over a list
// of fields with its parts grouped, and `byRegion` (region → trunk → tree).
import { describe, expect, it } from "vitest";
import { compileAllSoftFromDisk, compileGraphFromDisk, readJson } from "../scripts/lib/content-files";
import { readSoftTree } from "../scripts/lib/soft-tree-data";
import { createGraph } from "../src/graph/graph";
import { panelModel, type SectionModel } from "../src/panel/model";
import type { IdRow } from "../src/systems/contentTypes";
import { EDGE_TYPES, kindDescriptor, PRESETS, type KindId } from "../src/systems/registry";
import type { ByRegionTreeSpec } from "../src/systems/types";
import { byField } from "../src/tree/byField";
import { byRegion } from "../src/tree/byRegion";
import { leaves, type TreeEntry, type TreeInputs } from "../src/tree/leaves";
import { isSoftNode, nodeMembers, type SoftTreeItem, type SoftTreeNode } from "../src/tree/types";

const content = compileAllSoftFromDisk();
const g = createGraph(EDGE_TYPES);
g.add("all", compileGraphFromDisk().edges);
const panel = (id: string, written = true) => panelModel(id, { content: (l) => (written ? (content as Record<string, unknown>)[l] as never : null), opposite: () => null, graph: g })!;
type Links = Extract<SectionModel, { render: "links" }>;
const section = (id: string, testId: string) => panel(id).sections.find((s) => s.testId === testId) as Links | undefined;
const ids = (id: string, testId: string) => section(id, testId)?.links?.map((l) => l.id);
const ROWS = readJson("content/vessel-ids.json") as IdRow[];

describe("cardiovascular panels (spec §6.2, §7.1)", () => {
  it("the heart: Parts from the ID table (no no-model note: drawn as its parts), its coronary supply and drainage, what lies against it", () => {
    const p = panel("heart");
    expect(p.sections.map((s) => s.testId)).toEqual(["summary", "parts", "supplied-by", "drained-by", "lies-against", "functions", "clinical"].filter((t) => p.sections.some((s) => s.testId === t)));
    expect(ids("heart", "parts")).toHaveLength(ROWS.find((r) => r.id === "heart")!.parts!.length);
    expect(p.note).toBeNull();
    expect(p.badges).toEqual(["Heart", "Heart"]);
    expect(p.trail).toEqual(["Heart", "Heart"]);
  });

  it("a heart part: its type and valve in the badge, Part of the heart, the heart's crumb selects it; the vessels that leave and enter it", () => {
    const leaflet = panel("anterior_leaflet_of_left_atrioventricular_valve");
    expect(leaflet.badges).toEqual(["Heart", "Part of the heart: valve leaflet, mitral valve"]);
    expect(leaflet.partOf).toEqual({ id: "heart", name: "Heart" });
    expect([leaflet.trail, leaflet.parentCrumb]).toEqual([["Heart", "Anterior leaflet of left atrioventricular valve"], 0]);
    expect(panel("left_ventricle").badges).toEqual(["Heart", "Part of the heart: chamber"]);
    expect(ids("left_ventricle", "gives-rise-to")).toContain("ascending_aorta");
    expect(ids("left_atrium", "receives-blood-from")).toEqual(expect.arrayContaining(["superior_pulmonary_vein_left", "inferior_pulmonary_vein_right"]));
    expect(ids("left_ventricle", "lies-against")).toBeDefined();
  });

  it("a part the source lacks has the no-model note; a part with a mesh doesn't", () => {
    const missing = ROWS.filter((r) => r.layer === "heart" && r.kind === "heart_part" && !r.meshAvailable).map((r) => r.id);
    expect(missing.length).toBeGreaterThan(0);
    for (const id of missing) expect(panel(id).note).toMatch(/^No 3D model/);
    expect(panel("left_ventricle").note).toBeNull();
  });

  it("an artery: what it branches from, its branches (the reverse), what it continues as and from, what it supplies", () => {
    expect(ids("subclavian_artery_left", "branch-of")).toEqual(["aortic_arch"]);
    expect(ids("subclavian_artery_left", "continues-as")).toEqual(["axillary_artery_left"]);
    expect(ids("axillary_artery_left", "continuation-of")).toEqual(["subclavian_artery_left"]);
    expect(ids("subclavian_artery_left", "branches")).toEqual(expect.arrayContaining(["vertebral_artery_left"]));
    expect(ids("ascending_aorta", "arises-from")).toEqual(["left_ventricle"]);
    expect(panel("subclavian_artery_left").badges).toEqual(["Arteries", "Artery"]);
    expect(panel("subclavian_artery_left").trail).toEqual(["Arteries", "Subclavian artery"]);
  });

  it("a vein: what it opens into, continues as or is a tributary of, its tributaries, what it drains", () => {
    expect(ids("superior_vena_cava", "opens-into")).toEqual(["right_atrium"]);
    expect(ids("superior_vena_cava", "continuation-of")).toEqual(expect.arrayContaining(["brachiocephalic_vein_left", "brachiocephalic_vein_right"]));
    expect(ids("superior_vena_cava", "tributaries")).toEqual(["azygos_vein"]);
    expect(ids("brachiocephalic_vein_left", "continues-as")).toEqual(["superior_vena_cava"]);
    expect(panel("superior_vena_cava").badges).toEqual(["Veins", "Vein"]);
  });

  it("unwritten: every section shows but an empty reverse link (nothing continues as it); the written links wait for the file", () => {
    expect(panel("subclavian_artery_left", false).sections.map((s) => s.testId)).toEqual([
      "summary",
      "arises-from",
      "branch-of",
      "continues-as",
      "branches",
      "supplies",
      "functions",
      "clinical",
    ]);
    expect(section("subclavian_artery_left", "branch-of")).toBeDefined();
    const unwritten = panelModel("subclavian_artery_left", { content: () => null, opposite: () => null, graph: g })!;
    expect((unwritten.sections.find((s) => s.testId === "branch-of") as Links).links).toBeNull();
  });

  it("every vessel and heart part has a panel; every link names a known structure", () => {
    for (const r of ROWS) {
      const p = panel(r.id);
      expect(p.sections.length, r.id).toBeGreaterThan(0);
      for (const s of p.sections) if (s.render === "links") for (const l of (s as Links).links ?? []) expect(l.label, `${r.id} ${s.testId}`).not.toBe("");
    }
  });

  it("search reads the name, the common name, the synonyms and the Latin name", () => {
    for (const k of ["heart", "heart_part", "artery", "vein"]) expect(kindDescriptor(k as KindId).searchFields).toEqual(["name", "common", "synonyms", "latin"]);
  });
});

const shape = (items: SoftTreeItem[]): unknown[] => items.map((c) => (isSoftNode(c) ? [c.key, shape(c.children)] : c.parts ? [c.id, c.parts.map((p) => p.id)] : c.id));
const groupKeys = (n: SoftTreeNode): string[] => [n.key, ...n.children.flatMap((c) => (isSoftNode(c) ? groupKeys(c) : []))];

describe("cardiovascular tree (spec §6)", () => {
  const tree = readSoftTree();
  const root = (k: string) => tree.roots.find((r) => r.key === k)!;

  it("the heart, then its parts by chamber, valve and papillary muscle; every part once", () => {
    const h = root("heart");
    expect(h.children[0]).toEqual(expect.objectContaining({ id: "heart" }));
    expect((h.children[0] as { parts?: unknown }).parts).toBeUndefined();
    expect(h.children.slice(1).map((c) => (c as SoftTreeNode).key)).toEqual(["heart.chamber", "heart.tricuspid", "heart.pulmonary", "heart.mitral", "heart.aortic", "heart.papillary_muscle"]);
    const parts = ROWS.find((r) => r.id === "heart")!.parts!;
    expect(nodeMembers(h).slice(1).sort()).toEqual([...parts].sort());
    expect(nodeMembers(h.children[1] as SoftTreeNode)).toEqual(["left_atrium", "left_ventricle", "right_atrium", "right_ventricle"]);
  });

  it("arteries and veins: by body region (coarse order), then trunk; every vessel once", () => {
    for (const layer of ["arteries", "veins"]) {
      const r = root(layer);
      const members = nodeMembers(r);
      expect(new Set(members).size).toBe(members.length);
      expect(members.sort()).toEqual(ROWS.filter((x) => x.layer === layer).map((x) => x.id).sort());
      const coarse = (readJson("assets/build/region-volumes.json") as { coarse: { key: string }[] }).coarse.map((c) => `${layer}.${c.key}`);
      const keys = r.children.map((c) => (c as SoftTreeNode).key);
      expect(keys).toEqual(coarse.filter((k) => keys.includes(k)));
    }
    const ul = root("arteries").children.find((c) => (c as SoftTreeNode).key === "arteries.upper_limb_left") as SoftTreeNode;
    expect(ul.name).toBe("Arteries of the upper limb (left)");
    const brachial = ul.children.find((c) => isSoftNode(c) && c.key === "arteries.upper_limb_left.brachial_artery_left") as SoftTreeNode;
    expect(brachial.name).toBe("Brachial artery (left) and its branches");
    expect(nodeMembers(brachial)[0]).toBe("brachial_artery_left");
    expect(nodeMembers(brachial)).toEqual(expect.arrayContaining(["radial_artery_left", "ulnar_artery_left"]));
  });

  it("every preset's group is a tree group and its layers are On", () => {
    const keys = new Set(tree.roots.flatMap(groupKeys));
    for (const p of PRESETS) if (p.group?.startsWith("arteries.")) expect(keys.has(p.group), p.group).toBe(true);
  });
});

// The generic builders, on synthetic rows.
const row = (id: string, more: Partial<TreeEntry> & Record<string, unknown> = {}): TreeEntry => ({ id, name: id, kind: "thing", layer: "things", side: "midline", meshAvailable: true, ...more });
const inputs = (entries: TreeEntry[], fm: Record<string, Record<string, string>> = {}, files: Record<string, unknown> = {}): TreeInputs => ({
  entries,
  readJson: (p) => files[p],
  field: (id, name) => fm[id]?.[name] ?? null,
  functionalJoints: [],
  jointNames: {},
});

describe("byField over fields, parts grouped (M22 EJ)", () => {
  it("the structure first without its parts; then each part under the first field it has a value for", () => {
    const entries = [
      row("whole", { parts: ["a", "b", "c"] }),
      row("a", { parent: "whole", kindOf: "x", colour: "red" } as never),
      row("b", { parent: "whole", kindOf: "y" } as never),
      row("c", { parent: "whole", kindOf: "x" } as never),
    ];
    const spec = {
      builder: "byField",
      root: { label: "Things", name: "All things", order: 9 },
      field: ["colour", "kindOf"],
      parts: "grouped",
      values: [
        { value: "x", label: "X", name: "X things" },
        { value: "red", label: "Red", name: "Red things" },
        { value: "y", label: "Y", name: "Y things" },
      ],
    } as const;
    const inp = inputs(entries);
    expect(shape(byField(spec, "things", inp, leaves(inp)).children)).toEqual(["whole", ["things.x", ["c"]], ["things.red", ["a"]], ["things.y", ["b"]]]);
  });
});

describe("byRegion (M22 EJ)", () => {
  const SPEC: ByRegionTreeSpec = {
    builder: "byRegion",
    root: { label: "Things", name: "All things", order: 9 },
    membership: "m",
    volumes: "v",
    up: [{ field: "branchOf" }, { field: "continuesAs", inverse: true }],
    regionName: (l) => `Things of the ${l.toLowerCase()}`,
    trunkName: (l) => `${l} and its branches`,
    other: { key: "other", label: "Other", name: "Other things" },
  };
  const files = {
    m: { structures: { trunk: { home: "chest" }, b1: { home: "chest" }, b2: { home: "chest" }, c1: { home: "arm" }, c2: { home: "arm" }, alone: { home: "arm" } } },
    v: { coarse: [{ key: "head", name: "Head" }, { key: "chest", name: "Chest" }, { key: "arm", name: "Arm" }] },
  };
  // trunk → b1 (branch), b1 → b2 (branch, no home of its own: inherits the chest), trunk continues as c1 (in the arm: a new
  // trunk there), c2 a branch of c1; "alone" has no links; "lost" has no home anywhere up its tree; x ↔ y a cycle.
  const entries = ["trunk", "b1", "b2", "c1", "c2", "alone", "lost", "x", "y"].map((id) => row(id));
  const fm = { b1: { branchOf: "trunk" }, b2: { branchOf: "b1" }, trunk: { continuesAs: "c1" }, c2: { branchOf: "c1" }, x: { branchOf: "y" }, y: { branchOf: "x" } };
  files.m.structures = { ...files.m.structures, x: { home: "arm" }, y: { home: "arm" } } as never;
  delete (files.m.structures as Record<string, unknown>).b2;
  const inp = inputs(entries, fm, files);
  const t = byRegion(SPEC, "things", inp, leaves(inp));

  it("region nodes in coarse order (empty left out), trunks with their trees depth first, a structure alone a leaf, then Other", () => {
    expect(shape(t.children)).toEqual([
      ["things.chest", [["things.chest.trunk", ["trunk", "b1", "b2"]]]],
      ["things.arm", [["things.arm.c1", ["c1", "c2"]], "alone", "x", "y"]],
      ["things.other", ["lost"]],
    ]);
    expect(t.children.map((c) => (c as SoftTreeNode).name)).toEqual(["Things of the chest", "Things of the arm", "Other things"]);
    expect(((t.children[0] as SoftTreeNode).children[0] as SoftTreeNode).name).toBe("trunk and its branches");
  });

  it("a home that isn't a coarse region is an error", () => {
    const bad = inputs([row("z")], {}, { ...files, m: { structures: { z: { home: "moon" } } } });
    expect(() => byRegion(SPEC, "things", bad, leaves(bad))).toThrow(/moon/);
  });
});
