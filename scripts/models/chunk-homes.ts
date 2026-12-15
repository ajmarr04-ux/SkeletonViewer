// Does a file stem's layer have its chunk homes yet? (M21 DZ; SPEC-circulatory §4.5.)
// A region-chunked layer is split by its structures' home coarse regions
// (assets/build/located-in.json), but membership reads the layer's model
// files: a new chunked layer's first build has no homes. scripts/build-models.sh
// asks here before packing and, on exit 3, runs the region scripts with
// `--from-build <build dir>` (they read the raw single file), then again after
// packing (against the chunks).
//
//   npx tsx scripts/models/chunk-homes.ts <stem>
//   exit 0: not chunked, or every structure has a home; 3: homes missing; 1: other errors
import { readChunkTable } from "../lib/index-plugin";
import { registryOption } from "../lib/registry-option";
import { REGISTRY } from "../../src/systems/registry";

const stem = process.argv[2];
if (!stem) {
  console.error("usage: chunk-homes.ts <stem>");
  process.exit(2);
}
const reg = await registryOption();
const layer = (reg?.layers ?? REGISTRY).find((l) => l.models.file === stem);
if (!layer || layer.models.chunking !== "region") process.exit(0);
const { errors } = readChunkTable(reg);
const mine = errors.filter((e) => e.startsWith(`${layer.id}: `));
if (mine.length === 0) process.exit(0);
const missing = mine.filter((e) => e.includes("no home coarse region"));
if (missing.length === mine.length) {
  console.error(`chunk-homes: ${layer.id}: ${missing.length} structure(s) without a home: placing them from the raw build`);
  process.exit(3);
}
console.error(`chunk-homes:\n  ${mine.join("\n  ")}`);
process.exit(1);
