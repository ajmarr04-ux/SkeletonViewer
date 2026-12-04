// The organs system's edge types (SPEC-organs.md §6.1; M17 CW). Data only
// (main chunk). Compiled from the organ front matter by each kind's extractor
// (`organs/content.ts`, `membranes/content.ts`) and, for `adjacent_to`, by the
// system's rule from the measured neighbours (`content.ts`, `npm run adjacency`).
//
// Labels are unique across every system (tier steps and panel sections follow
// labels), so none repeats a musculoskeletal one ("part of organ", not "part of").
// `adjacent_to` ships only in the organs system's chunks (plan decision 7): an
// organ lying against a bone never puts an edge in the bones' or muscles' chunks.

import type { EdgeTypeDescriptor } from "../../graph/types";

export const ORGANS_EDGES = [
  { id: "part_of_organ", label: "part of organ", inverse: "has organ part", symmetric: false },
  { id: "branches_from", label: "branches from", inverse: "gives off", symmetric: false },
  { id: "drains_into", label: "drains into", inverse: "receives", symmetric: false },
  { id: "continuous_with", label: "continuous with", inverse: null, symmetric: true },
  { id: "covers", label: "covers", inverse: "covered by", symmetric: false },
  { id: "adjacent_to", label: "lies against", inverse: null, symmetric: true, derived: true, shipsWithOwnSystem: true },
] as const satisfies readonly EdgeTypeDescriptor[];
