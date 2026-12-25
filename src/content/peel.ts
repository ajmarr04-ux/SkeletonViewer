// "Peel to see" (M26 FH, SPEC-nervous.md §7.2): what a buried structure lies in and the
// depth stop that uncovers it, measured by the layer's own script into a file its
// content half names (`LayerContent.peel`) and shipped in its lazy content chunk.
// Pure: the content compiler, the panel and the tests use it. Names no layer or structure.

/** `stop`: the stop to set; `inside`: what it lies in, or absent when it is only covered. */
export type PeelHint = { stop: number; inside?: string };
/** The measured file: every structure, the buried ones with a `stop` (0 = no stop uncovers it). */
export type PeelFile = { structures: readonly { id: string; hidden: readonly number[]; stop?: number; inside?: string }[] };

/** What the chunk ships: the structures a stop uncovers. */
export const peelHints = (file: PeelFile): Record<string, PeelHint> =>
  Object.fromEntries(file.structures.flatMap((r) => (r.stop ? [[r.id, { stop: r.stop, ...(r.inside ? { inside: r.inside } : {}) }]] : [])));

/** The hint to show at the layer's current stop: none once the structure is uncovered. */
export const peelHintAt = (hint: PeelHint | undefined, stop: number): PeelHint | null => (hint && stop < hint.stop ? hint : null);
