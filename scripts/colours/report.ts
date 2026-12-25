// The per-structure colour report (M20 DO).
//   npm run colours:report              writes assets/build/REPORT-colours.md
//   npm run colours:report -- --check   fails if it is stale, or if a touching pair breaks the rule (in `npm run check`)
//   npm run colours:report -- --nudge   prints, for each failing pair, the smallest lightness (then chroma) step that passes
// Generic: every per-structure layer's colour table (`LayerContent.colours`), every system's adjacency file.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseHex, toLab } from "../../src/scene/regionColours";
import { LAYER_IDS, layerColour, partTypeShade, layerDescriptor, layerLabel, systemOfLayer, type LayerId } from "../../src/systems/registry";
import { SYSTEM_CONTENT, layerContent } from "../../src/systems/registry.content";
import type { ColourTable } from "../../src/content/structureColours";
import { crossPairs, measure, TOUCH_DE, TOUCH_DL, touchingPairs, type Coloured, type PairRow } from "../lib/colour-pairs";
import { readAllowedTouches, readIds, readJson, readLayerColours, root } from "../lib/content-files";
import { readLayerIds } from "../lib/index-plugin";

const OUT = "assets/build/REPORT-colours.md";

type Row = { id: string; name?: string; side?: string | null; layer?: string; partType?: string | null };
const bones = readIds() as Row[];
const lazy = readLayerIds() as Row[];
const names = new Map<string, string>([...bones, ...lazy].map((e) => [e.id, `${e.name ?? e.id}${e.side === "left" || e.side === "right" ? ` (${e.side})` : ""}`]));
const name = (id: string) => names.get(id) ?? id;

/** Every structure's colour as drawn: a per-structure layer's own, else its shade, else its layer's material. */
const resolved = readLayerColours();
const colours = new Map<string, Coloured>();
const eager = LAYER_IDS.find((l) => layerDescriptor(l).models.eager)!;
for (const b of bones) colours.set(b.id, { hex: layerColour(eager), layer: eager });
for (const e of lazy) {
  const l = e.layer as LayerId;
  const own = resolved[l as keyof typeof resolved]?.[e.id];
  colours.set(e.id, own ? { hex: own.hex, layer: l, swatch: own.swatch } : { hex: partTypeShade(e.partType ?? undefined) ?? layerColour(l), layer: l });
}

const sections: string[] = [];
const failures: PairRow[] = [];
const nudgeTargets: PairRow[] = [];
const fmt = (p: PairRow) =>
  `| ${name(p.a)} | ${name(p.b)} | \`${p.hexA}\` | \`${p.hexB}\` | ${p.de} | ${p.dl} | ${p.deut} | ${p.prot} | ${p.exempt ?? (p.pass ? "pass" : "**FAIL**")} |`;
const fmtCross = (p: PairRow) => fmt({ ...p, exempt: p.pass ? "" : "below" });
const HEAD = "| A | B | A colour | B colour | ΔE2000 | ΔL* | ΔE deut. | ΔE prot. | |\n| --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- |";

