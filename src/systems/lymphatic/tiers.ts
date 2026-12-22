// The lymphatic system's tier rules (SPEC-circulatory.md §7.2; M20 DT), each
// sorted by ID.
//
// - A lymph node: tier 1 "Show what it drains" = its `drains_lymph_from`
//   targets; tier 2 "Show neighbours" adds what lies against it, on every layer
//   showing. A target that is a body region is in no layer, so the views leave
//   it out: it is a panel link that focuses the region.
// - A lymphoid organ: tier 1 "Show close neighbours" = its lobes (a lobe: its
//   organ, which is drawn as its lobes, itself left out) and what it lies
//   against among the lymphatic structures and the organs; tier 2 "Show all
//   neighbours" = what it lies against on every layer, and the vessels that
//   supply or drain it (M23 EPA), which come with the vessel layers' chunks.
import type { KindTiers } from "../../graph/types";

const LYMPHOID = ["lymph_nodes", "organs"];

export const LYMPH_NODE_TIERS = {
  t1: {
    steps: [{ follow: "drains_lymph_from" }],
    order: "id",
    wording: { label: "drainage", button: { text: "Show what it drains", title: "Show the structures it drains lymph from", shown: "Shown" } },
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: "lymph_adjacent_to" }],
    order: "id",
    wording: { label: "neighbours", button: { text: "Show neighbours", title: "Show what it drains and what lies against it", shown: "Shown" } },
  },
} as const satisfies KindTiers;

export const LYMPHOID_ORGAN_TIERS = {
  t1: {
    steps: [{ self: true }, { follow: ["has lobe", "part_of_lymphoid_organ"] }, { follow: "lymph_adjacent_to", from: "self+parts" }, { filter: { layer: LYMPHOID } }],
    order: "id",
    wording: { label: "close neighbours", button: { text: "Show close neighbours", title: "Show its lobes and the organs and lymphoid structures it lies against", shown: "Shown" } },
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: ["lymph_adjacent_to", "supplied by", "drained by"], from: "self+parts" }],
    order: "id",
    wording: { label: "neighbours", button: { text: "Show all neighbours", title: "Show everything it lies against and the vessels that supply or drain it", shown: "Shown" } },
  },
} as const satisfies KindTiers;
