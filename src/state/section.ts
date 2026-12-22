// Cross-sections (SPEC-organs.md §8; M18 plan decisions 1–5): the section's
// state, its URL form, the plane it makes from a box, the key steps and the
// announcement. Pure: no React, no three.js, no registry, so Vitest covers it
// directly and the main chunk pays only for these few functions.
//
// Coordinates are glTF's: metres, +Y superior, +Z anterior, +X the patient's
// left. A plane is `{ normal, constant }` in three.js's convention: a point p
// is kept where normal · p + constant ≥ 0, removed where it is below 0.

export type Vec3 = [number, number, number];
export type SectionBounds = { min: Vec3; max: Vec3 };

/** Transverse, sagittal, coronal, Match view (the URL's letters). */
export type SectionMode = "t" | "s" | "c" | "v";

export type Section = {
  mode: SectionMode;
  /** Where the plane is between the bounds' two ends, 0 to 1, from the end the mode names (decision 3). */
  at: number;
  /** True when the other side is removed. */
  flip: boolean;
  /** Match view only: the camera's view direction when it was chosen (unit length). */
  dir?: Vec3;
};

export type Plane = { normal: Vec3; constant: number };

/** The order `C` cycles through, after Off. */
export const SECTION_MODES: readonly SectionMode[] = ["t", "s", "c", "v"];

/** Each mode's name, and the end its 0 is at ("42 % from the top"). */
export const SECTION_WORDS: Readonly<Record<SectionMode, { name: string; from: string }>> = {
  t: { name: "transverse", from: "the top" },
  s: { name: "sagittal", from: "the right" },
  c: { name: "coronal", from: "the front" },
  v: { name: "match view", from: "the near side" },
};

/**
 * Each fixed mode's direction from its 0 end into the body: down, from the
 * patient's right to left, from front to back. The removed side is the part
 * before the plane along it (above, to the right, in front), so the default
 * views look at the cut face.
 */
const DIRECTIONS: Readonly<Record<Exclude<SectionMode, "v">, Vec3>> = {
  t: [0, -1, 0],
  s: [1, 0, 0],
  c: [0, 0, -1],
};

/** A new section opens half way (decision 3). */
export const SECTION_START = 0.5;
/** `,` and `.` move the plane this far; with Shift ten times as far (decision 4). */
export const SECTION_STEP = 0.02;
export const SECTION_BIG_STEP = 0.1;
/** The camera direction used for Match view when there is no camera yet: looking at the front of the body. */
export const DEFAULT_VIEW_DIR: Vec3 = [0, 0, -1];

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** Positions are kept to 3 decimals, as the URL writes them. */
const roundAt = (x: number): number => Math.round(clamp01(x) * 1000) / 1000;

function unit(v: readonly number[]): Vec3 | null {
  const n = Math.hypot(v[0]!, v[1]!, v[2]!);
  if (!Number.isFinite(n) || n < 1e-6) return null;
  return [v[0]! / n, v[1]! / n, v[2]! / n];
}

/** The direction from the mode's 0 end into the body. */
export function sectionDirection(s: Pick<Section, "mode" | "dir">): Vec3 {
  if (s.mode === "v") return unit(s.dir ?? DEFAULT_VIEW_DIR) ?? DEFAULT_VIEW_DIR;
  return DIRECTIONS[s.mode];
}

/**
 * The cutting plane through `bounds`: the box's corners are projected on the
 * mode's direction, the plane sits `at` of the way from the nearest to the
 * furthest, and the side before it is removed (after it, with `flip`).
 */
export function sectionPlane(s: Section, bounds: SectionBounds): Plane {
  const d = sectionDirection(s);
  let lo = Infinity;
  let hi = -Infinity;
  for (const x of [bounds.min[0], bounds.max[0]])
    for (const y of [bounds.min[1], bounds.max[1]])
      for (const z of [bounds.min[2], bounds.max[2]]) {
        const t = d[0] * x + d[1] * y + d[2] * z;
        lo = Math.min(lo, t);
        hi = Math.max(hi, t);
      }
  const at = lo + clamp01(s.at) * (hi - lo);
  const keep: Plane = { normal: [...d] as Vec3, constant: -at };
  return s.flip ? { normal: [-d[0], -d[1], -d[2]], constant: at } : keep;
}

/** True when the plane keeps the point (on it counts as kept). */
export const keptBy = (plane: Plane, p: readonly number[]): boolean =>
  plane.normal[0] * p[0]! + plane.normal[1] * p[1]! + plane.normal[2] * p[2]! + plane.constant >= 0;

