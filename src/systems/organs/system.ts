// The organs system (SPEC-organs.md §3): organs and membranes. Registered
// minimally in M16 (plan decision 1); edge types since M17 CW, presets since
// CX (spec §7.2; "Thorax in section" since M18 DG).
//
// A preset's layers not named are Off, so these show the organs alone: the
// spec names only the organs and membranes (its section preset names the bones
// and muscles when it wants them).
import { defineSystem, type PresetDescriptor } from "../types";
import { ORGANS_EDGES } from "./edges";

// The organ systems' presets: the organs On, the system's tree group isolated (the byField tree's `organs.<value>`;
// the labels are ORGAN_SYSTEM_LIST's, checked in tests/organTiers.test.ts).
const PRESETS = [
  { id: "organs", label: "Organs", summary: "organs only", modes: { organs: "on", membranes: "off" } },
  { id: "respiratory", label: "Respiratory", summary: "the respiratory system isolated", modes: { organs: "on" }, group: "organs.respiratory" },
  { id: "digestive", label: "Digestive", summary: "the digestive system isolated", modes: { organs: "on" }, group: "organs.digestive" },
  { id: "urinary", label: "Urinary", summary: "the urinary system isolated", modes: { organs: "on" }, group: "organs.urinary" },
  { id: "endocrine", label: "Endocrine", summary: "the endocrine system isolated", modes: { organs: "on" }, group: "organs.endocrine" },
  // M18 DG (plan decision 11): the spec's "organs, bones and muscles Ghost, a coronal cut", read as the organs
  // On (solid, so the cut shows their caps) with the bones and muscles as Ghost context, the membranes Off, the
  // Thorax focused and a coronal cut halfway through it, locked to the region.
  {
    id: "thorax-section",
    label: "Thorax in section",
    summary: "organs on, bones and muscles ghosted, the thorax cut coronally",
    modes: { organs: "on", bones: "ghost", muscles: "ghost", membranes: "off" },
    region: "thorax",
    section: { mode: "c", at: 0.5 },
  },
] as const satisfies readonly PresetDescriptor[];

export const organsSystem = defineSystem({ id: "organs", label: "Organs", edgeTypes: ORGANS_EDGES, presets: PRESETS });
