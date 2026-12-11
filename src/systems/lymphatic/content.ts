// The lymphatic system's authoring half (M20 DT). `sources`: each thymus
// lobe's `part_of_lymphoid_organ` from the ID table, so the tiers and nested
// selection know the thymus's lobes before its file is written (the files say
// the same; the compiler keeps one edge). `adjacency`: what `npm run adjacency`
// measures for the lymph nodes layer (SPEC-circulatory §7.1: 4 mm, 5 %, as the
// organs), against every layer; the rule `lymphAdjacentTo` turns its committed
// file into `lymph_adjacent_to` edges.
import type { Edge } from "../../graph/types";
import { defineSystemContent, type AdjacencySpec, type GraphContext } from "../contentTypes";

const ADJACENCY = {
  sources: ["lymph_nodes"],
  // M21 DY: the layers measured in M20; whether the lymph nodes lie against the heart and vessels is M22's.
  targets: ["bones", "cartilage", "ligaments", "muscles", "organs", "membranes", "lymph_nodes"],
  out: "assets/build/adjacency-lymph.json",
  report: "assets/build/REPORT-adjacency-lymph.md",
  overrides: "content/lymph/adjacency-overrides.json",
  distance: 0.004,
  share: 0.05,
  samples: 4000,
  // The report's sanity pairs: textbook relations, each found by the measurement (none from memory as an override).
  checks: [
    { label: "Spleen ↔ stomach", a: ["spleen"], b: ["stomach"], question: 155 },
    { label: "Spleen ↔ left kidney", a: ["spleen"], b: ["kidney_left"] },
    { label: "Spleen ↔ diaphragm", a: ["spleen"], b: ["diaphragm"] },
    { label: "Thymus ↔ sternum", a: ["thymus"], b: ["sternum"] },
    { label: "Left palatine tonsil ↔ superior pharyngeal constrictor", a: ["palatine_tonsil_left"], b: ["superior_pharyngeal_constrictor_left"] },
    { label: "Right palatine tonsil ↔ superior pharyngeal constrictor", a: ["palatine_tonsil_right"], b: ["superior_pharyngeal_constrictor_right"] },
  ],
} as const satisfies AdjacencySpec;

const LYMPH_IDS = "content/lymph-ids.json";

/** Each lobe → its organ, from the ID table's `parent`. */
function sources(ctx: GraphContext): { where: string; edges: Edge[] }[] {
  const rows = (ctx.readJson(LYMPH_IDS) ?? []) as { id: string; parent?: string | null }[];
  return [{ where: LYMPH_IDS, edges: rows.flatMap((r) => (r.parent ? [{ from: r.id, type: "part_of_lymphoid_organ", to: r.parent }] : [])) }];
}

/** Every measured (or hand-added) pair of the adjacency file, one symmetric `lymph_adjacent_to` edge each, in the file's order. */
export function lymphAdjacentTo(_edges: readonly Edge[], ctx: GraphContext): Edge[] {
  const file = ctx.readJson(ADJACENCY.out) as { pairs: { a: string; b: string }[] } | null;
  return (file?.pairs ?? []).map((p) => ({ from: p.a, type: "lymph_adjacent_to", to: p.b }));
}

export const lymphaticContent = defineSystemContent({
  id: "lymphatic",
  adjacency: ADJACENCY,
  sources,
  rules: [lymphAdjacentTo],
});