/**
 * `C`: Off → transverse → sagittal → coronal → Match view → Off. The position
 * and flip carry over; Match view takes `viewDir`, the camera's direction now.
 */
export function cycleSection(s: Section | null, viewDir: Vec3 = DEFAULT_VIEW_DIR): Section | null {
  const next = s === null ? SECTION_MODES[0]! : SECTION_MODES[SECTION_MODES.indexOf(s.mode) + 1];
  if (next === undefined) return null;
  return withMode(s, next, viewDir);
}

/** The section in `mode`, keeping the position and flip of `s` (a new one opens at `SECTION_START`). */
export function withMode(s: Section | null, mode: SectionMode, viewDir: Vec3 = DEFAULT_VIEW_DIR): Section {
  const base = { mode, at: s?.at ?? SECTION_START, flip: s?.flip ?? false };
  return mode === "v" ? { ...base, dir: unit(viewDir) ?? DEFAULT_VIEW_DIR } : base;
}

/** `,` and `.`: move the plane by `by` (clamped to 0–1). */
export const stepSection = (s: Section, by: number): Section => ({ ...s, at: roundAt(s.at + by) });

/** `Shift+C`. */
export const flipSection = (s: Section): Section => ({ ...s, flip: !s.flip });

export const sameSection = (a: Section | null, b: Section | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.mode === b.mode &&
    a.at === b.at &&
    a.flip === b.flip &&
    (a.mode !== "v" || formatDir(a.dir ?? DEFAULT_VIEW_DIR) === formatDir(b.dir ?? DEFAULT_VIEW_DIR)));

// ---------------------------------------------------------------- URL (decision 2)

const fmt3 = (x: number): string => {
  const s = x.toFixed(3).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
};
const formatDir = (d: Vec3): string => d.map(fmt3).join(",");

/**
 * `t:0.42`, `c:0.5:f`, `v:0.3:0,0,-1`, `v:0.3:f:0.707,0,-0.707`. Null for
 * anything malformed (an unknown mode, a position outside 0–1, a direction
 * of zero length).
 */
export function parseSection(value: string | null | undefined): Section | null {
  if (!value) return null;
  const parts = value.split(":");
  const mode = parts[0] as SectionMode;
  if (!SECTION_MODES.includes(mode) || parts.length < 2) return null;
  const at = parts[1]!.trim() === "" ? NaN : Number(parts[1]);
  if (!Number.isFinite(at) || at < 0 || at > 1) return null;
  let i = 2;
  const flip = parts[i] === "f";
  if (flip) i++;
  if (mode !== "v") return i === parts.length ? { mode, at: roundAt(at), flip } : null;
  if (i !== parts.length - 1) return null;
  const n = parts[i]!.split(",").map((x) => (x.trim() === "" ? NaN : Number(x)));
  if (n.length !== 3 || n.some((x) => !Number.isFinite(x))) return null;
  const dir = unit(n);
  if (dir === null) return null;
  return { mode, at: roundAt(at), flip, dir: dir.map((x) => Number(fmt3(x))) as Vec3 };
}

export function formatSection(s: Section): string {
  const out = [s.mode, fmt3(roundAt(s.at))];
  if (s.flip) out.push("f");
  if (s.mode === "v") out.push(formatDir(unit(s.dir ?? DEFAULT_VIEW_DIR) ?? DEFAULT_VIEW_DIR));
  return out.join(":");
}

// ---------------------------------------------------------------- announcements (decision 5)

/** "transverse, 42 % from the top". */
export function sectionPhrase(s: Section): string {
  const w = SECTION_WORDS[s.mode];
  return `${w.name}, ${Math.round(clamp01(s.at) * 100)} % from ${w.from}`;
}

/** The slider's value text: "42 % from the top". */
export const sectionValueText = (s: Section): string => sectionPhrase(s).slice(SECTION_WORDS[s.mode].name.length + 2);

export const SECTION_OFF_ANNOUNCEMENT = "Section off.";

/**
 * What one change of the section says, or null if it didn't change:
 * "Section: transverse, 42 % from the top.", "Section flipped: …", "Section off.",
 * and, when the lock to the region changed, "Section through the region: …" /
 * "Section through the whole body: …".
 */
export function sectionAnnouncement(
  before: { section: Section | null; lock: boolean },
  now: { section: Section | null; lock: boolean },
): string | null {
  const a = before.section;
  const b = now.section;
  if (b === null) return a === null ? null : SECTION_OFF_ANNOUNCEMENT;
  if (a !== null && sameSection(a, b) && before.lock === now.lock) return null;
  if (a !== null && before.lock !== now.lock && sameSection(a, b)) {
    return `Section through ${now.lock ? "the region" : "the whole body"}: ${sectionPhrase(b)}.`;
  }
  const flipped = a !== null && a.mode === b.mode && a.at === b.at && a.flip !== b.flip;
  return `Section${flipped ? " flipped" : ""}: ${sectionPhrase(b)}.`;
}

