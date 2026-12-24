// The nervous system (SPEC-nervous.md §3). Registered minimally in M24 ET with
// the nerves layer only (as the cardiovascular system in M21 DY); its edge types
// since M25 EW, its presets since FA (spec §5.5). The brain, spinal cord, eye and
// ear are a second layer since M26 FG (their presets are M27's).
//
// A preset's layers not named are Off. The limb presets focus the limb's body
// region with every nerve in it; no group, because a limb's nerves come from
// two plexuses (the lumbar and the sacral). "Cranial nerves" isolates their tree
// group, which runs from the head to the abdomen (the vagus), so it has no region.
import { defineSystem, type PresetDescriptor } from "../types";
import { NERVOUS_EDGES } from "./edges";

const limb = (limb: "upper" | "lower", side: "left" | "right") =>
  ({
    id: `nerves-${limb}-limb-${side}`,
    label: `Nerves of the ${limb} limb (${side})`,
    summary: `the nerves in the ${side} ${limb} limb`,
    modes: { nerves: "on" },
    region: `${limb}_limb_${side}`,
  }) as const satisfies PresetDescriptor;

const PRESETS = [
  limb("upper", "left"),
  limb("upper", "right"),
  limb("lower", "left"),
  limb("lower", "right"),
  { id: "cranial-nerves", label: "Cranial nerves", summary: "the cranial nerves isolated", modes: { nerves: "on" }, group: "nerves.cranial" },
  {
    id: "neurovascular-upper-limb-left",
    label: "Neurovascular: upper limb (left)",
    summary: "the arteries, veins and nerves in the left upper limb, muscles ghosted",
    modes: { arteries: "on", veins: "on", nerves: "on", muscles: "ghost" },
    region: "upper_limb_left",
  },
] as const satisfies readonly PresetDescriptor[];

export const nervousSystem = defineSystem({ id: "nervous", label: "Nervous", edgeTypes: NERVOUS_EDGES, presets: PRESETS });
