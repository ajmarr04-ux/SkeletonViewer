// The generated tables of STATUS.md (M15 plan decision 6).
//   npm run docs:tables              rewrite them between their marker comments
//   npm run docs:tables -- --check   fail if they are stale (in `npm run check`)
// Today one table: the edge types (the registry's `EDGE_TYPES`), with the edges
// compiled from the authoring files (the content graph) and the body regions'
// membership file (`located_in`, never compiled into the content graph).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { LocatedInFile } from "../../src/regions/membership";
import { EDGE_TYPES, REGIONS } from "../../src/systems/registry";
import { compileGraphFromDisk, readIds, readJson, readSoftIds, root } from "../lib/content-files";
import { edgeTypeRows, renderEdgeTable, spliceMarked } from "../lib/doc-tables";

const FILE = join(root, "STATUS.md");

const g = compileGraphFromDisk();
if (g.errors.length) throw new Error(`the content graph has errors (run npm run validate-content):\n${g.errors.slice(0, 5).join("\n")}`);
const located = readJson(REGIONS.membershipFile) as LocatedInFile;
const locatedEdges = Object.entries(located.structures).flatMap(([id, m]) => m.regions.map((to) => ({ from: id, type: REGIONS.edgeType.id, to })));

const kinds = new Map<string, string>([...readIds(), ...readSoftIds()].map((e) => [e.id, e.kind]));
for (const j of g.joints) kinds.set(j.id, j.node);
for (const e of locatedEdges) kinds.set(e.to, REGIONS.node);

const rows = edgeTypeRows(
  EDGE_TYPES,
  [...g.edges, ...locatedEdges],
  [...g.where, ...locatedEdges.map(() => REGIONS.membershipFile)],
  (id) => kinds.get(id) ?? "?",
);

const before = readFileSync(FILE, "utf8");
const after = spliceMarked(before, "edge-types", renderEdgeTable(rows));

if (process.argv.includes("--check")) {
  if (after !== before) {
    console.error("STATUS.md: the edge type table is stale. Run `npm run docs:tables`.");
    process.exit(1);
  }
  console.log(`STATUS.md: edge type table up to date (${rows.length} types).`);
} else {
  writeFileSync(FILE, after);
  console.log(`STATUS.md: edge type table written (${rows.length} types, ${rows.reduce((n, r) => n + r.edges, 0)} edges).`);
}
