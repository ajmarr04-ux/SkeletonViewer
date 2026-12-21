// The arteries layer (SPEC-circulatory.md §3): the arteries of collection 5 kept by rule B,
// rebuilt from their curves at a setting per LOD and chunked by body region
// (spec §4.4–4.5). Registered with its build in M21 EA (placeholder kind); the
// tier rules since M22 ED; the panels, tree (body region, then trunk) and search since EJ.
import { defineLayer } from "../../types";
import { cardiovascularChrome, ARTERY_SECTIONS } from "../panel";
import { CARDIOVASCULAR_SEARCH } from "../search";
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
  // Body region → trunk → its branches (spec §6): a artery's home coarse region (the membership file), its trunk the
  // highest artery up its branches' links in that region.
  tree: {
    builder: "byRegion",
    root: { label: LABEL, name: "All arteries", order: 7 },
    membership: "assets/build/located-in.json",
    volumes: "assets/build/region-volumes.json",
    up: [{ field: "branchOf" }, { field: "continuesAs", inverse: true }],
    regionName: (label) => `Arteries of the ${label.charAt(0).toLowerCase()}${label.slice(1)}`,
    trunkName: (label) => `${label} and its branches`,
    other: { key: "other", label: "Other", name: "Other arteries" },
  },
  // Labels: after the heart (labelPriority 14–15).
  kinds: [
    {
      id: "artery",
      label: "Artery",
      noun: { one: "artery", many: "arteries" },
      labelPriority: 16,
      searchFields: CARDIOVASCULAR_SEARCH,
      panel: ARTERY_SECTIONS,
      chrome: cardiovascularChrome("Artery", LABEL),
      tiers: ARTERY_TIERS,
      // Thin structures (SPEC-circulatory §8, M22 EK): labels on the centreline; `{` / `}` up and down the tree the
      // sidebar draws (the continuation's line first, then the trunk it branches from, then the heart part it arises from).
      labelAnchor: "centreline",
      treeWalk: { up: ["continuation of", "branch_of", "arises_from"] },
    },
  ],
});
