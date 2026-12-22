// The cross-section report (M18 plan decision 13).
//   npm run sections:report              writes assets/build/REPORT-sections.md
//   npm run sections:report -- --check   fails if it is stale (in `npm run check`)
//   SKV_REGISTRY=fixture npm run sections:report   the fixture's layers, printed (no file)
// Generic: every registered layer's manifest, named by the registry.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LAYER_IDS, layerLabel } from "../../src/systems/registry";
import { buildConfig } from "../lib/build-config";
import { readIds, root } from "../lib/content-files";
import { readLayerIds } from "../lib/index-plugin";
import { manifestFile } from "../lib/model-checks";
import { registryOption } from "../lib/registry-option";
import { renderSectionsReport, sectionHoles, type SectionLayer, type SectionManifest } from "../lib/sections-report";

const OUT = "assets/build/REPORT-sections.md";
const readJson = <T>(rel: string): T => JSON.parse(readFileSync(join(root, rel), "utf8")) as T;

const reg = await registryOption();
type Named = { id: string; name?: string; side?: string | null };
// As the app shows them: "Humerus (left)".
const display = (e: Named) => `${e.name ?? e.id}${e.side === "left" || e.side === "right" ? ` (${e.side})` : ""}`;
const names = new Map<string, string>(([...(reg ? [] : readIds()), ...readLayerIds(reg)] as Named[]).map((e) => [e.id, display(e)]));
const name = (id: string) => names.get(id) ?? id;
const layers: SectionLayer[] = reg?.modelFiles
  ? Object.entries(reg.modelFiles).map(([id, where]) => ({ id, label: reg.layers.find((l) => l.id === id)?.label ?? id, manifest: readJson<SectionManifest>(where.manifest), name }))
  : LAYER_IDS.map((id) => {
      const cfg = buildConfig(id);
      return { id, label: layerLabel(id), manifest: readJson<SectionManifest>(join("assets/build", manifestFile(id))), name, holeMaxEdges: "cleanup" in cfg ? cfg.cleanup.holeMaxEdges : null };
    });
const text = renderSectionsReport(sectionHoles(layers));

if (reg) {
  process.stdout.write(text);
} else if (process.argv.includes("--check")) {
  let now = "";
  try {
    now = readFileSync(join(root, OUT), "utf8");
  } catch {
    // missing: stale
  }
  if (now !== text) {
    console.error(`sections:report: ${OUT} is stale; run npm run sections:report`);
    process.exit(1);
  }
  console.log(`sections:report: ${OUT} up to date`);
} else {
  writeFileSync(join(root, OUT), text);
  const rows = sectionHoles(layers);
  console.log(`sections:report: wrote ${OUT} (${rows.reduce((s, l) => s + l.rows.length, 0)} structures with non-manifold edges)`);
}
