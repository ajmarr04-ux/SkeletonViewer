// The nervous system's edge types (SPEC-nervous.md §5.1; M25 EW). Data only
// (main chunk). Labels are unique across every system (tier steps and panel
// sections follow names), so the nerves' branching says "nerve" where the
// vessels and the organs' ducts already have the short words.
//
// The first five are written in the nerves' and ganglia's front matter (schema.ts):
//
// - `nerve_branch_of`: `branchOf`, one nerve or several (the median nerve is
//   formed from two cords).
// - `nerve_continues_as`: `continuesAs`, away from the brain and cord.
// - `emerges_from`: `emergesFrom`, a plexus, the spinal roots, a ganglion, or a
//   part of the brain, spinal cord or eye (M26 FI).
// - `innervates`: a structure, or a body region for an area of skin.
// - `ganglion_of`: `ganglionOf`, the nerves a ganglion sits on.
//
// Two are the brain, cord, eye and ear's (M26 FI):
//
// - `part_of_division`: a part → its division, from the ID table (the system's
//   `sources`).
// - `neuraxis_adjacent_to`: measured (`npm run adjacency`), so derived.
//
// Every type ships only in the nervous system's chunks (`shipsWithOwnSystem`),
// except to a layer whose panels read it: M25 FB shows `innervates` on the
// muscles as "Nerve supply". No other kind's tiers follow them.
import type { EdgeTypeDescriptor } from "../../graph/types";

export const NERVOUS_EDGES = [
  { id: "nerve_branch_of", label: "branch of nerve", inverse: "gives off nerve branch", symmetric: false, shipsWithOwnSystem: true },
  { id: "nerve_continues_as", label: "continues as nerve", inverse: "nerve continuation of", symmetric: false, shipsWithOwnSystem: true },
  { id: "emerges_from", label: "emerges from", inverse: "gives rise to nerve", symmetric: false, shipsWithOwnSystem: true },
  { id: "innervates", label: "innervates", inverse: "innervated by", symmetric: false, shipsWithOwnSystem: true, toRegion: true },
  { id: "ganglion_of", label: "ganglion of", inverse: "has ganglion", symmetric: false, shipsWithOwnSystem: true },
  { id: "part_of_division", label: "part of division", inverse: "has part (nervous)", symmetric: false, shipsWithOwnSystem: true },
  { id: "neuraxis_adjacent_to", label: "lies against (nervous)", inverse: null, symmetric: true, derived: true, shipsWithOwnSystem: true },
] as const satisfies readonly EdgeTypeDescriptor[];
