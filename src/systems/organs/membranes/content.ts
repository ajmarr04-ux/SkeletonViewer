// The membranes layer's authoring half (M17 CW): schema, summary length, the
// `covers` edges and their check (`../schema.ts`, SPEC-organs.md §7.1).
import { defineLayerContent } from "../../contentTypes";
import { checkMembrane, membraneEdges, membraneSchema, WORDS } from "../schema";

export const membranesContent = defineLayerContent({
  folder: "membranes",
  build: "src/systems/organs/membranes/build.json",
  searchChunk: "virtual:skeleton-search-membranes",
  idsFile: "content/organ-ids.json",
  contentPending: "M17",
  // Natural colours (M20 DP): the serous membranes keep the layer blue, the omenta are fatty yellow.
  colours: "content/membranes/colours.json",
  kinds: { membrane: { schema: membraneSchema, bodyWords: WORDS.membrane, edges: membraneEdges, validate: checkMembrane } },
});
