// The nerves layer (SPEC-nervous.md §3): the peripheral nerves and ganglia of
// collection 7, rebuilt from their curves at a setting per LOD, and the 42
// nerves this project drew because the source lacks them (QUESTIONS 204);
// chunked by body region. Registered with its build in M24 ET (placeholder
// kinds); the tier rules and the tree walk since M25 EW; the panels, the tree by
// trunk and the presets are M25 FA's.
import { defineLayer } from "../../types";
import { placeholderKind } from "../placeholder";
import { GANGLION_TIERS, NERVE_TIERS } from "../tiers";

const LABEL = "Nerves";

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
  // Plexus or division: the ID table's `group`. Every row has one, so there's no `other` node. By trunk below it in M25.
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "All nerves", order: 9 },
    field: "group",
    values: [
      { value: "cranial", label: "Cranial nerves", name: "Cranial nerves" },
      { value: "cervical_plexus", label: "Cervical plexus", name: "Nerves of the cervical plexus" },
      { value: "brachial_plexus", label: "Brachial plexus", name: "Nerves of the brachial plexus" },
      { value: "thoracic", label: "Thoracic nerves", name: "Thoracic nerves" },
      { value: "lumbar_plexus", label: "Lumbar plexus", name: "Nerves of the lumbar plexus" },
      { value: "sacral_plexus", label: "Sacral plexus", name: "Nerves of the sacral plexus" },
      { value: "spinal_nerves", label: "Spinal roots and rami", name: "Spinal roots and rami" },
      { value: "autonomic", label: "Autonomic nerves", name: "Autonomic nerves" },
    ],
  },
  // Labels: after the vessels (labelPriority 16–17).
  kinds: [
    // Thin structures: labels on the centreline; `{` / `}` up and down the branching (the line it continues first, then
    // the nerve it branches from, then the plexus or ganglion it emerges from).
    { ...placeholderKind("nerve", "Nerve", { one: "nerve", many: "nerves" }, 18, LABEL), labelAnchor: "centreline", tiers: NERVE_TIERS, treeWalk: { up: ["nerve continuation of", "nerve_branch_of", "emerges_from"] } },
    // Up to the nerve it sits on, down to the nerves that arise in it.
    { ...placeholderKind("ganglion", "Ganglion", { one: "ganglion", many: "ganglia" }, 19, LABEL), tiers: GANGLION_TIERS, treeWalk: { up: ["ganglion_of", "emerges_from"] } },
  ],
});
