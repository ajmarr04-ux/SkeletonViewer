// The layers' build configurations (`build.json`, M15 plan decision 2), read
// through their content halves (`LayerContent.build`) and checked against
// `src/systems/buildSchema.ts`. The model budgets live here since M15 CD
// (check-models, perf-load and the debug-layers e2e spec read them), not on the
// runtime descriptors. Node only: reads the files from disk.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { blendBuildSchema, buildConfigErrors, generatorBuildSchema, type BuildConfig, type BuildFile } from "../../src/systems/buildSchema";
import type { LayerContent } from "../../src/systems/contentTypes";
import { CONTENT_REGISTRY } from "../../src/systems/registry.content";
import { isOverlayId, LAZY_LAYERS, OVERLAYS, type LayerId, type LazyLayerId, type OverlayId } from "../../src/systems/registry";
import type { Lod } from "../../src/systems/types";
import { TRI_TOLERANCE, type LayerFile, type LodBudget } from "./model-checks";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MiB = 1024 * 1024;
type Contents = Readonly<Record<string, LayerContent>>;

/** Parse and check a layer's `build.json` text; throws with every error line. */
export function parseBuildConfig(text: string, where: string): BuildConfig {
  const raw = JSON.parse(text) as { source?: object };
  // The schema by source kind, so the errors name the field (a union's only say "Invalid input").
  const schema = raw.source && "generator" in raw.source ? generatorBuildSchema : blendBuildSchema;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new Error(`${where}: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  const errors = buildConfigErrors(parsed.data, where);
  if (errors.length) throw new Error(errors.join("\n"));
  return parsed.data;
}

const cache = new Map<string, BuildConfig>();
/** A layer's `build.json` (from `content`, the real content halves by default), parsed and checked once per path. */
export function buildConfig(layer: string, content: Contents = CONTENT_REGISTRY): BuildConfig {
  const rel = content[layer]?.build;
  if (!rel) throw new Error(`layer ${layer} has no build.json (LayerContent.build)`);
  let c = cache.get(rel);
  if (!c) cache.set(rel, (c = parseBuildConfig(readFileSync(join(root, rel), "utf8"), rel)));
  return c;
}

/** A layer's own model file (overlay null), or an overlay's file in its layer's `build.json`. */
export function buildFileOf(name: string, content: Contents = CONTENT_REGISTRY): BuildFile {
  const overlay = isOverlayId(name) ? OVERLAYS.find((o) => o.id === name)! : null;
  const cfg = buildConfig(overlay ? overlay.layer : name, content);
  const f = cfg.files.find((x) => x.overlay === (overlay ? overlay.id : null));
  if (!f) throw new Error(`${name}: no file in its layer's build.json`);
  return f;
}

/** A layer's or overlay's budget for one LOD, from its `build.json`. */
export function lodBudget(name: LayerId | OverlayId | string, lod: Lod, content: Contents = CONTENT_REGISTRY): LodBudget {
  const b = buildFileOf(name, content).lods[lod];
  return { maxBytes: b.maxMiB * MiB, targetTris: b.targetTris, triTolerance: TRI_TOLERANCE };
}

/**
 * A budget with the triangle target capped at the source total: a layer with
 * less geometry than its target keeps all of it (M6 plan decision 8).
 */
export function layerBudget(name: LayerFile | LayerId | string, lod: Lod, sourceTris: number, content: Contents = CONTENT_REGISTRY): LodBudget {
  const b = lodBudget(name, lod, content);
  return { ...b, targetTris: Math.min(b.targetTris, sourceTris) };
}

/**
 * The lazy layer with the largest high-LOD budget (target triangles, then
 * size): the one `scripts/perf-load.ts` times turning on (M14 BZ).
 */
export function largestLazyLayer(layers: readonly LazyLayerId[] = LAZY_LAYERS): LazyLayerId {
  const size = (id: LazyLayerId) => buildFileOf(id).lods.high;
  return [...layers].sort((a, b) => size(b).targetTris - size(a).targetTris || size(b).maxMiB - size(a).maxMiB)[0]!;
}
