// Neighbours from geometry (SPEC-organs §6.3; M17 plan decision 6).
//   npm run adjacency               measures every system whose content half has
//                                   `adjacency`: writes its edge file and report
//   npm run adjacency -- --check    fails if an edge file is stale (in `npm run check`)
// Generic: the system's content half names the source layers, the files, the
// thresholds and the report's sanity checks; this script names none. Reads
// every layer's committed high-LOD model (no Blender) and the ID files.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AdjacencySpec, AdjacencyTarget } from "../../src/systems/contentTypes";
import { SYSTEM_CONTENT } from "../../src/systems/registry.content";
import { LAYER_IDS, layerLabel, systemOfLayer, type LayerId } from "../../src/systems/registry";
import { applyAdjacencyOverrides, measureAdjacency, probePair, type AdjacencyOverrides, type AdjacencyPair } from "../lib/adjacency";
import { root } from "../lib/content-files";
import type { WorldMesh } from "../lib/glb-points";
import { layerModelLabel, layerNodeMeshes } from "../lib/layer-models";
import { regionRows } from "../lib/region-files";

const check = process.argv.includes("--check");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");
const pct = (x: number) => `${Math.round(x * 100)} %`;
const mm = (metres: number) => Math.round(metres * 1e5) / 100;

const rows = regionRows();
const layerOf = new Map<string, LayerId>(rows.map((r) => [r.id, r.layer]));
const kindOf = new Map(rows.map((r) => [r.id, r.kind]));
const partsOf = new Map(rows.map((r) => [r.id, r.parts ?? []]));
const parentOf = new Map(rows.flatMap((r) => (r.parts ?? []).map((p) => [p, r.id] as const)));
const hasMesh = new Set(rows.filter((r) => r.meshAvailable).map((r) => r.id));
/** A structure without a mesh is read as its parts (the lungs, the liver). */
const drawn = (id: string): string[] => (hasMesh.has(id) ? [id] : (partsOf.get(id) ?? []).flatMap(drawn));
/** A structure and its own part (the stomach and its mucosa) are not measured: the part already says so. */
const skip = (a: string, b: string) => parentOf.get(a) === b || parentOf.get(b) === a;

const specs = SYSTEM_CONTENT.flatMap((s) => (s.adjacency ? [{ system: s.id, spec: s.adjacency }] : []));
if (specs.length === 0) {
  console.log("adjacency: no system measures neighbours");
  process.exit(0);
}

// Every layer's high-LOD model, once.
const t0 = performance.now();
const meshes = new Map<string, WorldMesh>();
const problems: string[] = [];
for (const layer of LAYER_IDS) {
  const file = layerModelLabel(layer);
  const nodes = await layerNodeMeshes(layer);
  for (const id of hasMesh) {
    if (layerOf.get(id) !== layer) continue;
    const m = nodes.get(id);
    if (!m) problems.push(`${id}: no node in ${file}`);
    else meshes.set(id, m);
  }
}
const readSeconds = (performance.now() - t0) / 1000;

