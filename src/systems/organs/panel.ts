// The organs system's panels (SPEC-organs.md §7.2; M17 CX): Summary, Parts or
// Part of, Organ system, Continuous with, Branches from / Gives off, Drains
// into / Receives, Covers / Covered by, Lies against (grouped by layer),
// Hormones, Functions, Clinical note, each kind with the sections its front
// matter can fill. Every section is shown while the file is unwritten: the
// parts (from the ID table) and the measured neighbours are real before the
// content is; a written relationship says "Not written yet" until its file is
// (`needsContent`), then is left out while empty. Blood supply and Venous
// drainage (M23 EM) are the vessels' links to them, on every kind but the
// membrane (plan decision 1); Nerve supply before them, the nerves' links, on
// the same kinds (M25 FB, QUESTIONS 215).
import type { PanelChrome, PanelContext, PanelSection, PartTypeSpec } from "../types";
import { BLOOD_SUPPLY, VENOUS_DRAINAGE } from "../cardiovascular/supply";
import { NERVE_SUPPLY } from "../nervous/supply";
import { ORGAN_SYSTEM_LABELS } from "./systems";

const SUMMARY = { title: "Summary", testId: "summary", render: "text", field: "summary", format: "html" } as const satisfies PanelSection;
const ORGAN_SYSTEM = { title: "Organ system", testId: "organ-system", render: "list", field: "organSystem", inline: true, labels: ORGAN_SYSTEM_LABELS } as const satisfies PanelSection;
const FUNCTIONS = { title: "Functions", testId: "functions", render: "list", field: "functions" } as const satisfies PanelSection;
const CLINICAL = { title: "Clinical note", testId: "clinical", render: "text", field: "clinicalNote", format: "prose", empty: "None." } as const satisfies PanelSection;
/** The measured neighbours (spec §6.3) on every layer, one heading per layer. */
const LIES_AGAINST = {
  title: "Lies against",
  testId: "lies-against",
  render: "links",
  edges: "adjacent_to",
  order: "name",
  groupBy: "layer",
  empty: "None measured.",
} as const satisfies PanelSection;

/** A relationship the structure's own file writes: "Not written yet" until it is, then left out while empty. */
const written = (title: string, testId: string, edges: string) =>
  ({ title, testId, render: "links", edges, order: "name", needsContent: true, omitEmpty: true }) as const satisfies PanelSection;
/** A relationship other files write (the reverse of theirs): left out while empty. */
const reverse = (title: string, testId: string, edges: string) => ({ title, testId, render: "links", edges, order: "name", omitEmpty: true }) as const satisfies PanelSection;

const CONTINUOUS = written("Continuous with", "continuous-with", "continuous_with");
const DRAINS_INTO = written("Drains into", "drains-into", "drains_into");
const RECEIVES = reverse("Receives", "receives", "receives");
const GIVES_OFF = reverse("Gives off", "gives-off", "gives off");
const COVERED_BY = reverse("Covered by", "covered-by", "covered by");

export const ORGAN_SECTIONS = [
  SUMMARY,
  // From the ID table (the organs system's `part_of_organ` source), so shown before the content.
  { title: "Parts", testId: "parts", render: "links", edges: "has organ part", omitEmpty: true },
  ORGAN_SYSTEM,
  CONTINUOUS,
  GIVES_OFF,
  DRAINS_INTO,
  RECEIVES,
  COVERED_BY,
  LIES_AGAINST,
  NERVE_SUPPLY,
  BLOOD_SUPPLY,
  VENOUS_DRAINAGE,
  FUNCTIONS,
  CLINICAL,
] as const satisfies readonly PanelSection[];

/** A part's organ is the chrome's "Part of" line; its organ system is its organ's. */
export const PART_SECTIONS = [SUMMARY, CONTINUOUS, GIVES_OFF, RECEIVES, COVERED_BY, LIES_AGAINST, NERVE_SUPPLY, BLOOD_SUPPLY, VENOUS_DRAINAGE, FUNCTIONS, CLINICAL] as const satisfies readonly PanelSection[];

export const DUCT_SECTIONS = [
  SUMMARY,
  ORGAN_SYSTEM,
  written("Branches from", "branches-from", "branches_from"),
  GIVES_OFF,
  DRAINS_INTO,
  RECEIVES,
  CONTINUOUS,
  LIES_AGAINST,
  NERVE_SUPPLY,
  BLOOD_SUPPLY,
  VENOUS_DRAINAGE,
  FUNCTIONS,
  CLINICAL,
] as const satisfies readonly PanelSection[];

export const GLAND_SECTIONS = [
  SUMMARY,
  ORGAN_SYSTEM,
  { title: "Hormones", testId: "hormones", render: "list", field: "hormones" },
  LIES_AGAINST,
  NERVE_SUPPLY,
  BLOOD_SUPPLY,
  VENOUS_DRAINAGE,
  FUNCTIONS,
  CLINICAL,
] as const satisfies readonly PanelSection[];

export const MEMBRANE_SECTIONS = [
  SUMMARY,
  { title: "Covers", testId: "covers", render: "links", edges: "covers", order: "name", needsContent: true, empty: "None listed." },
  LIES_AGAINST,
  FUNCTIONS,
  CLINICAL,
] as const satisfies readonly PanelSection[];

/** Four structures have no mesh: the ileum, caecum, rectum and anal canal (spec §3; a parent drawn as its parts has none of its own but gets no note). */
const NO_MODEL_NOTE = "No 3D model: this structure is absent from the source model.";

/** "Organ part: lobe". */
const kindLine = (ctx: PanelContext, label: string, partTypes: readonly PartTypeSpec[]): string => {
  const t = partTypes.find((p) => p.id === ctx.partType);
  return t ? `${label}: ${t.label.toLowerCase()}` : label;
};

/** The organs' chrome: the type line and badge with a part's type, the breadcrumb `<layer> › organ › part`. */
export function organChrome(label: string, layerLabel: string, partTypes: readonly PartTypeSpec[] = []): PanelChrome {
  return {
    typeLine: (ctx) => (ctx.side === "midline" ? kindLine(ctx, label, partTypes) : `${kindLine(ctx, label, partTypes)}, ${ctx.side}`),
    badges: (ctx) => [layerLabel, kindLine(ctx, label, partTypes)],
    draft: "unreviewed",
    trail(ctx) {
      if (!ctx.parent) return { trail: [layerLabel, ctx.name], parentCrumb: null };
      return { trail: [layerLabel, ctx.nameOf(ctx.parent), ctx.name], parentCrumb: 1 };
    },
    noModelNote: NO_MODEL_NOTE,
    partOf: true,
    common: "when-written",
    unwritten: "all-sections",
  };
}
