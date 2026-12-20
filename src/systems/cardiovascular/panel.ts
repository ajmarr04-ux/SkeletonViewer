// The cardiovascular system's panels (SPEC-circulatory.md §6.2, §7.1; M22 EJ).
//
// - The heart: Summary, Parts (from the ID table), Supplied by and Drained by
//   (its coronary vessels: what names it or a part in `supplies` / `drains`),
//   Lies against (measured, grouped by layer), Functions, Clinical note.
// - A heart part: Summary, Gives rise to / Receives blood from (the vessels
//   whose `arisesFrom` / `opensInto` name it), Supplied by, Drained by, Lies
//   against, Functions, Clinical note. Its valve is on the type line; the three
//   parts the source lacks have the no-model note.
// - An artery: Summary, Arises from, Branch of, Continuation of, Continues as,
//   Branches, Supplies, Functions (a brief entry drops it unless it lists
//   some), Clinical note. A vein the same with Opens into, Tributary of,
//   Tributaries and Drains.
//
// A link the structure's own file writes says "Not written yet" until it is,
// then is left out while empty; the reverse links (written by other files) are
// left out while empty. Every vessel and heart part is written (M22 EI).
import type { PanelChrome, PanelContext, PanelSection, PartTypeSpec } from "../types";
import { HEART_VALVE_LIST } from "./groups";

const SUMMARY = { title: "Summary", testId: "summary", render: "text", field: "summary", format: "html" } as const satisfies PanelSection;
const CLINICAL = { title: "Clinical note", testId: "clinical", render: "text", field: "clinicalNote", format: "prose", empty: "None." } as const satisfies PanelSection;
/** The heart layer's measured neighbours (`heart_adjacent_to`) on every layer, one heading per layer. */
const LIES_AGAINST = {
  title: "Lies against",
  testId: "lies-against",
  render: "links",
  edges: "heart_adjacent_to",
  order: "name",
  groupBy: "layer",
  empty: "None measured.",
} as const satisfies PanelSection;

/** A link the structure's own file writes. */
const written = (title: string, testId: string, edges: string) =>
  ({ title, testId, render: "links", edges, order: "name", needsContent: true, omitEmpty: true }) as const satisfies PanelSection;
/** A link other files write (the reverse of theirs). */
const reverse = (title: string, testId: string, edges: string) => ({ title, testId, render: "links", edges, order: "name", omitEmpty: true }) as const satisfies PanelSection;

const SUPPLIED_BY = reverse("Supplied by", "supplied-by", "supplied by");
const DRAINED_BY = reverse("Drained by", "drained-by", "drained by");
const CONTINUATION_OF = reverse("Continuation of", "continuation-of", "continuation of");
const CONTINUES_AS = written("Continues as", "continues-as", "continues_as");

export const HEART_SECTIONS = [
  SUMMARY,
  // From the ID table (the system's `part_of_heart` source), so shown before the content.
  { title: "Parts", testId: "parts", render: "links", edges: "has heart part", omitEmpty: true },
  SUPPLIED_BY,
  DRAINED_BY,
  LIES_AGAINST,
  { title: "Functions", testId: "functions", render: "list", field: "functions" },
  CLINICAL,
] as const satisfies readonly PanelSection[];

export const HEART_PART_SECTIONS = [
  SUMMARY,
  reverse("Gives rise to", "gives-rise-to", "gives rise to"),
  reverse("Receives blood from", "receives-blood-from", "receives blood from"),
  SUPPLIED_BY,
  DRAINED_BY,
  LIES_AGAINST,
  { title: "Functions", testId: "functions", render: "list", field: "functions" },
  CLINICAL,
] as const satisfies readonly PanelSection[];

export const ARTERY_SECTIONS = [
  SUMMARY,
  written("Arises from", "arises-from", "arises_from"),
  written("Branch of", "branch-of", "branch_of"),
  CONTINUATION_OF,
  CONTINUES_AS,
  reverse("Branches", "branches", "has branch"),
  written("Supplies", "supplies", "supplies"),
  { title: "Functions", testId: "functions", render: "list", field: "functions", fullOnly: true },
  CLINICAL,
] as const satisfies readonly PanelSection[];

export const VEIN_SECTIONS = [
  SUMMARY,
  written("Opens into", "opens-into", "opens_into"),
  written("Tributary of", "tributary-of", "tributary_of"),
  CONTINUATION_OF,
  CONTINUES_AS,
  reverse("Tributaries", "tributaries", "has tributary"),
  written("Drains", "drains", "drains_blood_from"),
  { title: "Functions", testId: "functions", render: "list", field: "functions", fullOnly: true },
  CLINICAL,
] as const satisfies readonly PanelSection[];

/** The anterior mitral and tricuspid leaflets and one left papillary muscle (spec §3; the heart itself is drawn as its parts and gets none). */
const NO_MODEL_NOTE = "No 3D model: this structure is absent from the source model.";

const VALVE_LABEL: Readonly<Record<string, string>> = Object.fromEntries(HEART_VALVE_LIST.map((v) => [v.value, v.label.toLowerCase()]));

/** "Part of the heart: valve leaflet, mitral valve", "Part of the heart: chamber". */
const kindLine = (ctx: PanelContext, label: string, partTypes: readonly PartTypeSpec[]): string => {
  const t = partTypes.find((p) => p.id === ctx.partType);
  if (!t) return label;
  const valve = typeof ctx.record?.valve === "string" ? VALVE_LABEL[ctx.record.valve] : undefined;
  return `${label}: ${t.label.toLowerCase()}${valve ? `, ${valve}` : ""}`;
};

/**
 * The cardiovascular chrome: the type line and badge (a heart part's type and valve), the breadcrumb `<layer> › name`.
 * A heart part's first crumb is its parent: the heart layer's root is the heart ("Heart › Left ventricle"), so it
 * selects the heart rather than repeating it.
 */
export function cardiovascularChrome(label: string, layerLabel: string, partTypes: readonly PartTypeSpec[] = []): PanelChrome {
  return {
    typeLine: (ctx) => (ctx.side === "midline" ? kindLine(ctx, label, partTypes) : `${kindLine(ctx, label, partTypes)}, ${ctx.side}`),
    badges: (ctx) => [layerLabel, kindLine(ctx, label, partTypes)],
    draft: "unreviewed",
    trail: (ctx) => ({ trail: [layerLabel, ctx.name], parentCrumb: ctx.parent ? 0 : null }),
    noModelNote: NO_MODEL_NOTE,
    partOf: true,
    common: "when-written",
    unwritten: "all-sections",
  };
}
