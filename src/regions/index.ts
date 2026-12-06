// The body regions at run time (M13 plan decision 5): the region list, each
// structure's `located_in` regions and the triangle totals, known from the
// first frame. Handed over once by src/content/indexData.ts (from
// `virtual:skeleton-index`'s `regions`). Main chunk: no three.js, no React.
// Names no layer or region, and imports nothing from the registry at run time:
// Vitest's setup file loads it before a test can swap the registry's list.

import type { Edge } from "../graph/types";
import type { Lod } from "../systems/types";
import type { Bounds, RegionIndexData, RegionInfo } from "./codec";

let data: RegionIndexData = { regions: [], located: new Map(), tris: new Map(), boxes: new Map() };
let byKey = new Map<string, RegionInfo>();
let members = new Map<string, readonly string[]>();
let memberSets = new Map<string, ReadonlySet<string>>();
const NONE: readonly string[] = [];

/** Called once by src/content/indexData.ts. */
export function setRegionIndex(d: RegionIndexData): void {
  data = d;
  byKey = new Map(d.regions.map((r) => [r.key, r]));
  const m = new Map<string, string[]>(d.regions.map((r) => [r.key, []]));
  for (const [id, rs] of d.located) {
    const coarse = new Set<string>();
    for (const r of rs) {
      m.get(r)?.push(id);
      const c = byKey.get(r)?.coarse;
      if (c) coarse.add(c);
    }
    for (const c of coarse) m.get(c)?.push(id);
  }
  members = m;
  memberSets = new Map();
}

/** Every region, fine then coarse, in file order. */
export const regionList = (): readonly RegionInfo[] => data.regions;
/** A region's key, name, level and coarse parent; undefined for an unknown key. */
export const regionInfo = (key: string): RegionInfo | undefined => byKey.get(key);
export const isRegionKey = (key: string): boolean => byKey.has(key);
/** The fine regions a structure is `located_in` (region order); empty for an unknown ID. */
export const regionsOf = (id: string): readonly string[] => data.located.get(id) ?? NONE;
/** A region's member structures (a coarse region: every member of its fine regions, once), in index order. */
export const membersOf = (key: string): readonly string[] => members.get(key) ?? NONE;
/** A region's members as a set (cached; the same object each call), or null for an unknown key or null. */
export function memberSet(key: string | null): ReadonlySet<string> | null {
  if (key === null || !byKey.has(key)) return null;
  let set = memberSets.get(key);
  if (!set) memberSets.set(key, (set = new Set(membersOf(key))));
  return set;
}
/** Is the structure in the region (fine or coarse)? */
export const isInRegion = (id: string, key: string): boolean => {
  const info = byKey.get(key);
  if (!info) return false;
  const rs = regionsOf(id);
  return info.fine ? rs.includes(key) : rs.some((r) => byKey.get(r)?.coarse === key);
};
/** Triangles of a layer's members of a region (each structure once) at one LOD; `null` = the whole layer. 0 for an unknown layer or key. */
/** A region's volume bounds (a coarse region's: its fine regions' union); null for the whole body, the union of every fine region (M18 DD). */
export const regionBounds = (key: string | null): Bounds | undefined => data.boxes.get(key ?? "");

export const regionTriangles = (layer: string, lod: Lod, key: string | null): number => data.tris.get(layer)?.[lod].get(key ?? "") ?? 0;

/** Every membership edge (`type`: the regions descriptor's edge type), structure → fine region, for the app's graph. */
export function locatedInEdges(type: string): Edge[] {
  const out: Edge[] = [];
  for (const [id, rs] of data.located) for (const r of rs) out.push({ from: id, type, to: r });
  return out;
}
