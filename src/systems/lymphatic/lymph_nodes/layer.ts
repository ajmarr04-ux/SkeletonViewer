// The lymphatic layer (SPEC-circulatory.md §3): the lymph nodes, the spleen, the
// thymus and the palatine tonsils of collection 6. Registered in M20 DS; the
// real kinds since DT: tier rules (spec §7.2), panels (the Inconstant badge),
// the tree by the ID table's group, search.
import { defineLayer } from "../../types";
import { LYMPH_GROUP_LIST, LYMPH_PART_TYPE_LIST } from "../groups";
import { LYMPH_NODE_SECTIONS, LYMPHOID_ORGAN_SECTIONS, lymphChrome } from "../panel";
import { LYMPH_SEARCH } from "../search";
import { LYMPH_NODE_TIERS, LYMPHOID_ORGAN_TIERS } from "../tiers";

const LABEL = "Lymphatic";

export const lymphNodes = defineLayer({
  id: "lymph_nodes",
  system: "lymphatic",
  code: "y",
  label: LABEL,
  ghostOrder: 6,
  // Spec §9: M14 BW's proposal with its dim amount (tests/fixtures/future-colours.json, `registered`); held to tests/colourVision.test.ts like every layer colour.
  colour: { material: "#afb4c8", debug: "#afb4c8", dim: 0.4 },
  models: {
    file: "lymph",
    eager: false,
    chunking: "single",
    debugManifest: () => import("../../../../assets/build/manifest-lymph_nodes.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-lymph_nodes",
  defaultSetting: "off",
  // Group → structure → lobes: the ID table's `group` (head, neck, thorax… and the lymphoid organs). Every row has
  // one, so there's no `other` node.
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "All lymphatic structures", order: 5 },
    field: "group",
    values: LYMPH_GROUP_LIST,
  },
  // Labels: after the organs (labelPriority 8–11); the many small nodes last.
  kinds: [
    {
      id: "lymphoid_organ",
      label: "Lymphoid organ",
      noun: { one: "lymphoid organ", many: "lymphoid organs" },
      labelPriority: 12,
      searchFields: LYMPH_SEARCH,
      // The thymus is drawn as its two lobes (spec §3), which are lymphoid organs too (`partType: lobe`).
      parentOf: { childKind: "lymphoid_organ", selection: "nested", maxParts: 2, via: { type: "part_of_lymphoid_organ" } },
      tiers: LYMPHOID_ORGAN_TIERS,
      panel: LYMPHOID_ORGAN_SECTIONS,
      chrome: lymphChrome("Lymphoid organ", LABEL, LYMPH_PART_TYPE_LIST),
    },
    {
      id: "lymph_node",
      label: "Lymph node",
      noun: { one: "lymph node", many: "lymph nodes" },
      labelPriority: 13,
      searchFields: LYMPH_SEARCH,
      tiers: LYMPH_NODE_TIERS,
      panel: LYMPH_NODE_SECTIONS,
      chrome: lymphChrome("Lymph node", LABEL),
    },
  ],
});
