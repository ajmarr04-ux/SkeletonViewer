// The organ systems (SPEC-organs.md §3): groups in the tree and presets, not
// layers. The keys are `content/organ-ids.json`'s `group` values and the
// front matter's `organSystem`; the order is the spec's.
export const ORGAN_SYSTEM_LIST = [
  { value: "respiratory", label: "Respiratory", name: "Respiratory system" },
  { value: "digestive", label: "Digestive", name: "Digestive system" },
  { value: "urinary", label: "Urinary", name: "Urinary system" },
  { value: "endocrine", label: "Endocrine", name: "Endocrine system" },
] as const;

export const ORGAN_SYSTEM_LABELS: Readonly<Record<string, string>> = Object.fromEntries(ORGAN_SYSTEM_LIST.map((s) => [s.value, s.label]));

/**
 * The organ parts' `partType` values, as the mapping writes them (M16 CM; `band` for the taeniae, QUESTIONS 146),
 * with their type-line labels. Not the kind's `partTypes`: those feed the muscle parts' schema enum (registry
 * `PART_TYPES`), which would then accept a "lobe"; none of these has a shade.
 */
export const ORGAN_PART_TYPE_LIST = [
  { id: "lobe", label: "Lobe" },
  { id: "segment", label: "Segment" },
  { id: "layer", label: "Layer" },
  { id: "portion", label: "Portion" },
  { id: "band", label: "Band" },
] as const;
