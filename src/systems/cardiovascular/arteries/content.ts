// The arteries layer's authoring half: per kind the front matter schema,
// summary lengths (full for the major arteries, brief for the rest), edges and
// checks, and the layer's loop check (`../schema.ts`, SPEC-circulatory.md §6.2,
// M22 ED). The content is written in EF–EI (`contentPending` until then).
import { defineLayerContent } from "../../contentTypes";
import { arteryEdges, arteryLoops, arterySchema, checkArtery, WORDS } from "../schema";

export const arteriesContent = defineLayerContent({
  folder: "arteries",
  build: "src/systems/cardiovascular/arteries/build.json",
  searchChunk: "virtual:skeleton-search-arteries",
  idsFile: "content/vessel-ids.json",
  contentPending: "M22",
  kinds: {
    artery: { schema: arterySchema, bodyWords: WORDS.artery, edges: arteryEdges, validate: checkArtery },
  },
  validate: arteryLoops,
});
