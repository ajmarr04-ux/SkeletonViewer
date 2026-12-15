// Neighbours from geometry (SPEC-organs §6.3; M17 plan decision 6). Generic:
// it measures meshes by ID and knows no layer, kind or system. The script
// (scripts/adjacency/compute.ts) says which structures are sources.
//
// For each structure, up to `samples` of its vertices are taken, evenly
// strided. Two structures are neighbours when the surface of one lies within
// `distance` of at least `share` of the other's samples (three-mesh-bvh closest
// point). Every pair is measured both ways and kept if either way passes (M22
// EDA: a large source, the lung, against a small target, a rib, passes only
// from the rib); the edge carries the larger share and the smaller minimum
// distance.
//
// three-mesh-bvh (0.9.18) returns the closest point whatever `maxThreshold`
// says, so each hit's distance is checked here (QUESTIONS 188: until M22 EDA a
// sample anywhere inside the target's padded bounds counted).
import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { MeshBVH, type HitPointInfo } from "three-mesh-bvh";
import type { WorldMesh } from "./glb-points";

export type AdjacencyOptions = {
  /** Metres. */
  distance: number;
  /** Of the samples, 0 to 1. */
  share: number;
  /** Most vertices sampled per source structure. */
  samples: number;
};

/** One way of one pair: the share of the source's samples within `distance` of the target, and the nearest sample's distance (metres). */
export type Measure = { share: number; min: number };

/** A kept pair: `a` before `b` in ID order; `ways`: each way measured, keyed by the structure whose samples were measured. */
export type AdjacencyPair = { a: string; b: string; share: number; min: number; ways: Record<string, Measure> };

type Box = { min: [number, number, number]; max: [number, number, number] };

/** Evenly strided sample indices: all of `n` when n ≤ max, else `max` of them. */
export function sampleIndices(n: number, max: number): number[] {
  if (n <= max) return Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: max }, (_, i) => Math.floor((i * n) / max));
}

function boundsOf(p: Float32Array): Box {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const x = p[i + k]!;
      if (x < min[k]!) min[k] = x;
      if (x > max[k]!) max[k] = x;
    }
  return { min, max };
}

const overlaps = (a: Box, b: Box, pad: number) => [0, 1, 2].every((k) => a.min[k]! - pad <= b.max[k]! && b.min[k]! - pad <= a.max[k]!);
const inside = (p: Float32Array, i: number, b: Box, pad: number) => [0, 1, 2].every((k) => p[i + k]! >= b.min[k]! - pad && p[i + k]! <= b.max[k]! + pad);

/** A structure prepared for measuring: bounds, samples, and a BVH built on first use. */
class Prepared {
  readonly box: Box;
  readonly samples: Float32Array;
  private bvh: MeshBVH | null = null;
  constructor(
    private readonly mesh: WorldMesh,
    max: number,
  ) {
    this.box = boundsOf(mesh.positions);
    const idx = sampleIndices(mesh.positions.length / 3, max);
    this.samples = new Float32Array(idx.length * 3);
    idx.forEach((v, i) => this.samples.set(mesh.positions.subarray(v * 3, v * 3 + 3), i * 3));
  }
  tree(): MeshBVH {
    if (!this.bvh) {
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(this.mesh.positions, 3));
      g.setIndex(new BufferAttribute(this.mesh.index, 1));
      this.bvh = new MeshBVH(g);
    }
    return this.bvh;
  }
}

const point = new Vector3();
const hitInfo: HitPointInfo = { point: new Vector3(), distance: 0, faceIndex: 0 };

/** One way: how many of `from`'s samples lie within `distance` of `to`'s surface. Null when their padded bounds don't meet. */
function measureWay(from: Prepared, to: Prepared, distance: number): Measure | null {
  if (!overlaps(from.box, to.box, distance)) return null;
  const s = from.samples;
  const n = s.length / 3;
  let hits = 0;
  let min = Infinity;
  for (let i = 0; i < s.length; i += 3) {
    if (!inside(s, i, to.box, distance)) continue;
    point.set(s[i]!, s[i + 1]!, s[i + 2]!);
    const hit = to.tree().closestPointToPoint(point, hitInfo, 0, distance);
    if (!hit || hit.distance > distance) continue;
    hits++;
    if (hit.distance < min) min = hit.distance;
  }
  return hits === 0 ? null : { share: hits / n, min };
}

/**
 * A pair measured both ways whatever the thresholds, for the report's missing
 * checks: the larger share within `distance` (0 when none), and the nearest
 * distance between any sample of either and the other's surface (unbounded).
 */
export function probePair(a: WorldMesh, b: WorldMesh, opts: AdjacencyOptions): Measure {
  const pa = new Prepared(a, opts.samples);
  const pb = new Prepared(b, opts.samples);
  let share = 0;
  let min = Infinity;
  for (const [from, to] of [
    [pa, pb],
    [pb, pa],
  ] as const) {
    share = Math.max(share, measureWay(from, to, opts.distance)?.share ?? 0);
    const s = from.samples;
    for (let i = 0; i < s.length; i += 3) {
      point.set(s[i]!, s[i + 1]!, s[i + 2]!);
      const hit = to.tree().closestPointToPoint(point, hitInfo, 0, min);
      if (hit && hit.distance < min) min = hit.distance;
    }
  }
  return { share, min };
}

