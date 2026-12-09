// The membranes layer (SPEC-organs.md §3): the pleura, peritoneum and omenta
// of collection 8. Registered minimally in M16 (plan decision 1); the real
// kind since M17 CX.
import { defineLayer } from "../../types";
import { MEMBRANE_SECTIONS, organChrome } from "../panel";
import { ORGAN_SEARCH } from "../search";
import { MEMBRANE_TIERS } from "../tiers";

const LABEL = "Membranes";

export const membranes = defineLayer({
  id: "membranes",
  system: "organs",
  code: "p",
  label: LABEL,
  ghostOrder: 5,
  // Spec §7.3 starts at #e3d6b4, which fails against the bone ivory (ΔE2000 4.4–4.7) and, ghosted, against the dimmed muscles and tendons.
  // M16 plan decision 4: the nearest colour (by ΔE2000 from the start) that passes every pair, the future-system proposals included,
  // is ΔE 35 away (tests/fixtures/future-colours.json, `registered`).
  // M20 DP: per structure (content/membranes/colours.json): the omenta fatty yellow, the rest this blue; Uniform in Settings draws all blue.
  colour: { material: "#8faae0", debug: "#8faae0", mode: "per-structure", settingLabel: "Membrane colours" },
  models: {
    file: "membranes",
    eager: false,
    chunking: "single",
    debugManifest: () => import("../../../../assets/build/manifest-membranes.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-membranes",
  defaultSetting: "off",
  tree: {
    builder: "byKind",
    root: { label: LABEL, name: "All membranes", order: 4 },
    field: "organ",
    kinds: [{ kind: "membrane", label: "Membranes" }],
    nodeName: (kindLabel, organLabel) => `${kindLabel}: ${organLabel}`,
  },
  kinds: [
    {
      id: "membrane",
      label: "Membrane",
      noun: { one: "membrane", many: "membranes" },
      labelPriority: 7,
      searchFields: ORGAN_SEARCH,
      tiers: MEMBRANE_TIERS,
      panel: MEMBRANE_SECTIONS,
      chrome: organChrome("Membrane", LABEL),
    },
  ],
});
