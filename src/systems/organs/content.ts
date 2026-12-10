// The organs system's authoring half. `adjacency`: what `npm run adjacency`
// measures (M17 CV, plan decision 6), with the spec §6.3 sanity checks; the
// rule `adjacentTo` turns its committed file into `adjacent_to` edges (M17 CW).
// `sources`: each part's `part_of_organ` from the ID table (M17 CX), so the
// tiers and nested selection know an organ's parts before its file is written
// (the files say the same; the compiler keeps one edge).
//
// `adjacent_to` is a derived type (spec §6.1: computed, never written by a
// content file), so it comes from a rule that reads the measured file, not from
// a source: the compiler then refuses it in any front matter.
import type { Edge } from "../../graph/types";
import { defineSystemContent, type AdjacencySpec, type GraphContext } from "../contentTypes";

const ribs = (side: "left" | "right") => Array.from({ length: 12 }, (_, i) => `rib_${i + 1}_${side}`);

const ADJACENCY = {
    sources: ["organs", "membranes"],
    // M20 DS: the layers measured in M17. The lymphatic structures measure their own neighbours (`lymph_adjacent_to`,
    // M20 DT: the spleen ↔ stomach pair of QUESTIONS 155 is theirs), so the organs' `adjacent_to` doesn't change.
    targets: ["bones", "muscles", "ligaments", "cartilage", "organs", "membranes"],
    out: "assets/build/adjacency-organs.json",
    report: "assets/build/REPORT-adjacency.md",
    overrides: "content/organs/adjacency-overrides.json",
    distance: 0.004,
    share: 0.05,
    samples: 4000,
    checks: [
      { label: "Lungs ↔ diaphragm", a: ["lung_left", "lung_right"], b: ["diaphragm"] },
      { label: "Left lung ↔ ribs", a: ["lung_left"], b: ribs("left") },
      { label: "Right lung ↔ ribs", a: ["lung_right"], b: ribs("right") },
      { label: "Left kidney ↔ psoas major", a: ["kidney_left"], b: ["psoas_major_left"] },
      { label: "Right kidney ↔ psoas major", a: ["kidney_right"], b: ["psoas_major_right"] },
      { label: "Left kidney ↔ quadratus lumborum", a: ["kidney_left"], b: ["quadratus_lumborum_left"], question: 154 },
      { label: "Right kidney ↔ quadratus lumborum", a: ["kidney_right"], b: ["quadratus_lumborum_right"], question: 154 },
      { label: "Liver ↔ diaphragm", a: ["liver"], b: ["diaphragm"] },
      { label: "Thyroid ↔ trachea", a: ["thyroid_gland"], b: ["trachea"] },
    ],
} as const satisfies AdjacencySpec;

const ORGAN_IDS = "content/organ-ids.json";

/** Each organ part → its organ, from the ID table's `parent` (the content's `parts`/`parent` must agree, CW's check). */
function sources(ctx: GraphContext): { where: string; edges: Edge[] }[] {
  const rows = ctx.readJson(ORGAN_IDS) as { id: string; parent?: string | null }[];
  return [{ where: ORGAN_IDS, edges: rows.flatMap((r) => (r.parent ? [{ from: r.id, type: "part_of_organ", to: r.parent }] : [])) }];
}

/** Every measured (or hand-added) pair of the adjacency file, one symmetric `adjacent_to` edge each, in the file's order. */
export function adjacentTo(_edges: readonly Edge[], ctx: GraphContext): Edge[] {
  const file = ctx.readJson(ADJACENCY.out) as { pairs: { a: string; b: string }[] };
  return file.pairs.map((p) => ({ from: p.a, type: "adjacent_to", to: p.b }));
}

export const organsContent = defineSystemContent({
  id: "organs",
  adjacency: ADJACENCY,
  sources,
  rules: [adjacentTo],
});
