/**
 * M21 DY: the heart's open-edge loops (SPEC-circulatory §4.3, the report-back).
 *
 *   npx tsx src/systems/cardiovascular/mapping/shots/loops.ts [glb=public/models/heart-high.glb] [out=assets/audit/heart/loops.json]
 *
 * For every part of the built heart: the boundary edges (positions welded at
 * 0.01 mm, so the packer's split vertices are not seams), joined into loops;
 * each loop's vertex count (= its edges, for a simple loop), widest span and centre, the nearest valve
 * (its leaflets' centre, `valve` in content/vessel-ids.json) and the nearest
 * end of a vessel that meets the heart (`ends` in assets/audit/vessels.json).
 * Measure only: the classification in REPORT-heart.md is written by hand from it.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readNodeMeshes, type WorldMesh } from "../../../../../scripts/lib/glb-points";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../..");
const glb = resolve(repo, process.argv[2] ?? "public/models/heart-high.glb");
const out = resolve(repo, process.argv[3] ?? "assets/audit/heart/loops.json");

type V3 = [number, number, number];
type Row = { id: string; layer: string; partType?: string; valve?: string };
type Audit = { objects: Record<string, { name: string; ends?: V3[]; class?: string }> };

/** The vessels that open into or leave the heart (their source names; the ends are glTF Y-up metres). */
const GREAT = [
  "Ascending aorta",
  // The pulmonary trunk is one of the source's five vessel meshes, not a curve, so it has no `ends`.
  "Superior vena cava",
  "Inferior vena cava (thoracic part)",
  "Coronary sinus",
  "Right superior pulmonary vein",
  "Right inferior pulmonary vein",
  "Left superior pulmonary vein",
  "Left inferior pulmonary vein",
];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: V3) => Math.hypot(...a);
const mean = (ps: V3[]): V3 => ps.reduce<V3>((s, p) => [s[0] + p[0] / ps.length, s[1] + p[1] / ps.length, s[2] + p[2] / ps.length], [0, 0, 0]);
const mm = (x: number) => Math.round(x * 10000) / 10;

export type Loop = { edges: number; spanMm: number; centre: V3; valve: { valve: string; mm: number }; vessel: { name: string; mm: number } | null };

export function boundaryLoops(m: WorldMesh): V3[][] {
  const key = (i: number) => [0, 1, 2].map((k) => Math.round(m.positions[i * 3 + k]! * 1e5)).join(",");
  const weld = new Map<string, number>();
  const at: V3[] = [];
  const id = new Uint32Array(m.positions.length / 3);
  for (let i = 0; i < id.length; i++) {
    const k = key(i);
    if (!weld.has(k)) {
      weld.set(k, at.length);
      at.push([m.positions[i * 3]!, m.positions[i * 3 + 1]!, m.positions[i * 3 + 2]!]);
    }
    id[i] = weld.get(k)!;
  }
  const count = new Map<string, [number, number, number]>();
  for (let t = 0; t < m.index.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = id[m.index[t + e]!]!;
      const b = id[m.index[t + ((e + 1) % 3)]!]!;
      if (a === b) continue;
      const k = a < b ? `${a},${b}` : `${b},${a}`;
      const c = count.get(k);
      count.set(k, c ? [c[0], c[1], c[2] + 1] : [a, b, 1]);
    }
  const adj = new Map<number, number[]>();
  for (const [a, b, n] of count.values()) {
    if (n !== 1) continue;
    adj.set(a, [...(adj.get(a) ?? []), b]);
    adj.set(b, [...(adj.get(b) ?? []), a]);
  }
  // Connected components of the boundary graph (a loop that touches itself stays one loop).
  const seen = new Set<number>();
  const loops: V3[][] = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const stack = [start];
    const verts: number[] = [];
    seen.add(start);
    while (stack.length) {
      const v = stack.pop()!;
      verts.push(v);
      for (const w of adj.get(v)!) if (!seen.has(w)) (seen.add(w), stack.push(w));
    }
    loops.push(verts.map((v) => at[v]!));
  }
  return loops;
}

async function main() {
  const rows = (JSON.parse(readFileSync(resolve(repo, "content/vessel-ids.json"), "utf8")) as Row[]).filter((r) => r.layer === "heart");
  const audit = JSON.parse(readFileSync(resolve(repo, "assets/audit/vessels.json"), "utf8")) as Audit;
  const meshes = await readNodeMeshes(glb);
  const valves = new Map<string, V3[]>();
  for (const r of rows) if (r.valve && meshes.has(r.id)) valves.set(r.valve, [...(valves.get(r.valve) ?? []), mean(pointsOf(meshes.get(r.id)!))]);
  const valveCentres = [...valves].map(([v, cs]) => [v, mean(cs)] as const);
  const ends = Object.values(audit.objects)
    .filter((o) => GREAT.includes(o.name))
    .flatMap((o) => (o.ends ?? []).map((e) => ({ name: o.name, at: e })));
  const missing = GREAT.filter((n) => !ends.some((e) => e.name === n));
  const parts: Record<string, Loop[]> = {};
  for (const r of rows) {
    const m = meshes.get(r.id);
    if (!m) continue;
    const loops = boundaryLoops(m).map((ps): Loop => {
      const centre = mean(ps);
      let span = 0;
      for (const p of ps) for (const q of ps) span = Math.max(span, len(sub(p, q)));
      const near = valveCentres.map(([v, c]) => ({ valve: v, mm: mm(len(sub(c, centre))) })).sort((a, b) => a.mm - b.mm)[0]!;
      const vessel = ends.map((e) => ({ name: e.name, mm: mm(len(sub(e.at, centre))) })).sort((a, b) => a.mm - b.mm)[0] ?? null;
      return { edges: ps.length, spanMm: mm(span), centre: centre.map((x) => Math.round(x * 10000) / 10000) as V3, valve: near, vessel };
    });
    if (loops.length) parts[r.id] = loops.sort((a, b) => b.edges - a.edges);
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ generatedBy: "src/systems/cardiovascular/mapping/shots/loops.ts", glb: process.argv[2] ?? "public/models/heart-high.glb", valveCentres: Object.fromEntries(valveCentres), vesselEndsMissing: missing, parts }, null, 1) + "\n");
  for (const [id, ls] of Object.entries(parts)) for (const l of ls) console.log(id, l.edges, `span ${l.spanMm} mm`, `valve ${l.valve.valve} ${l.valve.mm} mm`, l.vessel ? `vessel ${l.vessel.name} ${l.vessel.mm} mm` : "");
  if (missing.length) console.log("no ends for", missing.join(", "));
}

function pointsOf(m: WorldMesh): V3[] {
  const ps: V3[] = [];
  for (let i = 0; i < m.positions.length; i += 3) ps.push([m.positions[i]!, m.positions[i + 1]!, m.positions[i + 2]!]);
  return ps;
}

await main();
