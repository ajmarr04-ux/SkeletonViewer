// The arteries layer's authoring half (M21 EA): a placeholder schema until M22; no
// content files until M22.
import { defineLayerContent } from "../../contentTypes";
import { PLACEHOLDER_WORDS, placeholderSchema } from "../schema";

export const arteriesContent = defineLayerContent({
  folder: "arteries",
  build: "src/systems/cardiovascular/arteries/build.json",
  searchChunk: "virtual:skeleton-search-arteries",
  idsFile: "content/vessel-ids.json",
  contentPending: "M22",
  kinds: {
    artery: { schema: placeholderSchema(["artery"]), bodyWords: PLACEHOLDER_WORDS },
  },
});
