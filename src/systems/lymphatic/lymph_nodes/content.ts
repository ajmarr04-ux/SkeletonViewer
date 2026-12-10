// The lymphatic layer's authoring half (M20 DT): the ID table, the build, the
// search chunk, and per kind the front matter schema, summary lengths (brief
// entries for the nodes, M20 DQ), edges and checks (`../schema.ts`,
// SPEC-circulatory.md §6). The content is written in DU and DV.
import { defineLayerContent } from "../../contentTypes";
import { checkLymphNode, checkLymphoidOrgan, lymphNodeEdges, lymphNodeSchema, lymphoidOrganEdges, lymphoidOrganSchema, WORDS } from "../schema";

export const lymphNodesContent = defineLayerContent({
  folder: "lymph",
  build: "src/systems/lymphatic/lymph_nodes/build.json",
  searchChunk: "virtual:skeleton-search-lymph_nodes",
  idsFile: "content/lymph-ids.json",
  contentPending: "M20 DU",
  kinds: {
    lymphoid_organ: { schema: lymphoidOrganSchema, bodyWords: WORDS.lymphoid_organ, edges: lymphoidOrganEdges, validate: checkLymphoidOrgan },
    lymph_node: { schema: lymphNodeSchema, bodyWords: WORDS.lymph_node, edges: lymphNodeEdges, validate: checkLymphNode },
  },
});
