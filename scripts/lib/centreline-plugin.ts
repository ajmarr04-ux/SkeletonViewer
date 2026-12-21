// Vite plugin (M22 EK; SPEC-circulatory.md §8): each layer's centreline
// samples (`centrelines-<layer>.json` beside its manifest, written by the
// Blender build's curve stage) packed by src/scene/centrelineCodec.ts into its
// own lazy chunk, `virtual:skeleton-centrelines-<layer>`, and
// `virtual:skeleton-centreline-importers`: one static `import()` per layer with
// a centreline file, generated from the registry and the manifests. The app
// loads a layer's chunk once the layer's batch is built (src/scene/centrelines.ts).
// Nothing is written to disk.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { LAZY_LAYERS, type LayerId } from "../../src/systems/registry";
import { packCentrelines } from "../../src/scene/centrelineCodec";
import { manifestFile } from "./model-checks";

const root = join(import.meta.dirname, "../..");
const IMPORTERS = "virtual:skeleton-centreline-importers";
const PREFIX = "virtual:skeleton-centrelines-";

/** The centreline file a layer's manifest names, or null (a layer with no curve-built structures). */
export function centrelineFileOf(layer: LayerId, manifestsDir = join(root, "assets/build")): string | null {
  const path = join(manifestsDir, manifestFile(layer));
  if (!existsSync(path)) return null;
  const manifest = JSON.parse(readFileSync(path, "utf8")) as { centrelines?: { file: string } };
  return manifest.centrelines ? join(manifestsDir, manifest.centrelines.file) : null;
}

/** `{ <layer>: () => import("virtual:skeleton-centrelines-<layer>"), … }`, in registry order. */
export const centrelineImportersModule = (layers: readonly string[]): string =>
  `export default {\n${layers.map((l) => `  ${JSON.stringify(l)}: () => import(${JSON.stringify(PREFIX + l)}),\n`).join("")}};\n`;

export function centrelinePlugin(): Plugin {
  const files = new Map<string, string>();
  for (const l of LAZY_LAYERS) {
    const f = centrelineFileOf(l);
    if (f) files.set(l, f);
  }
  return {
    name: "skeleton-centrelines",
    resolveId: (id) => (id === IMPORTERS || (id.startsWith(PREFIX) && files.has(id.slice(PREFIX.length))) ? "\0" + id : null),
    load(id) {
      if (id === "\0" + IMPORTERS) return centrelineImportersModule([...files.keys()]);
      if (!id.startsWith("\0" + PREFIX)) return null;
      const file = files.get(id.slice(PREFIX.length + 1))!;
      this.addWatchFile(file);
      const structures = (JSON.parse(readFileSync(file, "utf8")) as { structures: Record<string, [number, number, number][][]> }).structures;
      return `export default ${JSON.stringify(packCentrelines(structures))};`;
    },
  };
}
