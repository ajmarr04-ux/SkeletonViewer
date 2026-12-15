// The heart layer's authoring half (M21 DY): placeholder schemas until M22; no
// content files until M22.
import { defineLayerContent } from "../../contentTypes";
import { PLACEHOLDER_WORDS, placeholderSchema } from "../schema";

export const heartContent = defineLayerContent({
  folder: "heart",
  build: "src/systems/cardiovascular/heart/build.json",
  searchChunk: "virtual:skeleton-search-heart",
  idsFile: "content/vessel-ids.json",
  contentPending: "M22",
  kinds: {
    heart: { schema: placeholderSchema(["heart"]), bodyWords: PLACEHOLDER_WORDS },
    heart_part: { schema: placeholderSchema(["heart_part"]), bodyWords: PLACEHOLDER_WORDS },
  },
});
