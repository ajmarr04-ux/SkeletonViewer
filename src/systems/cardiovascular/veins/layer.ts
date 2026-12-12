// The veins layer (SPEC-circulatory.md §3): the veins of collection 5 kept by rule B,
// rebuilt from their curves at a setting per LOD and chunked by body region
// (spec §4.4–4.5). Registered with its build in M21 EA (placeholder kind); the
// real kind, tiers and panels are M22's.
import { defineLayer } from "../../types";
import { placeholderKind } from "../placeholder";

const LABEL = "Veins";

export const veins = defineLayer({
  id: "veins",
  system: "cardiovascular",
  code: "v",
  label: LABEL,
  ghostOrder: 9,
  // The user's choice (QUESTIONS 183, after EA): the veins red, near #ba0707 and apart from the muscles. #b40404 is the
  // nearest to it (ΔE 1.9) that passes the colour-vision pairs (against the muscles and every layer), the label text's 4.5:1
  // and the caps (#ba0707's cap is too near the muscles'). Too dark for the legend's 3:1, its swatch has the light ring
  // (src/ui/swatchRing.ts). No `dim`: with one, no red passes.
  colour: { material: "#b40404", debug: "#b40404" },
  models: {
    file: "veins",
    eager: false,
    chunking: "region",
    debugManifest: () => import("../../../../assets/build/manifest-veins.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-veins",
  defaultSetting: "off",
  // Circuit → vein: the ID table's `group`. Every row has one, so there's no `other` node.
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "All veins", order: 8 },
    field: "group",
    values: [
      { value: "pulmonary", label: "Pulmonary veins", name: "Pulmonary veins" },
      { value: "cardiac", label: "Cardiac veins", name: "Cardiac veins" },
      { value: "portal", label: "Portal veins", name: "Portal veins" },
      { value: "systemic", label: "Systemic veins", name: "Systemic veins" },
    ],
  },
  // Labels: after the heart (labelPriority 14–15).
  kinds: [placeholderKind("vein", "Vein", { one: "vein", many: "veins" }, 17, LABEL)],
});
