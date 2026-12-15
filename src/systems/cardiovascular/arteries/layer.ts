// The arteries layer (SPEC-circulatory.md §3): the arteries of collection 5 kept by rule B,
// rebuilt from their curves at a setting per LOD and chunked by body region
// (spec §4.4–4.5). Registered with its build in M21 EA (placeholder kind); the
// tier rules since M22 ED; the panels, tree and search are EJ's.
import { defineLayer } from "../../types";
import { placeholderKind } from "../placeholder";
import { ARTERY_TIERS } from "../tiers";

const LABEL = "Arteries";

export const arteries = defineLayer({
  id: "arteries",
  system: "cardiovascular",
  code: "r",
  label: LABEL,
  ghostOrder: 8,
  // The user's choice (QUESTIONS 183, after EA): the arteries red and the veins blue, the atlas convention. #b40404 is the
  // nearest to the user's #ba0707 (ΔE 1.9) that passes the colour-vision pairs (against the muscles and every layer), the
  // label text's 4.5:1 and the caps (#ba0707's cap is too near the muscles'). Too dark for the legend's 3:1, its swatch has
  // the light ring (src/ui/swatchRing.ts). No `dim`: with one, no red passes.
  colour: { material: "#b40404", debug: "#b40404" },
  models: {
    file: "arteries",
    eager: false,
    chunking: "region",
    debugManifest: () => import("../../../../assets/build/manifest-arteries.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-arteries",
  defaultSetting: "off",
  // Circuit → artery: the ID table's `group`. Every row has one, so there's no `other` node.
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "All arteries", order: 7 },
    field: "group",
    values: [
      { value: "pulmonary", label: "Pulmonary arteries", name: "Pulmonary arteries" },
      { value: "coronary", label: "Coronary arteries", name: "Coronary arteries" },
      { value: "systemic", label: "Systemic arteries", name: "Systemic arteries" },
    ],
  },
  // Labels: after the heart (labelPriority 14–15).
  kinds: [{ ...placeholderKind("artery", "Artery", { one: "artery", many: "arteries" }, 16, LABEL), tiers: ARTERY_TIERS }],
});
