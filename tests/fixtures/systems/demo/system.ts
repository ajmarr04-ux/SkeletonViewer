// The fixture system (M11 plan decision 8): one layer, its own edge types (M12
// plan decision 14), one preset that isolates a tree group (M17 CU: the
// organ systems' presets work the same way) and one that focuses a region and
// sets a section (M18 DG: as "Thorax in section"). Never shipped.
import { defineSystem } from "../../../../src/systems/types";
import { DEMO_EDGES } from "./edges";

export const demo = defineSystem({
  id: "demo",
  label: "Demo",
  edgeTypes: DEMO_EDGES,
  presets: [
    { id: "gears", label: "Gears", summary: "widgets on, gears isolated", modes: { bones: "on", widgets: "on" }, group: "widgets.gear" },
    { id: "springs-section", label: "Springs in section", summary: "widgets on, bones ghosted, the thorax cut transversely", modes: { bones: "ghost", widgets: "on" }, region: "thorax", section: { mode: "t", at: 0.4, flip: true } },
  ],
});
