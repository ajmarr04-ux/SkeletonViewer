// The nervous system (SPEC-nervous.md §3). Registered minimally in M24 ET with
// the nerves layer only (as the cardiovascular system in M21 DY); its edge types
// since M25 EW, its presets in FA. The brain, spinal cord, eye and ear join as a
// second layer in M26.
import { defineSystem } from "../types";
import { NERVOUS_EDGES } from "./edges";

export const nervousSystem = defineSystem({ id: "nervous", label: "Nervous", edgeTypes: NERVOUS_EDGES, presets: [] });
