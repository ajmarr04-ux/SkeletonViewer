// The veins layer's authoring half (M21 EA): a placeholder schema until M22; no
// content files until M22.
import { defineLayerContent } from "../../contentTypes";
import { PLACEHOLDER_WORDS, placeholderSchema } from "../schema";

export const veinsContent = defineLayerContent({
  folder: "veins",
  build: "src/systems/cardiovascular/veins/build.json",
  searchChunk: "virtual:skeleton-search-veins",
  idsFile: "content/vessel-ids.json",
  contentPending: "M22",
  kinds: {
    vein: { schema: placeholderSchema(["vein"]), bodyWords: PLACEHOLDER_WORDS },
  },
});
