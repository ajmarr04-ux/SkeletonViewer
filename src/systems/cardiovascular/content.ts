// The cardiovascular system's authoring half (M22 ED).
//
// - `sources`: each heart part's `part_of_heart` from the ID table, with its
//   group as meta (`heartGroupOf`: its valve, or `chambers`), so the tiers and
//   nested selection know the heart's parts before any file is written; the
//   files declare no `part_of_heart` of their own.
// - `adjacency`: what `npm run adjacency` measures for the heart layer
//   (SPEC-circulatory §7.1: 4 mm, 5 %, as the organs), against every layer
//   registered today, the vessels included. The arteries and veins aren't
//   sources (the user's decision: their links are written). The rule
//   `heartAdjacentTo` turns the committed file into `heart_adjacent_to` edges.
import type { Edge } from "../../graph/types";
import { defineSystemContent, type AdjacencySpec, type GraphContext, type IdRow } from "../contentTypes";
import { heartGroupOf } from "./groups";

const costal = (side: "left" | "right") => Array.from({ length: 7 }, (_, i) => `costal_cartilage_${i + 1}_${side}`);
const ATRIA_VENTRICLES = ["left_atrium", "left_ventricle", "right_atrium", "right_ventricle"];

const ADJACENCY = {
  sources: ["heart"],
  targets: ["bones", "cartilage", "ligaments", "muscles", "organs", "membranes", "lymph_nodes", "heart", "arteries", "veins"],
  out: "assets/build/adjacency-heart.json",
  report: "assets/build/REPORT-adjacency-heart.md",
  overrides: "content/heart/adjacency-overrides.json",
  distance: 0.004,
  share: 0.05,
  samples: 4000,
  // The report's sanity pairs: textbook relations, each to be found by the measurement (none from memory as an override).
  checks: [
    // No pericardium in the source's organs (M16 CM), so the pleura stands for the heart's coverings.
    { label: "Heart ↔ pleura", a: ATRIA_VENTRICLES, b: ["pleura"] },
    { label: "Heart ↔ lungs", a: ATRIA_VENTRICLES, b: ["lung_left", "lung_right"] },
    // The diaphragmatic surface is the ventricles' (and the right atrium's lower end); the left atrium is posterior.
    { label: "Heart ↔ diaphragm", a: ["left_ventricle", "right_ventricle"], b: ["diaphragm"] },
    { label: "Left atrium ↔ oesophagus", a: ["left_atrium"], b: ["oesophagus"] },
    { label: "Right ventricle ↔ sternum or costal cartilages", a: ["right_ventricle"], b: ["sternum", ...costal("left"), ...costal("right")], question: 187 },
    { label: "Chambers ↔ each other", a: ["left_ventricle"], b: ["right_ventricle"] },
  ],
} as const satisfies AdjacencySpec;

const VESSEL_IDS = "content/vessel-ids.json";

/** Each heart part → the heart, from the ID table's `parent`, with its group (meta `group`). A part with no group is an error of the table. */
function sources(ctx: GraphContext): { where: string; edges: Edge[] }[] {
  const rows = (ctx.readJson(VESSEL_IDS) ?? []) as IdRow[];
  const edges = rows.flatMap((r): Edge[] => {
    if (r.kind !== "heart_part" || !r.parent) return [];
    const group = heartGroupOf(r);
    if (group === null) throw new Error(`${VESSEL_IDS}: heart part ${r.id} (${r.partType}) has no group (src/systems/cardiovascular/groups.ts)`);
    return [{ from: r.id, type: "part_of_heart", to: r.parent, meta: { group } }];
  });
  return [{ where: VESSEL_IDS, edges }];
}

/** Every measured (or hand-added) pair of the adjacency file, one symmetric `heart_adjacent_to` edge each, in the file's order. */
export function heartAdjacentTo(_edges: readonly Edge[], ctx: GraphContext): Edge[] {
  const file = ctx.readJson(ADJACENCY.out) as { pairs: { a: string; b: string }[] } | null;
  return (file?.pairs ?? []).map((p) => ({ from: p.a, type: "heart_adjacent_to", to: p.b }));
}

export const cardiovascularContent = defineSystemContent({
  id: "cardiovascular",
  adjacency: ADJACENCY,
  sources,
  rules: [heartAdjacentTo],
});
