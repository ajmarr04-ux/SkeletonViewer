// The lymphatic system's panels (SPEC-circulatory.md §3, §6.2; M20 DT):
// Summary, Lobes (the thymus), Drains lymph from (region targets are links that
// focus the region), Lymph drained by, Lies against (grouped by layer),
// Functions (a brief node entry drops it unless it lists some), Clinical note.
// A node from a bracketed source name has an "Inconstant" badge (its front
// matter's `inconstant`, which the validator holds to the ID table). Every
// section is shown while the file is unwritten.
import type { PanelChrome, PanelContext, PanelSection, PartTypeSpec } from "../types";

const SUMMARY = { title: "Summary", testId: "summary", render: "text", field: "summary", format: "html" } as const satisfies PanelSection;
const CLINICAL = { title: "Clinical note", testId: "clinical", render: "text", field: "clinicalNote", format: "prose", empty: "None." } as const satisfies PanelSection;
/** The measured neighbours on every layer, one heading per layer. */
const LIES_AGAINST = {
  title: "Lies against",
  testId: "lies-against",
  render: "links",
  edges: "lymph_adjacent_to",
  order: "name",
  groupBy: "layer",
  empty: "None measured.",
} as const satisfies PanelSection;
/** Nodes that drain this structure (the reverse of their `drainsFrom`): left out while empty. */
const DRAINED_BY = { title: "Lymph drained by", testId: "lymph-drained-by", render: "links", edges: "lymph drained by", order: "name", omitEmpty: true } as const satisfies PanelSection;

export const LYMPH_NODE_SECTIONS = [
  SUMMARY,
  { title: "Drains lymph from", testId: "drains-lymph-from", render: "links", edges: "drains_lymph_from", order: "name", needsContent: true, empty: "None listed." },
  DRAINED_BY,
  LIES_AGAINST,
  { title: "Functions", testId: "functions", render: "list", field: "functions", fullOnly: true },
  CLINICAL,
] as const satisfies readonly PanelSection[];

export const LYMPHOID_ORGAN_SECTIONS = [
  SUMMARY,
  // From the ID table (the system's `part_of_lymphoid_organ` source), so shown before the content.
  { title: "Lobes", testId: "lobes", render: "links", edges: "has lobe", omitEmpty: true },
  DRAINED_BY,
  LIES_AGAINST,
  { title: "Functions", testId: "functions", render: "list", field: "functions" },
  CLINICAL,
] as const satisfies readonly PanelSection[];

const NO_MODEL_NOTE = "No 3D model: this structure is absent from the source model.";
const INCONSTANT = "Inconstant";

const kindLine = (ctx: PanelContext, label: string, partTypes: readonly PartTypeSpec[]): string => {
  const t = partTypes.find((p) => p.id === ctx.partType);
  return t ? `${label}: ${t.label.toLowerCase()}` : label;
};

/** The lymphatic chrome: the type line and badges (with "Inconstant" for a bracketed node), the breadcrumb `<layer> › organ › lobe`. */
export function lymphChrome(label: string, layerLabel: string, partTypes: readonly PartTypeSpec[] = []): PanelChrome {
  return {
    typeLine: (ctx) => (ctx.side === "midline" ? kindLine(ctx, label, partTypes) : `${kindLine(ctx, label, partTypes)}, ${ctx.side}`),
    badges: (ctx) => [layerLabel, kindLine(ctx, label, partTypes), ...(ctx.record?.inconstant === true ? [INCONSTANT] : [])],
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
