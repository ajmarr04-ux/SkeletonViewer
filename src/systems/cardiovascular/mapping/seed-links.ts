/**
 * M22 EE: link seeds for the vessel writers (SPEC-circulatory §6.3, plan decision 2).
 *
 *   npm run vessel-seeds        writes assets/build/vessel-link-seeds.json and REPORT-vessel-seeds.md
 *
 * Measure only, no Blender: every seed is a suggestion the writer confirms from
 * standard anatomy, never copied blindly. For each left or midline artery and
 * vein (the files written; the right side is mirrored):
 *
 * - `parent`: the source's parent object (assets/mapping/vessel-parents.json;
 *   a vessel filed under the other side's parent takes its own side's)
 *   and what the centrelines say (assets/build/centrelines-<layer>.json). Each
 *   free end of the vessel's splines (an end that doesn't meet another spline
 *   of its own) is tested against every other vessel of its layer: it touches
 *   one when it lies within the two radii + 4 mm of that vessel's centreline,
 *   on its side (`side`) or within the same reach of one of its free ends
 *   (`end`). The suggestion is the
 *   source parent when an end touches it (high), the source parent alone
 *   (medium), or the one vessel touched on its side when the source has no
 *   parent (low).
 * - `children`: the vessels whose free ends touch this one (its branches or
 *   tributaries, or what it continues as).
 * - `continuation`: an end meeting another vessel's end that is neither the
 *   source parent, a source child nor a sibling (the same source parent): a
 *   continuation, or a terminal division.
 * - `chambers`: a free end within 10 mm of a heart chamber's surface (the
 *   high-LOD heart model): `arisesFrom` / `opensInto`. Not for the coronary
 *   arteries and cardiac veins, which run on the chambers.
 * - `named`: structures the vessel's name names: a structure's whole name as
 *   words ("Nutrient artery of femur" → femur), or a word of the WORDS table
 *   ("splenic" → spleen). The writer keeps those it supplies or drains.
 * - `contact`: structures whose surface lies within the vessel's radius + 3 mm
 *   of at least 15 % of its centreline samples (top 6; lymph nodes left out). Lying along is not
 *   supplying: the lowest confidence.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Vector3 } from "three";
import { MeshBVH, type HitPointInfo } from "three-mesh-bvh";
import { BufferAttribute, BufferGeometry } from "three";
import { root } from "../../../../scripts/lib/content-files";
import type { WorldMesh } from "../../../../scripts/lib/glb-points";
import { layerNodeMeshes, type CentrelineFile } from "../../../../scripts/lib/layer-models";
import { LAYER_IDS, type LayerId } from "../../registry";

type V3 = [number, number, number];
type Row = { id: string; name: string; kind: string; layer?: string; side: string; group?: string[]; major?: boolean; meshAvailable: boolean; partType?: string };

const readJson = <T>(rel: string): T => JSON.parse(readFileSync(join(root, rel), "utf8")) as T;
const mm = (m: number) => Math.round(m * 1e4) / 10;

const VESSEL_LAYERS = ["arteries", "veins"] as const satisfies readonly LayerId[];
const TOUCH_PAD = 0.004;
const OWN_JOIN = 0.003;
const CHAMBER_REACH = 0.01;
const CONTACT_PAD = 0.003;
const CONTACT_SHARE = 0.15;
const CONTACT_TOP = 6;

// --- the ID tables ---
const vesselRows = readJson<Row[]>("content/vessel-ids.json");
const otherRows: Row[] = [
  ...readJson<Row[]>("content/ids.json").map((r) => ({ ...r, layer: "bones" })),
  ...readJson<Row[]>("content/soft-ids.json"),
  ...readJson<Row[]>("content/organ-ids.json"),
  ...readJson<Row[]>("content/lymph-ids.json"),
  ...vesselRows.filter((r) => r.kind === "heart" || r.kind === "heart_part"),
];
const rowOf = new Map([...vesselRows, ...otherRows].map((r) => [r.id, r]));
const vessels = vesselRows.filter((r) => r.kind === "artery" || r.kind === "vein");
const written = vessels.filter((r) => r.side !== "right");

// --- radii (the audit, by source object) ---
type AuditObject = { name: string; radiusMm?: number };
const audit = readJson<{ objects: AuditObject[] }>("assets/audit/vessels.json").objects;
const radiusByName = new Map(audit.map((o) => [o.name, (o.radiusMm ?? 1) / 1000]));
const mapping = readJson<{ map: Record<string, string[]> }>("assets/mapping/vessel-to-id.json").map;
const radius = (id: string) => Math.max(...(mapping[id] ?? []).map((n) => radiusByName.get(n) ?? radiusByName.get(`(${n})`) ?? 0.001), 0.0005);

// --- the source parents ---
type ParentEntry = { sourceParent?: string; parent?: string | null; parentExcluded?: string; sourceGroup?: string; crossed?: boolean; sides?: Record<string, string | null> };
const parents = readJson<{ parents: Record<string, ParentEntry> }>("assets/mapping/vessel-parents.json").parents;
const sourceChildren = new Map<string, string[]>();
for (const [id, p] of Object.entries(parents)) if (p.parent) sourceChildren.set(p.parent, [...(sourceChildren.get(p.parent) ?? []), id]);

// --- centrelines ---
const splinesOf = new Map<string, V3[][]>();
for (const layer of VESSEL_LAYERS) {
  const manifest = readJson<{ centrelines?: { file: string } }>(`assets/build/manifest-${layer}.json`);
  if (!manifest.centrelines) throw new Error(`manifest-${layer}.json names no centreline file`);
  const file = readJson<CentrelineFile>(`assets/build/${manifest.centrelines.file}`);
  for (const [id, s] of Object.entries(file.structures)) splinesOf.set(id, s);
}

const dist2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
/** The distance from p to a polyline. */
function toPolyline(p: V3, line: V3[]): { d: number } {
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

/** A vessel's free ends: spline ends that don't meet another spline of the same vessel. */
function freeEnds(id: string): V3[] {
  const s = splinesOf.get(id) ?? [];
  const out: V3[] = [];
  s.forEach((line, i) => {
    for (const e of [line[0]!, line[line.length - 1]!]) {
      const own = s.some((other, j) => j !== i && toPolyline(e, other).d < OWN_JOIN);
      if (!own) out.push(e);
    }
  });
  return out;
}

type Box = { min: V3; max: V3 };
const boxOfPoints = (pts: V3[], pad: number): Box => {
  const min: V3 = [Infinity, Infinity, Infinity];
  const max: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of pts) for (let k = 0; k < 3; k++) (min[k] = Math.min(min[k]!, p[k]! - pad)), (max[k] = Math.max(max[k]!, p[k]! + pad));
  return { min, max };
};
const inBox = (p: V3, b: Box) => [0, 1, 2].every((k) => p[k]! >= b.min[k]! && p[k]! <= b.max[k]!);

