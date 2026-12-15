// Body-region membership (M13 plan decision 4, step 2).
//   npm run regions                        volumes, then membership: writes
//                                          assets/build/located-in.json and REPORT-regions.md
//   npm run regions:membership -- --check  fails if located-in.json is stale (in `npm run check`)
// Reads assets/build/region-volumes.json, content/regions/overrides.json, every
// layer's high-LOD model (vertex shares) and build manifest (triangle totals),
// and, for the structures without a mesh, the relationship graph (tier 1).
// Every layer's ID file the registry names is read; a fine region's `admits`
// (M16 CP) limits it to the listed systems' structures; cavity precedence
// (M20 DR) drops the walls and limbs of a structure over the threshold in a cavity.
// A curve-built structure is placed by its centreline samples (M21 EB,
// SPEC-circulatory §5.2: the file beside its layer's manifest), so a tube's
// radius can't spill it into a neighbouring region; its home is the samples' too.
// `--manifests <dir>` reads the samples from a build's manifests (with --from-build).
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createGraph } from "../../src/graph/graph";
import { tierEngine } from "../../src/graph/query";
import {
  admittedMask,
  admitsSystem,
  applyOverrides,
  cavityMask,
  checkOverrides,
  inheritAll,
  memberIndices,
  regionTester,
  round3,
  triangleTotals,
  vertexShares,
  type LocatedInFile,
  type Overrides,
  type StructureMembership,
} from "../../src/regions/membership";
import type { RegionVolumes } from "../../src/regions/volume";
import { EDGE_TYPES, hasTier, indexRank, LAYER_IDS, REGIONS, layerLabel, tierContext, type LayerId } from "../../src/systems/registry";
import { compileGraphFromDisk, root } from "../lib/content-files";
import { fromBuildArg, layerCentrelinePoints, layerModelLabel, layerNodePoints, manifestsArg } from "../lib/layer-models";
import { manifestPath, meshLayers, regionRows, structureSystems } from "../lib/region-files";

const VOLUMES = REGIONS.volumesFile;
const OVERRIDES = "content/regions/overrides.json";
const OUT = REGIONS.membershipFile;
const REPORT = "assets/build/REPORT-regions.md";
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const volumesText = read(VOLUMES);
const overridesText = read(OVERRIDES);
const volumes = JSON.parse(volumesText) as RegionVolumes;
const overrides = JSON.parse(overridesText) as Overrides;
const regionOrder = volumes.regions.map((r) => r.key);
const coarseKeys = volumes.coarse.map((c) => c.key);
const coarse = volumes.coarse.map((c) => ({ key: c.key, regions: volumes.regions.filter((r) => r.coarse === c.key).map((r) => r.key) }));

const rows = regionRows();
const layerOf = meshLayers();
/** Every structure → its layer (with or without a mesh), for the report. */
const anyLayer = new Map<string, LayerId>(rows.map((r) => [r.id, r.layer]));
const allIds = rows.map((r) => r.id);
const errors = checkOverrides(overrides, (id) => allIds.includes(id), new Set(regionOrder));

// Region `admits` (M16 CP): per system, which fine regions take its structures.
const systemOf = structureSystems();
const regionByKey = new Map(volumes.regions.map((r) => [r.key, r]));
const masks = new Map<string, boolean[]>();
const maskOf = (id: string) => {
  const s = systemOf.get(id)!;
  if (!masks.has(s)) masks.set(s, admittedMask(volumes.regions, s));
  return masks.get(s)!;
};
const admitted = (id: string, region: string) => admitsSystem(regionByKey.get(region) ?? {}, systemOf.get(id)!);
/** Structures with a mesh whose vertices reach only regions that don't admit them: no located_in (decision 9), listed in the report. */
const notAdmitted: string[] = [];

