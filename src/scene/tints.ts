// Origin, insertion and antagonist tints (musculoskeletal spec §5.2–5.3, §6.3;
// M9 plan decision 8). Pure, so the colour-vision test
// (tests/colourVision.test.ts) covers them. Okabe–Ito colours, like the regions.

export type TintRole = "origin" | "insertion" | "antagonist";
export const TINT_ROLES: readonly TintRole[] = ["origin", "insertion", "antagonist"];

/** sRGB. Origin yellow, insertion blue, antagonist reddish purple. */
export const TINT_COLOURS: Record<TintRole, string> = {
  origin: "#F0E442",
  insertion: "#0072B2",
  antagonist: "#CC79A7",
};

export const TINT_NAMES: Record<TintRole, string> = { origin: "Origin", insertion: "Insertion", antagonist: "Antagonist" };

/**
 * A structure that is both origin and insertion of the selection with no patch
 * (the fallback) takes the origin tint plus an outline in the insertion colour
 * (spec §5.3). At most this many such outlines are drawn at once (each is a
 * draw call); the serial trunk muscles that have more (the intercostals …)
 * show the rest in the origin tint alone (QUESTIONS 133).
 */
export const MAX_BOTH_OUTLINES = 4;
export const BOTH_OUTLINE = { widthPx: 2, colour: TINT_COLOURS.insertion } as const;

/**
 * Hover on a curve-built structure (SPEC-circulatory §8.2, M22 EK): its instance colour multiplied by this gain, so
 * a thin tube shows it is under the pointer (the 1.5 px outline alone is hard to see). The instance colour multiplies
 * the layer's material colour (white for a uniform layer), and the batch's colours texture is float, so the gain
 * brightens any colour, a dark red included. The pattern channel (alpha) is kept.
 */
export const HOVER_GAIN = 1.6;
export function liftColour<T extends { set(x: number, y: number, z: number, w: number): T }>(out: T, c: { x: number; y: number; z: number; w: number }, gain = HOVER_GAIN): T {
  return out.set(c.x * gain, c.y * gain, c.z * gain, c.w);
}