// --- touches between vessels of a layer ---
type Touch = { id: string; at: "side" | "end"; mm: number };
const touches = new Map<string, Touch[]>();
const ends = new Map<string, V3[]>();
for (const v of vessels) ends.set(v.id, freeEnds(v.id));
for (const v of vessels) {
  const mine = ends.get(v.id)!;
  const found = new Map<string, Touch>();
  for (const w of vessels) {
    if (w.id === v.id || w.layer !== v.layer) continue;
    const lines = splinesOf.get(w.id) ?? [];
    if (lines.length === 0) continue;
    const reach = radius(v.id) + radius(w.id) + TOUCH_PAD;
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
const touchedBy = new Map<string, string[]>();
for (const [id, ts] of touches) for (const t of ts) touchedBy.set(t.id, [...(touchedBy.get(t.id) ?? []), id]);

// --- every non-vessel mesh: the chambers and the contact seeds ---
type Prepared = { id: string; box: Box; mesh: WorldMesh; bvh?: MeshBVH };
const prepared: Prepared[] = [];
for (const layer of LAYER_IDS) {
  if ((VESSEL_LAYERS as readonly string[]).includes(layer)) continue;
  for (const [id, mesh] of await layerNodeMeshes(layer)) {
    const p = mesh.positions;
    const min: V3 = [Infinity, Infinity, Infinity];
    const max: V3 = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) (min[k] = Math.min(min[k]!, p[i + k]!)), (max[k] = Math.max(max[k]!, p[i + k]!));
    prepared.push({ id, box: { min, max }, mesh });
  }
}
const tree = (s: Prepared) => {
  if (!s.bvh) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(s.mesh.positions, 3));
    g.setIndex(new BufferAttribute(s.mesh.index, 1));
    s.bvh = new MeshBVH(g);
  }
  return s.bvh;
};
const hit: HitPointInfo = { point: new Vector3(), distance: 0, faceIndex: 0 };
const q = new Vector3();
const near = (s: Prepared, p: V3, reach: number) => {
  if (![0, 1, 2].every((k) => p[k]! >= s.box.min[k]! - reach && p[k]! <= s.box.max[k]! + reach)) return Infinity;
  q.set(p[0], p[1], p[2]);
  const h = tree(s).closestPointToPoint(q, hit, 0, reach);
  return h ? h.distance : Infinity;
};
const chambers = prepared.filter((s) => rowOf.get(s.id)?.partType === "chamber");

