// The arteries layer's authoring half: per kind the front matter schema,
// summary lengths (full for the major arteries, brief for the rest), edges and
// checks, and the layer's loop check (`../schema.ts`, SPEC-circulatory.md §6.2,
// M22 ED). The content is written in EF–EI (`contentPending` until QUESTIONS 190
// is answered: one held midline ID). The right side is mirrored from the left,
// except the twins whose anatomy differs (`handWrittenTwins`: the right common
// carotid and subclavian arteries come from the brachiocephalic trunk, the right
// renal artery passes behind the vena cava, and the right lung has three lobes).
import { defineLayerContent } from "../../contentTypes";
import { arteryEdges, arteryLoops, arterySchema, checkArtery, WORDS } from "../schema";

export const arteriesContent = defineLayerContent({
  folder: "arteries",
  build: "src/systems/cardiovascular/arteries/build.json",
  searchChunk: "virtual:skeleton-search-arteries",
  idsFile: "content/vessel-ids.json",
  contentPending: "M22",
  handWrittenTwins: ["common_carotid_artery", "subclavian_artery", "renal_artery", "pulmonary_artery", "superior_lobar_artery_of_lung", "inferior_lobar_artery_of_lung"],
  kinds: {
    artery: { schema: arterySchema, bodyWords: WORDS.artery, edges: arteryEdges, validate: checkArtery },
  },
  validate: arteryLoops,
});
