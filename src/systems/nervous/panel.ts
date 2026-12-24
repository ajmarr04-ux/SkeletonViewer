// The nervous system's panels (SPEC-nervous.md §5.5; M25 FA; placeholders from
// M24 ET until then).
//
// - A nerve: Summary, Branch of, Emerges from, Continuation of, Continues as,
//   Branches, Gives rise to (a plexus or a root: the nerves that emerge from
//   it), Ganglia, Innervates (grouped by layer; a body region it names is an
//   area of skin or lining), Fibre types, Functions (a brief entry drops it
//   unless it lists some), Shown in body regions, Clinical note.
// - A ganglion: Summary, Ganglion of, Gives rise to, Functions, Shown in body
//   regions, Clinical note.
//
// A link the structure's own file writes says "Not written yet" until it is,
// then is left out while empty; the reverse links are left out while empty. A
// nerve that emerges from a part of the brain, cord or eye that M26 maps
// (content/nerves/awaiting.json) has no link yet: its summary says where.
//
// The two model notes: a nerve the source lacks says so, and so does one drawn
// by this project (QUESTIONS 201, 204).
import type { PanelChrome, PanelSection } from "../types";

const SUMMARY = { title: "Summary", testId: "summary", render: "text", field: "summary", format: "html" } as const satisfies PanelSection;
const CLINICAL = { title: "Clinical note", testId: "clinical", render: "text", field: "clinicalNote", format: "prose", empty: "None." } as const satisfies PanelSection;
const FUNCTIONS = { title: "Functions", testId: "functions", render: "list", field: "functions", fullOnly: true } as const satisfies PanelSection;
/**
 * The body regions whose view shows it (`located_in`, with the ID index); choosing one focuses it. The title says that and
 * no more: the regions are fitted boxes, so a nerve can count as in one it only passes beside.
 */
const REGIONS = { title: "Shown in body regions", testId: "regions", render: "links", edges: "located_in", omitEmpty: true } as const satisfies PanelSection;

/** A link the structure's own file writes, in the file's order (the main parent first). */
const written = (title: string, testId: string, edges: string) => ({ title, testId, render: "links", edges, needsContent: true, omitEmpty: true }) as const satisfies PanelSection;
/** A link other files write (the reverse of theirs). */
const reverse = (title: string, testId: string, edges: string) => ({ title, testId, render: "links", edges, order: "name", omitEmpty: true }) as const satisfies PanelSection;

export const NERVE_SECTIONS = [
  SUMMARY,
  written("Branch of", "branch-of", "nerve_branch_of"),
  written("Emerges from", "emerges-from", "emerges_from"),
  reverse("Continuation of", "continuation-of", "nerve continuation of"),
  written("Continues as", "continues-as", "nerve_continues_as"),
  reverse("Branches", "branches", "gives off nerve branch"),
  reverse("Gives rise to", "gives-rise-to", "gives rise to nerve"),
  reverse("Ganglia", "ganglia", "has ganglion"),
  { title: "Innervates", testId: "innervates", render: "links", edges: "innervates", order: "name", needsContent: true, omitEmpty: true, groupBy: "layer", regionsTitle: "Skin and lining" },
  { title: "Fibre types", testId: "fibre-types", render: "list", field: "fibreTypes", labels: { motor: "Motor", sensory: "Sensory", autonomic: "Autonomic" } },
  FUNCTIONS,
  REGIONS,
  CLINICAL,
] as const satisfies readonly PanelSection[];

export const GANGLION_SECTIONS = [
  SUMMARY,
  written("Ganglion of", "ganglion-of", "ganglion_of"),
  reverse("Gives rise to", "gives-rise-to", "gives rise to nerve"),
  FUNCTIONS,
  REGIONS,
  CLINICAL,
] as const satisfies readonly PanelSection[];

/** Until M27 writes the brain, spinal cord, eye and ear: a summary, not written yet. */
export const PLACEHOLDER_SECTIONS = [SUMMARY] as const satisfies readonly PanelSection[];

const NO_MODEL_NOTE = "No 3D model: this structure is absent from the source model.";
const DRAWN_NOTE = "Drawn for this app: the source model lacks this structure, so its course is approximate, plotted from the structures around it.";

export const nervousChrome = (label: string, layerLabel: string): PanelChrome => ({
  typeLine: (ctx) => (ctx.side === "midline" ? label : `${label}, ${ctx.side}`),
  badges: () => [layerLabel, label],
  draft: "unreviewed",
  trail: (ctx) => ({ trail: [layerLabel, ctx.name] }),
  noModelNote: NO_MODEL_NOTE,
  drawnNote: DRAWN_NOTE,
  common: "when-written",
  unwritten: "all-sections",
});
