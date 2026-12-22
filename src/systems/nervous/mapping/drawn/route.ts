/**
 * Relaxes each route of `routes.ts` clear of the solid structures round it (M24, QUESTIONS 204).
 *
 *   npx tsx src/systems/nervous/mapping/drawn/route.ts [id…] [--where] [--write]
 *
 * Points every 2 mm on a Catmull-Rom curve; each step smooths, pulls gently back to the drawn
 * curve, and pushes any point inside (or within the clearance of) a structure out through its
 * nearest surface. A nerve may enter the structures its route names, and its ends stay where
 * drawn. The result is thinned to a point every 6 mm, so the shipped curve is smooth, and
 * measured as shipped. `--write` writes content/nerves/drawn.json (all routes only) and
 * assets/audit/REPORT-drawn-nerves.md; the pictures' data goes to .cache/nerve-pilot/.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Box3, BufferAttribute, BufferGeometry, CatmullRomCurve3, DoubleSide, Ray, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh";
import { layerNodeMeshes } from "../../../../../scripts/lib/layer-models";
import type { WorldMesh } from "../../../../../scripts/lib/glb-points";
import type { LayerId } from "../../../registry";
import { SIDED } from "./routes";

const STEP = 0.002;
const GAP = 0.0012;
/** The furthest one step pushes a point, and the furthest a point may end from the drawn curve. */
const PUSH = 0.0006;
const STRAY = 0.007;
const THIN = 3;
const LAYERS = ["bones", "muscles", "arteries", "veins", "heart", "organs", "lymph_nodes"] as LayerId[];

const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith("--"));
const routes = SIDED.filter((r) => !only.length || only.some((o) => r.id.startsWith(o)));
const write = args.includes("--write") && !only.length;

type Solid = { id: string; box: Box3; bvh: MeshBVH; mesh: WorldMesh };
const vec = (p: readonly number[]) => new Vector3(p[0], p[1], p[2]).multiplyScalar(0.001);
const boxes = routes.map((r) => new Box3().setFromPoints(r.splines.flat().map(vec)).expandByScalar(STRAY + 0.004));
const solids: Solid[] = [];
for (const layer of LAYERS)
  for (const [id, mesh] of await layerNodeMeshes(layer, "high")) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(mesh.positions, 3));
    g.setIndex(new BufferAttribute(mesh.index, 1));
    g.computeBoundingBox();
    if (boxes.some((b) => b.intersectsBox(g.boundingBox!))) solids.push({ id, box: g.boundingBox!, bvh: new MeshBVH(g), mesh });
  }

const RAYS = [new Vector3(0.61, 0.52, 0.6), new Vector3(-0.7, 0.33, 0.63), new Vector3(0.12, -0.9, 0.42)].map((d) => new Ray(new Vector3(), d.normalize()));
/** Inside by parity: two of three rays cross the surface an odd number of times. */
function inside(s: Solid, p: Vector3): boolean {
  let odd = 0;
  for (const ray of RAYS) {
    ray.origin.copy(p);
    odd += s.bvh.raycast(ray, DoubleSide).length % 2;
  }
  return odd >= 2;
}
/** Signed distance to a structure (negative inside) and the way out; null beyond `max`. */
function signed(s: Solid, p: Vector3, max: number): { d: number; out: Vector3 } | null {
  if (s.box.distanceToPoint(p) > max) return null;
  const hit = s.bvh.closestPointToPoint(p, undefined, 0, max);
  if (!hit || hit.distance > max) return null;
  const within = s.box.containsPoint(p) && inside(s, p);
  const out = p.clone().sub(hit.point).normalize();
  return within ? { d: -hit.distance, out: out.negate() } : { d: hit.distance, out };
}

function relax(points: Vector3[], r: number, avoid: Solid[]): Vector3[] {
  const curve = new CatmullRomCurve3(points, false, "centripetal");
  const home = curve.getSpacedPoints(Math.max(4, Math.round(curve.getLength() / STEP)));
  const pos = home.map((p) => p.clone());
  const reach = new Box3().setFromPoints(home).expandByScalar(STRAY + 0.002);
  const near = avoid.filter((s) => s.box.intersectsBox(reach));
  for (let step = 0; step < 160; step++) {
    for (let i = 1; i < pos.length - 1; i++) {
      const p = pos[i]!;
      // Smoothed over two points each way, so a push off one bump doesn't leave a kink.
      const mid = pos[i - 1]!.clone().add(pos[i + 1]!);
      if (i > 1 && i < pos.length - 2) mid.add(pos[i - 2]!).add(pos[i + 2]!).multiplyScalar(0.25);
      else mid.multiplyScalar(0.5);
      // The last steps mostly push, so smoothing can't sink the nerve back in.
      if (step <= 130) p.lerp(mid, 0.5).lerp(home[i]!, 0.02);
      else p.lerp(mid, 0.2);
      for (const s of near) {
        const c = signed(s, p, 0.008);
        if (c && c.d < r + GAP) p.addScaledVector(c.out, Math.min(PUSH, r + GAP - c.d));
      }
      const off = p.clone().sub(home[i]!);
      if (off.length() > STRAY) p.copy(home[i]!).addScaledVector(off.normalize(), STRAY);
    }
  }
  const last = pos.length - 1;
  return pos.filter((_, i) => i === 0 || i === last || (i % THIN === 0 && last - i >= THIN / 2));
}

