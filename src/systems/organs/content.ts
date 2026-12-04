// The organs system's authoring half: no sources, nodes or rules across layers
// yet (M17 CW adds the adjacency edges as a source). `adjacency`: what
// `npm run adjacency` measures (M17 CV, plan decision 6), with the spec §6.3
// sanity checks.
import { defineSystemContent } from "../contentTypes";

const ribs = (side: "left" | "right") => Array.from({ length: 12 }, (_, i) => `rib_${i + 1}_${side}`);

export const organsContent = defineSystemContent({
  id: "organs",
  adjacency: {
    sources: ["organs", "membranes"],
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
      { label: "Stomach ↔ spleen", a: ["stomach"], b: [], absent: "the spleen is lymphoid and isn't built yet (spec §6.3)", question: 155 },
      { label: "Thyroid ↔ trachea", a: ["thyroid_gland"], b: ["trachea"] },
    ],
  },
});
