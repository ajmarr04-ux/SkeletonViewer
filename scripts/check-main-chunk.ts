// `npm run check-main-chunk [-- <built dir>]` (M23 EPA, in `npm run check`):
// fails when the scripts the page loads at once pass the ceiling
// (SPEC-circulatory.md §2.4). Without a directory it builds the app into
// .cache/main-chunk first, so an old dist/ can't pass for the current code.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { build } from "vite";
import { MAIN_CHUNK_LIMIT, measureMainChunk } from "./lib/main-chunk";

let dir = process.argv[2];
if (!dir) {
  dir = join(".cache", "main-chunk");
  await build({ base: "/", logLevel: "error", build: { outDir: dir, emptyOutDir: true, copyPublicDir: false } });
}
const root = resolve(dir);
const { files, total } = measureMainChunk(readFileSync(join(root, "index.html"), "utf8"), (f) => readFileSync(join(root, f)));
const kB = (n: number) => `${(n / 1000).toFixed(1)} kB`;
for (const f of files) console.log(`  ${f.file}: ${kB(f.gzip)}`);
console.log(`Main chunk: ${kB(total)} gzipped of ${kB(MAIN_CHUNK_LIMIT)}`);
if (total > MAIN_CHUNK_LIMIT) {
  console.error(`Over the ceiling by ${kB(total - MAIN_CHUNK_LIMIT)}: make the always-loaded code or index smaller (SPEC-circulatory.md §2.4), don't raise the ceiling.`);
  process.exit(1);
}
