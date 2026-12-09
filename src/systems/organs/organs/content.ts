// The organs layer's authoring half (M17 CW): the ID table, the build, the
// search chunk, and per kind the front matter schema, summary length, edges
// and checks (`../schema.ts`, SPEC-organs.md §7.1).
import { defineLayerContent } from "../../contentTypes";
import { checkDuct, checkGland, checkOrgan, checkOrganPart, ductEdges, ductSchema, glandSchema, organEdges, organPartEdges, organPartSchema, organSchema, WORDS } from "../schema";

export const organsContent = defineLayerContent({
  folder: "organs",
  build: "src/systems/organs/organs/build.json",
  searchChunk: "virtual:skeleton-search-organs",
  idsFile: "content/organ-ids.json",
  contentPending: "M17",
  // Natural colours (M20 DN–DO): one swatch per tissue, the readability nudges recorded in the table and the M20 plan.
  colours: "content/organs/colours.json",
  // Twins whose anatomy differs, written by hand on both sides (M17 CY): the right lung has three lobes; the left
  // superior lobe holds the lingula; the right main bronchus is shorter and steeper; the right inferior lobar bronchus
  // comes off the intermediate bronchus; on the left the anterior and medial basal bronchi share the anteromedial trunk.
  handWrittenTwins: ["lung", "superior_lobe_lung", "main_bronchus", "inferior_lobar_bronchus", "anterior_basal_segmental_bronchus", "medial_basal_segmental_bronchus"],
  kinds: {
    organ: { schema: organSchema, bodyWords: WORDS.organ, edges: organEdges, validate: checkOrgan },
    organ_part: { schema: organPartSchema, bodyWords: WORDS.organ_part, edges: organPartEdges, validate: checkOrganPart },
    gland: { schema: glandSchema, bodyWords: WORDS.gland, validate: checkGland },
    duct: { schema: ductSchema, bodyWords: WORDS.duct, edges: ductEdges, validate: checkDuct },
  },
});
