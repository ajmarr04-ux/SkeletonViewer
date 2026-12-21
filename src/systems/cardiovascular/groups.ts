// The heart's part types and groups (SPEC-circulatory.md §3; M22 ED). Data only
// (main chunk).
//
// - `HEART_PART_TYPE_LIST`: the ID table's `partType` values for the heart's
//   parts, with their type-line labels.
// - `HEART_VALVE_LIST`: a leaflet's `valve` (the ID table's, M21 DX).
// - `heartGroupOf`: the group a heart part's tier 1 shows it with (QUESTIONS
//   186): a leaflet with its valve's other leaflets, a papillary muscle with the
//   atrioventricular valve its chordae hold (the left ventricle's with the
//   mitral valve, the right's with the tricuspid), a chamber with the other
//   chambers. Carried as the `group` meta of each part's `part_of_heart` edge.
export const HEART_PART_TYPE_LIST = [
  { id: "chamber", label: "Chamber" },
  { id: "papillary_muscle", label: "Papillary muscle" },
  { id: "leaflet", label: "Valve leaflet" },
] as const;

export const HEART_VALVE_LIST = [
  { value: "mitral", label: "Mitral valve" },
  { value: "tricuspid", label: "Tricuspid valve" },
  { value: "aortic", label: "Aortic valve" },
  { value: "pulmonary", label: "Pulmonary valve" },
] as const;

export type HeartValve = (typeof HEART_VALVE_LIST)[number]["value"];

/** The ventricle a papillary muscle stands in, by the end of its ID (the ID table's names: "… of left ventricle"). */
const PAPILLARY_VALVE: Readonly<Record<string, HeartValve>> = { left_ventricle: "mitral", right_ventricle: "tricuspid" };

/** A heart part's group (meta `group` on its `part_of_heart` edge), or null for a row that has none (a bad row). */
export function heartGroupOf(row: { id: string; partType?: string; valve?: string }): string | null {
  if (row.partType === "chamber") return "chambers";
  if (row.partType === "leaflet") return row.valve ?? null;
  if (row.partType === "papillary_muscle") {
    const ventricle = Object.keys(PAPILLARY_VALVE).find((v) => row.id.endsWith(`_of_${v}`));
    return ventricle ? PAPILLARY_VALVE[ventricle]! : null;
  }
  return null;
}
