// The generated tables of STATUS.md (M15 CI): the pure helpers of
// scripts/lib/doc-tables.ts. `npm run docs:tables -- --check` (in `npm run
// check`) compares the real table with STATUS.md.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { edgeTypeRows, markers, renderEdgeTable, sourceLabel, spliceMarked } from "../scripts/lib/doc-tables";
import type { EdgeTypeDescriptor } from "../src/graph/types";

const TYPES: EdgeTypeDescriptor[] = [
  { id: "meshes", label: "meshes with", inverse: null, symmetric: true },
  { id: "drives", label: "drives", inverse: "driven by", symmetric: false },
  { id: "near", label: "near", inverse: null, symmetric: false, derived: true },
  { id: "unused", label: "unused", inverse: null, symmetric: false },
];
const KIND: Record<string, string> = { a: "gear", b: "gear", c: "axle", j: "joint" };

describe("sourceLabel", () => {
  it("names a front-matter folder, a rule and a JSON source", () => {
    expect(sourceLabel("content/muscles/biceps_brachii_left.md")).toBe("`content/muscles/` front matter");
    expect(sourceLabel("muscles rule inheritAttachments")).toBe("rule `inheritAttachments` (muscles)");
    expect(sourceLabel("demo rule ")).toBe("rule `(anonymous)` (demo)");
    expect(sourceLabel("content/articulations.json")).toBe("`content/articulations.json`");
  });
});

describe("edgeTypeRows", () => {
  const edges = [
    { from: "a", type: "meshes", to: "c" },
    { from: "b", type: "meshes", to: "c" },
    { from: "c", type: "meshes", to: "a" },
    { from: "a", type: "drives", to: "j" },
    { from: "a", type: "near", to: "b" },
  ];
  const where = ["content/w/a.md", "content/w/b.md", "content/x.json", "content/w/a.md", "w rule near"];
  const rows = edgeTypeRows(TYPES, edges, where, (id) => KIND[id]!);

  it("keeps the registered order, unused types included with no edges", () => {
    expect(rows.map((r) => r.id)).toEqual(["meshes", "drives", "near", "unused"]);
    expect(rows[3]).toMatchObject({ edges: 0, ends: [], sources: [] });
  });
  it("counts symmetric ends unordered and directed ends in order, most first", () => {
    expect(rows[0]!.ends).toEqual([["axle ↔ gear", 3]]);
    expect(rows[1]!.ends).toEqual([["gear → joint", 1]]);
  });
  it("groups sources by folder, file or rule", () => {
    expect(rows[0]!.sources).toEqual([
      ["`content/w/` front matter", 2],
      ["`content/x.json`", 1],
    ]);
    expect(rows[2]).toMatchObject({ derived: true, sources: [["rule `near` (w)", 1]] });
  });
  it("renders one Markdown row per type and a total", () => {
    const md = renderEdgeTable(rows).split("\n");
    expect(md).toHaveLength(2 + TYPES.length + 1);
    expect(md[3]).toBe("| `drives` | drives (driven by) | no | authored | 1 | gear → joint 1 | `content/w/` front matter 1 |");
    expect(md[5]).toContain("| none | none |");
    expect(md.at(-1)).toBe("| **4 types** | | | | **5** | | |");
  });
});

describe("spliceMarked", () => {
  const { start, end } = markers("t");
  it("replaces only what is between the markers, and is idempotent", () => {
    const doc = `head\n${start}\nold\n${end}\ntail`;
    const once = spliceMarked(doc, "t", "new");
    expect(once).toBe(`head\n${start}\nnew\n${end}\ntail`);
    expect(spliceMarked(once, "t", "new")).toBe(once);
  });
  it("fails without the markers, or with them twice", () => {
    expect(() => spliceMarked("no markers", "t", "x")).toThrow(/not found/);
    expect(() => spliceMarked(`${start}\n${end}\n${start}\n${end}`, "t", "x")).toThrow(/twice/);
  });
  it("STATUS.md has the edge type table's markers once", () => {
    const status = readFileSync(join(import.meta.dirname, "..", "STATUS.md"), "utf8");
    const m = markers("edge-types");
    expect(status.split(m.start)).toHaveLength(2);
    expect(status.split(m.end)).toHaveLength(2);
  });
});
