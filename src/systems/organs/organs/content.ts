// The organs layer's authoring half (M17 CW): the ID table, the build, the
// search chunk, and per kind the front matter schema, summary length, edges
// and checks (`../schema.ts`, SPEC-organs.md §7.1).
import { defineLayerContent } from "../../contentTypes";
import { checkDuct, checkGland, checkOrgan, checkOrganPart, ductEdges, ductSchema, glandSchema, organEdges, organPartEdges, organPartSchema, organSchema, WORDS } from "../schema";

export const organsContent = defineLayerContent({
  folder: "organs",
  build: "src/systems/organs/organs/build.json",
  searchChunk: "virtual:skeleton-search-organs",
  idsFile: "content/organ-ids.json",
  contentPending: "M17",
  kinds: {
    organ: { schema: organSchema, bodyWords: WORDS.organ, edges: organEdges, validate: checkOrgan },
    organ_part: { schema: organPartSchema, bodyWords: WORDS.organ_part, edges: organPartEdges, validate: checkOrganPart },
    gland: { schema: glandSchema, bodyWords: WORDS.gland, validate: checkGland },
    duct: { schema: ductSchema, bodyWords: WORDS.duct, edges: ductEdges, validate: checkDuct },
  },
});
