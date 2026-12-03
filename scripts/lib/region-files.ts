// What the region scripts and validate-content read from disk (M13): every
// structure with its layer, those with a mesh, and every key a region key must
// not reuse. Every layer's ID file the registry names is read (M16 CP), so a
// region can be fitted round, and membership can place, any layer's structures.
import { EAGER_LAYER, systemOfLayer, type LayerId } from "../../src/systems/registry";
import { readIds, readJson } from "./content-files";
import { readLayerIds, type RegistryOption } from "./index-plugin";

/** A structure as the region scripts read it: the eager layer's ID file, then every lazy layer's (registry order). */
export type RegionRow = { id: string; kind: string; layer: LayerId; meshAvailable: boolean; parts?: string[] };

export function regionRows(reg?: RegistryOption): RegionRow[] {
  const eager = readIds().map((e) => ({ id: e.id, kind: e.kind, layer: EAGER_LAYER, meshAvailable: e.meshAvailable }));
  const lazy = readLayerIds(reg).map((e) => ({ id: e.id, kind: e.kind, layer: e.layer, meshAvailable: e.meshAvailable, ...(e.parts ? { parts: e.parts } : {}) }));
  return [...eager, ...lazy];
}

/** Every structure with a mesh → its layer (the eager layer's ID file, then the lazy layers'). */
export function meshLayers(reg?: RegistryOption): Map<string, LayerId> {
  return new Map(regionRows(reg).flatMap((r) => (r.meshAvailable ? [[r.id, r.layer] as const] : [])));
}

/** Every structure → its system (region `admits`), from the registry option's layers when given. */
export function structureSystems(reg?: RegistryOption): Map<string, string> {
  const systemOf = reg ? new Map(reg.layers.map((l) => [l.id, l.system])) : null;
  return new Map(regionRows(reg).map((r) => [r.id, systemOf ? systemOf.get(r.layer)! : systemOfLayer(r.layer)]));
}

/** Every key a region key must not reuse: structure IDs, joint and articulation IDs, hierarchy group keys. */
export function takenKeys(reg?: RegistryOption): Set<string> {
  const out = new Set<string>(regionRows(reg).map((e) => e.id));
  for (const j of readJson("content/joints.json") as { id: string }[]) out.add(j.id);
  for (const a of readJson("content/articulations.json") as { joint: string }[]) out.add(a.joint);
  type H = { key: string; children: (H | string)[] };
  const walk = (n: H) => {
    out.add(n.key);
    for (const c of n.children) if (typeof c !== "string") walk(c);
  };
  (readJson("content/hierarchy.json") as H[]).forEach(walk);
  return out;
}

/** A layer's build manifest (repo path): the eager layer's is `manifest.json`, the others `manifest-<layer>.json` (as check-models reads them). */
export const manifestPath = (layer: LayerId): string => (layer === EAGER_LAYER ? "assets/build/manifest.json" : `assets/build/manifest-${layer}.json`);
