// The nervous system's tier rules (SPEC-nervous.md §5.2; M25 EW), each sorted
// by ID, built as the arteries' are.
//
// - A nerve, "Show branches": what it branches from, its direct branches, its
//   continuation both ways and where it emerges from; for a plexus or the
//   spinal roots, also the nerves that emerge from it (its "branches").
//   "Show territory": + the whole downstream tree (branches, continuations and,
//   from a plexus, the nerves that emerge from it, round after round) and
//   everything it and that tree innervate.
// - A ganglion: the nerves it belongs to and the nerves that arise there; then
//   + those nerves' trees and everything they innervate.
//
// A body region a nerve innervates (skin) is in no layer, so the views leave it out.
import type { KindTiers } from "../../graph/types";

const shown = "Shown";
const DOWNSTREAM = ["gives off nerve branch", "nerve_continues_as", "gives rise to nerve"] as const;

export const NERVE_TIERS = {
  t1: {
    steps: [{ follow: ["nerve_branch_of", "gives off nerve branch", "nerve_continues_as", "nerve continuation of", "emerges_from", "gives rise to nerve"] }],
    order: "id",
    wording: { label: "nerve branches", button: { text: "Show branches", title: "Show what it branches or emerges from, its branches and its continuation", shown } },
  },
  t2: {
    // `previous` after the walk is the downstream tree; the nerve's own supply is the last step.
    steps: [{ tier: "t1" }, { follow: DOWNSTREAM, transitive: true }, { follow: "innervates", from: "previous" }, { follow: "innervates" }],
    order: "id",
    wording: { label: "nerve territory", button: { text: "Show territory", title: "Show its whole downstream tree and everything it innervates", shown } },
  },
} as const satisfies KindTiers;

export const GANGLION_TIERS = {
  t1: {
    steps: [{ follow: ["ganglion_of", "gives rise to nerve"] }],
    order: "id",
    wording: { label: "nerves", button: { text: "Show nerves", title: "Show the nerves it belongs to and the nerves that arise in it", shown } },
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: DOWNSTREAM, from: "previous", transitive: true }, { follow: "innervates", from: "result" }],
    order: "id",
    wording: { label: "nerve territory", button: { text: "Show territory", title: "Show its nerves, their whole downstream trees and everything they innervate", shown } },
  },
} as const satisfies KindTiers;
