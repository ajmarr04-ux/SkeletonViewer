// The organs layer (SPEC-organs.md §3): organs, their parts, ducts and glands
// of collection 8. Registered minimally in M16 (plan decision 1); the real
// kinds since M17 CX: tier rules (spec §6.2), panels (§7.2), the tree by organ
// system, search.
import { defineLayer } from "../../types";
import { DUCT_SECTIONS, GLAND_SECTIONS, ORGAN_SECTIONS, PART_SECTIONS, organChrome } from "../panel";
import { ORGAN_SEARCH } from "../search";
import { ORGAN_PART_TYPE_LIST, ORGAN_SYSTEM_LIST } from "../systems";
import { DUCT_TIERS, GLAND_TIERS, ORGAN_PART_TIERS, ORGAN_TIERS } from "../tiers";

const LABEL = "Organs";

export const organs = defineLayer({
  id: "organs",
  system: "organs",
  code: "o",
  label: LABEL,
  ghostOrder: 4,
  // Spec §7.3 (M16 plan decision 4).
  // No duct shade (M17 CX, plan decision 11): ducts are drawn in the organ colour. A sRGB grid search (step 4, within
  // ΔE2000 25 of #bea5a5) against the colour-vision rule with the future colours in found 9 passing colours, none
  // nearer than ΔE 23 to the organ colour (an orange #fcb064 or a cream #fcf0d4, not a shade of it), and each sits at
  // ΔE 8.0–8.8 from the bones or the proposed nerves: it would become those colours' nearest neighbour and use up the
  // room M14 BW kept for the future systems (tests/futureColours.test.ts).
  // Natural colours (M20 DN–DO): per structure, from content/organs/colours.json; Uniform is the #bea5a5 above.
  colour: { material: "#bea5a5", debug: "#bea5a5", dim: 0.4, mode: "per-structure", settingLabel: "Organ colours" },
  models: {
    file: "organs",
    eager: false,
    chunking: "single",
    debugManifest: () => import("../../../../assets/build/manifest-organs.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-organs",
  defaultSetting: "off",
  // Organ system → structure → parts (spec §7.2, plan decision 4): the ID table's `group`, so the pharynx is under
  // Respiratory and Digestive. Every row has a group, so there's no `other` node.
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "All organs", order: 3 },
    field: "group",
    values: ORGAN_SYSTEM_LIST,
    // The group synonyms' sets (content/synonyms.json): the small and large intestine, the pituitary gland.
    sets: true,
  },
  // Labels: after the bones and the membranes that wrap them (lower labelPriority comes first); which labels win
  // over the muscles is M17 DB's (plan decision 10).
  kinds: [
    {
      id: "organ",
      label: "Organ",
      noun: { one: "organ", many: "organs" },
      labelPriority: 8,
      searchFields: ORGAN_SEARCH,
      // The colon has the most parts (6 portions with the appendix, 3 taeniae; checked in tests/organTiers.test.ts).
      parentOf: { childKind: "organ_part", selection: "nested", maxParts: 9, via: { type: "part_of_organ" } },
      tiers: ORGAN_TIERS,
      panel: ORGAN_SECTIONS,
      chrome: organChrome("Organ", LABEL),
    },
    {
      id: "organ_part",
      label: "Organ part",
      noun: { one: "organ part", many: "organ parts" },
      labelPriority: 9,
      searchFields: ORGAN_SEARCH,
      tiers: ORGAN_PART_TIERS,
      panel: PART_SECTIONS,
      chrome: organChrome("Organ part", LABEL, ORGAN_PART_TYPE_LIST),
    },
    {
      id: "gland",
      label: "Gland",
      noun: { one: "gland", many: "glands" },
      labelPriority: 10,
      searchFields: ORGAN_SEARCH,
      tiers: GLAND_TIERS,
      panel: GLAND_SECTIONS,
      chrome: organChrome("Gland", LABEL),
    },
    {
      id: "duct",
      // Spec §3: the bronchi and the trachea are airways.
      label: "Duct or airway",
      noun: { one: "duct", many: "ducts" },
      labelPriority: 11,
      searchFields: ORGAN_SEARCH,
      tiers: DUCT_TIERS,
      // Thin structures (SPEC-circulatory §8, M22 EK; the curve-built ducts): labels on the centreline; `{` / `}` up
      // the airway or duct tree (what it branches from, then what it drains into) and back down.
      labelAnchor: "centreline",
      treeWalk: { up: ["branches_from", "drains_into"] },
      panel: DUCT_SECTIONS,
      chrome: organChrome("Duct or airway", LABEL),
    },
  ],
});
