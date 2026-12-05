// The fixture system (M11 plan decision 8): one layer, its own edge types (M12
// plan decision 14), and one preset that isolates a tree group (M17 CU: the
// organ systems' presets work the same way). Never shipped.
import { defineSystem } from "../../../../src/systems/types";
import { DEMO_EDGES } from "./edges";

export const demo = defineSystem({
  id: "demo",
  label: "Demo",
  edgeTypes: DEMO_EDGES,
  presets: [{ id: "gears", label: "Gears", summary: "widgets on, gears isolated", modes: { bones: "on", widgets: "on" }, group: "widgets.gear" }],
});
