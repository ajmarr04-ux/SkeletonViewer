// Rebuild parity (M15 plan decision 1): pure comparisons between two sets of
// model files and manifests, used by scripts/models/parity.ts and unit-tested
// in tests/parity.test.ts. No I/O here: callers pass in plain facts read from
// the .glb files and the manifests.
//
// Gated: node names (same set, same order), triangles per node (exact), world
// bounds per node (≤ PARITY_TOL_M), and the manifests (same IDs and LODs,
// triangles exact, bounds, centroids and origins ≤ PARITY_TOL_M).
// Reported, never gated: file sizes and the baked AO (COLOR_0) difference.

import { boundsDelta, type Bounds, type Vec3 } from "./model-checks";

/** Spec §9.1: a rebuild's bounds may move by at most 0.01 mm. */
export const PARITY_TOL_M = 1e-5;

/** One named node of a model file: its triangles, world bounds and AO (one value per vertex, in file order). */
export type NodeFacts = { name: string; tris: number; bounds: Bounds; ao?: Float32Array };
/** One model file (or the union of a chunked layer's files) at one LOD. */
export type FileFacts = { tag: string; bytes: number; nodes: NodeFacts[] };

export type AoStats = {
  /** Nodes whose AO could be compared (same vertex count on both sides). */
  compared: number;
  /** Nodes whose AO values differ at all. */
  differing: number;
  /** Nodes with a different vertex count, so no per-vertex comparison. */
  incomparable: number;
  /** Mean absolute difference over every compared vertex. */
  mean: number;
  /** Largest absolute difference at any vertex, and where. */
  max: number;
  maxNode: string | null;
};

export type FileParity = {
  tag: string;
  errors: string[];
  /** Named nodes in A. */
  nodeCount: number;
  bytes: [number, number];
  maxBoundsDelta: number;
  ao: AoStats;
};

/** Where two name lists first disagree, or -1. */
function firstOrderDifference(a: string[], b: string[]): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}

/** Compare one file of build A with the same file of build B. */
export function compareFiles(a: FileFacts, b: FileFacts, tol = PARITY_TOL_M): FileParity {
  const tag = a.tag;
  const errors: string[] = [];
  const an = a.nodes.map((n) => n.name);
  const bn = b.nodes.map((n) => n.name);
  const aSet = new Set(an);
  const bSet = new Set(bn);
  for (const n of an) if (!bSet.has(n)) errors.push(`${tag}: node ${n} only in A`);
  for (const n of bn) if (!aSet.has(n)) errors.push(`${tag}: node ${n} only in B`);
  if (aSet.size !== an.length || bSet.size !== bn.length) errors.push(`${tag}: duplicate node names`);
  if (errors.length === 0) {
    const i = firstOrderDifference(an, bn);
    if (i >= 0) errors.push(`${tag}: node order differs at #${i} (${an[i]} vs ${bn[i]})`);
  }

  const bBy = new Map(b.nodes.map((n) => [n.name, n]));
  let maxBoundsDelta = 0;
  const ao: AoStats = { compared: 0, differing: 0, incomparable: 0, mean: 0, max: 0, maxNode: null };
  let aoSum = 0;
  let aoCount = 0;
  for (const na of a.nodes) {
    const nb = bBy.get(na.name);
    if (!nb) continue;
    if (na.tris !== nb.tris) errors.push(`${tag}: ${na.name} has ${na.tris} triangles in A, ${nb.tris} in B`);
    const d = boundsDelta(na.bounds, nb.bounds);
    maxBoundsDelta = Math.max(maxBoundsDelta, d);
    if (d > tol) errors.push(`${tag}: ${na.name} bounds differ by ${(d * 1000).toFixed(4)} mm`);
    if (!na.ao || !nb.ao) continue;
    if (na.ao.length !== nb.ao.length) {
      ao.incomparable++;
      continue;
    }
    ao.compared++;
    let differs = false;
    for (let i = 0; i < na.ao.length; i++) {
      const v = Math.abs(na.ao[i]! - nb.ao[i]!);
      if (v > 0) differs = true;
      aoSum += v;
      if (v > ao.max) {
        ao.max = v;
        ao.maxNode = na.name;
      }
    }
    aoCount += na.ao.length;
    if (differs) ao.differing++;
  }
  ao.mean = aoCount ? aoSum / aoCount : 0;
  return { tag, errors, nodeCount: a.nodes.length, bytes: [a.bytes, b.bytes], maxBoundsDelta, ao };
}