// --- names ---
const STOP = new Set(["artery", "arteries", "vein", "veins", "branch", "branches", "of", "the", "and", "to", "left", "right", "superior", "inferior", "anterior", "posterior", "medial", "lateral", "deep", "superficial", "common", "internal", "external", "trunk", "arch", "plexus", "sinus", "part", "segment", "segmental", "accessory", "middle", "main"]);
/** Words that name a structure by an adjective (the vessel's side picks `_left`/`_right`). */
const WORDS: [RegExp, string[]][] = [
  [/\b(renal|intrarenal)\b|\bof kidney\b/, ["kidney"]],
  [/\bhepatic\b/, ["liver"]],
  [/\bsplenic\b/, ["spleen"]],
  [/\bgastr(ic|o-omental|oduodenal)\b/, ["stomach"]],
  [/\bpancreatic(oduodenal)?\b/, ["pancreas"]],
  [/\b(gastro|pancreatico)?duodenal\b/, ["duodenum"]],
  [/\bjejunal\b/, ["jejunum"]],
  [/\b(ileal|ileocolic)\b/, ["ileum"]],
  [/\bcolic\b/, ["colon"]],
  [/\bappendicular\b/, ["vermiform_appendix"]],
  [/\bsigmoid\b/, ["sigmoid_colon"]],
  [/\b(rectal|anorectal)\b/, ["rectum"]],
  [/\bcystic\b/, ["gallbladder"]],
  [/\bvesical\b/, ["urinary_bladder"]],
  [/\bureteric\b/, ["ureter"]],
  [/\bsuprarenal\b/, ["suprarenal_gland"]],
  [/\bthyroid\b/, ["thyroid_gland"]],
  [/\bparathyroid\b/, ["superior_parathyroid_gland", "inferior_parathyroid_gland"]],
  [/\bthymic\b/, ["thymus"]],
  [/\bpulmonary\b|\bof lung\b|\blingular\b/, ["lung"]],
  [/\bbronchial\b/, ["main_bronchus"]],
  [/\btracheal\b/, ["trachea"]],
  [/\boesophageal\b/, ["oesophagus"]],
  [/\bpharyngeal\b/, ["pharynx"]],
  [/\blingual\b/, ["tongue"]],
  [/\bsublingual\b/, ["sublingual_gland"]],
  [/\bsubmandibular\b/, ["submandibular_gland"]],
  [/\bparotid\b/, ["parotid_gland"]],
  [/\btonsillar\b/, ["palatine_tonsil"]],
  [/\b(coronary|cardiac)\b/, ["left_atrium", "left_ventricle", "right_atrium", "right_ventricle"]],
  [/\bphrenic\b/, ["diaphragm"]],
  [/\bintercostal\b/, ["external_intercostal", "internal_intercostal", "innermost_intercostal"]],
  [/\bgluteal\b/, ["gluteus_maximus", "gluteus_medius", "gluteus_minimus"]],
  [/\bpectoral\b/, ["pectoralis_major", "pectoralis_minor"]],
  [/\bmasseteric\b/, ["masseter"]],
  [/\bdeep temporal\b/, ["temporalis"]],
  [/\bpterygoid\b/, ["lateral_pterygoid", "medial_pterygoid"]],
  [/\bbuccal\b/, ["buccinator"]],
  [/\bsural\b/, ["gastrocnemius", "soleus"]],
  [/\bsubscapular\b/, ["subscapularis"]],
  [/\bsuprascapular\b/, ["supraspinatus", "infraspinatus"]],
  [/\bsternocleidomastoid\b/, ["sternocleidomastoid"]],
];
const sided = (base: string, side: string): string[] => {
  const want = side === "midline" ? [base, `${base}_left`, `${base}_right`] : [base, `${base}_${side}`];
  return want.filter((id) => rowOf.has(id) && rowOf.get(id)!.kind !== "artery" && rowOf.get(id)!.kind !== "vein");
};
const sideOk = (target: Row, side: string) => side === "midline" || target.side === "midline" || target.side === side;
const words = (s: string) => s.toLowerCase().replace(/[(),]/g, " ").split(/\s+/).filter(Boolean);
// A structure's whole name, as words, found in the vessel's name; names that are only stop words ("Body") never match.
const nameTargets = otherRows.filter((r) => r.kind !== "lymph_node" && words(r.name).some((w) => !STOP.has(w) && w.length >= 4));
function named(v: Row): { id: string; by: string }[] {
  const out = new Map<string, string>();
  const n = ` ${words(v.name).join(" ")} `;
  for (const t of nameTargets) {
    if (!sideOk(t, v.side)) continue;
    const tn = words(t.name).join(" ");
    if (n.includes(` ${tn} `)) out.set(t.id, `name: “${t.name}”`);
  }
  const lower = v.name.toLowerCase();
  for (const [re, bases] of WORDS) {
    const m = lower.match(re);
    if (!m) continue;
    for (const b of bases) for (const id of sided(b, v.side)) if (!out.has(id)) out.set(id, `word: “${m[0]}”`);
  }
  return [...out].map(([id, by]) => ({ id, by }));
}

