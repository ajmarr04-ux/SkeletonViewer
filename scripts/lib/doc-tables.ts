// The generated tables in STATUS.md (M15 plan decision 6). Pure: the edge type
// table from the registry's edge types and a compiled graph, and the splice
// between marker comments. `scripts/docs/tables.ts` reads the files and writes
// or checks STATUS.md. Names no edge type, layer or kind.

import type { Edge, EdgeTypeDescriptor } from "../../src/graph/types";

/** What one edge type's row says. */
export type EdgeTypeRow = {
  id: string;
  label: string;
  inverse: string | null;
  symmetric: boolean;
  derived: boolean;
  edges: number;
  /** "from → to" kind pairs (symmetric: "a ↔ b", sorted) with their counts, most first. */
  ends: [string, number][];
  /** Where the edges come from, most first, with their counts. */
  sources: [string, number][];
};

const tally = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
const byCount = (m: Map<string, number>): [string, number][] => [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

/**
 * A compiler `where` in words: a front-matter file → its folder, a rule →
 * "rule `name` (owner)", anything else (a JSON source) as written.
 */
export function sourceLabel(where: string): string {
  const fm = /^(content\/[^/]+\/)[^/]+\.md$/.exec(where);
  if (fm) return `\`${fm[1]}\` front matter`;
  const rule = /^(\S+) rule (\S*)$/.exec(where);
  if (rule) return `rule \`${rule[2] || "(anonymous)"}\` (${rule[1]})`;
  return `\`${where}\``;
}

/**
 * One row per edge type, in the given (registered) order. `kindOf` gives a
 * node's kind (a structure's kind, or a non-structure node's: "joint",
 * "region"); `where[i]` is where `edges[i]` was written.
 */
export function edgeTypeRows(types: readonly EdgeTypeDescriptor[], edges: readonly Edge[], where: readonly string[], kindOf: (id: string) => string): EdgeTypeRow[] {
  const ends = new Map<string, Map<string, number>>();
  const sources = new Map<string, Map<string, number>>();
  const symmetric = new Set(types.filter((t) => t.symmetric).map((t) => t.id));
  edges.forEach((e, i) => {
    const a = kindOf(e.from);
    const b = kindOf(e.to);
    const pair = symmetric.has(e.type) ? [a, b].sort().join(" ↔ ") : `${a} → ${b}`;
    tally(ends.get(e.type) ?? ends.set(e.type, new Map()).get(e.type)!, pair);
    tally(sources.get(e.type) ?? sources.set(e.type, new Map()).get(e.type)!, sourceLabel(where[i] ?? "?"));
  });
  return types.map((t) => {
    const endCounts = byCount(ends.get(t.id) ?? new Map());
    return {
      id: t.id,
      label: t.label,
      inverse: t.inverse,
      symmetric: t.symmetric,
      derived: t.derived === true,
      edges: endCounts.reduce((n, [, c]) => n + c, 0),
      ends: endCounts,
      sources: byCount(sources.get(t.id) ?? new Map()),
    };
  });
}

const num = (n: number): string => n.toLocaleString("en-GB");
const list = (xs: [string, number][]): string => (xs.length === 0 ? "none" : xs.map(([k, n]) => `${k} ${num(n)}`).join("; "));

/** The rows as a Markdown table. */
export function renderEdgeTable(rows: readonly EdgeTypeRow[]): string {
  const head = ["| Edge type | Label (inverse) | Symmetric | Derived or authored | Edges | From → to kinds | Where the edges come from |", "| --- | --- | --- | --- | ---: | --- | --- |"];
  const body = rows.map(
    (r) =>
      `| \`${r.id}\` | ${r.label}${r.inverse === null ? "" : ` (${r.inverse})`} | ${r.symmetric ? "yes" : "no"} | ${r.derived ? "derived" : "authored"} | ${num(r.edges)} | ${list(r.ends)} | ${list(r.sources)} |`,
  );
  const total = rows.reduce((n, r) => n + r.edges, 0);
  return [...head, ...body, `| **${rows.length} types** | | | | **${num(total)}** | | |`].join("\n");
}

export const markers = (name: string): { start: string; end: string } => ({
  start: `<!-- generated:${name} (npm run docs:tables; do not edit by hand) -->`,
  end: `<!-- /generated:${name} -->`,
});

/** `doc` with the text between `name`'s markers replaced by `body`. Throws when the markers are missing or out of order. */
export function spliceMarked(doc: string, name: string, body: string): string {
  const { start, end } = markers(name);
  const i = doc.indexOf(start);
  const j = doc.indexOf(end);
  if (i < 0 || j < 0 || j < i) throw new Error(`markers for "${name}" not found (need ${start} … ${end})`);
  if (doc.indexOf(start, i + 1) >= 0) throw new Error(`markers for "${name}" appear twice`);
  return `${doc.slice(0, i + start.length)}\n${body}\n${doc.slice(j)}`;
}
