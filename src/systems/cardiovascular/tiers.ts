// The cardiovascular system's tier rules (SPEC-circulatory.md §7.2; M22 ED),
// each sorted by ID. Read with the spec's table:
//
// - The heart (drawn as its parts): tier 1 the vessels that arise from or open
//   into its chambers; tier 2 adds its coronary vessels (what supplies or drains
//   the heart or a part of it) and what lies against it (not its own parts,
//   which lie against each other: the heart is drawn as them).
// - A heart part: tier 1 the rest of its group (a leaflet's valve, a papillary
//   muscle's atrioventricular valve, the chambers: `heartGroupOf`, the `group`
//   meta of `part_of_heart`) and the vessels connected to it; tier 2 adds what
//   lies against it.
// - An artery, "Show branches": what it branches from (or the chamber it arises
//   from, the aorta's and the pulmonary trunk's "parent"), its direct branches,
//   and its continuation both ways; "Show territory": + the whole downstream
//   tree (its branches and continuations, round after round) and everything it
//   and that tree supply.
// - A vein, "Show tributaries": the vein it is a tributary of (or the chamber it
//   opens into), its direct tributaries, and its continuation both ways; "Show
//   drainage area": + the whole upstream tree (its tributaries and what it
//   continues, round after round) and everything it and that tree drain.
//
// Downstream and upstream follow the blood: an artery `continues_as` the next
// segment away from the heart (the subclavian as the axillary), a vein the next
// one towards it (the axillary as the subclavian). So an artery's tree walks
// `has branch` and `continues_as`, a vein's `has tributary` and `continuation of`.
import type { KindTiers } from "../../graph/types";

const shown = "Shown";

export const HEART_TIERS = {
  t1: {
    steps: [{ follow: ["gives rise to", "receives blood from"], from: "self+parts" }],
    order: "id",
    wording: { label: "great vessels", button: { text: "Show great vessels", title: "Show the vessels that arise from or open into its chambers", shown } },
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: ["supplied by", "drained by"], from: "self+parts" }, { follow: "heart_adjacent_to", from: "self+parts", exclude: "has heart part" }],
    order: "id",
    wording: { label: "coronary vessels and neighbours", button: { text: "Show neighbours", title: "Show its great vessels, its coronary vessels and what lies against it", shown } },
  },
} as const satisfies KindTiers;

export const HEART_PART_TIERS = {
  t1: {
    // The heart comes with its parts; the filter keeps those of the part's own group (the heart itself has no group).
    steps: [{ follow: "part_of_heart" }, { filter: { same: { type: "part_of_heart", meta: "group" } } }, { follow: ["gives rise to", "receives blood from"] }],
    order: "id",
    wording: { label: "connections", button: { text: "Show connections", title: "Show the rest of its valve or chamber group and the vessels connected to it", shown } },
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: "heart_adjacent_to" }],
    order: "id",
    wording: { label: "neighbours", button: { text: "Show neighbours", title: "Show its connections and what lies against it", shown } },
  },
} as const satisfies KindTiers;

export const ARTERY_TIERS = {
  t1: {
    steps: [{ follow: ["branch_of", "arises_from", "has branch", "continues_as", "continuation of"] }],
    order: "id",
    wording: { label: "branches", button: { text: "Show branches", title: "Show what it branches from, its branches and its continuation", shown } },
  },
  t2: {
    // `previous` after the walk is the downstream tree; the artery's own supply is the last step.
    steps: [{ tier: "t1" }, { follow: ["has branch", "continues_as"], transitive: true }, { follow: "supplies", from: "previous" }, { follow: "supplies" }],
    order: "id",
    wording: { label: "territory", button: { text: "Show territory", title: "Show its whole downstream tree and everything it supplies", shown } },
  },
} as const satisfies KindTiers;

export const VEIN_TIERS = {
  t1: {
    steps: [{ follow: ["tributary_of", "opens_into", "has tributary", "continues_as", "continuation of"] }],
    order: "id",
    wording: { label: "tributaries", button: { text: "Show tributaries", title: "Show what it drains into, its tributaries and its continuation", shown } },
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: ["has tributary", "continuation of"], transitive: true }, { follow: "drains_blood_from", from: "previous" }, { follow: "drains_blood_from" }],
    order: "id",
    wording: { label: "drainage area", button: { text: "Show drainage area", title: "Show its whole upstream tree and everything it drains", shown } },
  },
} as const satisfies KindTiers;
