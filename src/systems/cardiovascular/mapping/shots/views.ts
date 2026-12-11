/**
 * M21 DY: the heart's report-back screenshots (SPEC-circulatory §4.3), shared
 * by `page.tsx` and `shots.ts`. One shot is a row of panes drawn from the same
 * camera; each pane shows some of the built heart's nodes (named by ID) in a
 * colour, optionally cut by a plane, optionally with the open edges drawn.
 * Coordinates are glTF Y-up metres (the body faces +Z, the patient's left is +X).
 */
export interface PaneSpec {
  label: string;
  /** Node name (ID) → colour. */
  show: Record<string, string>;
  /** Keep only the part of each mesh with `normal · p + constant ≥ 0`. */
  clip?: { normal: [number, number, number]; constant: number };
  /** Draw each shown part's open (boundary) edges in this colour, through the surface. */
  edges?: string;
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

/** The heart layer's colour (`src/systems/cardiovascular/heart/layer.ts`; not imported: it pulls in the registry). */
export const HEART = "#d2603c";
/** Open edges: a yellow no part is drawn in. */
export const EDGE = "#ffe14d";

export const CHAMBERS = ["right_atrium", "right_ventricle", "left_atrium", "left_ventricle"] as const;
export const PAPILLARY = [
  "anterior_papillary_muscle_of_right_ventricle",
  "inferior_papillary_muscle_of_right_ventricle",
  "septal_papillary_muscle_of_right_ventricle",
  "inferior_papillary_muscle_of_left_ventricle",
] as const;
/** The leaflets with a mesh, by valve (content/vessel-ids.json `valve`). */
export const VALVES = {
  tricuspid: ["inferior_leaflet_of_right_atrioventricular_valve", "septal_leaflet_of_right_atrioventricular_valve"],
  pulmonary: ["anterior_semilunar_leaflet_of_pulmonary_valve", "left_semilunar_leaflet_of_pulmonary_valve", "right_semilunar_leaflet_of_pulmonary_valve"],
  mitral: ["posterior_leaflet_of_left_atrioventricular_valve"],
  aortic: ["left_coronary_leaflet", "non_coronary_leaflet", "right_coronary_leaflet"],
} as const;
const LEAFLETS = Object.values(VALVES).flat();

/** Okabe–Ito: a chamber each, a valve each (pictures only, not layer colours). */
const CHAMBER_COLOURS: Record<(typeof CHAMBERS)[number], string> = {
  right_atrium: "#56b4e9",
  right_ventricle: "#0072b2",
  left_atrium: "#e69f00",
  left_ventricle: "#d55e00",
};
const VALVE_COLOURS: Record<keyof typeof VALVES, string> = { tricuspid: "#009e73", pulmonary: "#cc79a7", mitral: "#f0e442", aortic: "#ffffff" };
const PAPILLARY_COLOUR = "#999999";

const each = (ids: readonly string[], colour: string) => Object.fromEntries(ids.map((id) => [id, colour]));
const ALL_ONE = each([...CHAMBERS, ...PAPILLARY, ...LEAFLETS], HEART);
const BY_PART = {
  ...CHAMBER_COLOURS,
  ...each(PAPILLARY, PAPILLARY_COLOUR),
  ...Object.fromEntries(Object.entries(VALVES).flatMap(([v, ids]) => ids.map((id) => [id, VALVE_COLOURS[v as keyof typeof VALVES]]))),
};
const VALVES_ONLY = Object.fromEntries(Object.entries(VALVES).flatMap(([v, ids]) => ids.map((id) => [id, VALVE_COLOURS[v as keyof typeof VALVES]])));

// The heart's 17 meshes span glTF x −0.037…0.082, y 1.237…1.345, z −0.032…0.081 (assets/build/manifest-heart.json).
const CENTRE: [number, number, number] = [0.023, 1.291, 0.025];
const WHOLE = { height: 0.125, width: 0.135 };
// The leaflets' centre, near the base of the heart.
const VALVE_CENTRE: [number, number, number] = [0.02, 1.3, 0.03];
const VALVE_VIEW = { height: 0.075, width: 0.085 };

const wholePanes: PaneSpec[] = [
  { label: "As the app draws it (one colour)", show: ALL_ONE },
  { label: "Chambers (blue right, orange left), papillary muscles grey, leaflets by valve", show: BY_PART },
  { label: "Open edges in yellow, drawn through the surface", show: BY_PART, edges: EDGE },
];

const coronal = (z: number): PaneSpec["clip"] => ({ normal: [0, 0, -1], constant: z });

export const SHOTS: Record<string, ShotSpec> = {
  "heart-front": {
    title: "Heart, anterior",
    camera: { target: CENTRE, from: [0, 0, 1], ...WHOLE },
    size: [440, 420],
    panes: wholePanes,
  },
  "heart-left": {
    title: "Heart, from the patient's left",
    camera: { target: CENTRE, from: [1, 0, 0], ...WHOLE },
    size: [440, 420],
    panes: wholePanes,
  },
  "heart-coronal": {
    title: "Heart in coronal section, seen from the front: everything in front of the plane removed, both sides of each surface drawn",
    camera: { target: CENTRE, from: [0, 0, 1], ...WHOLE },
    size: [440, 420],
    panes: [
      { label: "Cut 20 mm in front of the centre (through the right ventricle)", show: BY_PART, clip: coronal(0.045), edges: EDGE },
      { label: "Cut through the centre (z 25 mm)", show: BY_PART, clip: coronal(0.025), edges: EDGE },
      { label: "Cut 20 mm behind the centre (through the left atrium)", show: BY_PART, clip: coronal(0.005), edges: EDGE },
    ],
  },
  "heart-valves": {
    title: "The leaflets by valve (tricuspid green, pulmonary pink, mitral yellow, aortic white); the anterior mitral and tricuspid leaflets are missing in the source",
    camera: { target: VALVE_CENTRE, from: [0, 1, 0], up: [0, 0, -1], ...VALVE_VIEW },
    size: [420, 400],
    panes: [
      { label: "From above (the base; anterior at the bottom)", show: VALVES_ONLY },
      { label: "From the front", show: VALVES_ONLY, camera: { target: VALVE_CENTRE, from: [0, 0, 1], ...VALVE_VIEW } },
      { label: "From the left", show: VALVES_ONLY, camera: { target: VALVE_CENTRE, from: [1, 0, 0], ...VALVE_VIEW } },
    ],
  },
  "heart-chambers-open": {
    title: "Each chamber alone with its open edges (yellow), from the front and slightly above",
    camera: { target: CENTRE, from: [0.3, 0.4, 1], ...WHOLE },
    size: [360, 360],
    panes: CHAMBERS.map((id) => ({ label: id.replace("_", " "), show: { [id]: CHAMBER_COLOURS[id] }, edges: EDGE })),
  },
  "heart-chambers-open-back": {
    title: "Each chamber alone with its open edges (yellow), from behind and slightly below",
    camera: { target: CENTRE, from: [-0.3, -0.4, -1], ...WHOLE },
    size: [360, 360],
    panes: CHAMBERS.map((id) => ({ label: id.replace("_", " "), show: { [id]: CHAMBER_COLOURS[id] }, edges: EDGE })),
  },
};

export type ShotKey = keyof typeof SHOTS;

declare global {
  interface Window {
    /** Set by the page once every pane has drawn. */
    __heartShotReady?: boolean;
    /** Triangles drawn and open loops found per pane. */
    __heartShotStats?: Record<string, { triangles: number; openEdges: number }>;
  }
}
