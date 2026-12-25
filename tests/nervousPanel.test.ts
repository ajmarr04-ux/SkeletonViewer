// M25 FA: the nerves' panels, search fields, tree and presets (SPEC-nervous.md
// §5.5), on the written content (EX–EZ) and the real graph; plus what the
// generic code gained: `byField` by trunk with a network, and body regions under
// a heading of their own in links grouped by layer.
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compileAllSoftFromDisk, compileGraphFromDisk, readJson } from "../scripts/lib/content-files";
import { readSoftTree } from "../scripts/lib/soft-tree-data";
import { createGraph } from "../src/graph/graph";
import { panelModel, type SectionModel } from "../src/panel/model";
import { isRegionKey, locatedInEdges, membersOf } from "../src/regions/index";
import type { IdRow } from "../src/systems/contentTypes";
import { EDGE_TYPES, kindDescriptor, LOCATED_IN, PRESETS, type KindId } from "../src/systems/registry";
import { nerves as nervesLayer } from "../src/systems/nervous/nerves/layer";
import type { ByFieldTreeSpec } from "../src/systems/types";
import { byField } from "../src/tree/byField";
import { leaves, type TreeEntry, type TreeInputs } from "../src/tree/leaves";
import { isSoftNode, nodeMembers, type SoftTreeItem, type SoftTreeNode } from "../src/tree/types";

const content = compileAllSoftFromDisk();
const g = createGraph(EDGE_TYPES);
g.add("all", compileGraphFromDisk().edges);
g.add("regions", locatedInEdges(LOCATED_IN));
const panel = (id: string, written = true) => panelModel(id, { content: (l) => (written ? ((content as Record<string, unknown>)[l] as never) : null), opposite: () => null, graph: g })!;
type Links = Extract<SectionModel, { render: "links" }>;
const section = (id: string, testId: string) => panel(id).sections.find((s) => s.testId === testId) as Links | undefined;
const ids = (id: string, testId: string) => section(id, testId)?.links?.map((l) => l.id);
const ROWS = readJson("content/nerve-ids.json") as IdRow[];