let failed = problems.length > 0;
for (const { system, spec } of specs) {
  const errors = [...problems];
  for (const l of spec.sources)
    if (!(LAYER_IDS as readonly string[]).includes(l)) errors.push(`${system}: source layer ${l} is not registered`);
    else if (systemOfLayer(l as LayerId) !== system) errors.push(`${system}: source layer ${l} belongs to ${systemOfLayer(l as LayerId)}`);
  const targets = (spec.targets ?? LAYER_IDS).map((t) => (typeof t === "string" ? { layer: t } : t));
  for (const t of targets) {
    if (!(LAYER_IDS as readonly string[]).includes(t.layer)) errors.push(`${system}: target layer ${t.layer} is not registered`);
    for (const k of t.kinds ?? []) if (!rows.some((r) => r.layer === t.layer && r.kind === k)) errors.push(`${system}: no structure of ${t.layer} is a ${k}`);
    for (const id of t.ids ?? []) if (layerOf.get(id) !== t.layer || !hasMesh.has(id)) errors.push(`${system}: target ${id} is not a structure of ${t.layer} with a mesh`);
  }
  const isTarget = (id: string) => targets.some((t) => layerOf.get(id) === t.layer && (!t.kinds || t.kinds.includes(kindOf.get(id)!)) && (!t.ids || t.ids.includes(id)));
  const opts = { distance: spec.distance ?? 0.004, share: spec.share ?? 0.05, samples: spec.samples ?? 4000 };
  const sources = [...meshes.keys()].filter((id) => spec.sources.includes(layerOf.get(id)!));
  const isSource = new Set(sources);
  const overridesText = read(spec.overrides);
  const overrides = JSON.parse(overridesText) as AdjacencyOverrides;
  for (const c of spec.checks ?? []) for (const id of [...c.a, ...c.b]) if (!layerOf.has(id)) errors.push(`${system}: check "${c.label}" names unknown ${id}`);

  const t1 = performance.now();
  // The sources and every structure of a target layer.
  const measuredAgainst = new Map([...meshes].filter(([id]) => isSource.has(id) || isTarget(id)));
  const measured = errors.length ? [] : measureAdjacency(measuredAgainst, sources, opts, skip);
  const seconds = (performance.now() - t1) / 1000;
  const { pairs, removed, errors: overrideErrors } = applyAdjacencyOverrides(measured, overrides, (id) => layerOf.has(id), (id) => spec.sources.includes(layerOf.get(id) ?? ""));
  errors.push(...overrideErrors);
  if (errors.length) {
    console.error(`adjacency (${system}): ${errors.length} problem(s):\n  ${errors.join("\n  ")}`);
    failed = true;
    continue;
  }

  const row = (p: AdjacencyPair & { override?: "add" }) =>
    p.override
      ? { a: p.a, b: p.b, override: p.override }
      : { a: p.a, b: p.b, share: round3(p.share), minMm: mm(p.min), ways: Object.fromEntries(Object.entries(p.ways).map(([id, w]) => [id, [round3(w.share), mm(w.min)]])) };
  const header = {
    $comment: `Generated by scripts/adjacency/compute.ts (npm run adjacency) from the layers' high-LOD models and ${spec.overrides}. Do not edit. A pair: share = the larger share of samples within the distance, minMm = the smallest distance (mm); ways: [share, minMm] per measured way, keyed by the structure whose samples were measured; override: added by hand.`,
    system,
    sources: spec.sources,
    distance: opts.distance,
    share: opts.share,
    samples: opts.samples,
    sourceHash: createHash("sha256").update(overridesText).digest("hex"),
  };
  // One pair per line: readable diffs.
  const json = `{\n${Object.entries(header).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")},\n"pairs": [\n${pairs.map((p) => `  ${JSON.stringify(row(p))}`).join(",\n")}\n]\n}\n`;
  const summary = `${sources.length} source structures, ${pairs.length} pairs (${pairs.filter((p) => isSource.has(p.a) && isSource.has(p.b)).length} between sources), ${overrides.add.length + overrides.remove.length} overrides`;

  if (check) {
    if (read(spec.out) !== json) {
      console.error(`${spec.out} is stale (${(JSON.parse(read(spec.out)) as { sourceHash: string }).sourceHash !== header.sourceHash ? "the overrides changed" : "the pairs differ: a model, the IDs, the settings or the code changed"}). Run: npm run adjacency`);
      failed = true;
    } else console.log(`${spec.out}: up to date (${summary})`);
    continue;
  }
  writeFileSync(join(root, spec.out), json);
  writeFileSync(join(root, spec.report), report(system, spec, opts, sources, measuredAgainst.size, pairs, removed, overrides, seconds));
  console.log(`wrote ${spec.out} and ${spec.report}: ${summary} (${seconds.toFixed(1)} s measuring, ${readSeconds.toFixed(1)} s reading the models)`);
}
if (failed) process.exit(1);

function targetLabel(t: AdjacencyTarget): string {
  if (typeof t === "string") return layerLabel(t as LayerId);
  return `${layerLabel(t.layer as LayerId)}: ${t.kinds ? `kind ${t.kinds.join(", ")}` : `${t.ids?.length ?? "all"} by ID`}`;
}

function round3(x: number) {
  return Math.round(x * 1000) / 1000;
}

