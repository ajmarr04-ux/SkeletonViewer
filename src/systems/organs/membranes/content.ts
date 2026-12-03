// The membranes layer's authoring half (M16 plan decision 1).
import { defineLayerContent } from "../../contentTypes";
import { PLACEHOLDER_WORDS, placeholderSchema } from "../schema";

export const membranesContent = defineLayerContent({
  folder: "membranes",
  build: "src/systems/organs/membranes/build.json",
  searchChunk: "virtual:skeleton-search-membranes",
  idsFile: "content/organ-ids.json",
  contentPending: "M17",
  kinds: { membrane: { schema: placeholderSchema(["membrane"]), bodyWords: PLACEHOLDER_WORDS } },
});
