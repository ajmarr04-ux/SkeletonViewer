// A layer's model files, chunked or not (M21 session DZ): the pure file list,
// the raw-build fallback for a new chunked layer, merging node maps (a node in
// two files is an error), and the fixture's committed chunks read as one
// layer: every widget once, the same vertices as each chunk on its own.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readNodeMeshes, readNodePoints } from "../scripts/lib/glb-points";
import { centrelinePoints, coarseKeys, fromBuildArg, layerCentrelinePoints, layerModelFiles, manifestsArg, mergeNodeMaps, modelFilesOf } from "../scripts/lib/layer-models";
import { buildConfig } from "../scripts/lib/build-config";
import { LAYER_IDS } from "../src/systems/registry";
import { WIDGET_IDS } from "./fixtures/systems/demo/widgets/layer";

const DIR = "tests/fixtures/systems/demo/widgets/models";
const COARSE = ["head", "thorax", "abdomen", "lower_limb_left"];
const present = (files: string[]) => (f: string) => files.includes(f);

describe("modelFilesOf", () => {
  it("a single-file layer is its one file, whether or not it exists", () => {
    expect(modelFilesOf("things", "high", { chunked: false, coarse: COARSE, dir: "m", exists: () => false })).toEqual(["m/things-high.glb"]);
  });
  it("a chunked layer is its chunk files, in coarse order, by exact name", () => {
    const exists = present(["m/things-lower_limb_left-low.glb", "m/things-head-low.glb", "m/things-extra-head-low.glb", "m/things-head-high.glb"]);
    expect(modelFilesOf("things", "low", { chunked: true, coarse: COARSE, dir: "m", exists })).toEqual(["m/things-head-low.glb", "m/things-lower_limb_left-low.glb"]);
  });
  it("a stem with a hyphen doesn't pick up another stem's chunks", () => {
    const exists = present(["m/a-b-head-high.glb", "m/a-head-high.glb"]);
    expect(modelFilesOf("a", "high", { chunked: true, coarse: COARSE, dir: "m", exists })).toEqual(["m/a-head-high.glb"]);
    expect(modelFilesOf("a-b", "high", { chunked: true, coarse: COARSE, dir: "m", exists })).toEqual(["m/a-b-head-high.glb"]);
  });
  it("with a raw build, a chunked layer reads the build's single file (its first build)", () => {
    const exists = present(["b/things-high.glb", "m/things-head-high.glb"]);
    expect(modelFilesOf("things", "high", { chunked: true, coarse: COARSE, dir: "m", fromBuild: "b", exists })).toEqual(["b/things-high.glb"]);
    // no raw file there: the committed chunks
    expect(modelFilesOf("things", "low", { chunked: true, coarse: COARSE, dir: "m", fromBuild: "b", exists: present(["m/things-head-low.glb"]) })).toEqual([
      "m/things-head-low.glb",
    ]);
  });
  it("a chunked layer with no files says how to make its first build", () => {
    expect(() => modelFilesOf("things", "high", { chunked: true, coarse: COARSE, dir: "m", exists: () => false })).toThrow(/--from-build/);
  });
});

describe("mergeNodeMaps", () => {
  it("unites the files' nodes in file order", () => {
    const m = mergeNodeMaps([
      { file: "a", nodes: new Map([["x", 1]]) },
      { file: "b", nodes: new Map([["y", 2]]) },
    ]);
    expect([...m]).toEqual([
      ["x", 1],
      ["y", 2],
    ]);
  });
  it("a node in two files is an error naming both", () => {
    expect(() =>
      mergeNodeMaps([
        { file: "a.glb", nodes: new Map([["x", 1]]) },
        { file: "b.glb", nodes: new Map([["x", 2]]) },
      ]),
    ).toThrow("x: a node in both a.glb and b.glb");
  });
});

describe("fromBuildArg", () => {
  it("reads the directory after the flag, absolute", () => {
    expect(fromBuildArg(["node", "x.ts"])).toBeUndefined();
    expect(fromBuildArg(["node", "x.ts", "--from-build", "/tmp/b"])).toBe("/tmp/b");
    expect(fromBuildArg(["node", "x.ts", "--from-build", "rel"])).toBe(join(process.cwd(), "rel"));
    expect(() => fromBuildArg(["node", "x.ts", "--from-build", "--check"])).toThrow(/needs a directory/);
  });
});

describe("the fixture's chunks read as one layer", () => {
  const coarse = coarseKeys();
  const files = (lod: string) => modelFilesOf("widgets", lod, { chunked: true, coarse, dir: DIR, exists: existsSync });

  it("the coarse keys come from the authored regions file", () => {
    expect(coarse).toEqual(expect.arrayContaining(["head", "thorax", "lower_limb_left"]));
  });

  it("finds the three chunks at each LOD", () => {
    for (const lod of ["high", "low"])
      expect(files(lod).map((f) => f.slice(DIR.length + 1))).toEqual([`widgets-head-${lod}.glb`, `widgets-thorax-${lod}.glb`, `widgets-lower_limb_left-${lod}.glb`]);
  });

  it("every widget once, vertices as each chunk has them", async () => {
    const each = await Promise.all(files("high").map(async (file) => ({ file, nodes: await readNodePoints(file) })));
    const merged = mergeNodeMaps(each);
    expect([...merged.keys()].sort()).toEqual([...WIDGET_IDS].sort());
    for (const { nodes } of each) for (const [id, p] of nodes) expect(merged.get(id)).toBe(p);
    const meshes = mergeNodeMaps(await Promise.all(files("low").map(async (file) => ({ file, nodes: await readNodeMeshes(file) }))));
    expect(meshes.size).toBe(WIDGET_IDS.length);
    for (const m of meshes.values()) expect(m.index.length % 3).toBe(0);
  });

  it("the real registry's layers are single files today, each one that exists", () => {
    for (const l of LAYER_IDS) for (const lod of ["high", "low"] as const) expect(layerModelFiles(l, lod).every(existsSync)).toBe(true);
  });
});

describe("centreline samples as membership reads them (M21 EB)", () => {
  it("flattens each structure's splines, one after another, to one xyz list", () => {
    const m = centrelinePoints({ structures: { a: [[[0, 1, 2], [3, 4, 5]], [[6, 7, 8]]], b: [[[9, 9, 9]]] } });
    expect([...m.get("a")!]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...m.get("b")!]).toEqual([9, 9, 9]);
  });

  it("reads the samples of every layer that sets curves.centrelineStep, and none for the others", () => {
    for (const l of LAYER_IDS) {
      const lines = layerCentrelinePoints(l);
      if (buildConfig(l).curves?.centrelineStep === undefined) expect(lines.size, l).toBe(0);
      else {
        expect(lines.size, l).toBeGreaterThan(0);
        for (const p of lines.values()) expect(p.length % 3).toBe(0);
      }
    }
  });

  it("takes --manifests <dir> beside --from-build", () => {
    expect(manifestsArg(["x", "--manifests", "/b/manifests"])).toBe("/b/manifests");
    expect(manifestsArg(["x"])).toBeUndefined();
    expect(() => manifestsArg(["--manifests", "--from-build"])).toThrow(/needs a directory/);
  });
});
