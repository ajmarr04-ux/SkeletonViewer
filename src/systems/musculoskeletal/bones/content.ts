// The bones layer's authoring half: the front matter schema (`./schema.ts`) and
// the `adjacent_tooth` rule. Its validator is `./validate.ts` (M12 plan decision
// 13); its compiler stays `src/content/compile.ts`.
import { BODY_WORDS, frontMatterSchema } from "./schema";
import { adjacentTeeth } from "./teeth";
import type { Edge } from "../../../graph/types";
import { defineLayerContent, type GraphContext } from "../../contentTypes";

/** `adjacent_tooth` (M12 plan decision 2): each tooth's neighbours in its arch, in the panel's order (mesial first). */
export const adjacentToothEdges = (_: readonly Edge[], ctx: GraphContext): Edge[] =>
  ctx.nodes.filter((id) => ctx.kindOf(id) === "tooth").flatMap((id) => adjacentTeeth(id).map((to) => ({ from: id, type: "adjacent_tooth", to })));

export const bonesContent = defineLayerContent({
  folder: "bones",
  build: "src/systems/musculoskeletal/bones/build.json",
  searchChunk: "virtual:skeleton-search-bones",
  kinds: {
    bone: { schema: frontMatterSchema, bodyWords: BODY_WORDS },
    tooth: { schema: frontMatterSchema, bodyWords: BODY_WORDS },
  },
  rules: [adjacentToothEdges],
});