describe("nerve panels (spec §5.5)", () => {
  it("a nerve formed from two: its parents in the file's order, its branches, what it supplies by layer", () => {
    expect(ids("median_nerve_left", "branch-of")).toEqual(["lateral_cord_of_brachial_plexus_left", "medial_cord_of_brachial_plexus_left"]);
    expect(ids("median_nerve_left", "branches")).toContain("anterior_interosseous_nerve_of_forearm_left");
    expect(section("median_nerve_left", "innervates")!.byLayer!.map((b) => b.title)).toEqual(["Muscles"]);
    expect(ids("median_nerve_left", "innervates")).toContain("pronator_teres_left");
    expect(panel("median_nerve_left").badges).toEqual(["Nerves", "Nerve"]);
    expect(panel("median_nerve_left").trail).toEqual(["Nerves", "Median nerve"]);
  });

  it("the areas of skin it supplies come last, under their own heading, and focus the region", () => {
    const b = section("great_auricular_nerve_left", "innervates")!.byLayer!;
    expect(b.map((x) => [x.layer, x.title])).toEqual([["regions", "Skin and lining"]]);
    expect(b[0]!.links.map((l) => [l.id, l.region])).toEqual([["ear", true], ["face", true]]);
    // Nothing a nerve innervates is lost to the grouping.
    for (const r of ROWS) {
      const s = section(r.id, "innervates");
      expect(s?.links?.length ?? 0, r.id).toBe(r.kind === "nerve" ? g.out(r.id, "innervates").length : 0);
    }
  });

  it("continuations both ways; a plexus gives rise to its nerves; a nerve has its ganglion", () => {
    expect(ids("musculocutaneous_nerve_left", "continues-as")).toEqual(["lateral_antebrachial_cutaneous_nerve_left"]);
    expect(ids("lateral_antebrachial_cutaneous_nerve_left", "continuation-of")).toEqual(["musculocutaneous_nerve_left"]);
    expect(ids("cervical_plexus_left", "gives-rise-to")).toEqual(expect.arrayContaining(["phrenic_nerve_left", "great_auricular_nerve_left"]));
    expect(ids("phrenic_nerve_left", "emerges-from")).toEqual(["cervical_plexus_left"]);
    expect(ids("trigeminal_nerve_left", "ganglia")).toEqual(["trigeminal_ganglion_left"]);
    expect(ids("trigeminal_ganglion_left", "ganglion-of")![0]).toBe("trigeminal_nerve_left");
    expect(ids("trigeminal_ganglion_left", "gives-rise-to")).toEqual(expect.arrayContaining(["ophthalmic_nerve_left", "maxillary_nerve_left", "mandibular_nerve_left"]));
  });

  it("a nerve that emerges from the brain, the cord or the eye links to it (M26 FI)", () => {
    expect(ids("facial_nerve_left", "emerges-from")).toEqual(["pons"]);
    expect(ids("accessory_nerve_right", "emerges-from")).toEqual(["spinal_cord"]);
    expect(ids("optic_nerve_right", "emerges-from")).toEqual(["retina_right"]);
  });

  it("fibre types in words; the regions it runs through; the model notes as before", () => {
    const f = panel("facial_nerve_left").sections.find((s) => s.testId === "fibre-types");
    expect(f && "items" in f && f.items).toEqual(["Motor", "Sensory", "Autonomic"]);
    expect(ids("sciatic_nerve_left", "regions")).toContain("thigh_left");
    expect(panel("phrenic_nerve_left").note).toMatch(/^Drawn for this app/);
    expect(panel("lacrimal_nerve_left").note).toMatch(/^No 3D model/);
    expect(panel("median_nerve_left").note).toBeNull();
  });

  it("a brief entry has no Functions; unwritten, the file's own links wait for it", () => {
    expect(panel("buccal_nerve_left").sections.map((s) => s.testId)).not.toContain("functions");
    expect(panel("sciatic_nerve_left").sections.map((s) => s.testId)).toContain("functions");
    const s = panel("sciatic_nerve_left", false).sections.find((x) => x.testId === "emerges-from") as Links;
    expect(s.links).toBeNull();
  });

  it("every nerve and ganglion has a panel, every link a name; search reads four fields", () => {
    for (const r of ROWS) for (const s of panel(r.id).sections) if (s.render === "links") for (const l of s.links ?? []) expect(l.label, `${r.id} ${s.testId}`).not.toBe("");
    for (const k of ["nerve", "ganglion"]) expect(kindDescriptor(k as KindId).searchFields).toEqual(["name", "common", "synonyms", "latin"]);
  });
  if (process.env.PANELS)
    it("sample", () => {
      const line = (s: SectionModel) => `${s.title}: ${s.render === "links" ? (s.byLayer ? s.byLayer.map((b) => `[${b.title}] ${b.links.map((l) => l.label).join(", ")}`).join(" ") : (s.links ?? []).map((l) => l.label).join(", ")) : s.render === "list" ? (s.items ?? []).join("; ") : "…"}`;
      writeFileSync(process.env.PANELS!, process.env.IDS!.split(",").map((id) => `== ${id}\n${panel(id).sections.map(line).join("\n")}`).join("\n"));
    });
});

const root = readSoftTree().roots.find((r) => r.key === "nerves")!;
const nodes = (n: SoftTreeNode): SoftTreeNode[] => [n, ...n.children.flatMap((c) => (isSoftNode(c) ? nodes(c) : []))];
const node = (key: string) => nodes(root).find((n) => n.key === key)!;
const keyOf = (c: SoftTreeItem) => (isSoftNode(c) ? c.key : c.id);

