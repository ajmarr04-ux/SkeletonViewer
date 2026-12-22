/**
 * Drawn-nerve pilot: relaxes each route of `routes.ts` clear of the solid structures round it.
 *
 *   npx tsx src/systems/nervous/mapping/pilot/route.ts
 *
 * Points every 2 mm on a Catmull-Rom curve; each step smooths, pulls gently back to the
 * drawn curve, and pushes any point inside (or within the clearance of) a structure out
 * through its nearest surface. A nerve may enter the structures named in `ENTERS` (its
 * target), and the ends stay where drawn. Writes .cache/nerve-pilot/{drawn,meshes}.json and
 * prints what still overlaps. Measure only: nothing goes to `public/`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { BufferAttribute, Box3, BufferGeometry, CatmullRomCurve3, DoubleSide, Ray, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh";
import { layerNodeMeshes } from "../../../../../scripts/lib/layer-models";
import type { WorldMesh } from "../../../../../scripts/lib/glb-points";
import type { LayerId } from "../../../registry";
import { ROUTES } from "./routes";

const STEP = 0.002;
const GAP = 0.0012;
/** The furthest one step pushes a point, and the furthest a point may end from the drawn curve. */
const PUSH = 0.0006;
const STRAY = 0.007;
const LAYERS = ["bones", "muscles", "arteries", "veins", "heart", "organs"] as LayerId[];
const ENTERS: Record<string, RegExp> = {
  phrenic: /^diaphragm/,
  recurrent: /crico|laryn|pharyn|thyro/,
  inferior_gluteal: /^gluteus_maximus/,
};

type Solid = { id: string; box: Box3; bvh: MeshBVH; mesh: WorldMesh };
const solids: Solid[] = [];
const drawnBox = new BufferGeometry().setFromPoints(ROUTES.flatMap((r) => r.splines.flat().map((p) => new Vector3(...p).multiplyScalar(0.001))));
drawnBox.computeBoundingBox();
for (const layer of LAYERS)
  for (const [id, mesh] of await layerNodeMeshes(layer, "high")) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(mesh.positions, 3));
    g.setIndex(new BufferAttribute(mesh.index, 1));
    g.computeBoundingBox();
    if (g.boundingBox!.intersectsBox(drawnBox.boundingBox!)) solids.push({ id, box: g.boundingBox!, bvh: new MeshBVH(g), mesh });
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

const drawn: Record<string, { r: number; s: [number, number, number][][] }> = {};
for (const route of ROUTES) {
  const r = route.radiusMm / 1000;
  const enters = Object.entries(ENTERS).find(([k]) => route.id.startsWith(k))![1];
  const avoid = solids.filter((s) => !enters.test(s.id));
  const main: Vector3[][] = [];
  route.splines.forEach((pts, k) => {
    const drawnPts = pts.map((p) => new Vector3(...p).multiplyScalar(0.001));
    if (k > 0 && main[0]) {
      // A branch starts, and a root ends, on the relaxed trunk where it was drawn meeting it.
      for (const e of [0, drawnPts.length - 1]) {
        const i = route.splines[0]!.findIndex((q) => q.every((c, j) => c === pts[e]![j]));
        if (i > 0) drawnPts[e] = main[0].reduce((a, b) => (b.distanceTo(drawnPts[e]!) < a.distanceTo(drawnPts[e]!) ? b : a)).clone();
      }
    }
    const curve = new CatmullRomCurve3(drawnPts, false, "centripetal");
    const count = Math.max(4, Math.round(curve.getLength() / STEP));
    const home = curve.getSpacedPoints(count);
    const pos = home.map((p) => p.clone());
    const reach = new Box3().setFromPoints(home).expandByScalar(STRAY + 0.002);
    const near = avoid.filter((s) => s.box.intersectsBox(reach));
    for (let step = 0; step < 160; step++) {
      const last = step > 130;
      for (let i = 1; i < pos.length - 1; i++) {
        const p = pos[i]!;
        // Smoothed over two points each way, so a push off one bump doesn't leave a kink.
        const mid = pos[i - 1]!.clone().add(pos[i + 1]!);
        if (i > 1 && i < pos.length - 2) mid.add(pos[i - 2]!).add(pos[i + 2]!).multiplyScalar(0.25);
        else mid.multiplyScalar(0.5);
        // The last steps mostly push, so smoothing can't sink the nerve back in.
        if (!last) p.lerp(mid, 0.5).lerp(home[i]!, 0.02);
        else p.lerp(mid, 0.2);
        for (const s of near) {
          const c = signed(s, p, 0.008);
          if (c && c.d < r + GAP) p.addScaledVector(c.out, Math.min(PUSH, r + GAP - c.d));
        }
        const off = p.clone().sub(home[i]!);
        if (off.length() > STRAY) p.copy(home[i]!).addScaledVector(off.normalize(), STRAY);
      }
    }
    main.push(pos);
  });
  drawn[route.id] = { r, s: main.map((s) => s.map((p) => p.toArray().map((c) => +c.toFixed(6)) as [number, number, number])) };
  const mm = main.reduce((t, s) => t + s.slice(1).reduce((u, p, i) => u + p.distanceTo(s[i]!), 0), 0) * 1000;
  const over = new Map<string, { n: number; deep: number }>();
  let points = 0;
  for (const s of main)
    for (const p of s) {
      points++;
      for (const solid of avoid) {
        const c = signed(solid, p, 0.008);
        if (c && c.d < r) {
          if (process.argv.includes("--where") && c.d < -0.001) console.log("  ", solid.id, p.toArray().map((v) => Math.round(v * 1000)), (c.d * 1000).toFixed(1));
          const o = over.get(solid.id) ?? { n: 0, deep: 0 };
          over.set(solid.id, { n: o.n + 1, deep: Math.max(o.deep, r - c.d) });
        }
      }
    }
  const turn = Math.max(...main.flatMap((s) => s.slice(1, -1).map((p, i) => (p.clone().sub(s[i]!).angleTo(s[i + 2]!.clone().sub(p)) * 180) / Math.PI)));
  console.log(`${route.id}: ${mm.toFixed(0)} mm, sharpest turn ${turn.toFixed(0)}° per 2 mm; overlaps (points of ${points}): ${[...over].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k} ${v.n} (${(v.deep * 1000).toFixed(1)} mm)`).join(", ") || "none"}`);
}
// Do the source's own organs overlap where the nerves pass? (The left lung and the heart.)
for (const [a, b] of [["left_ventricle", "superior_lobe_lung_left"], ["right_atrium", "middle_lobe_lung_right"]] as const) {
  const [A, B] = [a, b].map((id) => solids.find((s) => s.id === id)!) as [Solid, Solid];
  let deep = 0;
  for (let i = 0; i < A.mesh.positions.length; i += 3 * 7) deep = Math.max(deep, -(signed(B, new Vector3().fromArray(A.mesh.positions, i), 0.03)?.d ?? 0));
  console.log(`source overlap: ${a} up to ${(deep * 1000).toFixed(1)} mm inside ${b}`);
}
mkdirSync(".cache/nerve-pilot", { recursive: true });
writeFileSync(".cache/nerve-pilot/drawn.json", JSON.stringify(drawn));
writeFileSync(".cache/nerve-pilot/meshes.json", JSON.stringify(Object.fromEntries(solids.map((s) => [s.id, { p: Array.from(s.mesh.positions, (c) => +c.toFixed(5)), i: Array.from(s.mesh.index) }]))));
