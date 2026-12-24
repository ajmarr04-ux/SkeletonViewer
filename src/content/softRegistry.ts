// The lazy layers' structures as the main chunk sees them (M7 plan decisions
// 11 to 13), read off the always-loaded ID index (`src/content/index.ts`, M12
// plan decision 7): every lookup answers from the first frame.

import type { SoftId } from "../layers/softIds";
import type { LayerDepths } from "../state/url";
import { DEPTH_LAYERS, type LayerId, type LazyLayerId } from "../systems/registry";
import { lazyEntries, lazyEntry, lazyLayerOf } from "./index";
import { peeled } from "./layerDepth";

export const softEntry = (id: string): SoftId | undefined => lazyEntry(id);
export const isSoftId = (id: string): boolean => lazyEntry(id) !== undefined;
/** Every lazy layer's entry, in the ID files' order. */
export const softEntries = (): readonly SoftId[] => lazyEntries();

/** The layer a soft-tissue structure is drawn in, or null for an unknown ID. */
export const softLayerOf = (id: string): LazyLayerId | null => lazyLayerOf(id);

/** "Biceps brachii (left)"; midline structures have no side. */
export function softDisplayName(e: SoftId): string {
  return e.side === "midline" ? e.name : `${e.name} (${e.side})`;
}

/** The same structure on the other side (`_left` ↔ `_right`), if the table has it. */
export function softOpposite(id: string): string | null {
  const e = softEntry(id);
  if (!e || e.side === "midline") return null;
  const other = e.side === "left" ? id.replace(/_left$/, "_right") : id.replace(/_right$/, "_left");
  return other !== id && softEntry(other)?.side !== undefined && softEntry(other)!.side !== e.side ? other : null;
}

/** What `Hide` hides for a structure: a muscle with parts hides its parts (spec §5.5); else the structure itself. */
export function hideTargets(id: string): string[] {
  const parts = softEntry(id)?.parts;
  return parts && parts.length > 0 ? [...parts] : [id];
}

/** The structures of a layer peeled away at its depth stop (spec §6.2): hidden, not ghosted. Cached per layer and stop. */
const peelCache = new Map<string, ReadonlySet<string>>();
const EMPTY: ReadonlySet<string> = new Set();
export function peeledIn(layer: LayerId, stop: number): ReadonlySet<string> {
  if (stop === 0) return EMPTY;
  return cached(`${layer}:${stop}`, () => lazyEntries().filter((e) => e.layer === layer && e.mesh && peeled(e.depth, stop)).map((e) => e.id));
}

/** Everything the layers' depth stops peel together (M26 FF); the same set for the same stops. */
export function peeledAt(depths: LayerDepths): ReadonlySet<string> {
  const on = DEPTH_LAYERS.filter((l) => (depths[l] ?? 0) > 0);
  if (on.length === 0) return EMPTY;
  if (on.length === 1) return peeledIn(on[0]!, depths[on[0]!]!);
  return cached(on.map((l) => `${l}:${depths[l]}`).join(), () => on.flatMap((l) => [...peeledIn(l, depths[l]!)]));
}

function cached(key: string, make: () => Iterable<string>): ReadonlySet<string> {
  let s = peelCache.get(key);
  if (!s) peelCache.set(key, (s = new Set(make())));
  return s;
}
