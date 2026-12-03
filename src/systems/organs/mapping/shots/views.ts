/**
 * M16 CN: the report-back screenshots (plan step 3, decision 7), shared by
 * `page.tsx` and `shots.ts`. One shot is a row of panes drawn from the same
 * camera; each pane shows some of `export_overlaps.py`'s nodes (named as the
 * source objects) in a colour, optionally cut by a plane. Coordinates are glTF
 * Y-up metres (the body faces +Z, the patient's left is +X).
 */
export interface PaneSpec {
  label: string;
  /** Node name → colour. */
  show: Record<string, string>;
  /** Keep only the part of each mesh with `normal · p + constant ≥ 0`. */
  clip?: { normal: [number, number, number]; constant: number };
  /** Overrides the shot's camera. */
  camera?: CameraSpec;
}

export interface CameraSpec {
  target: [number, number, number];
  from: [number, number, number];
  up?: [number, number, number];
  /** Metres fitted into the pane, vertically and horizontally. */
  height: number;
  width: number;
}

export interface ShotSpec {
  title: string;
  camera: CameraSpec;
  /** One pane's size in CSS pixels. */
  size: [number, number];
  panes: PaneSpec[];
}

/** Organs layer colour (SPEC-organs.md §7.3, `tests/fixtures/future-colours.json`). */
export const ORGAN = "#bea5a5";
/** A contrasting colour for the stomach mucosa (pictures only, not a layer colour). */
export const MUCOSA = "#c0606e";

export const LIVER_SEGMENTS = [
  "Posterior segment of liver (I)",
  "Left posterior lateral segment of liver (II)",
  "Left anterior lateral segment of liver (III)",
  "Left medial segment of liver (IV)",
  "Anterior medial segment of liver (V)",
  "Anterior lateral segment of liver (VI)",
  "Posterior lateral segment of liver (VII)",
  "Posterior medial segment of liver (VIII)",
] as const;

/** Okabe–Ito, one per segment (I–VIII), to show where the seams fall. */
const SEGMENT_COLOURS = ["#e69f00", "#56b4e9", "#009e73", "#f0e442", "#0072b2", "#d55e00", "#cc79a7", "#999999"];

const all = (colour: string) => Object.fromEntries(LIVER_SEGMENTS.map((n) => [n, colour]));
const coloured = Object.fromEntries(LIVER_SEGMENTS.map((n, i) => [n, SEGMENT_COLOURS[i]!]));

const liverPanes: PaneSpec[] = [
  { label: "Whole liver (excluded by default)", show: { Liver: ORGAN } },
  { label: "8 segments, as the app would draw them", show: all(ORGAN) },
  { label: "8 segments, one colour each", show: coloured },
];

// The liver spans glTF x −0.115…0.092, y 1.091…1.258, z −0.054…0.099.
const LIVER_CENTRE: [number, number, number] = [-0.012, 1.175, 0.022];

/** The stomach spans x −0.029…0.105, y 1.104…1.229, z −0.016…0.089. */
const STOMACH_CENTRE: [number, number, number] = [0.038, 1.167, 0.037];
const STOMACH_CUT = { normal: [0, 0, -1] as [number, number, number], constant: STOMACH_CENTRE[2] };

export const SHOTS: Record<string, ShotSpec> = {
  "liver-anterior": {
    title: "Liver, anterior",
    camera: { target: LIVER_CENTRE, from: [0, 0, 1], height: 0.25, width: 0.28 },
    size: [460, 400],
    panes: liverPanes,
  },
  "liver-posterior": {
    title: "Liver, posterior",
    camera: { target: LIVER_CENTRE, from: [0, 0, -1], height: 0.25, width: 0.28 },
    size: [460, 400],
    panes: liverPanes,
  },
  "liver-inferior": {
    title: "Liver, inferior (visceral surface; anterior at the top)",
    camera: { target: LIVER_CENTRE, from: [0, -1, 0], up: [0, 0, 1], height: 0.22, width: 0.28 },
    size: [460, 360],
    panes: liverPanes,
  },
  "stomach-cutaway": {
    title: "Stomach and its mucosa, anterior, cut away in front of the coronal plane through its centre",
    camera: { target: STOMACH_CENTRE, from: [0, 0, 1], height: 0.15, width: 0.15 },
    size: [400, 400],
    panes: [
      { label: "Wall alone (the source has a window)", show: { Stomach: ORGAN } },
      { label: "Wall + mucosa, front faces only (as the app draws)", show: { Stomach: ORGAN, "Mucosa of stomach": MUCOSA } },
      { label: "Cut away, both sides drawn", show: { Stomach: ORGAN, "Mucosa of stomach": MUCOSA }, clip: STOMACH_CUT },
      {
        label: "Cut edge, close-up (greater curvature)",
        show: { Stomach: ORGAN, "Mucosa of stomach": MUCOSA },
        clip: STOMACH_CUT,
        camera: { target: [0.09, 1.15, STOMACH_CENTRE[2]], from: [0.3, -0.2, 1], height: 0.03, width: 0.03 },
      },
    ],
  },
};

export type ShotKey = keyof typeof SHOTS;

declare global {
  interface Window {
    /** Set by the page once every pane has drawn. */
    __organShotReady?: boolean;
    /** Triangles drawn per pane. */
    __organShotStats?: Record<string, number>;
  }
}