describe("nerve tree (spec §5.5)", () => {
  it("every nerve and ganglion once, by plexus or division", () => {
    expect(nodeMembers(root).sort()).toEqual(ROWS.map((r) => r.id).sort());
    expect(root.children.map(keyOf)).toEqual(["cranial", "cervical_plexus", "brachial_plexus", "thoracic", "lumbar_plexus", "sacral_plexus", "spinal_nerves", "autonomic"].map((k) => `nerves.${k}`));
  });

  it("the cranial nerves by number, the trigeminal ganglion in its nerve's tree", () => {
    const numerals = node("nerves.cranial").children.filter((c) => c.label.endsWith("(left)")).map((c) => /\(([IVX]+)\)/.exec(c.label)?.[1]);
    expect(numerals).toEqual(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"]);
    const v = node("nerves.cranial.trigeminal_nerve_left");
    expect(v.name).toBe("Trigeminal nerve (V) (left) and its branches");
    expect(nodeMembers(v)).toEqual(expect.arrayContaining(["trigeminal_ganglion_left", "mental_nerve_left", "infraorbital_nerve_left"]));
  });

  it("the brachial plexus: the network in one row per side, then each nerve that leaves it with its branches", () => {
    const keys = node("nerves.brachial_plexus").children.map(keyOf);
    expect(keys.slice(0, 2)).toEqual(["nerves.brachial_plexus.roots_of_brachial_plexus_left", "nerves.brachial_plexus.roots_of_brachial_plexus_right"]);
    expect(nodeMembers(node(keys[0]!))).toHaveLength(13);
    expect(nodeMembers(node("nerves.brachial_plexus.radial_nerve_left"))).toContain("posterior_interosseous_nerve_of_forearm_left");
    expect(nodeMembers(node("nerves.sacral_plexus.sciatic_nerve_left"))).toEqual(expect.arrayContaining(["tibial_nerve_left", "sural_nerve_left"]));
    expect(node("nerves.sacral_plexus").children.map(keyOf)).toContain("posterior_femoral_cutaneous_nerve_left");
  });

  it("a network ID or a listed first one that the table doesn't have would be a slip", () => {
    const spec: ByFieldTreeSpec = nervesLayer.tree;
    const known = new Set(ROWS.map((r) => r.id.replace(/_(left|right)$/, "")));
    for (const v of spec.values) for (const id of [...(v.first ?? []), ...(v.network?.ids ?? [])]) expect(known.has(id), id).toBe(true);
  });

  it("presets: a group is a tree group, a region is a region, and each shows some nerves", () => {
    // The limb regions give way to the cavities: the nerves that leave one for a limb are put back by overrides (QUESTIONS 214).
    expect(membersOf("lower_limb_left")).toEqual(expect.arrayContaining(["sciatic_nerve_left", "superior_gluteal_nerve_left", "lateral_femoral_cutaneous_nerve_left"]));
    expect(membersOf("upper_limb_right")).toEqual(expect.arrayContaining(["axillary_nerve_right", "posterior_cord_of_brachial_plexus_right"]));
    expect(membersOf("pleural_cavity_left")).not.toContain("axillary_nerve_left");
    const mine = PRESETS.filter((p) => /^(nerves-|cranial|neurovascular)/.test(p.id));
    expect(mine).toHaveLength(6);
    const nerves = new Set(ROWS.map((r) => r.id));
    for (const p of mine) {
      if (p.group) expect(node(p.group), p.id).toBeDefined();
      if (p.region) {
        expect(isRegionKey(p.region), p.id).toBe(true);
        expect(membersOf(p.region).filter((id) => nerves.has(id)).length, p.id).toBeGreaterThan(20);
      }
    }
  });
});

describe("byField by trunk (M25 FA)", () => {
  const row = (id: string, group = "red"): TreeEntry => ({ id, name: id.replace(/_(left|right)$/, ""), kind: "thing", layer: "things", side: id.endsWith("_left") ? "left" : id.endsWith("_right") ? "right" : "midline", meshAvailable: true, group });
  const SPEC: ByFieldTreeSpec = {
    builder: "byField",
    root: { label: "Things", name: "All things", order: 9 },
    field: "group",
    values: [
      { value: "red", label: "Red", name: "Red things", first: ["z"], network: { ids: ["n2", "n1"], label: "Net", name: "The net" } },
      { value: "blue", label: "Blue", name: "Blue things" },
    ],
    trunks: { up: [{ field: "of" }, { field: "becomes", inverse: true }], name: (l) => `${l} and its branches` },
  };
  const shape = (items: SoftTreeItem[]): unknown[] => items.map((c) => (isSoftNode(c) ? [c.key, shape(c.children)] : c.id));

  it("one node for the network per side, `first`, then table order; a list's first link; a link to another value, or a cycle, makes a trunk", () => {
    const entries = [row("a_left"), row("b_left"), row("c_left"), row("n1_left"), row("n1_right"), row("n2_left"), row("x"), row("y"), row("z"), row("d", "blue")];
    const fm: Record<string, Record<string, unknown>> = {
      a_left: { of: ["n1_left", "b_left"], becomes: "c_left" }, // from the network: a trunk; c continues it
      b_left: { of: "a_left" },
      n1_left: { of: "n2_left" },
      x: { of: "y" },
      y: { of: "x" },
      d: { of: "z" }, // another value's
    };
    const inp: TreeInputs = { entries, readJson: () => null, field: (id, name) => fm[id]?.[name] ?? null, functionalJoints: [], jointNames: {} };
    const t = byField(SPEC, "things", inp, leaves(inp));
    expect(shape(t.children)).toEqual([
      ["things.red", [["things.red.n2_left", ["n2_left", "n1_left"]], ["things.red.n1_right", ["n1_right"]], "z", ["things.red.a_left", ["a_left", "b_left", "c_left"]], "x", "y"]],
      ["things.blue", ["d"]],
    ]);
    expect((t.children[0] as SoftTreeNode).children[0]!.label).toBe("Net (left)");
  });
});
