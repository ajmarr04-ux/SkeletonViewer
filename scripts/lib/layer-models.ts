// A layer's committed model files, chunked or not (M21 DZ; SPEC-circulatory §4.5).
// A single-file layer is `public/models/<stem>-<lod>.glb`; a region-chunked one
// is one `<stem>-<coarse>-<lod>.glb` per coarse region that holds a structure.
// The scripts that read every layer's geometry (membership, volumes, adjacency,
// validate-content) read through here, so a chunked layer is read as the union
// of its chunks. Before a new chunked layer has homes (its first build), the
// raw Blender build's single file stands in (`fromBuild`, `npm run regions --
// --from-build <dir>`). Names no layer.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { layerDescriptor, type LayerId } from "../../src/systems/registry";
import { chunkStem } from "../../src/regions/chunks";
import { expandRegions, type RegionsFile } from "../../src/regions/volume";
import { glbNodeNames } from "./content-files";
import { manifestFile } from "./model-checks";
import { readNodeMeshes, readNodePoints, type WorldMesh } from "./glb-points";

const root = join(import.meta.dirname, "../..");
export const REGIONS_SOURCE = "content/regions/regions.json";

export type ModelFilesOptions = {
  chunked: boolean;
  /** Every coarse region key, in order (chunk files are looked for by exact name). */
  coarse: readonly string[];
  /** The committed models' directory. */
  dir: string;
  /** A raw build directory whose `<stem>-<lod>.glb` stands in for a chunked layer with no chunk files yet. */
  fromBuild?: string;
  exists: (path: string) => boolean;
};

/** The files that hold a layer's structures at one LOD. Pure but for `exists`; throws when a chunked layer has none. */
export function modelFilesOf(stem: string, lod: string, o: ModelFilesOptions): string[] {
  if (!o.chunked) return [join(o.dir, `${stem}-${lod}.glb`)];
  if (o.fromBuild !== undefined) {
    const raw = join(o.fromBuild, `${stem}-${lod}.glb`);
    if (o.exists(raw)) return [raw];
  }
  const files = o.coarse.map((c) => join(o.dir, `${chunkStem(stem, c, lod)}.glb`)).filter((f) => o.exists(f));
  if (files.length > 0) return files;
  throw new Error(
    `${stem}: chunked, but no ${stem}-<coarse>-${lod}.glb in ${o.dir}` +
      (o.fromBuild !== undefined ? ` and no ${stem}-${lod}.glb in ${o.fromBuild}` : "") +
      ". A new chunked layer's first build reads the raw build: npm run regions -- --from-build <build dir> (scripts/build-models.sh does it)",
  );
}

/** `--from-build <dir>` from a script's arguments. */
export function fromBuildArg(argv: readonly string[]): string | undefined {
  const i = argv.indexOf("--from-build");
  if (i < 0) return undefined;
  const dir = argv[i + 1];
  if (!dir || dir.startsWith("--")) throw new Error("--from-build needs a directory");
  return dir.startsWith("/") ? dir : join(process.cwd(), dir);
}

/** Merge per-file node maps; a node in two files is an error (each structure is stored once). */
export function mergeNodeMaps<T>(maps: readonly { file: string; nodes: ReadonlyMap<string, T> }[]): Map<string, T> {
  const out = new Map<string, T>();
  const where = new Map<string, string>();
  for (const { file, nodes } of maps)
    for (const [id, v] of nodes) {
      if (where.has(id)) throw new Error(`${id}: a node in both ${where.get(id)} and ${file}`);
      where.set(id, file);
      out.set(id, v);
    }
  return out;
}

/** The coarse region keys, in order, from the authored regions file (no build output needed). */
export function coarseKeys(read: (rel: string) => string = (rel) => readFileSync(join(root, rel), "utf8")): string[] {
  return expandRegions(JSON.parse(read(REGIONS_SOURCE)) as RegionsFile).coarse.map((c) => c.key);
}