// ------------------------------------------------------------ the report
function report(
  system: string,
  spec: AdjacencySpec,
  opts: { distance: number; share: number; samples: number },
  sources: readonly string[],
  against: number,
  pairs: readonly (AdjacencyPair & { override?: "add" })[],
  removed: readonly AdjacencyPair[],
  overrides: AdjacencyOverrides,
  seconds: number,
): string {
  const isSource = new Set(sources);
  const neighbours = new Map<string, { id: string; p: AdjacencyPair & { override?: "add" } }[]>();
  for (const p of pairs)
    for (const [x, y] of [[p.a, p.b], [p.b, p.a]] as const) {
      if (!isSource.has(x)) continue;
      if (!neighbours.has(x)) neighbours.set(x, []);
      neighbours.get(x)!.push({ id: y, p });
    }
  const cell = (p: AdjacencyPair & { override?: "add" }) => (p.override ? "override" : `${pct(p.share)}, ${mm(p.min)} mm`);
  const lines: string[] = [
    `# Neighbours from geometry: ${system} (M17 CV)`,
    "",
    `Generated by \`npm run adjacency\` (scripts/adjacency/compute.ts; SPEC-organs §6.3, M17 plan decision 6). Every structure with a mesh in the source layers (${spec.sources.map((l) => layerLabel(l as LayerId)).join(", ")}; ${sources.length} structures) is measured against every structure with a mesh in ${spec.targets ? `the target layers (${spec.targets.map(targetLabel).join(", ")}; ` : "every layer ("}${against}), on the committed high-LOD models. Two structures are neighbours when the surface of one lies within **${opts.distance * 1000} mm** of at least **${pct(opts.share)}** of the other's vertices (all of them, or ${opts.samples.toLocaleString("en")} evenly strided; three-mesh-bvh closest point, its distance checked). Every pair is measured both ways and kept if either way passes; the pair carries the larger share and the smaller minimum distance. A structure and its own part are not measured. ${pairs.length} pairs; ${seconds.toFixed(1)} s.`,
    "",
    "Shares below are the larger way's; distances are the nearest sample's.",
    "",
    "## Sanity checks (spec §6.3)",
    "",
    "| Check | Structure | Neighbours found (share, nearest) | Result |",
    "| --- | --- | --- | --- |",
  ];
  const near = (x: string, wanted: ReadonlySet<string>) =>
    drawn(x).flatMap((d) => (neighbours.get(d) ?? []).filter((n) => wanted.has(n.id)).map((n) => ({ from: d, ...n })));
  for (const c of spec.checks ?? []) {
    const wanted = new Set(c.b.flatMap(drawn));
    for (const a of c.a) {
      if (c.absent) {
        lines.push(`| ${c.label} | \`${a}\` | not measurable | absent: ${c.absent}${c.question ? ` (QUESTIONS ${c.question})` : ""} |`);
        continue;
      }
      const found = near(a, wanted);
      let text = found.map((f) => `${f.from === a ? "" : `\`${f.from}\` → `}\`${f.id}\` ${cell(f.p)}`).join("; ");
      if (!found.length) {
        // The nearest miss, measured whatever the thresholds: what the QUESTIONS entry quotes.
        const probes = drawn(a).flatMap((x) => [...wanted].map((y) => ({ x, y, m: probePair(meshes.get(x)!, meshes.get(y)!, opts) })));
        const best = probes.sort((p, q) => q.m.share - p.m.share || p.m.min - q.m.min)[0];
        text = best ? `none; nearest \`${best.y}\`: ${pct(best.m.share)} within ${opts.distance * 1000} mm, ${mm(best.m.min)} mm at the closest` : "none (nothing to measure)";
      }
      lines.push(`| ${c.label} | \`${a}\` | ${text} | ${found.length ? (found.every((f) => f.p.override) ? "added by hand (override)" : "found") : `**missing**${c.question ? ` (QUESTIONS ${c.question})` : ""}`} |`);
    }
  }

  lines.push("", "## Pairs per layer", "", "| Source layer | Neighbour layer | Pairs |", "| --- | --- | ---: |");
  const count = new Map<string, number>();
  for (const p of pairs) {
    const [x, y] = isSource.has(p.a) ? [p.a, p.b] : [p.b, p.a];
    const k = `${layerOf.get(x)}\u0000${layerOf.get(y)}`;
    count.set(k, (count.get(k) ?? 0) + 1);
  }
  const order = (k: string) => k.split("\u0000").reduce((s, l) => s * 100 + LAYER_IDS.indexOf(l as LayerId), 0);
  for (const [k, n] of [...count].sort(([a], [b]) => order(a) - order(b))) {
    const [x, y] = k.split("\u0000") as [LayerId, LayerId];
    lines.push(`| ${layerLabel(x)} | ${layerLabel(y)} | ${n} |`);
  }

  const lonely = sources.filter((s) => !neighbours.has(s));
  lines.push("", `## Source structures without a neighbour (${lonely.length})`, "");
  lines.push(lonely.length ? lonely.map((s) => `\`${s}\``).join(", ") : "None.");

  lines.push("", `## Overrides (${overrides.add.length} added, ${overrides.remove.length} removed)`, "");
  if (overrides.add.length + overrides.remove.length === 0) lines.push("None.");
  else {
    lines.push("| | Pair | Measured | Reason |", "| --- | --- | --- | --- |");
    for (const o of overrides.add) lines.push(`| add | \`${o.a}\` ↔ \`${o.b}\` | below the thresholds | ${o.reason} |`);
    for (const o of overrides.remove) {
      const p = removed.find((r) => (r.a === o.a && r.b === o.b) || (r.a === o.b && r.b === o.a));
      lines.push(`| remove | \`${o.a}\` ↔ \`${o.b}\` | ${p ? cell(p) : ""} | ${o.reason} |`);
    }
  }

  const columns = LAYER_IDS.filter((l) => !spec.targets || spec.targets.some((t) => (typeof t === "string" ? t : t.layer) === l) || spec.sources.includes(l));
  lines.push("", "## Every source structure's neighbours", "", `| Structure | ${columns.map(layerLabel).join(" | ")} |`, `| --- | ${columns.map(() => "---").join(" | ")} |`);
  for (const s of sources) {
    const ns = neighbours.get(s) ?? [];
    const cells = columns.map((l) =>
      ns
        .filter((n) => layerOf.get(n.id) === l)
        .sort((x, y) => y.p.share - x.p.share || (x.id < y.id ? -1 : 1))
        .map((n) => `\`${n.id}\` ${n.p.override ? "(override)" : pct(n.p.share)}`)
        .join(", "),
    );
    lines.push(`| \`${s}\` | ${cells.join(" | ")} |`);
  }
  return lines.join("\n") + "\n";
}
