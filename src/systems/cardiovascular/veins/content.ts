// The veins layer's authoring half: per kind the front matter schema, summary
// lengths (full for the major veins, brief for the rest), edges and checks, and
// the layer's loop check (`../schema.ts`, SPEC-circulatory.md §6.2, M22 ED).
// The content is written in EF–EI (`contentPending` until then).
import { defineLayerContent } from "../../contentTypes";
import { checkVein, veinEdges, veinLoops, veinSchema, WORDS } from "../schema";

export const veinsContent = defineLayerContent({
  folder: "veins",
  build: "src/systems/cardiovascular/veins/build.json",
  searchChunk: "virtual:skeleton-search-veins",
  idsFile: "content/vessel-ids.json",
  contentPending: "M22",
  kinds: {
    vein: { schema: veinSchema, bodyWords: WORDS.vein, edges: veinEdges, validate: checkVein },
  },
  validate: veinLoops,
});
