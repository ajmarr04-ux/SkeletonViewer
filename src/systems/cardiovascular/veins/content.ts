// The veins layer's authoring half: per kind the front matter schema, summary
// lengths (full for the major veins, brief for the rest), edges and checks, and
// the layer's loop check (`../schema.ts`, SPEC-circulatory.md §6.2, M22 ED).
// The content was written in EF–EI. The right side is mirrored from the left,
// except the twins whose anatomy differs (`handWrittenTwins`: the short right
// brachiocephalic and renal veins, the right common iliac vein, and the right
// lung's upper-lobe and pulmonary veins, which also drain its middle lobe).
import { defineLayerContent } from "../../contentTypes";
import { checkVein, veinEdges, veinLoops, veinSchema, WORDS } from "../schema";

export const veinsContent = defineLayerContent({
  folder: "veins",
  build: "src/systems/cardiovascular/veins/build.json",
  searchChunk: "virtual:skeleton-search-veins",
  idsFile: "content/vessel-ids.json",
  handWrittenTwins: ["brachiocephalic_vein", "common_iliac_vein", "renal_vein", "superior_pulmonary_vein", "inferior_pulmonary_vein", "anterior_vein_of_lung"],
  kinds: {
    vein: { schema: veinSchema, bodyWords: WORDS.vein, edges: veinEdges, validate: checkVein },
  },
  validate: veinLoops,
});
