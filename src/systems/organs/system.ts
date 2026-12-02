// The organs system (SPEC-organs.md §3): organs and membranes. Registered
// minimally in M16 (plan decision 1): no edge types and no presets until M17.
import { defineSystem } from "../types";
import { ORGANS_EDGES } from "./edges";

export const organsSystem = defineSystem({ id: "organs", label: "Organs", edgeTypes: ORGANS_EDGES, presets: [] });
