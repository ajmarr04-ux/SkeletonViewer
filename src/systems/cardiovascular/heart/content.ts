// The heart layer's authoring half: the ID table, the build, the search chunk,
// and per kind the front matter schema, summary lengths, edges and checks
// (`../schema.ts`, SPEC-circulatory.md §6.2, M22 ED). The content is written in
// EE (`contentPending` until then).
import { defineLayerContent } from "../../contentTypes";
import { checkHeart, checkHeartPart, heartEdges, heartPartEdges, heartPartSchema, heartSchema, WORDS } from "../schema";

export const heartContent = defineLayerContent({
  folder: "heart",
  build: "src/systems/cardiovascular/heart/build.json",
  searchChunk: "virtual:skeleton-search-heart",
  idsFile: "content/vessel-ids.json",
  contentPending: "M22",
  kinds: {
    heart: { schema: heartSchema, bodyWords: WORDS.heart, edges: heartEdges, validate: checkHeart },
    heart_part: { schema: heartPartSchema, bodyWords: WORDS.heart_part, edges: heartPartEdges, validate: checkHeartPart },
  },
});
