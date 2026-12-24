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
