// The cardiovascular system's placeholder panel and kinds (M21 DY, as the
// lymphatic system's in M20 DS): until M22 writes the descriptors and the
// content, every structure shows its name, its type line and a Summary
// placeholder; search reads the name only (the tier rules since M22 ED).
import type { KindDescriptor, PanelChrome, PanelSection } from "../types";

const PANEL = [{ title: "Summary", testId: "summary", render: "text", field: "summary", format: "html" }] as const satisfies readonly PanelSection[];

const chrome = (label: string, layerLabel: string): PanelChrome => ({
  typeLine: (ctx) => (ctx.side === "midline" ? label : `${label}, ${ctx.side}`),
  badges: () => [layerLabel, label],
  draft: "unreviewed",
  trail: (ctx) => ({ trail: [layerLabel, ctx.name] }),
  common: "when-written",
  unwritten: "first-section",
});

/** A kind with the placeholder panel and name-only search. */
export const placeholderKind = <I extends string>(id: I, label: string, noun: { one: string; many: string }, labelPriority: number, layerLabel: string) =>
  ({ id, label, noun, labelPriority, searchFields: ["name"], panel: PANEL, chrome: chrome(label, layerLabel) }) as const satisfies KindDescriptor;