/**
 * The bounds the plane moves through (decision 3): the focused region's
 * volume while the section is locked to it, else the whole body's.
 */
export function sectionBoundsKey(reg: string | null, lock: boolean): string | null {
  return lock && reg !== null ? reg : null;
}

/**
 * The mean of the points where the triangles' edges cross the plane: a point
 * on the cut face of a closed, roughly convex section (the `?debug` cap pixel
 * check, M18 DE). Null when nothing crosses it.
 */
export function cutCentroid(triangles: Iterable<readonly [Vec3, Vec3, Vec3]>, plane: Plane): Vec3 | null {
  const d = (p: Vec3) => plane.normal[0] * p[0] + plane.normal[1] * p[1] + plane.normal[2] * p[2] + plane.constant;
  const sum: Vec3 = [0, 0, 0];
  let n = 0;
  for (const tri of triangles) {
    for (let i = 0; i < 3; i++) {
      const a = tri[i]!;
      const b = tri[(i + 1) % 3]!;
      const da = d(a);
      const db = d(b);
      if ((da < 0 && db < 0) || (da > 0 && db > 0) || da === db) continue;
      const t = da / (da - db);
      for (let k = 0; k < 3; k++) sum[k] = sum[k]! + a[k]! + t * (b[k]! - a[k]!);
      n++;
    }
  }
  return n === 0 ? null : [sum[0] / n, sum[1] / n, sum[2] / n];
}

/**
 * A point on the plane inside the structure's cut (M23 EO): unlike
 * `cutCentroid`, it holds for a hollow, thick-walled or open section (a heart
 * chamber's wall, where the centroid falls in the cavity). Each triangle that
 * crosses the plane leaves a segment there, with an outward side: its face
 * normal laid in the plane (the build orients every mesh outward). From up to
 * 128 segments an in-plane ray goes inward, square to the segment, to the first
 * segment it meets; if that one faces back out (the ray leaves the material
 * there) the halfway point is a candidate, inside the material by the winding
 * alone. The candidate furthest from every segment wins: the middle of the
 * thickest stretch of cut face. Null when nothing crosses the plane or no ray
 * finds a way out. An open or wrongly wound sheet (the heart's open shells,
 * QUESTIONS 182) can still mislead it: `cutInsidePoints` gives the next best.
 */
export function cutInside(triangles: Iterable<readonly [Vec3, Vec3, Vec3]>, plane: Plane): Vec3 | null {
  return cutInsidePoints(triangles, plane, 1)[0] ?? null;
}

