// The cardiovascular system (SPEC-circulatory.md §3): the heart, the arteries and
// the veins. Registered minimally in M21 DY (as the lymphatic system in M20 DS)
// with the heart layer only; the arteries and veins joined with their builds in
// EA (plan decision 1, as changed in DY). The edge types since M22 ED; the
// presets since EJ (spec §11 M22, plan decision 5).
//
// A preset's layers not named are Off. "Heart and great vessels" focuses the
// mediastinum, which holds the heart and the great vessels' trunks; the limb
// presets focus the limb's region. No group since M25 FB: the byRegion tree lists
// the axillary artery and its branches under the thorax, their home, so the
// limb's group left them out.
import { defineSystem, type PresetDescriptor } from "../types";
import { CARDIOVASCULAR_EDGES } from "./edges";

const limb = (limb: "upper" | "lower", side: "left" | "right") =>
  ({
    id: `arteries-${limb}-limb-${side}`,
    label: `Arteries of the ${limb} limb (${side})`,
    summary: `the arteries in the ${side} ${limb} limb`,
    modes: { arteries: "on" },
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