/**
 * Every pair (source, any structure) that passes. `skip(a, b)` leaves a pair
 * out unmeasured (a structure and its own part). Deterministic: sources and
 * targets in the order given, the result sorted by `a` then `b`.
 */
export function measureAdjacency(
  meshes: ReadonlyMap<string, WorldMesh>,
  sources: readonly string[],
  opts: AdjacencyOptions,
  skip: (a: string, b: string) => boolean = () => false,
): AdjacencyPair[] {
  const prepared = new Map<string, Prepared>();
  const prep = (id: string) => {
    let p = prepared.get(id);
    if (!p) prepared.set(id, (p = new Prepared(meshes.get(id)!, opts.samples)));
    return p;
  };
  const isSource = new Set(sources);
  for (const id of sources) if (!meshes.has(id)) throw new Error(`adjacency: source ${id} has no mesh`);
  const pairs = new Map<string, AdjacencyPair>();
  for (const s of sources) {
    const from = prep(s);
    for (const t of meshes.keys()) {
      if (t === s || skip(s, t)) continue;
      // A pair of two sources is measured once, here when s is first; every pair both ways.
      if (isSource.has(t) && t < s) continue;
      const to = prep(t);
      const ab = measureWay(from, to, opts.distance);
      const ba = measureWay(to, from, opts.distance);
      const pass = (m: Measure | null) => m !== null && m.share >= opts.share;
      if (!pass(ab) && !pass(ba)) continue;
      const [a, b] = s < t ? [s, t] : [t, s];
      const ways: Record<string, Measure> = {};
      if (ab) ways[s] = ab;
      if (ba) ways[t] = ba;
      const both = Object.values(ways);
      pairs.set(`${a}\u0000${b}`, { a, b, share: Math.max(...both.map((m) => m.share)), min: Math.min(...both.map((m) => m.min)), ways });
    }
  }
  return [...pairs.values()].sort((x, y) => (x.a < y.a ? -1 : x.a > y.a ? 1 : x.b < y.b ? -1 : x.b > y.b ? 1 : 0));
}

// ------------------------------------------------------------ overrides

export type AdjacencyOverride = { a: string; b: string; reason: string };
export type AdjacencyOverrides = { $comment?: string; add: AdjacencyOverride[]; remove: AdjacencyOverride[] };

const key = (a: string, b: string) => (a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`);

/**
 * Applies the overrides to the measured pairs: problems (an unknown ID, a pair
 * with no source structure, a missing reason, an override that changes
 * nothing) are returned, never thrown, so the script lists them all.
 */
export function applyAdjacencyOverrides(
  pairs: readonly AdjacencyPair[],
  overrides: AdjacencyOverrides,
  isKnown: (id: string) => boolean,
  isSource: (id: string) => boolean,
): { pairs: (AdjacencyPair & { override?: "add" })[]; removed: AdjacencyPair[]; errors: string[] } {
  const errors: string[] = [];
  const byKey = new Map<string, AdjacencyPair & { override?: "add" }>(pairs.map((p) => [key(p.a, p.b), p]));
  const removed: AdjacencyPair[] = [];
  const checkOne = (what: string, o: AdjacencyOverride) => {
    const bad = [o.a, o.b].filter((id) => !isKnown(id));
    if (bad.length) errors.push(`overrides ${what} ${o.a} ↔ ${o.b}: unknown ID ${bad.join(", ")}`);
    else if (o.a === o.b) errors.push(`overrides ${what} ${o.a} ↔ ${o.b}: a structure is not its own neighbour`);
    else if (!isSource(o.a) && !isSource(o.b)) errors.push(`overrides ${what} ${o.a} ↔ ${o.b}: neither is a source structure`);
    else if (!o.reason?.trim()) errors.push(`overrides ${what} ${o.a} ↔ ${o.b}: no reason`);
    else return true;
    return false;
  };
  for (const o of overrides.remove) {
    if (!checkOne("remove", o)) continue;
    const p = byKey.get(key(o.a, o.b));
    if (!p) errors.push(`overrides remove ${o.a} ↔ ${o.b}: not measured as neighbours (changes nothing)`);
    else {
      removed.push(p);
      byKey.delete(key(o.a, o.b));
    }
  }
  for (const o of overrides.add) {
    if (!checkOne("add", o)) continue;
    if (byKey.has(key(o.a, o.b))) errors.push(`overrides add ${o.a} ↔ ${o.b}: already measured as neighbours (changes nothing)`);
    else {
      const [a, b] = o.a < o.b ? [o.a, o.b] : [o.b, o.a];
      byKey.set(key(a, b), { a, b, share: 0, min: 0, ways: {}, override: "add" });
    }
  }
  const out = [...byKey.values()].sort((x, y) => (x.a < y.a ? -1 : x.a > y.a ? 1 : x.b < y.b ? -1 : x.b > y.b ? 1 : 0));
  return { pairs: out, removed, errors };
}
