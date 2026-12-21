// The soft-tissue layers' batches on screen, shared by the lazy layer chunk
// (which builds them) and the main chunk (isolation, outlines, picking).
// Main chunk, and tiny: types and one zustand store.

import type { Color } from "three";
import { create } from "zustand";
import type { LazyLayerId } from "../systems/registry";
import type { BatchedSkeleton } from "./batchSkeleton";
import type { Lod } from "./lod";
import type { MultiOutline, Outline } from "./outline";
import type { TintRole } from "./tints";

export type LayerBatches = {
  lod: Lod;
  solid: BatchedSkeleton;
  ghost: BatchedSkeleton;
  /** Selection and hover outlines over the solid batch's buffers (drawn only while they have a target). */
  outlines: { selected: Outline; hover: Outline };
  /**
   * The selection outline of a selected whole's other parts (spec §5.1, §8: a hull per selected part), up to
   * `maxPartsOf(layer) - 1` of them in one draw call (M22 EL: the heart's 17 parts were 17 draw calls); null on a
   * layer whose kinds have no parts. A draw call only while it has a target.
   */
  moreSelected: MultiOutline | null;
  /** A structure's own instance colour (white, or the tendon tint). */
  base: (id: string) => Color;
  /** A structure's instance colour when context-dimmed (M14 BY). */
  dimmed: (id: string) => Color;
  /** The instance colour of the selected structure in this layer's material. */
  accent: Color;
  /** Instance colours of the origin, insertion and antagonist tints in this layer's material (M9). */
  tint: Record<TintRole, Color>;
  /** The ghost batch carries each structure's own colour too (a per-structure layer, M20 DN): repainted with `base`. */
  ghostColours?: boolean;
};

/**
 * The attachment patches (M9 plan decision 6): one solid batch, loaded the
 * first time a muscle or part reaches tier 1, drawn only while patches are
 * wanted. Instance colours: `tint` by role. Never picked.
 */
export type PatchBatch = { lod: Lod; solid: BatchedSkeleton; tint: Record<"origin" | "insertion", Color> };
/** `failed`: the patch file could not be loaded, so the tints fall back to whole structures. */
export const usePatchBatch = create<{ batch: PatchBatch | null; failed: boolean }>(() => ({ batch: null, failed: false }));

/** The batches on screen per layer. Set by `LayerScenes`, read by `Isolation` and the camera rig. */
export const useLayerBatches = create<Partial<Record<LazyLayerId, LayerBatches>>>(() => ({}));