type Out = { radiusMm: number; taper?: number; splines: number[][][] };
const drawn: Record<string, Out> = {};
const rows: string[] = [];
for (const route of routes) {
  const r = route.radiusMm / 1000;
  const avoid = route.along ? [] : solids.filter((s) => !route.enters.test(s.id));
  const done: Vector3[][] = [];
  route.splines.forEach((pts, k) => {
    const v = pts.map(vec);
    // A branch starts (or a root ends) on the relaxed curve where it was drawn meeting it.
    for (const e of [0, pts.length - 1])
      for (let j = 0; j < k; j++) {
        if (!route.splines[j]!.some((q) => q.every((c, a) => c === pts[e]![a]))) continue;
        const target = vec(pts[e]!);
        const on = new CatmullRomCurve3(done[j]!, false, "centripetal").getSpacedPoints(400);
        v[e] = on.reduce((a, b) => (b.distanceTo(target) < a.distanceTo(target) ? b : a)).clone();
        break;
      }
    done.push(route.along ? v : relax(v, r, avoid));
  });
  const { taper } = route;
  drawn[route.id] = { radiusMm: route.radiusMm, ...(taper ? { taper } : {}), splines: done.map((s) => s.map((p) => p.toArray().map((c) => +(c * 1000).toFixed(2)))) };

  // Measured as shipped: 1 mm samples of the thinned curve.
  let length = 0;
  let turn = 0;
  let points = 0;
  let bad = 0;
  const over = new Map<string, { n: number; deep: number }>();
  for (const s of done) {
    const c = new CatmullRomCurve3(s, false, "centripetal");
    const samples = c.getSpacedPoints(Math.max(2, Math.round(c.getLength() / 0.001)));
    length += c.getLength() * 1000;
    for (let i = 2; i < samples.length - 2; i++) turn = Math.max(turn, (samples[i]!.clone().sub(samples[i - 2]!).angleTo(samples[i + 2]!.clone().sub(samples[i]!)) * 180) / Math.PI);
    if (route.along) continue;
    for (const p of samples) {
      points++;
      let worst = 0;
      for (const solid of avoid) {
        const hit = signed(solid, p, 0.008);
        if (!hit || hit.d >= r) continue;
        const o = over.get(solid.id) ?? { n: 0, deep: 0 };
        over.set(solid.id, { n: o.n + 1, deep: Math.max(o.deep, r - hit.d) });
        worst = Math.max(worst, r - hit.d);
        if (args.includes("--where") && hit.d < -0.001) console.log("  ", solid.id, p.toArray().map((c) => Math.round(c * 1000)).join(","), (hit.d * 1000).toFixed(1));
      }
      if (worst > 0.001) bad++;
    }
  }
  const list = [...over].filter(([, o]) => o.deep > 0.0005).sort((a, b) => b[1].deep - a[1].deep);
  const text = list.map(([id, o]) => `${id} ${(o.deep * 1000).toFixed(1)}`).join(", ");
  console.log(`${route.id}: ${length.toFixed(0)} mm, turn ${turn.toFixed(0)}°, ${points ? Math.round((100 * bad) / points) : 0} % over 1 mm in; ${text || "clear"}`);
  rows.push(`| \`${route.id}\` | ${done.length} | ${length.toFixed(0)} | ${turn.toFixed(0)}° | ${route.along ? "follows the source's curve" : list.slice(0, 5).map(([id, o]) => `\`${id}\` ${(o.deep * 1000).toFixed(1)}`).join(", ") || "none"} |`);
}

const cache = ".cache/nerve-pilot";
mkdirSync(cache, { recursive: true });
const before = existsSync(`${cache}/drawn.json`) && only.length ? (JSON.parse(readFileSync(`${cache}/drawn.json`, "utf8")) as Record<string, Out>) : {};
writeFileSync(`${cache}/drawn.json`, JSON.stringify({ ...before, ...drawn }));
if (!only.length) writeFileSync(`${cache}/meshes.json`, JSON.stringify(Object.fromEntries(solids.map((s) => [s.id, { p: Array.from(s.mesh.positions, (c) => +c.toFixed(5)), i: Array.from(s.mesh.index) }]))));
if (write) {
  const body = Object.entries(drawn).map(([id, d]) => ` ${JSON.stringify(id)}: ${JSON.stringify(d)}`);
  const readme =
    "Generated by src/systems/nervous/mapping/drawn/route.ts from routes.ts: the nerves this project drew because the source has none (QUESTIONS 204). splines: Catmull-Rom (centripetal) control points in glTF millimetres (left = +x, up = +y, front = +z); radiusMm: the tube's radius; taper: its share at both ends.";
  writeFileSync("content/nerves/drawn.json", `{\n"readme": ${JSON.stringify(readme)},\n"nerves": {\n${body.join(",\n")}\n}\n}\n`);
  writeFileSync(
    "assets/audit/REPORT-drawn-nerves.md",
    `# The nerves drawn by this project (M24)\n\nGenerated by \`npm run draw-nerves\` (\`src/systems/nervous/mapping/drawn/route.ts\`). These courses are not the source's: they are the textbook course, placed against the source's structures and pushed clear of them (QUESTIONS 204). Pictures: \`docs/batches/ER/\`.\n\n"Overlap" is how far the tube still reaches into a structure it shouldn't enter, in mm, for overlaps over 0.5 mm (the deepest five). "Turn" is the sharpest bend over 4 mm.\n\n| Nerve | Strands | Length (mm) | Turn | Overlap (mm) |\n| --- | ---: | ---: | ---: | --- |\n${rows.join("\n")}\n\n## Courses\n\n${SIDED.filter((r) => r.id.endsWith("_left")).map((r) => `- \`${r.id.slice(0, -5)}\`: ${r.why}.`).join("\n")}\n`,
  );
}
