// The veins layer (SPEC-circulatory.md §3): the veins of collection 5 kept by rule B,
// rebuilt from their curves at a setting per LOD and chunked by body region
// (spec §4.4–4.5). Registered with its build in M21 EA (placeholder kind); the
// tier rules since M22 ED; the panels, tree (body region, then trunk) and search since EJ.
import { defineLayer } from "../../types";
import { cardiovascularChrome, VEIN_SECTIONS } from "../panel";
import { CARDIOVASCULAR_SEARCH } from "../search";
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
  // Body region → trunk → its tributaries (spec §6): a vein's home coarse region (the membership file), its trunk the
  // highest vein up its tributaries' links in that region.
  tree: {
    builder: "byRegion",
    root: { label: LABEL, name: "All veins", order: 8 },
    membership: "assets/build/located-in.json",
    volumes: "assets/build/region-volumes.json",
    up: [{ field: "tributaryOf" }, { field: "continuesAs" }],
    regionName: (label) => `Veins of the ${label.charAt(0).toLowerCase()}${label.slice(1)}`,
    trunkName: (label) => `${label} and its tributaries`,
    other: { key: "other", label: "Other", name: "Other veins" },
  },
  // Labels: after the heart (labelPriority 14–15).
  kinds: [
    {
      id: "vein",
      label: "Vein",
      noun: { one: "vein", many: "veins" },
      labelPriority: 17,
      searchFields: CARDIOVASCULAR_SEARCH,
      panel: VEIN_SECTIONS,
      chrome: cardiovascularChrome("Vein", LABEL),
      tiers: VEIN_TIERS,
      // Thin structures (SPEC-circulatory §8, M22 EK): labels on the centreline; `{` / `}` toward the heart and back,
      // as the sidebar's tree goes (the vein it continues as, then the one it is a tributary of, then what it opens into).
      labelAnchor: "centreline",
      treeWalk: { up: ["continues_as", "tributary_of", "opens_into"] },
    },
  ],
});