function contact(v: Row): { id: string; share: number }[] {
  const pts = (splinesOf.get(v.id) ?? []).flat();
  if (pts.length === 0) return [];
  const reach = radius(v.id) + CONTACT_PAD;
  const vb = boxOfPoints(pts, reach);
  const out: { id: string; share: number }[] = [];
  for (const s of prepared) {
    if (![0, 1, 2].every((k) => s.box.min[k]! <= vb.max[k]! && vb.min[k]! <= s.box.max[k]!)) continue;
    const t = rowOf.get(s.id);
    if (!t || t.kind === "lymph_node" || !sideOk(t, v.side)) continue;
    let n = 0;
    for (const p of pts) if (near(s, p, reach) <= reach) n++;
    const share = n / pts.length;
    if (share >= CONTACT_SHARE) out.push({ id: s.id, share: Math.round(share * 100) / 100 });
  }
  return out.sort((a, b) => b.share - a.share || a.id.localeCompare(b.id)).slice(0, CONTACT_TOP);
}

// --- the seeds ---
type Seed = {
  kind: string;
  side: string;
  major: boolean;
  parent: { suggest: string | null; confidence: "high" | "medium" | "low" | null; source: string | null; why: string };
  touches: Touch[];
  children: string[];
  continuation: string[];
  chambers: { id: string; mm: number }[];
  named: { id: string; by: string }[];
  contact: { id: string; share: number }[];
};
const seeds: Record<string, Seed> = {};
for (const v of written) {
  const p = parents[v.id];
  // A vessel filed under the other side's parent (QUESTIONS 170) is seeded with its own side's.
  const other = v.side === "left" ? "_right" : "_left";
  const own = p?.crossed && p.parent?.endsWith(other) ? `${p.parent.slice(0, -other.length)}_${v.side}` : null;
  const src = own !== null && rowOf.has(own) ? own : (p?.parent ?? null);
  const ts = touches.get(v.id) ?? [];
  const srcRow = src ? rowOf.get(src) : undefined;
  const srcOk = src !== null && srcRow?.kind === v.kind;
  let parent: Seed["parent"];
  if (srcOk && ts.some((t) => t.id === src)) parent = { suggest: src, confidence: "high", source: src, why: "the source parent, and an end touches it" };
  else if (srcOk) parent = { suggest: src, confidence: "medium", source: src, why: "the source parent; no end touches it" };
  else {
    const sides = ts.filter((t) => t.at === "side");
    const why = src && !srcOk ? `the source parent ${src} is ${srcRow ? `a ${srcRow.kind}` : "not an ID"}` : p?.parentExcluded ? `the source parent is excluded (${p.parentExcluded})` : p?.sourceGroup ? `top of the source group ${p.sourceGroup}` : "no source parent";
    parent = sides.length === 1 ? { suggest: sides[0]!.id, confidence: "low", source: src, why: `${why}; one end touches the side of ${sides[0]!.id}` } : { suggest: null, confidence: null, source: src, why };
  }
  const kids = [...new Set([...(touchedBy.get(v.id) ?? []), ...(sourceChildren.get(v.id) ?? [])])]
    .filter((k) => k !== parent.suggest && rowOf.get(k)?.side !== (v.side === "left" ? "right" : "left"))
    .sort();
  // Siblings meet at their parent's end too (the radial and ulnar arteries): a vessel with the same source parent isn't one.
  const sibling = (id: string) => src !== null && parents[id]?.parent === src;
  const continuation = ts.filter((t) => t.at === "end" && t.id !== src && !(sourceChildren.get(v.id) ?? []).includes(t.id) && !sibling(t.id)).map((t) => t.id);
  // The coronary vessels run on the chambers: theirs are territory (`contact`), not where they arise or open.
  const onHeart = (v.group ?? []).some((g) => g === "coronary" || g === "cardiac");
  const ch = (onHeart ? [] : chambers)
    .map((c) => ({ id: c.id, d: Math.min(...ends.get(v.id)!.map((e) => near(c, e, CHAMBER_REACH))) }))
    .filter((c) => c.d <= CHAMBER_REACH)
    .map((c) => ({ id: c.id, mm: mm(c.d) }));
  seeds[v.id] = { kind: v.kind, side: v.side, major: v.major === true, parent, touches: ts, children: kids, continuation, chambers: ch, named: named(v), contact: contact(v) };
}