/** Up to `count` of `cutInside`'s candidates, best first, each further from the ones before than its own clearance. */
export function cutInsidePoints(triangles: Iterable<readonly [Vec3, Vec3, Vec3]>, plane: Plane, count: number): Vec3[] {
  const n = plane.normal;
  const dot = (x: readonly number[], y: readonly number[]) => x[0]! * y[0]! + x[1]! * y[1]! + x[2]! * y[2]!;
  const d = (p: Vec3) => dot(n, p) + plane.constant;
  // An in-plane basis (u, v) and the plane's point nearest the origin.
  const a: Vec3 = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const ua = dot(a, n);
  const u0: Vec3 = [a[0] - ua * n[0], a[1] - ua * n[1], a[2] - ua * n[2]];
  const ul = Math.hypot(...u0);
  const u: Vec3 = [u0[0] / ul, u0[1] / ul, u0[2] / ul];
  const v: Vec3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const o: Vec3 = [-plane.constant * n[0], -plane.constant * n[1], -plane.constant * n[2]];
  type P2 = readonly [number, number];
  // A segment's ends, and its outward normal in the plane (unit).
  const segs: { s0: P2; s1: P2; out: P2 }[] = [];
  for (const tri of triangles) {
    const pts: P2[] = [];
    for (let i = 0; i < 3 && pts.length < 2; i++) {
      const p = tri[i]!;
      const q = tri[(i + 1) % 3]!;
      const dp = d(p);
      const dq = d(q);
      if ((dp < 0 && dq < 0) || (dp > 0 && dq > 0) || dp === dq) continue;
      const t = dp / (dp - dq);
      const x: Vec3 = [p[0] + t * (q[0] - p[0]) - o[0], p[1] + t * (q[1] - p[1]) - o[1], p[2] + t * (q[2] - p[2]) - o[2]];
      pts.push([dot(x, u), dot(x, v)]);
    }
    if (pts.length < 2) continue;
    const [p0, p1, p2] = tri;
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const fn = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const out0: P2 = [dot(fn, u), dot(fn, v)];
    const ol = Math.hypot(out0[0], out0[1]);
    if (ol === 0 || (pts[0]![0] === pts[1]![0] && pts[0]![1] === pts[1]![1])) continue;
    segs.push({ s0: pts[0]!, s1: pts[1]!, out: [out0[0] / ol, out0[1] / ol] });
  }
  if (segs.length === 0) return [];
  // The first segment other than `skip` that the ray from `p` along `r` (unit) meets: its index and distance.
  const firstHit = (p: P2, r: P2, skip: number): { k: number; t: number } | null => {
    let best: { k: number; t: number } | null = null;
    segs.forEach(({ s0, s1 }, k) => {
      if (k === skip) return;
      const ex = s1[0] - s0[0];
      const ey = s1[1] - s0[1];
      const den = r[0] * ey - r[1] * ex;
      if (Math.abs(den) < 1e-15) return;
      const wx = s0[0] - p[0];
      const wy = s0[1] - p[1];
      const t = (wx * ey - wy * ex) / den;
      const s = (wx * r[1] - wy * r[0]) / den;
      if (t > 1e-9 && s >= 0 && s <= 1 && (best === null || t < best.t)) best = { k, t };
    });
    return best;
  };
  const clearance = (p: P2): number => {
    let best = Infinity;
    for (const { s0, s1 } of segs) {
      const ex = s1[0] - s0[0];
      const ey = s1[1] - s0[1];
      const l2 = ex * ex + ey * ey;
      const t = Math.min(1, Math.max(0, ((p[0] - s0[0]) * ex + (p[1] - s0[1]) * ey) / l2));
      best = Math.min(best, Math.hypot(p[0] - s0[0] - t * ex, p[1] - s0[1] - t * ey));
    }
    return best;
  };
  const step = Math.max(1, Math.floor(segs.length / 128));
  const found: { p: P2; c: number }[] = [];
  for (let k = 0; k < segs.length; k += step) {
    const { s0, s1, out } = segs[k]!;
    const m: P2 = [(s0[0] + s1[0]) / 2, (s0[1] + s1[1]) / 2];
    const r: P2 = [-out[0], -out[1]];
    const hit = firstHit(m, r, k);
    // The ray must leave the material where it meets the next segment: that segment faces along the ray.
    if (hit === null || segs[hit.k]!.out[0] * r[0] + segs[hit.k]!.out[1] * r[1] <= 0) continue;
    const c: P2 = [m[0] + (r[0] * hit.t) / 2, m[1] + (r[1] * hit.t) / 2];
    found.push({ p: c, c: clearance(c) });
  }
  found.sort((x, y) => y.c - x.c);
  const chosen: { p: P2; c: number }[] = [];
  for (const f of found) {
    if (chosen.length >= count) break;
    if (chosen.every((g) => Math.hypot(g.p[0] - f.p[0], g.p[1] - f.p[1]) > Math.max(g.c, f.c))) chosen.push(f);
  }
  return chosen.map(({ p: [x, y] }) => [o[0] + x * u[0] + y * v[0], o[1] + x * u[1] + y * v[1], o[2] + x * u[2] + y * v[2]] as Vec3);
}

/**
 * The stretch of a ray on the plane's kept side (M18 plan decision 9), as
 * distances along `dir` (unit length) from `origin`: `start` is where it enters
 * the kept side (0 if it starts there), `end` where it leaves it (Infinity if it
 * never does). Null when the ray never reaches the kept side. Picking, hover and
 * the labels' anchor test start their rays at `start` and stop them at `end`, so
 * the first hit they find is the first surface seen on the kept side.
 */
export function keptStretch(plane: Plane | null, origin: readonly number[], dir: readonly number[]): { start: number; end: number } | null {
  if (plane === null) return { start: 0, end: Infinity };
  const n = plane.normal;
  const d0 = n[0] * origin[0]! + n[1] * origin[1]! + n[2] * origin[2]! + plane.constant;
  const dn = n[0] * dir[0]! + n[1] * dir[1]! + n[2] * dir[2]!;
  if (d0 >= 0) return { start: 0, end: dn < 0 ? -d0 / dn : Infinity };
  if (dn <= 0) return null;
  return { start: -d0 / dn, end: Infinity };
}
