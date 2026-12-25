// Layer depth (musculoskeletal spec §6.2, M7 plan decisions 9 and 10; any
// layer since M26 FF, `SPEC-nervous.md` §7.1). Pure lookup and peel rules the
// viewer uses (main chunk: no zod here; the validation rule is in
// `layerDepthRules.ts`). A layer's depth file has side-free keys (`deltoid`,
// not `deltoid_left`): left and right share an entry. A part takes its own
// entry if it has one, else its parent's.

/** 1 = peeled first; at most the layer's number of stops, "All" included (the deepest is never peeled). */
export type Depth = number;
/** One layer's depth file. */
export type DepthTable = Readonly<Record<string, Depth>>;
/** The depth files by layer. */
export type DepthTables = Readonly<Record<string, DepthTable | undefined>>;
/** The fields of an ID entry the rules need. */
export type DepthEntry = { id: string; kind: string; layer: string; parent?: string | null };

export const sideFree = (id: string): string => id.replace(/_(left|right)$/, "");

/** A structure's depth in its layer's table, or undefined in a layer without one (or a gap in the table). */
export function depthOf(e: DepthEntry, tables: DepthTables): Depth | undefined {
  const table = tables[e.layer];
  if (!table) return undefined;
  return table[sideFree(e.id)] ?? (e.parent ? table[sideFree(e.parent)] : undefined);
}

/**
 * Is a structure at this depth peeled away by its layer's stop? Each stop goes
 * one deeper: 0 all; 1 hides depth 1 (the superficial muscles); 2 hides depth 2
 * too, and so on.
 */
export function peeled(depth: Depth | undefined, stop: number): boolean {
  return depth !== undefined && depth <= stop;
}
