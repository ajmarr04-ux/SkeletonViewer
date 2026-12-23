// The nerves layer's authoring half: per kind the front matter schema, summary
// lengths (full for the major nerves, brief for the rest), edges and checks,
// and the layer's loop check (`../schema.ts`, SPEC-nervous.md §5.1 and §5.4,
// M25 EW). The content is written in EX (the ganglia) to EZ.
import { defineLayerContent } from "../../contentTypes";
import { awaitingNote, checkGanglion, checkNerve, ganglionEdges, ganglionSchema, nerveEdges, nerveLoops, nerveSchema, WORDS } from "../schema";

export const nervesContent = defineLayerContent({
  folder: "nerves",
  build: "src/systems/nervous/nerves/build.json",
  searchChunk: "virtual:skeleton-search-nerves",
  idsFile: "content/nerve-ids.json",
  contentPending: "M25",
  kinds: {
    nerve: { schema: nerveSchema, bodyWords: WORDS.nerve, edges: nerveEdges, validate: checkNerve },
    ganglion: { schema: ganglionSchema, bodyWords: WORDS.ganglion, edges: ganglionEdges, validate: checkGanglion },
  },
  validate: nerveLoops,
  warn: awaitingNote,
});
