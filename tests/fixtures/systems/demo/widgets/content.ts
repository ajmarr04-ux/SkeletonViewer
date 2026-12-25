// The fixture layer's authoring half: an ID table, a schema per kind and the
// edges each widget's front matter declares (M12 plan decision 14). The files
// are `content/<id>.md` next to this one (never under the repository's content/,
// which the fixture doesn't touch); the fixture build compiles them into the
// layer's content chunk (../../vite.ts).
import { z } from "zod";
import type { Edge } from "../../../../../src/graph/types";
import { entryField } from "../../../../../src/content/schema";
import { defineLayerContent } from "../../../../../src/systems/contentTypes";

/** The widgets' content folder, relative to the repository root. */
export const WIDGETS_DIR = "tests/fixtures/systems/demo/widgets/content";

const widgetId = z.string().regex(/^widget_[a-z]+_\d+$/);
const base = (kind: string) =>
  z.strictObject({
    id: widgetId,
    kind: z.literal(kind),
    name: z.string(),
    latin: z.null(),
    commonName: z.string().nullable(),
    /** The assembly it belongs to (the tree's level under its kind), or null. */
    assembly: z.string().nullable(),
    meshesWith: z.array(widgetId),
    drives: z.array(widgetId),
    reviewed: z.boolean(),
  });
/**
 * The levers allow brief entries (M20 DQ): each file declares `entry`, and may list `uses` (a full-only panel
 * section). M20 DT: a lever may sit in body regions (`sitsIn`, region keys: a `toRegion` edge type).
 */
const schema = (kind: string) =>
  kind === "lever" ? base(kind).extend({ entry: entryField, uses: z.array(z.string()).optional(), sitsIn: z.array(z.string()).optional() }) : base(kind);
export type WidgetFm = z.infer<ReturnType<typeof base>>;

/** `meshesWith` → `meshes_with` (symmetric), `drives` → `drives`, a lever's `sitsIn` → `sits_in` (region keys), as written. */
export const widgetEdges = (fm: WidgetFm & { sitsIn?: readonly string[] }): Edge[] => [
  ...fm.meshesWith.map((to) => ({ from: fm.id, type: "meshes_with", to })),
  ...fm.drives.map((to) => ({ from: fm.id, type: "drives", to })),
  ...(fm.sitsIn ?? []).map((to) => ({ from: fm.id, type: "sits_in", to })),
];

const kind = (k: string) => ({ schema: schema(k), bodyWords: { min: 1, max: 40 }, edges: widgetEdges });
/** Brief entries, generic (M20 DQ): the levers' summaries are 1–40 words when full, 1–12 when brief. */
export const LEVER_WORDS = { full: { min: 1, max: 40 }, brief: { min: 1, max: 12 } } as const;

export const widgetsContent = defineLayerContent({
  folder: "widgets",
  build: "tests/fixtures/systems/demo/widgets/build.json",
  searchChunk: "virtual:skeleton-search-widgets",
  idsFile: "tests/fixtures/systems/demo/widgets/ids.json",
  // The second layer with a depth control (M26 FF).
  depthFile: "tests/fixtures/systems/demo/widgets/depth.json",
  // Per-structure colours (M20 DN): the generic option on a second system.
  // "Peel to see" (M26 FH): made-up measurements.
  peel: "tests/fixtures/systems/demo/widgets/peel.json",
  colours: "tests/fixtures/systems/demo/widgets/colours.json",
  kinds: { gear: kind("gear"), spring: kind("spring"), lever: { ...kind("lever"), bodyWords: LEVER_WORDS } },
});
