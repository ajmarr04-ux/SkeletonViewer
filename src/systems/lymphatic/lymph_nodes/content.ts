// The lymphatic layer's authoring half (M20 DS): placeholder schemas until DT;
// no content files until DU.
import { defineLayerContent } from "../../contentTypes";
import { PLACEHOLDER_WORDS, placeholderSchema } from "../schema";

export const lymphNodesContent = defineLayerContent({
  folder: "lymph",
  build: "src/systems/lymphatic/lymph_nodes/build.json",
  searchChunk: "virtual:skeleton-search-lymph_nodes",
  idsFile: "content/lymph-ids.json",
  contentPending: "M20 DU",
  kinds: {
    lymphoid_organ: { schema: placeholderSchema(["lymphoid_organ"]), bodyWords: PLACEHOLDER_WORDS },
    lymph_node: { schema: placeholderSchema(["lymph_node"]), bodyWords: PLACEHOLDER_WORDS },
  },
});
