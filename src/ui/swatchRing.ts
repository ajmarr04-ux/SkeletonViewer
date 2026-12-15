import { contrastRatio, parseHex } from "../scene/regionColours";

/**
 * M21 EA (QUESTIONS 183): a legend swatch too dark to keep 3:1 against the legend's surface (WCAG 1.4.11) gets a
 * light ring, so its edge keeps the contrast instead of its fill (the veins' deep red). The legend and the
 * screenshot's key draw the same ring; tests/colourVision.test.ts holds the surface to styles.css's `.legend`.
 */
/** The legend's background, rgb(32 35 40 / 0.9), over the scene's #1d2126. */
export const LEGEND_SURFACE = "#202328";
/** The ring: 3:1 or more against the surface. */
export const SWATCH_RING = "#aeb4bc";

/** Whether a swatch of these colours (one, or a strip's bands) needs the ring. */
export const needsRing = (...colours: string[]): boolean =>
  colours.some((c) => contrastRatio(parseHex(c), parseHex(LEGEND_SURFACE)) < 3);
