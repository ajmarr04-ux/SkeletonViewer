// The lymphatic system (SPEC-circulatory.md §3): one layer, the lymph nodes and
// the lymphoid organs. Registered in M20 DS; its edge types since DT. No
// presets: the spec names none, and the layer's own switch turns it on.
import { defineSystem } from "../types";
import { LYMPHATIC_EDGES } from "./edges";

export const lymphaticSystem = defineSystem({ id: "lymphatic", label: "Lymphatic", edgeTypes: LYMPHATIC_EDGES, presets: [] });
