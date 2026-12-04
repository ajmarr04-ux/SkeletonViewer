// Generates the fixture layer's files (M11 plan decision 8; no Blender):
//   .cache/build-fixture/widgets-{low,high}.glb   the uncompressed build: 12 boxes, one named node per structure
//   models/widgets-<coarse>-{low,high}.glb        (M13 plan decision 11) its region chunks, made from the
//                                                 build by the real path: scripts/compress-models.sh with the
//                                                 test registry (the splitter, then gltfpack)
//   models/manifest.json                          world bounds per ID and LOD (the `?debug` bounds check)
//   located-in.json                               the widgets' body regions and homes (./membership.ts)
//   ids.json                                      the ID table the soft-ids plugin reads (`idsFile`)
// Run: npx tsx tests/fixtures/systems/demo/widgets/generate.ts
// Deterministic, so re-running it leaves the committed files unchanged. Re-run
// it when assets/build/region-volumes.json or located-in.json's region list changes.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import type { LocatedInFile } from "../../../../../src/regions/membership";
import type { RegionVolumes, Vec3 } from "../../../../../src/regions/volume";
import { REGIONS } from "../../registry";
import { WIDGET_IDS, widgets } from "./layer";
import { fixtureVolumes, HALF, WIDGETS_MEMBERSHIP, widgetCentres, widgetsMembership } from "./membership";

const here = import.meta.dirname;
const repo = join(here, "../../../../..");
const BUILD = ".cache/build-fixture";
const readRepo = <T>(rel: string) => JSON.parse(readFileSync(join(repo, rel), "utf8")) as T;
const volumes = () => readRepo<RegionVolumes>(REGIONS.volumesFile);
/** Box centres (glTF: Y up, facing +Z), in `WIDGET_IDS` order: at the front of three body regions (./membership.ts). */
export const centres = (): Vec3[] => widgetCentres(volumes());
/** A box's world vertices (flat xyz): what membership counts. */
export const boxPoints = (c: Vec3): Float64Array => {
  const g = box().pos;
  return Float64Array.from(g, (x, k) => x + c[k % 3]!);
};

/** A box's world triangles at a centre: what the adjacency lib measures (M17 CV, tests/adjacency.test.ts). */
export const boxMesh = (c: Vec3): { positions: Float32Array; index: Uint32Array } => {
  const g = box();
  return { positions: Float32Array.from(g.pos, (x, k) => x + c[k % 3]!), index: Uint32Array.from(g.idx) };
};

/** A unit box's 24 vertices (flat normals) and 36 indices, scaled by HALF. */
function box() {
  const faces: [number[], number[], number[]][] = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ];
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (const [n, u, v] of faces) {
    const base = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const)
      for (let k = 0; k < 3; k++) pos.push(HALF * (n[k]! + a * u[k]! + b * v[k]!));
    for (let j = 0; j < 4; j++) nor.push(...n);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(pos.length).fill(1), idx: new Uint16Array(idx) };
}

async function main() {
  const io = new NodeIO();
  const at = centres();
  mkdirSync(join(repo, BUILD), { recursive: true });
  const manifest: { layer: string; objects: Record<string, { lods: Record<string, { bboxMin: number[]; bboxMax: number[] }> }> } = {
    layer: widgets.id,
    objects: {},
  };
  for (const lod of ["low", "high"] as const) {
    const doc = new Document();
    const buffer = doc.createBuffer();
    const scene = doc.createScene();
    const g = box();
    WIDGET_IDS.forEach((id, i) => {
      const prim = doc
        .createPrimitive()
        .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(g.pos).setBuffer(buffer))
        .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(g.nor).setBuffer(buffer))
        .setAttribute("COLOR_0", doc.createAccessor().setType("VEC3").setArray(g.col).setBuffer(buffer))
        .setIndices(doc.createAccessor().setType("SCALAR").setArray(g.idx).setBuffer(buffer));
      const c = at[i]!;
      scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim)).setTranslation(c));
      manifest.objects[id] ??= { lods: {} };
      manifest.objects[id].lods[lod] = { bboxMin: c.map((x) => x - HALF), bboxMax: c.map((x) => x + HALF) };
    });
    writeFileSync(join(repo, BUILD, `${widgets.models.file}-${lod}.glb`), await io.writeBinary(doc));
  }
  writeFileSync(join(here, "models/manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
  const base = readRepo<LocatedInFile>(REGIONS.membershipFile);
  const membership = {
    $comment: "Generated by tests/fixtures/systems/demo/widgets/generate.ts from assets/build/region-volumes.json (the fixture's widgets only; merged into the real file by the fixture's registry option). Do not edit.",
    ...widgetsMembership(fixtureVolumes(volumes()), base, at.map(boxPoints), box().idx.length / 3),
  };
  writeFileSync(join(repo, WIDGETS_MEMBERSHIP), JSON.stringify(membership, null, 1) + "\n");
  // The chunks: the same script as a real layer's, with the test registry (it reads the membership just written).
  for (const f of readdirSync(join(here, "models"))) if (f.endsWith(".glb")) rmSync(join(here, "models", f));
  execFileSync("bash", ["scripts/compress-models.sh", BUILD, widgets.models.file], {
    cwd: repo,
    stdio: "inherit",
    env: { ...process.env, SKV_REGISTRY: "fixture", OUT: join(here, "models") },
  });
  const ids = WIDGET_IDS.map((id) => {
    const [, kind, n] = id.split("_");
    return { id, name: `${kind![0]!.toUpperCase()}${kind!.slice(1)} ${n}`, kind, layer: widgets.id, side: "midline", meshAvailable: true };
  });
  writeFileSync(join(here, "ids.json"), JSON.stringify(ids, null, 1) + "\n");
}

if (process.argv[1]?.endsWith("generate.ts")) void main();
