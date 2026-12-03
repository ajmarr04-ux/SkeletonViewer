// The organs layer's authoring half (M16 plan decision 1): the ID table, the
// build, the search chunk and a minimal schema per kind. M17 adds the edges.
import { defineLayerContent } from "../../contentTypes";
import { PLACEHOLDER_WORDS, placeholderSchema } from "../schema";
import { organs } from "./layer";

type OrganKind = (typeof organs.kinds)[number]["id"];
const KINDS = organs.kinds.map((k) => k.id) as [OrganKind, ...OrganKind[]];
const kind = { schema: placeholderSchema(KINDS), bodyWords: PLACEHOLDER_WORDS };

export const organsContent = defineLayerContent({
  folder: "organs",
  build: "src/systems/organs/organs/build.json",
  searchChunk: "virtual:skeleton-search-organs",
  idsFile: "content/organ-ids.json",
  contentPending: "M17",
  kinds: { organ: kind, organ_part: kind, gland: kind, duct: kind },
});
