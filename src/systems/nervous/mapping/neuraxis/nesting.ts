/**
 * What lies inside what in the brain, cord, eye and ear, and the decision for each open edge (M26 FE, SPEC-nervous.md §6.2).
 *
 *   npx tsx src/systems/nervous/mapping/neuraxis/nesting.ts   (after measure_holes.py; from the repo root)
 *
 * For each pair whose bounding boxes meet, up to SAMPLES of a structure's vertices are tested against the other's surface, every
 * hole in it closed for the test: `inside`, the share inside; `depth`, how deep the median inside vertex lies (mm); `near`, the share
 * within SHELL_MM of the surface. `hidden` is the share of a structure's outward lines of sight that end on another structure
 * of this layer. Writes assets/build/neuraxis-nesting.json (read by later sessions) and
 * its tables, assets/build/REPORT-neuraxis-geometry.md.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from "three";
import { MeshBVH, type HitPointInfo } from "three-mesh-bvh";
import { sampleIndices } from "../../../../../scripts/lib/adjacency";
import { decideHole, REAL_OPENINGS, relationOf, type Hole } from "./rules";

const SAMPLES = 1000;
const SHELL_MM = 2;
type Raw = { p: number[]; i: number[]; c: number[] };
const data = JSON.parse(readFileSync(".cache/neuraxis-shots/geometry.json", "utf8")) as Record<string, Raw>;
const { walls, winding, sleeves, holes } = JSON.parse(readFileSync(".cache/neuraxis-shots/holes.json", "utf8")) as { walls: Record<string, { faces: number; mm2: number; loopsBefore: number; loopsAfter: number }>; winding: Record<string, { mixedEdges: number; inwards: boolean }>; sleeves: Record<string, number>; holes: Record<string, Omit<Hole, "decision">[]> };
const ids = Object.keys(data).sort();
const parts = ids.map((id) => {
  const { p, i, c } = data[id]!;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex([...i, ...c]);
  g.computeBoundingBox();
  g.computeVertexNormals();
  const n = g.getAttribute("normal");
  const pts = sampleIndices(p.length / 3, SAMPLES).map((k) => ({ at: new Vector3(p[3 * k], p[3 * k + 1], p[3 * k + 2]), n: new Vector3(n.getX(k), n.getY(k), n.getZ(k)) }));
  const box = g.boundingBox!.clone();
  return { id, box, pts, bvh: new MeshBVH(g) };
});

const DIRS = [new Vector3(0.577, 0.211, 0.789), new Vector3(-0.31, 0.93, 0.2), new Vector3(0.12, -0.41, -0.904)].map((d) => d.normalize());
const ray = new Ray();
const insideOf = (bvh: MeshBVH, at: Vector3): boolean => {
  let votes = 0;
  for (const d of DIRS) {
    ray.set(at, d);
    const hits = bvh.raycast(ray, DoubleSide).map((h) => h.distance).sort((x, y) => x - y);
    // One surface hit on the edge two triangles share counts once.
    votes += hits.filter((h, k) => k === 0 || h - hits[k - 1]! > 1e-7).length % 2;
  }
  return votes >= 2;
};
const round = (x: number, d = 2) => Number(x.toFixed(d));

type Row = { a: string; in: string; inside: number; depth: number; near: number; relation: ReturnType<typeof relationOf> };
const rows: Row[] = [];
const target = {} as HitPointInfo;
for (const a of parts)
  for (const b of parts) {
    if (a === b || !a.box.clone().expandByScalar(SHELL_MM / 1000).intersectsBox(b.box)) continue;
    let near = 0;
    const deep: number[] = [];
    for (const { at } of a.pts) {
      if (b.box.distanceToPoint(at) > SHELL_MM / 1000) continue;
      const d = b.bvh.closestPointToPoint(at, target)!.distance * 1000;
      near += Number(d <= SHELL_MM);
      if (b.box.containsPoint(at) && insideOf(b.bvh, at)) deep.push(d);
    }
    const inside = deep.length / a.pts.length;
    const share = near / a.pts.length;
    deep.sort((x, y) => x - y);
    const depth = deep.length ? deep[deep.length >> 1]! : 0;
    const relation = relationOf(inside, share, depth);
    if (relation !== "touching") rows.push({ a: a.id, in: b.id, inside: round(inside), depth: round(depth), near: round(share), relation });
  }

// Lines of sight: from each sampled vertex, outward within the hemisphere of its normal, against every other structure.
const golden = Math.PI * (3 - Math.sqrt(5));
const sphere = Array.from({ length: 32 }, (_, k) => { const y = 1 - (2 * k + 1) / 32; const r = Math.sqrt(1 - y * y); return new Vector3(r * Math.cos(k * golden), y, r * Math.sin(k * golden)); });
const hidden = Object.fromEntries(parts.map((a) => {
  let rays = 0, stopped = 0;
  for (const { at, n } of a.pts.filter((_, k) => k % Math.ceil(a.pts.length / 100) === 0))
    for (const d of sphere) {
      if (d.dot(n) <= 0.2) continue;
      rays++;
      ray.set(at, d);
      stopped += Number(parts.some((b) => b !== a && ray.intersectsBox(b.box) && b.bvh.raycastFirst(ray, DoubleSide)));
    }
  return [a.id, round(rays ? stopped / rays : 0)];
}));

const decided = Object.fromEntries(Object.entries(holes).map(([id, l]) => [id, l.map((h) => ({ ...h, decision: decideHole(id, h) }))]));
const oneRow = (o: unknown) => JSON.stringify(o);
const list = (l: unknown[]) => `[\n  ${l.map(oneRow).join(",\n  ")}\n ]`;
const dict = (o: Record<string, unknown>) => `{\n  ${Object.entries(o).map(([k, v]) => `${oneRow(k)}: ${oneRow(v)}`).join(",\n  ")}\n }`;
writeFileSync("assets/build/neuraxis-nesting.json", `{\n "samples": ${SAMPLES},\n "shellMm": ${SHELL_MM},\n "pairs": ${list(rows)},\n "hidden": ${dict(hidden)},\n "walls": ${dict(walls)},\n "winding": ${dict(winding)},\n "sleeves": ${oneRow(sleeves)},\n "holes": ${dict(decided)}\n}\n`);
console.log(`${rows.length} pairs`, Object.fromEntries(["buried", "partly", "shell"].map((r) => [r, rows.filter((x) => x.relation === r).length])));

// The report. A left and right pair is one row.
const bare = (id: string) => id.replace(/_(left|right)$/, "");
const once = <T,>(l: T[], key: (t: T) => string) => [...new Map(l.map((t) => [key(t), t])).values()];
const table = (head: string[], body: (string | number)[][]) => [`| ${head.join(" | ")} |`, `|${head.map(() => " --- |").join("")}`, ...body.map((r) => `| ${r.join(" | ")} |`)].join("\n");
const of = (relation: Row["relation"]) => once(rows.filter((r) => r.relation === relation), (r) => `${bare(r.a)} ${bare(r.in)}`);
const inOrder = (l: Row[]) => [...new Set(l.map((r) => bare(r.in)))].map((c) => [`\`${c}\``, l.filter((r) => bare(r.in) === c).map((r) => `${bare(r.a)} ${Math.round(r.inside * 100)} %`).join(", ")]);
const holeRows = once(Object.entries(decided), ([id]) => bare(id)).map(([id, l]) => {
  const n = (d: string) => l.filter((h) => h.decision === d).length || "";
  const why = REAL_OPENINGS[bare(id)] ?? (l.some((h) => h.close === "recess") ? "cut end; the lid sits below the rim" : l[0]!.decision === "seam" ? "nothing to close" : l[0]!.edges >= 8 && /cord|tract|fasciculus|nucleus/.test(id) ? "cut end" : "gap in the mesh");
  return [`\`${bare(id)}\``, l.length, l[0]!.across, n("close"), n("open"), n("seam"), why];
});
const total = (d: string) => Object.values(decided).flat().filter((h) => h.decision === d).length;
writeFileSync("assets/build/REPORT-neuraxis-geometry.md", `# The brain, cord, eye and ear: what lies inside what, and every open edge

Generated by \`src/systems/nervous/mapping/neuraxis/nesting.ts\` (M26 FE); don't edit. The findings and pictures are in \`docs/batches/FE/report.md\`, the data in \`neuraxis-nesting.json\`. Left and right are one row.

## Buried: at least 90 % of the vertices inside

${table(["Inside", "Structures"], inOrder(of("buried")))}

## Partly inside: 10 to 90 %

${table(["Inside", "Structures"], inOrder(of("partly")))}

## Shells: at least a third of the vertices within ${SHELL_MM} mm of the other's surface, and none deep inside

${table(["On", "Structures"], inOrder(of("shell").filter((r) => /white_matter_of_cerebral/.test(r.in))))}

Only the shells on the white matter are listed; the other ${of("shell").filter((r) => !/white_matter_of_cerebral/.test(r.in)).length} are neighbours that share a surface.

## Inner sheets taken out

${table(["Structure", "Faces", "Area (mm²)", "Open loops before", "After"], Object.entries(walls).map(([id, w]) => [`\`${id}\``, w.faces, w.mm2, w.loopsBefore, w.loopsAfter]))}

## Wound inwards or both ways in the source

${table(["Structure", "Edges wound both ways", "Inwards"], once(Object.entries(winding), ([id]) => bare(id)).map(([id, w]) => [`\`${bare(id)}\``, w.mixedEdges, w.inwards ? "yes" : ""]))}

## Every open edge, by structure

${total("close")} loops to close, ${total("open")} real openings, ${total("seam")} seams (an edge or a sliver with no gap to close). Each loop is in the data.

${table(["Structure", "Loops", "Widest (mm)", "Close", "Leave open", "Seam", "What it is"], holeRows)}
`);
