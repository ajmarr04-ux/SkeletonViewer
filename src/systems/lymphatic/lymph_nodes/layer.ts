// The lymphatic layer (SPEC-circulatory.md §3): the lymph nodes, the spleen, the
// thymus and the palatine tonsils of collection 6. Registered minimally in M20 DS
// (placeholder kinds); the real kinds, tiers and panels are DT's.
import { defineLayer } from "../../types";
import { placeholderKind } from "../placeholder";

const LABEL = "Lymphatic";

/** The ID table's `group` (src/systems/lymphatic/mapping/generate_lymph_ids.py), in tree order. */
const GROUPS = [
  { value: "lymphoid_organs", label: "Lymphoid organs", name: "Lymphoid organs" },
  { value: "head", label: "Head", name: "Lymph nodes of the head" },
  { value: "neck", label: "Neck", name: "Lymph nodes of the neck" },
  { value: "thorax", label: "Thorax", name: "Thoracic lymph nodes" },
  { value: "upper_limb", label: "Upper limb", name: "Lymph nodes of the upper limb" },
  { value: "abdomen", label: "Abdomen", name: "Abdominal lymph nodes" },
  { value: "pelvis", label: "Pelvis", name: "Pelvic lymph nodes" },
  { value: "lower_limb", label: "Lower limb", name: "Lymph nodes of the lower limb" },
] as const;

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
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "All lymphatic structures", order: 5 },
    field: "group",
    values: GROUPS,
  },
  // Labels: after the organs (labelPriority 8–11); the many small nodes last.
  kinds: [
    placeholderKind("lymphoid_organ", "Lymphoid organ", { one: "lymphoid organ", many: "lymphoid organs" }, 12, LABEL),
    placeholderKind("lymph_node", "Lymph node", { one: "lymph node", many: "lymph nodes" }, 13, LABEL),
  ],
});
