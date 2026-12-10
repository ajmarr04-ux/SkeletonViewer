// The lymphatic system's edge types (SPEC-circulatory.md §7.1; M20 DT). Data
// only (main chunk). Labels are unique across every system (tier steps and
// panel sections follow labels): "lobe of", not the organs' "part of organ";
// "lies against (lymphoid)", not the organs' "lies against".
//
// - `part_of_lymphoid_organ`: a thymus lobe → the thymus, from the ID table
//   (the system's `sources`) and the front matter's `parts`/`parent`.
// - `drains_lymph_from`: a node → what it drains, written in its `drainsFrom`:
//   structures of any system, or a body region key (`toRegion`: "drains the
//   upper limb"; a panel link to a region focuses it).
// - `lymph_adjacent_to`: measured (`npm run adjacency`, the lymph nodes as the
//   source layer, against every layer), so derived.
//
// All three ship only in the lymphatic chunks (`shipsWithOwnSystem`): an edge
// that ends on an organ, a muscle or a bone never changes their chunks, and
// their tiers and panels don't follow these types (SPEC-circulatory §2.2).
import type { EdgeTypeDescriptor } from "../../graph/types";

export const LYMPHATIC_EDGES = [
  { id: "part_of_lymphoid_organ", label: "lobe of", inverse: "has lobe", symmetric: false, shipsWithOwnSystem: true },
  { id: "drains_lymph_from", label: "drains lymph from", inverse: "lymph drained by", symmetric: false, toRegion: true, shipsWithOwnSystem: true },
  { id: "lymph_adjacent_to", label: "lies against (lymphoid)", inverse: null, symmetric: true, derived: true, shipsWithOwnSystem: true },
] as const satisfies readonly EdgeTypeDescriptor[];
