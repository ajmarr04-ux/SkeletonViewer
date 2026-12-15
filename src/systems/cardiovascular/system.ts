// The cardiovascular system (SPEC-circulatory.md §3): the heart, the arteries and
// the veins. Registered minimally in M21 DY (as the lymphatic system in M20 DS)
// with the heart layer only; the arteries and veins joined with their builds in
// EA (plan decision 1, as changed in DY). The edge types since M22 ED; the presets are EJ's.
import { defineSystem } from "../types";
import { CARDIOVASCULAR_EDGES } from "./edges";

export const cardiovascularSystem = defineSystem({ id: "cardiovascular", label: "Cardiovascular", edgeTypes: CARDIOVASCULAR_EDGES, presets: [] });
