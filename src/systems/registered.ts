// The registered systems and layers, in order (SPEC-platform §3.2). Kept apart
// from the lookups in `registry.ts` so a test build can swap this one list
// (`vite build --mode fixture` resolves it to tests/fixtures/systems/registry.ts,
// M11 plan decision 8) and every lookup follows. Main chunk: data only.

import { bones } from "./musculoskeletal/bones/layer";
import { cartilage } from "./musculoskeletal/cartilage/layer";
import { ligaments } from "./musculoskeletal/ligaments/layer";
import { muscles } from "./musculoskeletal/muscles/layer";
import { musculoskeletal } from "./musculoskeletal/system";
import { lymphNodes } from "./lymphatic/lymph_nodes/layer";
import { lymphaticSystem } from "./lymphatic/system";
import { arteries } from "./cardiovascular/arteries/layer";
import { heart } from "./cardiovascular/heart/layer";
import { veins } from "./cardiovascular/veins/layer";
import { cardiovascularSystem } from "./cardiovascular/system";
import { membranes } from "./organs/membranes/layer";
import { organs } from "./organs/organs/layer";
import { organsSystem } from "./organs/system";
import { nerves } from "./nervous/nerves/layer";
import { neuraxis } from "./nervous/neuraxis/layer";
import { nervousSystem } from "./nervous/system";
import { regions } from "./regions";
import type { LayerDescriptor, RegionsDescriptor, SystemDescriptor } from "./types";

/** Systems, in Layers-panel order. */
export const SYSTEMS = [musculoskeletal, organsSystem, lymphaticSystem, cardiovascularSystem, nervousSystem] as const satisfies readonly SystemDescriptor[];

/** Layers, in Layers-panel and URL order. */
export const REGISTRY = [bones, cartilage, ligaments, muscles, organs, membranes, lymphNodes, heart, arteries, veins, nerves, neuraxis] as const satisfies readonly LayerDescriptor[];

/** The body regions (M13): the `located_in` edge type and the membership file. */
export const REGIONS = regions satisfies RegionsDescriptor;
