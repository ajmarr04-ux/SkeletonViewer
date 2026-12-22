// The nervous system's placeholder panel and kinds (M24 ET, as the
// cardiovascular system's in M21 DY): until M25 writes the descriptors and the
// content, every structure shows its name, its type line and a Summary
// placeholder; search reads the name only; no tier rules. The two model notes
// are final: a nerve the source lacks says so, and so does one drawn by this
// project (QUESTIONS 201, 204).
import type { KindDescriptor, PanelChrome, PanelSection } from "../types";

const PANEL = [{ title: "Summary", testId: "summary", render: "text", field: "summary", format: "html" }] as const satisfies readonly PanelSection[];

const NO_MODEL_NOTE = "No 3D model: this structure is absent from the source model.";
const DRAWN_NOTE = "Drawn for this app: the source model lacks this structure, so its course is approximate, plotted from the structures around it.";

const chrome = (label: string, layerLabel: string): PanelChrome => ({
  typeLine: (ctx) => (ctx.side === "midline" ? label : `${label}, ${ctx.side}`),
  badges: () => [layerLabel, label],
  draft: "unreviewed",
  trail: (ctx) => ({ trail: [layerLabel, ctx.name] }),
  noModelNote: NO_MODEL_NOTE,
  drawnNote: DRAWN_NOTE,
  common: "when-written",
  unwritten: "first-section",
});

/** A kind with the placeholder panel and name-only search. */
export const placeholderKind = <I extends string>(id: I, label: string, noun: { one: string; many: string }, labelPriority: number, layerLabel: string) =>
  ({ id, label, noun, labelPriority, searchFields: ["name"], panel: PANEL, chrome: chrome(label, layerLabel) }) as const satisfies KindDescriptor;
