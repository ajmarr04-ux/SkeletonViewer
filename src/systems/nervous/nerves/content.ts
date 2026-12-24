// The nerves layer's authoring half: per kind the front matter schema, summary
// lengths (full for the major nerves, brief for the rest), edges and checks,
// and the layer's loop check (`../schema.ts`, SPEC-nervous.md §5.1 and §5.4,
// M25 EW). The content was written in EX (the ganglia) to EZ.
import { defineLayerContent } from "../../contentTypes";
import { awaitingNote, checkGanglion, checkNerve, ganglionEdges, ganglionSchema, nerveEdges, nerveLoops, nerveSchema, WORDS } from "../schema";
import { supplyAgrees } from "../supplyRule";

export const nervesContent = defineLayerContent({
  folder: "nerves",
  build: "src/systems/nervous/nerves/build.json",
  searchChunk: "virtual:skeleton-search-nerves",
  idsFile: "content/nerve-ids.json",
  // The left and right run differently (round the aortic arch or the subclavian artery; the front or back of the
  // oesophagus), so each side is written by hand.
  handWrittenTwins: ["vagus_nerve", "recurrent_laryngeal_nerve"],
  kinds: {
    nerve: { schema: nerveSchema, bodyWords: WORDS.nerve, edges: nerveEdges, validate: checkNerve },
    ganglion: { schema: ganglionSchema, bodyWords: WORDS.ganglion, edges: ganglionEdges, validate: checkGanglion },
  },
  // Loops in the links; the muscles' nerve-supply texts against the links (D9, M25 FB).
  validate: (ctx) => [...nerveLoops(ctx), ...supplyAgrees(ctx)],
  warn: awaitingNote,
});
