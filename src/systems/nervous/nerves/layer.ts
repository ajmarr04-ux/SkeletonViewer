// The nerves layer (SPEC-nervous.md §3): the peripheral nerves and ganglia of
// collection 7, rebuilt from their curves at a setting per LOD, and the 42
// nerves this project drew because the source lacks them (QUESTIONS 204);
// chunked by body region. Registered with its build in M24 ET (placeholder
// kinds); the tier rules and the tree walk since M25 EW; the panels, search and
// the tree by trunk since FA.
import { defineLayer } from "../../types";
import { GANGLION_SECTIONS, NERVE_SECTIONS, nervousChrome } from "../panel";
import { NERVOUS_SEARCH } from "../search";
import { GANGLION_TIERS, NERVE_TIERS } from "../tiers";

const LABEL = "Nerves";

/** The cranial nerves by number, I to XII (side-free IDs). */
const CRANIAL_ORDER = [
  "olfactory_nerve",
  "optic_nerve",
  "oculomotor_nerve",
  "trochlear_nerve",
  "trigeminal_nerve",
  "abducens_nerve",
  "facial_nerve",
  "vestibulocochlear_nerve",
  "glossopharyngeal_nerve",
  "vagus_nerve",
  "accessory_nerve",
  "hypoglossal_nerve",
];

/** The brachial plexus itself, in the order the fibres run (side-free IDs): one row, so the nerves that leave it are trunks beside it. */
const BRACHIAL_NETWORK = [
  "roots_of_brachial_plexus",
  "superior_trunk_of_brachial_plexus",
  "middle_trunk_of_brachial_plexus",
  "inferior_trunk_of_brachial_plexus",
  "anterior_division_of_superior_trunk_of_brachial_plexus",
  "anterior_division_of_middle_trunk_of_brachial_plexus",
  "anterior_division_of_inferior_trunk_of_brachial_plexus",
  "posterior_division_of_superior_trunk_of_brachial_plexus",
  "posterior_division_of_middle_trunk_of_brachial_plexus",
  "posterior_division_of_inferior_trunk_of_brachial_plexus",
  "lateral_cord_of_brachial_plexus",
  "medial_cord_of_brachial_plexus",
  "posterior_cord_of_brachial_plexus",
];

export const nerves = defineLayer({
  id: "nerves",
  system: "nervous",
  code: "n",
  label: LABEL,
  ghostOrder: 10,
  // The user's choice (D1, M24 EU, QUESTIONS 206): the spec's pale yellow, with its ghosts held to 25 %. Above that a
  // fading light colour passes through the muscles' mid tone, and no yellow avoids it.
  colour: {
    material: "#e8d27a",
    debug: "#e8d27a",
    ghostMax: 0.25,
    // D1's brightness rule: the nerves run beside these three.
    lightness: [
      { with: "arteries", min: 12 },
      { with: "veins", min: 12 },
      { with: "muscles", min: 12 },
    ],
  },
  models: {
    file: "nerves",
    eager: false,
    chunking: "region",
    debugManifest: () => import("../../../../assets/build/manifest-nerves.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-nerves",
  defaultSetting: "off",
  // Plexus or division (the ID table's `group`; every row has one, so there's no `other` node), then trunk: up the first
  // nerve each branches from, the nerve it continues or the nerve a ganglion sits on (spec §5.5).
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "All nerves", order: 9 },
    field: "group",
    values: [
      { value: "cranial", label: "Cranial nerves", name: "Cranial nerves", first: CRANIAL_ORDER },
      { value: "cervical_plexus", label: "Cervical plexus", name: "Nerves of the cervical plexus" },
      { value: "brachial_plexus", label: "Brachial plexus", name: "Nerves of the brachial plexus", network: { ids: BRACHIAL_NETWORK, label: "Roots, trunks, divisions and cords", name: "Roots, trunks, divisions and cords of the brachial plexus" } },
      { value: "thoracic", label: "Thoracic nerves", name: "Thoracic nerves" },
      { value: "lumbar_plexus", label: "Lumbar plexus", name: "Nerves of the lumbar plexus" },
      { value: "sacral_plexus", label: "Sacral plexus", name: "Nerves of the sacral plexus", network: {
        // So the nerve they form is a trunk beside them, not a branch of its first root.
        ids: ["anterior_root_of_posterior_femoral_cutaneous_nerve", "posterior_root_of_posterior_femoral_cutaneous_nerve"],
        label: "Roots of posterior femoral cutaneous nerve",
        name: "Roots of posterior femoral cutaneous nerve",
      } },
      { value: "spinal_nerves", label: "Spinal roots and rami", name: "Spinal roots and rami" },
      { value: "autonomic", label: "Autonomic nerves", name: "Autonomic nerves" },
    ],
    trunks: {
      up: [{ field: "branchOf" }, { field: "continuesAs", inverse: true }, { field: "ganglionOf" }],
      name: (label) => `${label} and its branches`,
    },
  },
  // Labels: after the vessels (labelPriority 16–17).
  kinds: [
    {
      id: "nerve",
      label: "Nerve",
      noun: { one: "nerve", many: "nerves" },
      labelPriority: 18,
      searchFields: NERVOUS_SEARCH,
      panel: NERVE_SECTIONS,
      chrome: nervousChrome("Nerve", LABEL),
      tiers: NERVE_TIERS,
      // Thin structures: labels on the centreline; `{` / `}` up and down the branching (the line it continues first, then
      // the nerve it branches from, then the plexus or ganglion it emerges from).
      labelAnchor: "centreline",
      treeWalk: { up: ["nerve continuation of", "nerve_branch_of", "emerges_from"] },
    },
    {
      id: "ganglion",
      label: "Ganglion",
      noun: { one: "ganglion", many: "ganglia" },
      labelPriority: 19,
      searchFields: NERVOUS_SEARCH,
      panel: GANGLION_SECTIONS,
      chrome: nervousChrome("Ganglion", LABEL),
      tiers: GANGLION_TIERS,
      // Up to the nerve it sits on, down to the nerves that arise in it.
      treeWalk: { up: ["ganglion_of", "emerges_from"] },
    },
  ],
});
