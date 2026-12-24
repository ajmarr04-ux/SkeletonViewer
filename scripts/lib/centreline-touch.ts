// Which thin structures touch which, from their centreline samples: a free end
// of one within reach of another. Used by the link seeds of the vessels (M22 EE)
// and the nerves (M25 EX). Pure; the callers give the samples, radii and pads.

export type V3 = [number, number, number];
export type Box = { min: V3; max: V3 };
export type Touch = { id: string; at: "side" | "end"; mm: number };

/** Two spline ends of one structure this close are joined, so neither is free. */
const OWN_JOIN = 0.003;

export const mm = (m: number) => Math.round(m * 1e4) / 10;
export const dist2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** The distance from p to a polyline. */
export function toPolyline(p: V3, line: V3[]): { d: number } {
  if (line.length === 1) return { d: Math.sqrt(dist2(p, line[0]!)) };
  let best = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const b = line[i + 1]!;
    const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2));
    best = Math.min(best, dist2(p, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]));
  }
  return { d: Math.sqrt(best) };
}

/** A structure's free ends: spline ends that don't meet another of its own splines. */
export function freeEnds(splines: V3[][]): V3[] {
  const out: V3[] = [];
  splines.forEach((line, i) => {
    for (const e of [line[0]!, line[line.length - 1]!]) {
      const own = splines.some((other, j) => j !== i && toPolyline(e, other).d < OWN_JOIN);
      if (!own) out.push(e);
    }
  });
  return out;
}

export const boxOfPoints = (pts: V3[], pad: number): Box => {
  const min: V3 = [Infinity, Infinity, Infinity];
  const max: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of pts) for (let k = 0; k < 3; k++) (min[k] = Math.min(min[k]!, p[k]! - pad)), (max[k] = Math.max(max[k]!, p[k]! + pad));
  return { min, max };
};
export const inBox = (p: V3, b: Box) => [0, 1, 2].every((k) => p[k]! >= b.min[k]! && p[k]! <= b.max[k]!);

/**
 * For each structure, the others of its group (`layer`) one of its free ends reaches: within the two radii + `pad` of
 * the other's centreline, at one of the other's free ends (`end`) or along it (`side`). Nearest first.
 */
export function touchesOf(
  rows: readonly { id: string; layer?: string }[],
  splines: ReadonlyMap<string, V3[][]>,
  ends: ReadonlyMap<string, V3[]>,
  radius: (id: string) => number,
  pad: number,
): Map<string, Touch[]> {
  const touches = new Map<string, Touch[]>();
  for (const v of rows) {
    const mine = ends.get(v.id)!;
    const found = new Map<string, Touch>();
    for (const w of rows) {
      if (w.id === v.id || w.layer !== v.layer) continue;
      const lines = splines.get(w.id) ?? [];
      if (lines.length === 0) continue;
      const reach = radius(v.id) + radius(w.id) + pad;
      const box = boxOfPoints(lines.flat(), reach);
      for (const e of mine) {
        if (!inBox(e, box)) continue;
        let best: { d: number } | null = null;
        for (const line of lines) {
          const r = toPolyline(e, line);
          if (!best || r.d < best.d) best = r;
        }
        if (best && best.d <= reach) {
          const atEnd = ends.get(w.id)!.some((f) => Math.sqrt(dist2(e, f)) <= reach);
          const t: Touch = { id: w.id, at: atEnd ? "end" : "side", mm: mm(best.d) };
          const had = found.get(w.id);
          if (!had || t.mm < had.mm) found.set(w.id, t);
        }
      }
    }
    touches.set(v.id, [...found.values()].sort((a, b) => a.mm - b.mm));
  }
  return touches;
}