// 1. Structures with a mesh: vertex shares in every layer's high-LOD file.
const test = regionTester(volumes.regions);
const cavities = cavityMask(volumes.regions);
const out = new Map<string, StructureMembership>();
/** A new chunked layer's first build (M21 DZ): its raw single file from the build directory. */
const fromBuild = fromBuildArg(process.argv);
const manifestsDir = manifestsArg(process.argv);
const t0 = performance.now();
let vertices = 0;
let samples = 0;
for (const layer of LAYER_IDS) {
  const pts = await layerNodePoints(layer, "high", fromBuild);
  const lines = layerCentrelinePoints(layer, manifestsDir);
  for (const [id, l] of layerOf) {
    if (l !== layer) continue;
    if (!pts.has(id)) {
      errors.push(`${id}: no node in ${layerModelLabel(layer, "high", fromBuild)}`);
      continue;
    }
    const line = lines.get(id);
    const p = line ?? pts.get(id)!;
    if (line) samples += line.length / 3;
    else vertices += p.length / 3;
    const { shares, home } = vertexShares(p, volumes.regions, coarseKeys, test);
    const touched = Object.fromEntries(shares.flatMap((s, k) => (round3(s) > 0 ? [[regionOrder[k]!, round3(s)]] : [])));
    const regions = memberIndices(shares, volumes.threshold, maskOf(id), cavities).map((k) => regionOrder[k]!);
    if (regions.length === 0 && shares.some((s) => s > 0)) notAdmitted.push(id);
    out.set(id, { regions, shares: touched, home, ...(line ? { by: "centreline" as const } : {}) });
  }
  for (const id of lines.keys()) if (layerOf.get(id) !== layer) errors.push(`${id}: centreline samples in ${layer}'s file, but not a ${layer} structure with a mesh`);
}
const seconds = ((performance.now() - t0) / 1000).toFixed(1);
errors.push(...applyOverrides(out, overrides, regionOrder, (id) => layerOf.has(id), admitted));

// 2. Structures without a mesh inherit (decision 4): parts first, then tier-1 neighbours.
const graph = createGraph(EDGE_TYPES);
graph.add("all", compileGraphFromDisk().edges);
const kinds = new Map(rows.map((r) => [r.id, r.kind]));
const engine = tierEngine(tierContext(graph, { kindOf: (id) => kinds.get(id), rank: indexRank(rows) }));
const noMesh = rows.filter((r) => !layerOf.has(r.id));
inheritAll(noMesh, (id) => engine.evaluate(id, "t1") ?? [], out, regionOrder, admitted);
errors.push(...applyOverrides(out, overrides, regionOrder, (id) => !layerOf.has(id), admitted));
const notAdmittedSet = new Set(notAdmitted);
/**
 * Structures without a mesh left with no region, for a reason the regions can't
 * fix (M16 CQ): every part is itself not admitted (the liver while no region
 * admits the organs where its segments are), or it has no parts and its tier 1
 * reaches nothing (its kind has no tier-1 rule, as the organs until M17 CX, or
 * its relationships aren't written yet: the ileum, rectum and anal canal until
 * their files say what they're continuous with). Listed in the report (M17 plan
 * decision 9: listed, not forced); any other no-mesh structure without a region
 * is an error, as before.
 */
const unplaced: { id: string; why: string }[] = [];
for (const r of noMesh) {
  if (out.get(r.id)!.regions.length > 0) continue;
  if (r.parts?.length && r.parts.every((p) => notAdmittedSet.has(p) || (!layerOf.has(p) && unplaced.some((u) => u.id === p)))) unplaced.push({ id: r.id, why: "every part is not admitted" });
  else if (!r.parts?.length && !hasTier(r.kind, "t1")) unplaced.push({ id: r.id, why: "no parts, and its kind has no tier-1 rule to inherit through" });
  else if (!r.parts?.length && (engine.evaluate(r.id, "t1") ?? []).length === 0) unplaced.push({ id: r.id, why: "no parts, and its tier 1 reaches nothing yet (no relationship written)" });
}
const unplacedSet = new Set(unplaced.map((u) => u.id));
for (const id of allIds)
  if (out.get(id)!.regions.length === 0 && !notAdmittedSet.has(id) && !unplacedSet.has(id)) errors.push(`${id}: no region (${layerOf.has(id) ? "no vertex in any volume" : "nothing to inherit from"})`);
for (const k of regionOrder) if (![...out.values()].some((m) => m.regions.includes(k))) errors.push(`region ${k}: contains no structure`);

// 3. Triangle totals per layer, LOD and region, from the build manifests.
type Manifest = { objects: Record<string, { lods: Record<"high" | "low", { tris: number }> }> };
const triangles: LocatedInFile["triangles"] = {};
for (const layer of LAYER_IDS) {
  const m = JSON.parse(read(manifestPath(layer))) as Manifest;
  const ids = [...layerOf].filter(([, l]) => l === layer).map(([id]) => id);
  const tris = (lod: "high" | "low") => (id: string) => m.objects[id]?.lods[lod]?.tris ?? 0;
  triangles[layer] = triangleTotals(ids, (id) => out.get(id)!.regions, { high: tris("high"), low: tris("low") }, coarse);
}

