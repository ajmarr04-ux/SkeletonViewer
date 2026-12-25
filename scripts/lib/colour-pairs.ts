// The touching-pair rule for per-structure colours (M20 DO): structures that
// lie against each other (a system's adjacency file, M17 CV) must be told apart
// by colour, and by lightness alone, which survives colour-vision deficiency.
// Pure: scripts/colours/report.ts and tests/colourVision.test.ts give it the
// colours and the pairs. Names no layer or structure.
import { deltaE2000, parseHex, simulateCvd, toLab } from "../../src/scene/regionColours";

/** ΔE2000 under normal vision, and ΔL* (CIE lightness): both must hold for every touching pair. */
export const TOUCH_DE = 8;
export const TOUCH_DL = 6;

export type Coloured = {
  /** The structure's colour (sRGB hex) as drawn. */
  hex: string;
  layer: string;
  /** Its swatch on a per-structure layer; absent for a layer drawn in one colour. */
  swatch?: string;
};

export type PairRow = {
  a: string;
  b: string;
  hexA: string;
  hexB: string;
  de: number;
  dl: number;
  deut: number;
  prot: number;
  /** Why the pair isn't held to the rule, if it isn't. */
  exempt?: string;
  pass: boolean;
};

const r1 = (x: number) => Math.round(x * 10) / 10;
const lab = (hex: string, kind?: "deuteranopia" | "protanopia") => toLab(kind ? simulateCvd(parseHex(hex), kind) : parseHex(hex));

export function measure(a: string, b: string, hexA: string, hexB: string): Omit<PairRow, "exempt" | "pass"> {
  const [la, lb] = [lab(hexA), lab(hexB)];
  return {
    a,
    b,
    hexA,
    hexB,
    de: r1(deltaE2000(la, lb)),
    dl: r1(Math.abs(la[0] - lb[0])),
    deut: r1(deltaE2000(lab(hexA, "deuteranopia"), lab(hexB, "deuteranopia"))),
    prot: r1(deltaE2000(lab(hexA, "protanopia"), lab(hexB, "protanopia"))),
  };
}

/**
 * Every adjacency pair with at least one end on a per-structure layer and both
 * ends on `within` (the system's own layers), measured. A pair on one swatch is
 * one tissue drawn as one colour on purpose (a liver's segments, one lung's
 * lobes, an airway tree): exempt, its seam is the boundary. `allowed`: a swatch
 * and another layer's one colour excused from ΔL*, not from ΔE2000 (M26 FI).
 */
export function touchingPairs(
  pairs: readonly { a: string; b: string }[],
  colours: ReadonlyMap<string, Coloured>,
  within: ReadonlySet<string>,
  allowed: readonly { swatch: string; layer: string }[] = [],
): PairRow[] {
  const isAllowed = (x: Coloured, y: Coloured) => y.swatch === undefined && allowed.some((r) => r.swatch === x.swatch && r.layer === y.layer);
  const out: PairRow[] = [];
  for (const { a, b } of pairs) {
    const [ca, cb] = [colours.get(a), colours.get(b)];
    if (!ca || !cb || !within.has(ca.layer) || !within.has(cb.layer)) continue;
    if (ca.swatch === undefined && cb.swatch === undefined) continue;
    const m = measure(a, b, ca.hex, cb.hex);
    const exempt =
      ca.swatch !== undefined && ca.swatch === cb.swatch
        ? `one tissue (swatch ${ca.swatch})`
        : m.dl < TOUCH_DL && m.de >= TOUCH_DE && (isAllowed(ca, cb) || isAllowed(cb, ca))
          ? `allowed by the colour table (${ca.swatch ?? ca.layer} and ${cb.swatch ?? cb.layer})`
          : undefined;
    out.push({ ...m, ...(exempt ? { exempt } : {}), pass: exempt !== undefined || (m.de >= TOUCH_DE && m.dl >= TOUCH_DL) });
  }
  return out;
}

/** Pairs between a per-structure layer and another system's layers: reported, nearest first (no rule). */
export function crossPairs(pairs: readonly { a: string; b: string }[], colours: ReadonlyMap<string, Coloured>, within: ReadonlySet<string>): PairRow[] {
  const out: PairRow[] = [];
  for (const { a, b } of pairs) {
    const [ca, cb] = [colours.get(a), colours.get(b)];
    if (!ca || !cb) continue;
    const inA = within.has(ca.layer);
    if (inA === within.has(cb.layer)) continue;
    if ((inA ? ca : cb).swatch === undefined) continue;
    const m = measure(a, b, ca.hex, cb.hex);
    out.push({ ...m, pass: m.de >= TOUCH_DE && m.dl >= TOUCH_DL });
  }
  return out.sort((x, y) => x.de - y.de || x.dl - y.dl);
}
