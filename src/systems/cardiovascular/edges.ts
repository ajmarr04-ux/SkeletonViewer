// The cardiovascular system's edge types (SPEC-circulatory.md §7.1; M22 ED).
// Data only (main chunk). Labels are unique across every system (tier steps and
// panel sections follow names): the spec's inverse "gives off" is the organs'
// (`branches_from`) and its "receives" the organs' too (`drains_into`), so the
// branches and tributaries read "has branch" and "has tributary" here.
//
// - `part_of_heart`: a heart part → the heart, from the ID table (the system's
//   `sources`), with the part's group as meta (`group`: its valve, or
//   `chambers`; content.ts), which the heart part's tier 1 reads.
// - `branch_of`, `tributary_of`, `continues_as`, `arises_from`, `opens_into`,
//   `supplies`, `drains_blood_from`: written in the arteries' and veins' front
//   matter (`branchOf`, `tributaryOf`, `continuesAs`, `arisesFrom`,
//   `opensInto`, `supplies`, `drains`; schema.ts).
// - `heart_adjacent_to`: measured (`npm run adjacency`, the heart layer as the
//   only source; the arteries and veins aren't sources, the user's decision),
//   so derived.
//
// Every type ships only in the cardiovascular chunks (`shipsWithOwnSystem`),
// except to a layer whose panels read it: since M23 EM the organ, muscle,
// ligament and bone kinds show `supplies` / `drains_blood_from` as "Blood supply" and
// "Venous drainage" (spec §7.3, `supply.ts`), so those two types also ship in
// the organs', muscles' and ligaments' chunks and the bones' content chunk (the edges that
// reach their structures). No existing kind's tiers follow them.
import type { EdgeTypeDescriptor } from "../../graph/types";

export const CARDIOVASCULAR_EDGES = [
  { id: "part_of_heart", label: "part of heart", inverse: "has heart part", symmetric: false, shipsWithOwnSystem: true },
  { id: "branch_of", label: "branch of", inverse: "has branch", symmetric: false, shipsWithOwnSystem: true },
  { id: "tributary_of", label: "tributary of", inverse: "has tributary", symmetric: false, shipsWithOwnSystem: true },
  { id: "continues_as", label: "continues as", inverse: "continuation of", symmetric: false, shipsWithOwnSystem: true },
  { id: "arises_from", label: "arises from", inverse: "gives rise to", symmetric: false, shipsWithOwnSystem: true },
  { id: "opens_into", label: "opens into", inverse: "receives blood from", symmetric: false, shipsWithOwnSystem: true },
  { id: "supplies", label: "supplies", inverse: "supplied by", symmetric: false, shipsWithOwnSystem: true },
  { id: "drains_blood_from", label: "drains", inverse: "drained by", symmetric: false, shipsWithOwnSystem: true },
  { id: "heart_adjacent_to", label: "lies against (heart)", inverse: null, symmetric: true, derived: true, shipsWithOwnSystem: true },
] as const satisfies readonly EdgeTypeDescriptor[];
