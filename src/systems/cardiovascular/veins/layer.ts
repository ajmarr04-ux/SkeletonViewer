// The veins layer (SPEC-circulatory.md §3): the veins of collection 5 kept by rule B,
// rebuilt from their curves at a setting per LOD and chunked by body region
// (spec §4.4–4.5). Registered with its build in M21 EA (placeholder kind); the
// tier rules since M22 ED; the panels, tree and search are EJ's.
import { defineLayer } from "../../types";
import { placeholderKind } from "../placeholder";
import { VEIN_TIERS } from "../tiers";

const LABEL = "Veins";

export const veins = defineLayer({
  id: "veins",
  system: "cardiovascular",
  code: "v",
  label: LABEL,
  ghostOrder: 9,
  // The user's choice (QUESTIONS 183, after EA): the veins blue and the arteries red, the atlas convention. #2a66fc is the
  // colour the EA search found for the spec's blue proposal (#1450af, which fails the legend's 3:1 and the section caps); it
  // passes every rule (the colour-vision pairs against every layer, the legend's 3:1, the label text's 4.5:1, the caps:
  // tests/colourVision.test.ts, tests/futureColours.test.ts, tests/sectionClip.test.ts). No `dim`.
  colour: { material: "#2a66fc", debug: "#2a66fc" },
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
  kinds: [{ ...placeholderKind("vein", "Vein", { one: "vein", many: "veins" }, 17, LABEL), tiers: VEIN_TIERS }],
});
