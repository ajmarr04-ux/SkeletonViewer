// The brain, spinal cord, eye and ear (SPEC-nervous.md §3): the meshes of
// collection 7 that aren't nerves, as one layer (M26 plan decision: no separate
// sense organs), chunked by body region: most of it lands in the head and back.
// Registered with its build in M26 FG, with placeholder panels (as the nerves in
// M24 ET). The depth control and the natural colours are FH's, the parts of each
// division FI's, the tier rules, panels, content and presets M27's.
import { defineLayer, type KindDescriptor } from "../../types";
import { nervousChrome, PLACEHOLDER_SECTIONS } from "../panel";

const LABEL = "Brain, spinal cord and senses";

/** A kind with the placeholder panel and name-only search. */
const kind = <I extends string>(id: I, label: string, noun: { one: string; many: string }, labelPriority: number) =>
  ({ id, label, noun, labelPriority, searchFields: ["name"], panel: PLACEHOLDER_SECTIONS, chrome: nervousChrome(label, LABEL) }) as const satisfies KindDescriptor;

export const neuraxis = defineLayer({
  id: "neuraxis",
  system: "nervous",
  code: "e",
  label: LABEL,
  ghostOrder: 11,
  // Natural colours (M26 FH, D2): per structure, from content/neuraxis/colours.json; Uniform is this tan, which passes every rule.
  colour: { material: "#cca890", debug: "#cca890", ghostMax: 0.25, mode: "per-structure", settingLabel: "Brain and sense organ colours" },
  models: {
    file: "neuraxis",
    eager: false,
    chunking: "region",
    debugManifest: () => import("../../../../assets/build/manifest-neuraxis.json"),
  },
  contentChunk: "virtual:skeleton-soft-content-neuraxis",
  defaultSetting: "off",
  // The parts lie inside each other: a selected one is seen through its ghosted siblings (D4).
  siblings: "ghost",
  // SPEC-nervous §7.1, as M26 FH proposes it to the user (D4): content/neuraxis/depth.json holds each structure's depth, 1 to 4.
  depth: {
    stops: ["All", "Hide meninges", "Hide meninges + outer surfaces", "Hide meninges, surfaces + white matter"],
    hides: ["Meninges hidden", "Meninges and outer surfaces hidden", "Meninges, outer surfaces and white matter hidden"],
  },
  // The ID table's `group`; every row has one, so there's no `other` node. A division's parts sit under it.
  tree: {
    builder: "byField",
    root: { label: LABEL, name: "Brain, spinal cord and sense organs", order: 10 },
    field: "group",
    values: [
      { value: "cortex", label: "Cerebral cortex", name: "Cerebral cortex" },
      { value: "deep", label: "Deep brain", name: "Deep structures of the brain" },
      { value: "brainstem", label: "Brainstem", name: "Brainstem" },
      { value: "cerebellum", label: "Cerebellum", name: "Cerebellum and its peduncles" },
      { value: "spinal_cord", label: "Spinal cord", name: "Spinal cord and its parts" },
      { value: "meninges", label: "Meninges", name: "Meninges" },
      { value: "eye", label: "Eye", name: "Structures of the eye" },
      { value: "ear", label: "Ear", name: "Structures of the ear" },
    ],
  },
  // Labels: after the nerves (labelPriority 18–19).
  kinds: [
    kind("brain_division", "Division", { one: "division", many: "divisions" }, 20),
    kind("brain_part", "Part of the brain", { one: "part of the brain", many: "parts of the brain" }, 21),
    kind("spinal_cord_part", "Part of the spinal cord", { one: "part of the spinal cord", many: "parts of the spinal cord" }, 22),
    kind("meninx", "Meninx", { one: "meninx", many: "meninges" }, 23),
    kind("eye_part", "Part of the eye", { one: "part of the eye", many: "parts of the eye" }, 24),
    kind("ear_part", "Part of the ear", { one: "part of the ear", many: "parts of the ear" }, 25),
  ],
});
