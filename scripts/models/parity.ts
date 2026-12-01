// Rebuild parity (M15 plan decision 1): compare two builds of every model file
// in the registry, file by file and LOD by LOD.
//   npm run models:parity -- [A] <B>
// A and B are each `committed` (public/models + assets/build, the default for A)
// or a directory holding `models/` (the packed .glb files) and `manifests/`
// (manifest*.json), as a rebuild into .cache/ writes them.
// Gated (exit 1): node names and order, triangles per node, world bounds per
// node ≤ 0.01 mm, the manifests (IDs, triangles, bounds, centroids, origins),
// and check-models' output with sizes masked. Reported only: file sizes and
// the baked AO (COLOR_0) difference per node. Pure logic: scripts/lib/parity.ts.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO, getBounds, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { EAGER_LAYER } from "../../src/systems/registry";
import { LAYER_FILES, fileStem, manifestFile, type Bounds, type Vec3 } from "../lib/model-checks";
import {
  compareFiles,
  compareManifests,
  diffLines,
  maskCheckOutput,
  type FileFacts,
  type FileParity,
  type ManifestFacts,
  type NodeFacts,
} from "../lib/parity";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
type Build = { label: string; models: string; manifests: string };

function buildOf(arg: string): Build {
  if (arg === "committed") return { label: arg, models: join(root, "public/models"), manifests: join(root, "assets/build") };
  const dir = resolve(process.cwd(), arg);
  const b = { label: arg, models: join(dir, "models"), manifests: join(dir, "manifests") };
  for (const d of [b.models, b.manifests]) if (!existsSync(d)) throw new Error(`${d} does not exist`);
  return b;
}

const args = process.argv.slice(2).filter((a) => a !== "--");
if (args.length < 1 || args.length > 2) {
  console.error("usage: npm run models:parity -- [A=committed] <B>");
  process.exit(2);
}
const [A, B] = (args.length === 1 ? ["committed", args[0]!] : args).map(buildOf) as [Build, Build];

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });

/** The .glb files of one stem and LOD: the single file, or a chunked layer's chunks (`<stem>-<chunk>-<lod>.glb`). */
function filesOf(dir: string, stem: string, lod: string): string[] {
  const single = join(dir, `${stem}-${lod}.glb`);
  if (existsSync(single)) return [single];
  const re = new RegExp(`^${stem}-.+-${lod}\\.glb$`);
  return readdirSync(dir)
    .filter((f) => re.test(f))
    .sort()
    .map((f) => join(dir, f));
}

function triangles(node: Node): number {
  let n = 0;
  for (const prim of node.getMesh()?.listPrimitives() ?? []) {
    if (prim.getMode() !== 4) continue;
    n += (prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION")?.getCount() ?? 0) / 3;
  }
  for (const c of node.listChildren()) n += triangles(c);
  return n;
}

/** The greyscale AO (COLOR_0's first channel) of every vertex under a node, in file order. */
function aoValues(node: Node, out: number[] = []): number[] {
  for (const prim of node.getMesh()?.listPrimitives() ?? []) {
    const c = prim.getAttribute("COLOR_0");
    if (!c) continue;
    const el: number[] = [];
    for (let i = 0; i < c.getCount(); i++) out.push(c.getElement(i, el)[0]!);
  }
  for (const ch of node.listChildren()) aoValues(ch, out);
  return out;
}

async function factsOf(build: Build, stem: string, lod: string): Promise<FileFacts> {
  const tag = `${stem}-${lod}`;
  const files = filesOf(build.models, stem, lod);
  if (files.length === 0) throw new Error(`${build.label}: no ${tag} file in ${build.models}`);
  let bytes = 0;
  const nodes: NodeFacts[] = [];
  for (const file of files) {
    bytes += statSync(file).size;
    const doc = await io.read(file);
    const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0]!;
    for (const n of scene.listChildren()) {
      if (n.getName() === "") continue;
      const b = getBounds(n);
      const bounds: Bounds = { min: b.min as Vec3, max: b.max as Vec3 };
      nodes.push({ name: n.getName(), tris: triangles(n), bounds, ao: Float32Array.from(aoValues(n)) });
    }
  }
  return { tag, bytes, nodes };
}

const readManifest = (build: Build, file: string) => JSON.parse(readFileSync(join(build.manifests, file), "utf8")) as ManifestFacts;

function checkModels(build: Build): { ok: boolean; lines: string[] } {
  const cmd = ["tsx", "scripts/check-models.ts", "--models", build.models, "--manifests", build.manifests];
  try {
    return { ok: true, lines: maskCheckOutput(execFileSync("npx", cmd, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })) };
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string };
    return { ok: false, lines: maskCheckOutput(`${err.stdout ?? ""}${err.stderr ?? ""}`) };
  }
}

const errors: string[] = [];
const rows: FileParity[] = [];
for (const name of [EAGER_LAYER, ...LAYER_FILES]) {
  const stem = fileStem(name);
  for (const lod of ["high", "low"]) {
    const r = compareFiles(await factsOf(A, stem, lod), await factsOf(B, stem, lod));
    rows.push(r);
    errors.push(...r.errors);
  }
  const m = compareManifests(manifestFile(name), readManifest(A, manifestFile(name)), readManifest(B, manifestFile(name)));
  errors.push(...m.errors);
  console.log(`${manifestFile(name)}: ${m.errors.length ? `${m.errors.length} differences` : "same"} (max Δ ${(m.maxDelta * 1000).toFixed(4)} mm)`);
}

const ca = checkModels(A);
const cb = checkModels(B);
const diff = diffLines(ca.lines, cb.lines);
if (!ca.ok) errors.push(`check-models fails on ${A.label}`);
if (!cb.ok) errors.push(`check-models fails on ${B.label}`);
if (diff.length) errors.push(`check-models output differs (sizes masked):\n    ${diff.join("\n    ")}`);

const kB = (n: number) => (n / 1e3).toFixed(1);
console.log(`\nA = ${A.label}, B = ${B.label}\n`);
console.log("| File | Nodes | Gated | Max bounds Δ (mm) | A kB | B kB | AO nodes differing | AO mean Δ | AO max Δ |");
console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
for (const r of rows) {
  const ao = `${r.ao.differing} / ${r.ao.compared}${r.ao.incomparable ? ` (+${r.ao.incomparable} n/a)` : ""}`;
  console.log(
    `| ${r.tag} | ${r.nodeCount} | ${r.errors.length ? `**${r.errors.length} diff**` : "same"} | ${(r.maxBoundsDelta * 1000).toFixed(4)} | ` +
      `${kB(r.bytes[0])} | ${kB(r.bytes[1])} | ${ao} | ${r.ao.mean.toFixed(4)} | ${r.ao.max.toFixed(3)}${r.ao.maxNode ? ` (${r.ao.maxNode})` : ""} |`,
  );
}
console.log(`\ncheck-models: ${A.label} ${ca.ok ? "OK" : "FAILED"}, ${B.label} ${cb.ok ? "OK" : "FAILED"}, output ${diff.length ? "differs" : "same (sizes masked)"}`);

if (errors.length) {
  const shown = errors.slice(0, 40);
  console.error(`\nmodels:parity FAILED (${errors.length}):\n  ${shown.join("\n  ")}${errors.length > shown.length ? `\n  … ${errors.length - shown.length} more` : ""}`);
  process.exit(1);
}
console.log("\nmodels:parity: OK");
