// Content validation (spec §9). Runs in `npm run check` (CI) and before `build`.
//   npx tsx scripts/validate-content.ts [--allow-missing-content]
// --allow-missing-content skips "every object has a content file" while the
// files are being written (Milestone 4 sessions J and K); everything else runs.
// --allow-missing-soft does the same for the soft-tissue files (M8 plan
// decision 10): missing files are counted, every file that exists is checked.
import { join } from "node:path";
import { oppositeOf } from "../src/content/placeholder";
import { validateContent } from "../src/systems/musculoskeletal/bones/validate";
import { validateDepthFiles } from "../src/content/layerDepthRules";
import { checkNoJointLists, validateSoftContent } from "../src/content/softValidate";
import { compileGraph, edgeCounts } from "../src/graph/compile";
import { admitsSystem, checkMembership, type LocatedInFile, type MemberRegion, type Overrides } from "../src/regions/membership";
import { checkRegionsFile, type RegionsFile } from "../src/regions/volume";
import { meshLayers, regionRows, structureSystems, takenKeys } from "./lib/region-files";
import { EDGE_TYPES, LAZY_LAYERS, REGIONS, REGISTRY, SYSTEM_IDS, layerDescriptor } from "../src/systems/registry";
import type { LayerContent } from "../src/systems/contentTypes";
import { CONTENT_REGISTRY, regionKeysOf } from "../src/systems/registry.content";
import {
  compileGraphFromDisk,
  glbNodeNames,
  makeOpposite,
  readBoneLandmarks,
  readContentFiles,
  readIds,
  readJson,
  readSoftFiles,
  readSoftIds,
  root,
} from "./lib/content-files";
import { readFileSync } from "node:fs";
import { isSoftNode, type SoftTreeNode } from "../src/tree/types";
import { readSoftTree } from "./lib/soft-tree-data";
import { layerNodeNames } from "./lib/layer-models";

// The soft tree's group keys, for the group synonyms (M9 plan decision 12).
const groupKeys = new Set<string>();
const walkTree = (n: SoftTreeNode) => {
  groupKeys.add(n.key);
  n.children.forEach((c) => isSoftNode(c) && walkTree(c));
};
readSoftTree().roots.forEach(walkTree);

const allowMissingContent = process.argv.includes("--allow-missing-content");
const allowMissingSoft = process.argv.includes("--allow-missing-soft");
const boneFiles = readContentFiles();
const report = validateContent(
  {
    ids: readIds(),
    files: boneFiles,
    meshes: {
      high: glbNodeNames(join(root, "public/models/skeleton-high.glb")),
      low: glbNodeNames(join(root, "public/models/skeleton-low.glb")),
    },
    articulations: readJson("content/articulations.json"),
    regions: readJson("content/regions.json"),
    hierarchy: readJson("content/hierarchy.json"),
    opposite: oppositeOf,
    synonyms: readJson("content/synonyms.json"),
    softSynonyms: { ids: readSoftIds(), groupKeys },
  },
  { allowMissingContent },
);

// The layers' depth files (the muscles': spec §6.2 and §10, M7 plan decision 9; any layer's since M26 FF).
report.errors.push(...validateDepthFiles(REGISTRY, CONTENT_REGISTRY as Record<string, LayerContent>, readJson));

// Soft-tissue content (musculoskeletal spec §10; M8 plan).
const softIds = readSoftIds();
const soft = validateSoftContent(
  {
    softIds,
    boneIds: readIds().map((e) => e.id),
    boneLandmarks: readBoneLandmarks(boneFiles),
    files: readSoftFiles(),
    meshes: Object.fromEntries(
      // Keyed by layer ID and LOD; read from the layer's model file.
      LAZY_LAYERS.flatMap((l) =>
        (["high", "low"] as const).map((lod) => [`${l}-${lod}`, layerNodeNames(l, lod)]),
      ),
    ),
    articulations: readJson("content/articulations.json") as { joint: string }[],
    joints: readJson("content/joints.json"),
    movements: readJson("content/movements.json"),
    muscleHierarchy: readJson("content/muscle-hierarchy.json"),
    opposite: makeOpposite(softIds),
    questions: readFileSync(join(root, "content/QUESTIONS.md"), "utf8"),
    regions: regionKeysOf(readJson(REGIONS.volumesFile)),
  },
  { allowMissingSoft },
);
report.errors.push(...soft.errors, ...checkNoJointLists(softIds));
report.warnings.push(...soft.warnings);

// The relationship graph (SPEC-platform §10; M12 plan decision 1): every edge's
// type registered, both ends known, symmetric edges once. Needs every file to
// parse, so it runs only when everything above passed.
let graphLine = "graph not compiled (fix the errors above first)";
if (report.errors.length === 0) {
  const g = compileGraphFromDisk();
  report.errors.push(...g.errors.map((e) => `graph: ${e}`));
  graphLine = `graph: ${g.edges.length} edges (${edgeCounts(g.edges, EDGE_TYPES).map(([t, n]) => `${t} ${n}`).join(", ")}), ${g.joints.length} joint nodes`;
}

// Body regions (SPEC-platform §10; M13 plan decisions 4 and 6): the authoring file's keys (none reuses an ID or
// group key), every structure with a mesh in a region, every region holding one, every override with a reason
// that names a real structure and region and changes something; the located_in edges' endpoints.
const regionsFile = readJson("content/regions/regions.json") as RegionsFile;
report.errors.push(...checkRegionsFile(regionsFile, new Set(meshLayers().keys()), takenKeys(), new Set(SYSTEM_IDS)).map((e) => `content/regions/regions.json: ${e}`));
const located = readJson(REGIONS.membershipFile) as LocatedInFile;
const volumeRegions = (readJson(REGIONS.volumesFile) as { regions: (Pick<MemberRegion, "key" | "admits">)[] }).regions;
const regionKeys = volumeRegions.map((r) => r.key);
const allStructures = regionRows().map((e) => e.id);
const systemOf = structureSystems();
const regionByKey = new Map(volumeRegions.map((r) => [r.key, r]));
report.errors.push(
  ...checkMembership({
    file: located,
    overrides: readJson("content/regions/overrides.json") as Overrides,
    ids: allStructures,
    meshIds: new Set(meshLayers().keys()),
    regionKeys,
    admitted: (id, region) => admitsSystem(regionByKey.get(region) ?? {}, systemOf.get(id) ?? ""),
  }),
);
const locatedEdges = Object.entries(located.structures).flatMap(([id, m]) => m.regions.map((to) => ({ from: id, type: REGIONS.edgeType.id, to })));
report.errors.push(...compileGraph({ nodes: [...allStructures, ...regionKeys], types: [REGIONS.edgeType], sources: [{ where: REGIONS.membershipFile, edges: locatedEdges }], rules: [] }).errors.map((e) => `regions: ${e}`));
const regionsLine = `regions: ${regionKeys.length} fine regions, ${locatedEdges.length} ${REGIONS.edgeType.id} edges`;

for (const w of report.warnings) console.warn(`warning: ${w}`);
if (report.errors.length) {
  console.error(`validate-content FAILED (${report.errors.length}):\n  ${report.errors.join("\n  ")}`);
  process.exit(1);
}
console.log(
  `validate-content: OK (${report.files} of 238 bone files${allowMissingContent ? ", missing files allowed" : ""}; ` +
    `${soft.files} of ${soft.expected} soft-tissue files${allowMissingSoft ? ", missing files allowed" : ""}; ` +
    `${report.warnings.length} warning(s))`,
);
console.log(graphLine);
console.log(regionsLine);
