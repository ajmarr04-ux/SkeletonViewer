// The heart layer (SPEC-circulatory.md §3): the heart's 17 meshes in collection
// 5, drawn as the parts of one no-mesh `heart`. Registered minimally in M21 DY
// (placeholder kinds); the real kinds, tiers and panels are M22's.
import { defineLayer } from "../../types";
import { placeholderKind } from "../placeholder";

const LABEL = "Heart";

export const heart = defineLayer({
  id: "heart",
  system: "cardiovascular",
  code: "h",
  label: LABEL,
  ghostOrder: 7,
  // Spec §9: the nearest colour to the seed #8c3a3a (CIELAB distance 31) that passes the colour-vision rule against every
  // layer it can meet and the proposed arteries, veins and nerves (tests/colourVision.test.ts, tests/futureColours.test.ts),
  // keeps 3:1 on the legend and 4.5:1 under the label text, and whose section cap clears its surface, the background and
  // every other layer's cap (tests/sectionClip.test.ts). Darker reds fail the legend's 3:1. No `dim`: with one, no red
  // passes (its dimmed form meets the ghosted muscles); the user chose no dim in DY (QUESTIONS 180).
  colour: { material: "#d2603c", debug: "#d2603c" },
  models: {
    file: "heart",
    eager: false,
    chunking: "single",
    debugManifest: () => import("../../../../assets/build/manifest-heart.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-heart",
  defaultSetting: "off",
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "The heart", order: 6 },
    field: "group",
    values: [{ value: "heart", label: "Heart", name: "Heart" }],
  },
  // Labels: after the lymphatic structures (labelPriority 12–13).
  kinds: [
    placeholderKind("heart", "Heart", { one: "heart", many: "hearts" }, 14, LABEL),
    placeholderKind("heart_part", "Part of the heart", { one: "part of the heart", many: "parts of the heart" }, 15, LABEL),
  ],
});
