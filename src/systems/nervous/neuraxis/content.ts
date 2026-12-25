// The brain, spinal cord, eye and ear: the authoring half (M26 FG): a placeholder
// schema and no content files until M27.
import { defineLayerContent } from "../../contentTypes";
import { PLACEHOLDER_WORDS, placeholderSchema } from "../schema";

const kind = (id: string) => ({ schema: placeholderSchema([id]), bodyWords: PLACEHOLDER_WORDS });

export const neuraxisContent = defineLayerContent({
  folder: "neuraxis",
  build: "src/systems/nervous/neuraxis/build.json",
  searchChunk: "virtual:skeleton-search-neuraxis",
  idsFile: "content/neuraxis-ids.json",
  depthFile: "content/neuraxis/depth.json",
  colours: "content/neuraxis/colours.json",
  peel: "assets/build/neuraxis-peel.json",
  contentPending: "M27",
  kinds: {
    brain_division: kind("brain_division"),
    brain_part: kind("brain_part"),
    spinal_cord_part: kind("spinal_cord_part"),
    meninx: kind("meninx"),
    eye_part: kind("eye_part"),
    ear_part: kind("ear_part"),
  },
});
