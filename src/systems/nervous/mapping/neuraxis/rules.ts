/** The nesting and hole rules (M26 FE): pure, tested in tests/neuraxis-nesting.test.ts. */
export type Hole = { edges: number; mm: number; across: number; at: [number, number, number]; offPlane: number; close: "fill" | "chain" | "recess" | "seam" | "branched"; decision: "close" | "open" | "seam" };

/** How a structure lies to another: `buried` (≥ 90 % inside), `partly` (≥ 10 % inside), `shell` (a third of it lies on the surface, and what is inside is less than 0.5 mm deep: a patch has an outer face too, so half is about the most), else `touching`. */
export function relationOf(inside: number, near: number, depth: number): "buried" | "partly" | "shell" | "touching" {
  if (inside >= 0.9) return "buried";
  if (near >= 1 / 3 && depth <= 0.5) return "shell";
  return inside >= 0.1 ? "partly" : "touching";
}

/** Structures whose holes are real openings, and what each opens to. */
export const REAL_OPENINGS: Record<string, string> = {
  fourth_ventricle: "to the aqueduct above and the central canal below",
  central_canal_of_spinal_cord: "to the fourth ventricle above",
  spinal_dura_mater: "at both ends, and both ends of each spinal nerve's sleeve",
  sclera: "at the front, where the cornea sits",
  cochlea: "to the vestibule",
  vestibule_and_semicircular_canals: "to the cochlea",
};

export const isRealOpening = (id: string) => id.replace(/_(left|right)$/, "") in REAL_OPENINGS;

/** A seam is one edge, or a sliver of no area, that no face can close. */
export function decideHole(id: string, h: Pick<Hole, "close">): Hole["decision"] {
  if (h.close === "seam") return "seam";
  return isRealOpening(id) ? "open" : "close";
}

/** A structure at least this hidden from outside counts as buried (M26 FH: "Peel to see", the sweep). */
export const BURIED = 0.98;
/** A stop uncovers a structure when at least this share of its lines of sight get out. */
export const SEEN = 0.1;

export type NestingPair = { a: string; in: string; inside: number; depth: number; relation: string };

/**
 * What a buried structure lies in, for "Inside: Pons": of the structures it is wholly buried in, the innermost (the one its
 * vertices are shallowest in), one that is peeled before it if there is one. Undefined where it lies in nothing.
 */
export function containerOf(id: string, pairs: readonly NestingPair[], depth: ReadonlyMap<string, number>): string | undefined {
  const all = pairs.filter((p) => p.a === id && p.relation === "buried").sort((x, y) => x.depth - y.depth);
  return (all.find((p) => depth.get(p.in)! < depth.get(id)!) ?? all[0])?.in;
}

/**
 * The stop "Peel to see" sets: the lowest one below the structure's own depth at which it is seen from outside and what it
 * lies in is gone (`container`, that one's depth); else the
 * last one that leaves it, which takes off all that can go. 0 for an outer surface (depth 1 or 2) no stop uncovers: a
 * sulcus is hidden by its neighbours, not under anything.
 */
export function revealStop(hidden: readonly number[], depth: number, container = 1): number {
  for (let s = Math.max(1, container); s < depth; s++) if (1 - hidden[s]! >= SEEN - 1e-9) return s;
  return depth > 2 ? depth - 1 : 0;
}