if (errors.length) {
  console.error(`regions: ${errors.length} problem(s):\n  ${errors.join("\n  ")}`);
  process.exit(1);
}

const file: LocatedInFile = {
  $comment: `Generated by scripts/regions/membership.ts from ${VOLUMES}, ${OVERRIDES} and the layers' high-LOD models (npm run regions). Do not edit.`,
  threshold: volumes.threshold,
  sourceHash: createHash("sha256").update(volumesText).update("\0").update(overridesText).digest("hex"),
  regions: regionOrder,
  coarse,
  structures: Object.fromEntries(allIds.map((id) => [id, out.get(id)!])),
  triangles,
};
// One structure per line: readable diffs.
const json =
  "{\n" +
  Object.entries(file)
    .map(([k, v]) =>
      k === "structures"
        ? `"structures": {\n${Object.entries(v as Record<string, unknown>).map(([id, m]) => `  ${JSON.stringify(id)}: ${JSON.stringify(m)}`).join(",\n")}\n}`
        : `${JSON.stringify(k)}: ${JSON.stringify(v)}`,
    )
    .join(",\n") +
  "\n}\n";

// ------------------------------------------------------------ the report
const byLine = allIds.filter((id) => out.get(id)!.by === "centreline");
const stepsText = [...new Set(LAYER_IDS.flatMap((l) => {
  const m = JSON.parse(read(manifestPath(l))) as { centrelines?: { stepM: number } };
  return m.centrelines ? [`${m.centrelines.stepM * 1000} mm`] : [];
}))].join(" or ") || "step";
function report(): string {
  const name = new Map([...volumes.regions.map((r) => [r.key, r.name] as const), ...volumes.coarse.map((c) => [c.key, c.name] as const)]);
  const layerOfAny = (id: string): LayerId | undefined => anyLayer.get(id);
  const lines: string[] = [
    "# Body-region membership (M13 BL)",
    "",
    `Generated by \`npm run regions\` (scripts/regions/membership.ts). Threshold ${volumes.threshold * 100} %: a structure is \`located_in\` every fine region holding at least that share of its high-LOD vertices, else its single best. ${allIds.length} structures (${layerOf.size} with a mesh, ${vertices.toLocaleString("en")} vertices, ${seconds} s), ${regionOrder.length} fine regions.`,
    "",
    `Curve-built structures (M21 EB, SPEC-circulatory §5.2): ${byLine.length} are placed by their centreline samples instead of their mesh vertices (${samples.toLocaleString("en")} samples, every ${stepsText}), so a tube's radius doesn't spill into a neighbouring region; their shares and home are the samples'.`,
    "",
    `Region \`admits\` (M16 CP): ${volumes.regions.some((r) => r.admits) ? volumes.regions.filter((r) => r.admits).map((r) => `\`${r.key}\` ${r.admits!.join(", ")}`).join("; ") + "; every other region admits every system." : "none; every region admits every system."}`,
    "",
    `Cavity precedence (M20 DR): a structure over the threshold in a cavity (${volumes.regions.filter((r) => r.cavity).map((r) => `\`${r.key}\``).join(", ")}) is not placed in the regions that yield to cavities (${volumes.regions.filter((r) => r.yieldsToCavity).length} walls, back and limb regions) that also admit its system.`,
    "",
    "## Members per region",
    "",
    `| Region | Coarse | ${LAYER_IDS.map(layerLabel).join(" | ")} | Triangles (high) |`,
    `| --- | --- | ${LAYER_IDS.map(() => "---:").join(" | ")} | ---: |`,
  ];
  for (const r of volumes.regions) {
    const counts = LAYER_IDS.map((l) => allIds.filter((id) => layerOfAny(id) === l && out.get(id)!.regions.includes(r.key)).length);
    const tris = LAYER_IDS.reduce((s, l) => s + triangles[l]!.high[r.key]!, 0);
    lines.push(`| ${r.name} (\`${r.key}\`) | ${name.get(r.coarse)} | ${counts.join(" | ")} | ${tris.toLocaleString("en")} |`);
  }
  lines.push("", "Coarse regions (each structure once):", "", `| Coarse | ${LAYER_IDS.map(layerLabel).join(" | ")} | Triangles high | Triangles low |`, `| --- | ${LAYER_IDS.map(() => "---:").join(" | ")} | ---: | ---: |`);
  for (const c of coarse) {
    const counts = LAYER_IDS.map((l) => allIds.filter((id) => layerOfAny(id) === l && out.get(id)!.regions.some((k) => c.regions.includes(k))).length);
    const hi = LAYER_IDS.reduce((s, l) => s + triangles[l]!.high[c.key]!, 0);
    const lo = LAYER_IDS.reduce((s, l) => s + triangles[l]!.low[c.key]!, 0);
    lines.push(`| ${name.get(c.key)} | ${counts.join(" | ")} | ${hi.toLocaleString("en")} | ${lo.toLocaleString("en")} |`);
  }
  const homes = new Map<string, number>();
  for (const id of layerOf.keys()) homes.set(out.get(id)!.home!, (homes.get(out.get(id)!.home!) ?? 0) + 1);
  lines.push("", `Home coarse region (decision 9, the chunk a structure would go in): ${coarse.map((c) => `${c.key} ${homes.get(c.key) ?? 0}`).join(", ")}.`);

  const many = allIds.filter((id) => layerOf.has(id) && out.get(id)!.regions.length >= 4);
  lines.push("", `## Structures in four or more regions (${many.length})`, "", "| Structure | Regions (share) |", "| --- | --- |");
  for (const id of many) {
    const m = out.get(id)!;
    lines.push(`| \`${id}\` | ${m.regions.map((k) => `${k} ${Math.round((m.shares?.[k] ?? 0) * 100)} %`).join(", ")} |`);
  }
  lines.push("", `## Overrides (${overrides.add.length} added, ${overrides.remove.length} removed)`, "");
  if (overrides.add.length + overrides.remove.length === 0) lines.push("None.");
  else {
    lines.push("| | Structure | Region | Share | Reason |", "| --- | --- | --- | ---: | --- |");
    for (const [what, list] of [["add", overrides.add], ["remove", overrides.remove]] as const)
      for (const x of list) lines.push(`| ${what} | \`${x.id}\` | ${x.region} | ${Math.round((out.get(x.id)!.shares?.[x.region] ?? 0) * 100)} % | ${x.reason} |`);
  }
  lines.push("", `## Not admitted (${notAdmitted.length})`, "", "Structures with a mesh whose vertices lie only in regions whose `admits` leaves out their system: no `located_in` (never a forced region).", "");
  if (notAdmitted.length === 0) lines.push("None.");
  else {
    lines.push("| Structure | System | Regions reached (share) |", "| --- | --- | --- |");
    for (const id of notAdmitted) {
      const m = out.get(id)!;
      lines.push(`| \`${id}\` | ${systemOf.get(id)} | ${Object.entries(m.shares ?? {}).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(", ")} |`);
    }
  }
  lines.push("", `## Not placed (structures without a mesh: ${unplaced.length})`, "", "No region to inherit: every part is not admitted, or no parts and no tier-1 rule (see `unplaced` in scripts/regions/membership.ts).", "");
  if (unplaced.length === 0) lines.push("None.");
  else {
    lines.push("| Structure | Why |", "| --- | --- |");
    for (const u of unplaced) lines.push(`| \`${u.id}\` | ${u.why} |`);
  }
  const inherited = allIds.filter((id) => out.get(id)!.inherited);
  lines.push("", `## Inherited (structures without a mesh: ${inherited.length})`, "", "| Structure | From | Regions |", "| --- | --- | --- |");
  for (const id of inherited) {
    const m = out.get(id)!;
    lines.push(`| \`${id}\` | ${m.inherited}: ${m.from!.join(", ")} | ${m.regions.join(", ")} |`);
  }
  return lines.join("\n") + "\n";
}

const summary = `${allIds.length} structures, ${[...out.values()].reduce((s, m) => s + m.regions.length, 0)} located_in edges, ${overrides.add.length + overrides.remove.length} overrides${notAdmitted.length ? `, ${notAdmitted.length} not admitted` : ""}${unplaced.length ? `, ${unplaced.length} not placed` : ""}`;
if (process.argv.includes("--check")) {
  if (read(OUT) !== json) {
    const committed = JSON.parse(read(OUT)) as LocatedInFile;
    const why = committed.sourceHash !== file.sourceHash ? "region-volumes.json or overrides.json changed since it was generated" : "the memberships differ (a model, the IDs or the code changed)";
    console.error(`${OUT} is stale (${why}). Run: npm run regions`);
    process.exit(1);
  }
  console.log(`${OUT}: up to date (${summary})`);
} else {
  writeFileSync(join(root, OUT), json);
  writeFileSync(join(root, REPORT), report());
  console.log(`wrote ${OUT} and ${REPORT}: ${summary} (${seconds} s for ${vertices.toLocaleString("en")} vertices)`);
}
