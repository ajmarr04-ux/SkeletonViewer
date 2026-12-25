// The nervous system's authoring half (M26 FI). The nerves' links are written
// in their front matter (M25 EW). `sources`: each part's `part_of_division`
// from the ID table. `adjacency`: the brain, spinal cord, eye and ear against
// each other, the bones, the nerves' ganglia and the eye's muscles
// (SPEC-nervous §7.3; M26 plan, difference 13). The rule turns the measured
// file into `neuraxis_adjacent_to` edges.
//
// 1 mm and 10 %, not the other systems' 4 mm and 5 %: the cord is about 10 mm
// wide, so at 4 mm everything in it lies against everything else, whatever the
// share (docs/batches/FI/report.md).
import type { Edge } from "../../graph/types";
import { defineSystemContent, type AdjacencySpec, type GraphContext } from "../contentTypes";

const EYE_MUSCLES = ["inferior_oblique", "inferior_rectus", "lateral_rectus", "levator_palpebrae_superioris", "medial_rectus", "superior_oblique", "superior_rectus_belly"].flatMap((m) => [`${m}_left`, `${m}_right`]);
/** One check per side; `*` is the side. */
const both = (label: string, a: string, b: string, question?: number) => ["left", "right"].map((s) => ({ label, a: [a.replace("*", s)], b: [b.replace("*", s)], ...(question && { question }) }));

const ADJACENCY = {
  sources: ["neuraxis"],
  targets: ["neuraxis", "bones", { layer: "nerves", kinds: ["ganglion"] }, { layer: "muscles", ids: EYE_MUSCLES }],
  out: "assets/build/adjacency-nervous.json",
  report: "assets/build/REPORT-adjacency-nervous.md",
  overrides: "content/neuraxis/adjacency-overrides.json",
  distance: 0.001,
  share: 0.1,
  samples: 4000,
  // Textbook relations, each found by the measurement or reported missing.
  checks: [
    ...both("Thalamus ↔ internal capsule", "thalamus_*", "internal_capsule_*"),
    ...both("Putamen ↔ globus pallidus", "putamen_*", "globus_pallidus_*"),
    ...both("Caudate nucleus ↔ lateral ventricle", "caudate_nucleus_*", "lateral_ventricle_*"),
    ...both("Hippocampus ↔ lateral ventricle", "hippocampus_*", "lateral_ventricle_*"),
    ...both("Thalamus ↔ third ventricle", "thalamus_*", "third_ventricle"),
    { label: "Pons ↔ medulla", a: ["pons"], b: ["medulla_oblongata"] },
    { label: "Pons ↔ midbrain", a: ["pons"], b: ["midbrain"] },
    { label: "Pons ↔ fourth ventricle", a: ["pons"], b: ["fourth_ventricle"] },
    { label: "Pons ↔ occipital or sphenoid bone (the clivus)", a: ["pons"], b: ["occipital_bone", "sphenoid_bone"], question: 233 },
    ...both("Pons ↔ trigeminal ganglion", "pons", "trigeminal_ganglion_*"),
    { label: "Spinal dura mater ↔ cord", a: ["spinal_dura_mater"], b: ["white_matter_of_spinal_cord"] },
    ...both("Sclera ↔ medial rectus", "sclera_*", "medial_rectus_*"),
    ...both("Lens ↔ vitreous body", "lens_*", "vitreous_body_*"),
    ...both("Retina ↔ choroid", "retina_*", "choroid_*"),
    ...both("Choroid ↔ sclera", "choroid_*", "sclera_*", 233),
    ...both("Lacrimal gland ↔ frontal bone", "lacrimal_gland_*", "frontal_bone", 233),
    ...both("Cochlea ↔ temporal bone", "cochlea_*", "temporal_bone_*"),
    ...both("Tympanic membrane ↔ malleus", "tympanic_membrane_*", "malleus_*"),
  ],
} satisfies AdjacencySpec;

const NEURAXIS_IDS = "content/neuraxis-ids.json";

/** Each part → its division, from the ID table's `parent`. */
function sources(ctx: GraphContext): { where: string; edges: Edge[] }[] {
  const rows = ctx.readJson(NEURAXIS_IDS) as { id: string; parent?: string | null }[];
  return [{ where: NEURAXIS_IDS, edges: rows.flatMap((r) => (r.parent ? [{ from: r.id, type: "part_of_division", to: r.parent }] : [])) }];
}

/** Every measured pair, one symmetric edge each, in the file's order. */
export function neuraxisAdjacentTo(_edges: readonly Edge[], ctx: GraphContext): Edge[] {
  const file = ctx.readJson(ADJACENCY.out) as { pairs: { a: string; b: string }[] };
  return file.pairs.map((p) => ({ from: p.a, type: "neuraxis_adjacent_to", to: p.b }));
}

export const nervousContent = defineSystemContent({ id: "nervous", adjacency: ADJACENCY, sources, rules: [neuraxisAdjacentTo] });
