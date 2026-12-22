// The nerves layer's authoring half (M24 ET): a placeholder schema and no
// content files until M25.
import { defineLayerContent } from "../../contentTypes";
import { PLACEHOLDER_WORDS, placeholderSchema } from "../schema";

export const nervesContent = defineLayerContent({
  folder: "nerves",
  build: "src/systems/nervous/nerves/build.json",
  searchChunk: "virtual:skeleton-search-nerves",
  idsFile: "content/nerve-ids.json",
  contentPending: "M25",
  kinds: {
    nerve: { schema: placeholderSchema(["nerve"]), bodyWords: PLACEHOLDER_WORDS },
    ganglion: { schema: placeholderSchema(["ganglion"]), bodyWords: PLACEHOLDER_WORDS },
  },
});