// --- write ---
const count = (f: (s: Seed) => boolean) => Object.values(seeds).filter(f).length;
const summary = {
  vessels: written.length,
  noCentreline: written.filter((v) => !splinesOf.has(v.id)).map((v) => v.id),
  parent: { high: count((s) => s.parent.confidence === "high"), medium: count((s) => s.parent.confidence === "medium"), low: count((s) => s.parent.confidence === "low"), none: count((s) => s.parent.confidence === null) },
  withContinuation: count((s) => s.continuation.length > 0),
  withChamber: count((s) => s.chambers.length > 0),
  withNamed: count((s) => s.named.length > 0),
  withContact: count((s) => s.contact.length > 0),
  withNoTerritory: count((s) => s.named.length === 0 && s.contact.length === 0),
};
writeFileSync(
  join(root, "assets/build/vessel-link-seeds.json"),
  JSON.stringify(
    {
      $comment: "Generated by src/systems/cardiovascular/mapping/seed-links.ts (npm run vessel-seeds). Suggestions for the writers (SPEC-circulatory §6.3, M22 plan decision 2): every link is confirmed from standard anatomy, never copied blindly. The method is the script's header.",
      params: { touchPadMm: TOUCH_PAD * 1000, chamberReachMm: CHAMBER_REACH * 1000, contactPadMm: CONTACT_PAD * 1000, contactShare: CONTACT_SHARE },
      summary,
      seeds,
    },
    null,
    1,
  ) + "\n",
);

const lines: string[] = [
  "# Vessel link seeds (M22 EE)",
  "",
  "Generated by `src/systems/cardiovascular/mapping/seed-links.ts` (`npm run vessel-seeds`); the seeds are `assets/build/vessel-link-seeds.json`. Suggestions only: each writer confirms every link from standard anatomy (plan decision 2). The method is the script's header.",
  "",
  `- Vessels seeded (left and midline): **${summary.vessels}**; without a centreline (no geometric seed): ${summary.noCentreline.length ? summary.noCentreline.join(", ") : "none"}.`,
  `- Parent (\`branchOf\` / \`tributaryOf\`): high ${summary.parent.high} (the source parent, touched by an end), medium ${summary.parent.medium} (the source parent alone), low ${summary.parent.low} (the centrelines alone), none ${summary.parent.none}.`,
  `- An end meeting another vessel's end that the source doesn't link (continuation or terminal division): ${summary.withContinuation}.`,
  `- An end within ${CHAMBER_REACH * 1000} mm of a chamber: ${summary.withChamber}.`,
  `- Territory: named ${summary.withNamed}, contact ${summary.withContact}, neither ${summary.withNoTerritory}.`,
  "",
  "## Parents without a high-confidence seed",
  "",
  "| Vessel | Suggestion | Confidence | Why |",
  "| --- | --- | --- | --- |",
  ...Object.entries(seeds)
    .filter(([, s]) => s.parent.confidence !== "high")
    .map(([id, s]) => `| ${id} | ${s.parent.suggest ?? "—"} | ${s.parent.confidence ?? "—"} | ${s.parent.why} |`),
  "",
  "## Chambers",
  "",
  "| Vessel | Chambers within reach |",
  "| --- | --- |",
  ...Object.entries(seeds)
    .filter(([, s]) => s.chambers.length > 0)
    .map(([id, s]) => `| ${id} | ${s.chambers.map((c) => `${c.id} (${c.mm} mm)`).join(", ")} |`),
  "",
];
writeFileSync(join(root, "assets/build/REPORT-vessel-seeds.md"), lines.join("\n"));
console.log(JSON.stringify(summary, null, 1));