for (const sys of SYSTEM_CONTENT) {
  if (!sys.adjacency) continue;
  const within = new Set(LAYER_IDS.filter((l) => systemOfLayer(l) === sys.id) as string[]);
  const perStructure = [...within].filter((l) => layerDescriptor(l as LayerId).colour.mode === "per-structure");
  if (perStructure.length === 0) continue;
  const pairs = (readJson(sys.adjacency.out) as { pairs: { a: string; b: string }[] }).pairs;
  const touch = touchingPairs(pairs, colours, within, readAllowedTouches());
  const held = touch.filter((p) => !p.exempt).sort((x, y) => x.de - y.de || x.dl - y.dl);
  const exempt = touch.filter((p) => p.exempt);
  failures.push(...held.filter((p) => !p.pass));
  nudgeTargets.push(...held.filter((p) => !p.pass));
  const cross = crossPairs(pairs, colours, within);
  const cvdLow = held.filter((p) => p.deut < TOUCH_DE || p.prot < TOUCH_DE);
  const swatchUse = new Map<string, number>();
  for (const c of colours.values()) if (c.swatch && perStructure.includes(c.layer)) swatchUse.set(c.swatch, (swatchUse.get(c.swatch) ?? 0) + 1);
  const tables = perStructure.map((l) => readJson(layerContent(l as Parameters<typeof layerContent>[0]).colours!) as ColourTable);
  const swatchRows = tables.flatMap((t) =>
    Object.entries(t.swatches).map(([n, s]) => {
      const L = toLab(parseHex(s.hex))[0].toFixed(1);
      const nudge = s.atlas && s.atlas !== s.hex ? `\`${s.atlas}\` → \`${s.hex}\`` : "";
      return `| ${n} | \`${s.hex}\` | ${L} | ${swatchUse.get(n) ?? 0} | ${nudge} | ${s.why} |`;
    }),
  );
  sections.push(
    `## ${sys.id}: ${perStructure.map((l) => layerLabel(l as LayerId)).join(", ")}`,
    "",
    `### Swatches (${swatchRows.length})`,
    "",
    "| Swatch | Colour | L* | Structures | Nudge (atlas → drawn) | Why |",
    "| --- | --- | ---: | ---: | --- | --- |",
    ...swatchRows,
    "",
    `### Touching pairs held to the rule (${held.length}; ΔE2000 ≥ ${TOUCH_DE} and ΔL* ≥ ${TOUCH_DL}), closest first`,
    "",
    HEAD,
    ...held.map(fmt),
    "",
    `### Under colour-vision deficiency: ${cvdLow.length} held pairs below ΔE ${TOUCH_DE} under deuteranopia or protanopia (reported, not failed: ΔL* holds)`,
    "",
    ...(cvdLow.length ? [HEAD, ...cvdLow.map(fmt)] : ["None."]),
    "",
    `### Not held to it (${exempt.length} pairs): one tissue drawn as one colour, or allowed by the colour table`,
    "",
    ...[...new Map(exempt.map((p) => [p.exempt!, 0])).keys()].map((why) => `- ${why}: ${exempt.filter((p) => p.exempt === why).length} pairs`),
    "",
    `### Against other systems' layers: the closest 10 of ${cross.length} (reported, not failed)`,
    "",
    HEAD,
    ...cross.slice(0, 10).map(fmtCross),
    "",
  );
}

const text = [
  "# Per-structure colours (M20 DO)",
  "",
  "Generated by `npm run colours:report` (`scripts/colours/report.ts`) from each per-structure layer's colour table and each system's adjacency file. Colours are material colours (sRGB), before lighting and AO, as `tests/colourVision.test.ts` compares them.",
  "",
  ...sections,
].join("\n");

if (process.argv.includes("--nudge")) {
  for (const p of nudgeTargets) console.log(`${p.a} ${p.hexA} / ${p.b} ${p.hexB}: ΔE ${p.de}, ΔL ${p.dl}`);
  void measure;
} else if (process.argv.includes("--check")) {
  let now = "";
  try {
    now = readFileSync(join(root, OUT), "utf8");
  } catch {
    // missing: stale
  }
  if (now !== text) {
    console.error(`colours:report: ${OUT} is stale; run npm run colours:report`);
    process.exit(1);
  }
  if (failures.length > 0) {
    console.error(`colours:report: ${failures.length} touching pairs break the rule: ${failures.map((p) => `${p.a}/${p.b}`).join(", ")}`);
    process.exit(1);
  }
  console.log(`colours:report: ${OUT} up to date`);
} else {
  writeFileSync(join(root, OUT), text);
  console.log(`colours:report: wrote ${OUT}${failures.length ? `; ${failures.length} touching pairs FAIL` : ""}`);
}
