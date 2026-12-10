// The lymphatic structures' groups: the ID table's `group` values
// (src/systems/lymphatic/mapping/generate_lymph_ids.py), in tree order, with
// their labels (the tree, the panel's Group line). Data only (main chunk).
export const LYMPH_GROUP_LIST = [
  { value: "lymphoid_organs", label: "Lymphoid organs", name: "Lymphoid organs" },
  { value: "head", label: "Head", name: "Lymph nodes of the head" },
  { value: "neck", label: "Neck", name: "Lymph nodes of the neck" },
  { value: "thorax", label: "Thorax", name: "Thoracic lymph nodes" },
  { value: "upper_limb", label: "Upper limb", name: "Lymph nodes of the upper limb" },
  { value: "abdomen", label: "Abdomen", name: "Abdominal lymph nodes" },
  { value: "pelvis", label: "Pelvis", name: "Pelvic lymph nodes" },
  { value: "lower_limb", label: "Lower limb", name: "Lymph nodes of the lower limb" },
] as const;

export const LYMPH_GROUP_LABELS: Readonly<Record<string, string>> = Object.fromEntries(LYMPH_GROUP_LIST.map((g) => [g.value, g.label]));

/** The lymphoid organs' `partType` (spec §3: the thymus's two lobes; `lobe`, as the lungs'), with its type-line label. */
export const LYMPH_PART_TYPE_LIST = [{ id: "lobe", label: "Lobe" }] as const;
