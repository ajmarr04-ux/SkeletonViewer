// The cardiovascular system (SPEC-circulatory.md §3): the heart, the arteries and
// the veins. Registered minimally in M21 DY (as the lymphatic system in M20 DS)
// with the heart layer only; the arteries and veins joined with their builds in
// EA (plan decision 1, as changed in DY). The edge types since M22 ED; the
// presets since EJ (spec §11 M22, plan decision 5).
//
// A preset's layers not named are Off. "Heart and great vessels" focuses the
// mediastinum, which holds the heart and the great vessels' trunks; the limb
// presets isolate the arteries' tree group for the limb (the byRegion tree's
// `arteries.<coarse region>`) and focus that region.
import { defineSystem, type PresetDescriptor } from "../types";
import { CARDIOVASCULAR_EDGES } from "./edges";

const limb = (limb: "upper" | "lower", side: "left" | "right") =>
  ({
    id: `arteries-${limb}-limb-${side}`,
    label: `Arteries of the ${limb} limb (${side})`,
    summary: `the arteries of the ${side} ${limb} limb isolated`,
    modes: { arteries: "on" },
    group: `arteries.${limb}_limb_${side}`,
    region: `${limb}_limb_${side}`,
  }) as const satisfies PresetDescriptor;

const PRESETS = [
  { id: "heart", label: "Heart", summary: "the heart only", modes: { heart: "on" } },
  {
    id: "heart-great-vessels",
    label: "Heart and great vessels",
    summary: "the heart, arteries and veins in the mediastinum",
    modes: { heart: "on", arteries: "on", veins: "on" },
    region: "mediastinum",
  },
  limb("upper", "left"),
  limb("upper", "right"),
  limb("lower", "left"),
  limb("lower", "right"),
] as const satisfies readonly PresetDescriptor[];

export const cardiovascularSystem = defineSystem({ id: "cardiovascular", label: "Cardiovascular", edgeTypes: CARDIOVASCULAR_EDGES, presets: PRESETS });