let coarseCache: string[] | undefined;
const options = (layer: LayerId, fromBuild?: string): ModelFilesOptions => ({
  chunked: layerDescriptor(layer).models.chunking === "region",
  coarse: (coarseCache ??= coarseKeys()),
  dir: join(root, "public/models"),
  fromBuild,
  exists: existsSync,
});

/** A registered layer's files at one LOD, absolute paths. */
export const layerModelFiles = (layer: LayerId, lod: "high" | "low", fromBuild?: string): string[] =>
  modelFilesOf(layerDescriptor(layer).models.file, lod, options(layer, fromBuild));

/** A file's path as the scripts print it: relative to the repository. */
export const shown = (file: string): string => (file.startsWith(root) ? file.slice(root.length + 1) : file);

/** Every node's world-space vertices over the layer's files. */
export async function layerNodePoints(layer: LayerId, lod: "high" | "low" = "high", fromBuild?: string): Promise<Map<string, Float64Array>> {
  const files = layerModelFiles(layer, lod, fromBuild);
  return mergeNodeMaps(await Promise.all(files.map(async (file) => ({ file: shown(file), nodes: await readNodePoints(file) }))));
}

/** Every node's world-space mesh over the layer's files. */
export async function layerNodeMeshes(layer: LayerId, lod: "high" | "low" = "high", fromBuild?: string): Promise<Map<string, WorldMesh>> {
  const files = layerModelFiles(layer, lod, fromBuild);
  return mergeNodeMaps(await Promise.all(files.map(async (file) => ({ file: shown(file), nodes: await readNodeMeshes(file) }))));
}

/** The node names over the layer's files, in file then node order. */
export function layerNodeNames(layer: LayerId, lod: "high" | "low"): string[] {
  const files = layerModelFiles(layer, lod);
  const merged = mergeNodeMaps(files.map((file) => ({ file: shown(file), nodes: new Map(glbNodeNames(file).map((n) => [n, true])) })));
  return [...merged.keys()];
}

/** A short name for where a layer's nodes are read from, for error messages. */
export const layerModelLabel = (layer: LayerId, lod: "high" | "low" = "high", fromBuild?: string): string => {
  const files = layerModelFiles(layer, lod, fromBuild).map(shown);
  return files.length === 1 ? files[0]! : `${layerDescriptor(layer).models.file}-*-${lod}.glb (${files.length} chunks)`;
};

// ------------------------------------------------------------ centreline samples (M21 EB; SPEC-circulatory §5.2)

/** A centreline file as the Blender build writes it (`centrelines-<layer>.json`): per structure, one list of [x, y, z] per spline. */
export type CentrelineFile = { stepM: number; structures: Record<string, [number, number, number][][]> };

/** Every structure's samples as one flat xyz list (its splines one after another; the samples are evenly spaced, so a share of them is a share of its length). */
export function centrelinePoints(file: Pick<CentrelineFile, "structures">): Map<string, Float64Array> {
  return new Map(Object.entries(file.structures).map(([id, splines]) => [id, Float64Array.from(splines.flat(2))]));
}

/**
 * A layer's curve-built structures' centreline samples, read beside its manifest in `manifestsDir` (default
 * assets/build): empty when the manifest names no centreline file (a layer without `curves.centrelineStep`).
 */
export function layerCentrelinePoints(layer: LayerId, manifestsDir = join(root, "assets/build")): Map<string, Float64Array> {
  const manifest = JSON.parse(readFileSync(join(manifestsDir, manifestFile(layer)), "utf8")) as { centrelines?: { file: string } };
  if (!manifest.centrelines) return new Map();
  return centrelinePoints(JSON.parse(readFileSync(join(manifestsDir, manifest.centrelines.file), "utf8")) as CentrelineFile);
}

/** `--manifests <dir>` from a script's arguments (the build's manifests, beside `--from-build`). */
export function manifestsArg(argv: readonly string[]): string | undefined {
  const i = argv.indexOf("--manifests");
  if (i < 0) return undefined;
  const dir = argv[i + 1];
  if (!dir || dir.startsWith("--")) throw new Error("--manifests needs a directory");
  return dir.startsWith("/") ? dir : join(process.cwd(), dir);
}
