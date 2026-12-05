// The organs system's tier rules (SPEC-organs.md §6.2; M17 CX), each sorted by
// ID. Tier 1 is "Show connections", tier 2 "Show neighbours" for every kind; a
// structure with parts (a lung, the liver) is followed by them (the engine's
// generic parts expansion, through `part_of_organ`).
//
// Read with the spec's table:
// - A structure's connections are every written relationship both ways:
//   `continuous_with`, `drains_into` / receives, `branches_from` / gives off.
//   For a duct the spec names branches, gives off and drains into; it also
//   gets `continuous_with` (the trachea ↔ main bronchi are written that way,
//   spec §6.1) and receives.
// - An organ's connections are its own and its parts' (the colon's are written
//   on its portions).
// - A duct's whole branching tree is two walks: up what it branches from to the
//   root, and down everything it gives off. One walk both ways would climb to
//   the trachea and come down the other lung.
// - A segmental bronchus doesn't branch from a lobe (CW's target check), so the
//   bronchi inside a lobe arrive with the lobe's measured neighbours (tier 2).
import type { KindTiers } from "../../graph/types";

const CONNECTIONS = ["continuous_with", "drains_into", "receives", "branches_from", "gives off"];

const connections = (title: string) => ({ label: "connections", button: { text: "Show connections", title, shown: "Shown" } });
const neighbours = (title: string) => ({ label: "neighbours", button: { text: "Show neighbours", title, shown: "Shown" } });

export const ORGAN_TIERS = {
  t1: {
    steps: [{ self: true }, { follow: CONNECTIONS, from: "self+parts" }],
    order: "id",
    wording: connections("Show its parts and what it connects to"),
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: "adjacent_to", from: "self+parts" }, { follow: "covered by", from: "self+parts" }],
    order: "id",
    wording: neighbours("Show what lies against it and what covers it"),
  },
} as const satisfies KindTiers;

export const ORGAN_PART_TIERS = {
  t1: {
    // Its organ, with the organ's parts (itself left out), then its own connections.
    steps: [{ follow: "part_of_organ" }, { follow: CONNECTIONS }],
    order: "id",
    wording: connections("Show the rest of its organ and what it connects to"),
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: "adjacent_to" }],
    order: "id",
    wording: neighbours("Show what lies against it"),
  },
} as const satisfies KindTiers;

export const DUCT_TIERS = {
  t1: {
    steps: [{ follow: CONNECTIONS }],
    order: "id",
    wording: connections("Show what it branches from, gives off and drains into"),
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: "branches_from", transitive: true }, { follow: "gives off", transitive: true }, { follow: "adjacent_to" }],
    order: "id",
    wording: neighbours("Show its whole branching tree and what lies against it"),
  },
} as const satisfies KindTiers;

export const GLAND_TIERS = {
  t1: {
    steps: [{ follow: "adjacent_to" }, { filter: { layer: ["organs"] } }],
    order: "id",
    wording: connections("Show the organs it lies against"),
  },
  t2: {
    steps: [{ tier: "t1" }, { follow: "adjacent_to" }],
    order: "id",
    wording: neighbours("Show everything it lies against"),
  },
} as const satisfies KindTiers;

export const MEMBRANE_TIERS = {
  t1: {
    steps: [{ follow: "covers" }],
    order: "id",
    wording: connections("Show what it covers"),
  },
  t2: {
    // `previous` after a tier step is that tier's result: the covered organs, with their parts.
    steps: [{ tier: "t1" }, { follow: "adjacent_to", from: "previous" }],
    order: "id",
    wording: neighbours("Show what the organs it covers lie against"),
  },
} as const satisfies KindTiers;
