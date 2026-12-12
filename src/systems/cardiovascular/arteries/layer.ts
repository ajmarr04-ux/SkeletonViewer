// The arteries layer (SPEC-circulatory.md §3): the arteries of collection 5 kept by rule B,
// rebuilt from their curves at a setting per LOD and chunked by body region
// (spec §4.4–4.5). Registered with its build in M21 EA (placeholder kind); the
// real kind, tiers and panels are M22's.
import { defineLayer } from "../../types";
import { placeholderKind } from "../placeholder";

const LABEL = "Arteries";

export const arteries = defineLayer({
  id: "arteries",
  system: "cardiovascular",
  code: "r",
  label: LABEL,
  ghostOrder: 8,
  // The user's choice (QUESTIONS 183, after EA): the arteries blue, the veins red. #2a66fc is the colour the EA search found
  // for the spec's blue proposal (#1450af, which fails the legend's 3:1 and the section caps); it passes every rule (the
  // colour-vision pairs against every layer and the proposed nerves, the legend's 3:1, the label text's 4.5:1, the caps:
  // tests/colourVision.test.ts, tests/futureColours.test.ts, tests/sectionClip.test.ts). No `dim`.
  colour: { material: "#2a66fc", debug: "#2a66fc" },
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
  kinds: [placeholderKind("artery", "Artery", { one: "artery", many: "arteries" }, 16, LABEL)],
});