export type ManifestLodFacts = { tris: number; bboxMin: Vec3; bboxMax: Vec3; centroid?: Vec3; origin?: Vec3 };
export type ManifestFacts = { objects: Record<string, { lods: Record<string, ManifestLodFacts> }> };

/** Largest per-axis difference between two points. */
const pointDelta = (p: Vec3, q: Vec3) => Math.max(...p.map((v, i) => Math.abs(v - q[i]!)));

/** Compare two manifests of the same file: IDs, LODs, triangles, bounds, centroids and origins. */
export function compareManifests(tag: string, a: ManifestFacts, b: ManifestFacts, tol = PARITY_TOL_M): { errors: string[]; maxDelta: number } {
  const errors: string[] = [];
  let maxDelta = 0;
  for (const id of Object.keys(a.objects)) if (!(id in b.objects)) errors.push(`${tag}: ${id} only in A`);
  for (const id of Object.keys(b.objects)) if (!(id in a.objects)) errors.push(`${tag}: ${id} only in B`);
  for (const [id, oa] of Object.entries(a.objects)) {
    const ob = b.objects[id];
    if (!ob) continue;
    const lods = new Set([...Object.keys(oa.lods), ...Object.keys(ob.lods)]);
    for (const lod of lods) {
      const la = oa.lods[lod];
      const lb = ob.lods[lod];
      if (!la || !lb) {
        errors.push(`${tag}: ${id} has LOD ${lod} only in ${la ? "A" : "B"}`);
        continue;
      }
      if (la.tris !== lb.tris) errors.push(`${tag}: ${id} ${lod} has ${la.tris} triangles in A, ${lb.tris} in B`);
      const pairs: [string, Vec3 | undefined, Vec3 | undefined][] = [
        ["bboxMin", la.bboxMin, lb.bboxMin],
        ["bboxMax", la.bboxMax, lb.bboxMax],
        ["centroid", la.centroid, lb.centroid],
        ["origin", la.origin, lb.origin],
      ];
      for (const [key, p, q] of pairs) {
        if (!p && !q) continue;
        if (!p || !q) {
          errors.push(`${tag}: ${id} ${lod} ${key} only in ${p ? "A" : "B"}`);
          continue;
        }
        const d = pointDelta(p, q);
        maxDelta = Math.max(maxDelta, d);
        if (d > tol) errors.push(`${tag}: ${id} ${lod} ${key} differs by ${(d * 1000).toFixed(4)} mm`);
      }
    }
  }
  return { errors, maxDelta };
}

/**
 * check-models' output with the numbers that are only reported (file sizes,
 * bounds drift against the manifest) masked, so two builds can be diffed line
 * by line: names, node counts, triangles and the verdict must match.
 */
export function maskCheckOutput(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l !== "")
    .map((l) =>
      l
        .replace(/\d+(\.\d+)? (MB|kB)\b/g, "<size> $2")
        .replace(/max bounds drift \d+(\.\d+)? mm/g, "max bounds drift <d> mm"),
    );
}

/** Lines that differ between two masked outputs, as `-`/`+` pairs in order. */
export function diffLines(a: string[], b: string[]): string[] {
  const out: string[] = [];
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] === b[i]) continue;
    if (a[i] !== undefined) out.push(`- ${a[i]}`);
    if (b[i] !== undefined) out.push(`+ ${b[i]}`);
  }
  return out;
}
