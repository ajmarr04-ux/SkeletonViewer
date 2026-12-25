// The test registry (M11 plan decision 8): the real systems and layers, in the
// real order, plus the fixture system `demo` and its layer `widgets`. The
// fixture build (`vite build --mode fixture`) resolves src/systems/registered.ts
// to this file; Vitest swaps it in with `vi.mock`. tests/fixture.test.ts checks
// it is exactly the real list plus the demo.
import { bones } from "../../../src/systems/musculoskeletal/bones/layer";
import { cartilage } from "../../../src/systems/musculoskeletal/cartilage/layer";
import { ligaments } from "../../../src/systems/musculoskeletal/ligaments/layer";
import { muscles } from "../../../src/systems/musculoskeletal/muscles/layer";
import { musculoskeletal } from "../../../src/systems/musculoskeletal/system";
import { lymphNodes } from "../../../src/systems/lymphatic/lymph_nodes/layer";
import { lymphaticSystem } from "../../../src/systems/lymphatic/system";
import { arteries } from "../../../src/systems/cardiovascular/arteries/layer";
import { heart } from "../../../src/systems/cardiovascular/heart/layer";
import { veins } from "../../../src/systems/cardiovascular/veins/layer";
import { cardiovascularSystem } from "../../../src/systems/cardiovascular/system";
import { membranes } from "../../../src/systems/organs/membranes/layer";
import { organs } from "../../../src/systems/organs/organs/layer";
import { organsSystem } from "../../../src/systems/organs/system";
import { nerves } from "../../../src/systems/nervous/nerves/layer";
import { neuraxis } from "../../../src/systems/nervous/neuraxis/layer";
import { nervousSystem } from "../../../src/systems/nervous/system";
import { regions } from "../../../src/systems/regions";
import type { LayerDescriptor, RegionsDescriptor, SystemDescriptor } from "../../../src/systems/types";
import { demo } from "./demo/system";
import { widgets } from "./demo/widgets/layer";

export const SYSTEMS = [musculoskeletal, organsSystem, lymphaticSystem, cardiovascularSystem, nervousSystem, demo] as const satisfies readonly SystemDescriptor[];
export const REGISTRY = [bones, cartilage, ligaments, muscles, organs, membranes, lymphNodes, heart, arteries, veins, nerves, neuraxis, widgets] as const satisfies readonly LayerDescriptor[];

/** The body regions (M13): the `located_in` edge type and the membership file. */
export const REGIONS = regions satisfies RegionsDescriptor;
