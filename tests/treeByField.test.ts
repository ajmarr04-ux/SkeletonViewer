// The `byField` tree builder (M17 CU, plan decision 4): value → structure →
// parts, from a field of the ID table rows. Generic: synthetic rows, then the
// fixture's widget rows grouped by a field they already have.
import { describe, expect, it } from "vitest";
import widgetRows from "./fixtures/systems/demo/widgets/ids.json";
import { byField } from "../src/tree/byField";
import { leaves, type TreeEntry, type TreeInputs } from "../src/tree/leaves";
import { isSoftNode, nodeMembers, type SoftTreeItem } from "../src/tree/types";
import type { ByFieldTreeSpec } from "../src/systems/types";

const row = (id: string, more: Partial<TreeEntry> = {}): TreeEntry => ({
  id,
  name: id.replace(/_(left|right)$/, "").replace(/^./, (c) => c.toUpperCase()),
  kind: "thing",
  layer: "things",
  side: id.endsWith("_left") ? "left" : id.endsWith("_right") ? "right" : "midline",
  meshAvailable: true,
  ...more,
});
const inputs = (entries: TreeEntry[]): TreeInputs => ({ entries, readJson: () => null, field: () => null, functionalJoints: [], jointNames: {} });
const SPEC: ByFieldTreeSpec = {
  builder: "byField",
  root: { label: "Things", name: "All things", order: 9 },
  field: "group",
  values: [
    { value: "red", label: "Red", name: "Red things" },
    { value: "blue", label: "Blue", name: "Blue things" },
    { value: "green", label: "Green", name: "Green things" },
  ],
};
const shape = (items: SoftTreeItem[]): unknown[] => items.map((c) => (isSoftNode(c) ? [c.key, c.name, shape(c.children)] : c.parts ? [c.id, c.parts.map((p) => p.id)] : c.id));
const build = (entries: TreeEntry[], spec: ByFieldTreeSpec = SPEC) => byField(spec, "things", inputs(entries), leaves(inputs(entries)));

const ROWS: TreeEntry[] = [
  row("cup", { group: ["blue"] }),
  row("lung_left", { group: ["red"], parts: ["lobe_a_left", "lobe_b_left"], meshAvailable: false }),
  row("lobe_a_left", { group: ["red"], parent: "lung_left" }),
  row("lobe_b_left", { group: ["red"], parent: "lung_left" }),
  row("lung_right", { group: ["red"], parts: ["lobe_a_right"], meshAvailable: false }),
  row("lobe_a_right", { group: ["red"], parent: "lung_right" }),
  row("pipe", { group: ["red", "blue"], parts: ["pipe_top"] }),
  row("pipe_top", { group: ["red", "blue"], parent: "pipe" }),
  row("stone", { group: "red" }),
  row("bolt", { layer: "elsewhere", group: ["red"] }),
];

describe("byField tree builder", () => {
  it("groups by value in the spec's order, then table order; parts under their structure, never at the top", () => {
    const root = build(ROWS);
    expect([root.key, root.label, root.name]).toEqual(["things", "Things", "All things"]);
    expect(shape(root.children)).toEqual([
      ["things.red", "Red things", [["lung_left", ["lobe_a_left", "lobe_b_left"]], ["lung_right", ["lobe_a_right"]], ["pipe", ["pipe_top"]], "stone"]],
      ["things.blue", "Blue things", ["cup", ["pipe", ["pipe_top"]]]],
    ]);
  });

  it("lists a structure with several values under each, and leaves out values with no structure and other layers' rows", () => {
    const root = build(ROWS);
    expect(root.children.map((c) => (isSoftNode(c) ? c.key : c.id))).not.toContain("things.green");
    expect(nodeMembers(root)).not.toContain("bolt");
    expect(nodeMembers(root).filter((id) => id === "pipe")).toHaveLength(2);
  });

  it("puts structures without a value under `other`, and fails without one", () => {
    const rows = [...ROWS, row("dust")];
    expect(() => build(rows)).toThrow(/dust have no group/);
    const root = build(rows, { ...SPEC, other: { key: "misc", label: "Other", name: "Other things" } });
    expect(shape(root.children).at(-1)).toEqual(["things.misc", "Other things", ["dust"]]);
  });

  it("fails on a value the spec doesn't list", () => {
    expect(() => build([...ROWS, row("ray", { group: ["purple"] })])).toThrow(/ray has group "purple"/);
  });

  it("builds the fixture's widgets by a row field (their kind)", () => {
    const entries = widgetRows as unknown as TreeEntry[];
    const spec: ByFieldTreeSpec = {
      builder: "byField",
      root: { label: "Widgets", name: "All widgets", order: 9 },
      field: "kind",
      values: [
        { value: "gear", label: "Gears", name: "All gears" },
        { value: "lever", label: "Levers", name: "All levers" },
        { value: "spring", label: "Springs", name: "All springs" },
      ],
    };
    const root = byField(spec, "widgets", inputs(entries), leaves(inputs(entries)));
    expect(root.children.map((c) => (isSoftNode(c) ? [c.key, nodeMembers(c).length] : c.id))).toEqual([
      ["widgets.gear", 4],
      ["widgets.lever", 4],
      ["widgets.spring", 4],
    ]);
    expect(new Set(nodeMembers(root))).toEqual(new Set(entries.map((e) => e.id)));
  });
});
