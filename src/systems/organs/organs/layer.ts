// The organs layer (SPEC-organs.md §3): organs, their parts, ducts and glands
// of collection 8. Registered minimally in M16 (plan decision 1): placeholder
// panels, no tier rules, a flat tree by kind; M17 adds the content.
import { defineLayer } from "../../types";
import { placeholderKind } from "../placeholder";

const LABEL = "Organs";

export const organs = defineLayer({
  id: "organs",
  system: "organs",
  code: "o",
  label: LABEL,
  ghostOrder: 4,
  // Spec §7.3 (M16 plan decision 4).
  colour: { material: "#bea5a5", debug: "#bea5a5", dim: 0.4 },
  models: {
    file: "organs",
    eager: false,
    chunking: "single",
    debugManifest: () => import("../../../../assets/build/manifest-organs.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-organs",
  defaultSetting: "off",
  // Flat by kind until M17 (no content, so no level under a kind).
  tree: {
    builder: "byKind",
    root: { label: LABEL, name: "All organs", order: 3 },
    field: "organ",
    kinds: [
      // Parts open under their organ (every part's parent is an organ), as the muscles' parts do.
      { kind: "organ", label: "Organs" },
      { kind: "gland", label: "Glands" },
      { kind: "duct", label: "Ducts" },
    ],
    nodeName: (kindLabel, organLabel) => `${kindLabel}: ${organLabel}`,
  },
  // Labels: after the bones and the membranes that wrap them (lower labelPriority comes first).
  kinds: [
    placeholderKind("organ", "Organ", { one: "organ", many: "organs" }, 8, LABEL),
    placeholderKind("organ_part", "Organ part", { one: "organ part", many: "organ parts" }, 9, LABEL),
    placeholderKind("gland", "Gland", { one: "gland", many: "glands" }, 10, LABEL),
    placeholderKind("duct", "Duct", { one: "duct", many: "ducts" }, 11, LABEL),
  ],
});
