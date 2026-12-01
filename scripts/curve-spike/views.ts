/**
 * M15 CH: the curve spike's two camera views (plan step 6), shared by the page
 * and `shots.ts`. Coordinates are glTF Y-up metres, the same space as the
 * packed files and `assets/build/region-volumes.json` (the left limb is at +X,
 * the body faces +Z). Each view looks at `target` from the direction `from`
 * and fits `height` × `width` metres into a pane of `size` CSS pixels.
 */
export type ViewKey = "limb" | "cubital";

export interface View {
  title: string;
  target: [number, number, number];
  from: [number, number, number];
  height: number;
  width: number;
  size: [number, number];
}

export const VIEWS: Record<ViewKey, View> = {
  // The whole left upper limb from the front, from the shoulder to the
  // fingertips (`shoulder_left` top at y 1.455, `wrist_hand_left` reaching
  // about y 0.67). Framed laterally of the rib cage (x from about 0.128 to 0.376; the pane's aspect matches width ÷ height), so the
  // intercostal vessels and nerves the region also takes in are mostly cropped.
  limb: {
    title: "Whole left upper limb, anterior",
    target: [0.252, 1.065, 0.0],
    from: [0, 0, 1],
    height: 0.82,
    width: 0.248,
    size: [290, 960],
  },
  // The cubital fossa: the front of the elbow (`elbow_left`, centre
  // (0.2166, 1.0974, -0.036)), brachial artery, median nerve and the median
  // cubital vein.
  cubital: {
    title: "Cubital fossa (left), anterior close-up",
    target: [0.215, 1.09, -0.02],
    from: [0, 0, 1],
    height: 0.15,
    width: 0.13,
    size: [520, 600],
  },
};

/** The packed files, one per class (`rebuild_curves.py`'s `CLASS_RULES`). */
export const CLASSES = ["artery", "vein", "nerve"] as const;

/**
 * The 22 left-lung and heart vessels that `upper_limb_left`'s shoulder box
 * pulls into the region (QUESTIONS 140). Left out of the screenshots so the
 * pictures show the limb; they stay in every number of the report.
 */
export const THORACIC = /lung|heart|cardiac|ventric|pulmonary/i;

declare global {
  interface Window {
    /** Set by the page once both panes have drawn their models. */
    __shotReady?: boolean;
    /** Per pane: triangles drawn and the structures left out. */
    __shotStats?: Record<string, { tris: number; hidden: string[] }>;
  }
}
