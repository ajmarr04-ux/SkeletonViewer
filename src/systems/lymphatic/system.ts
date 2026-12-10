// The lymphatic system (SPEC-circulatory.md §3): one layer, the lymph nodes and
// the lymphoid organs. Registered minimally in M20 DS (as the organs in M16 CQ):
// no edge types and no presets until DT.
import { defineSystem } from "../types";
import { LYMPHATIC_EDGES } from "./edges";

export const lymphaticSystem = defineSystem({ id: "lymphatic", label: "Lymphatic", edgeTypes: LYMPHATIC_EDGES, presets: [] });
