import { describe, expect, it } from "vitest";
import {
  PARITY_TOL_M,
  compareFiles,
  compareManifests,
  diffLines,
  maskCheckOutput,
  type FileFacts,
  type ManifestFacts,
  type NodeFacts,
} from "../scripts/lib/parity";
import { manifestFile } from "../scripts/lib/model-checks";
import { EAGER_LAYER, LAZY_LAYERS } from "../src/systems/registry";

const node = (name: string, x = 0, tris = 10, ao?: number[]): NodeFacts => ({
  name,
  tris,
  bounds: { min: [x, x, x], max: [x + 1, x + 1, x + 1] },
  ao: ao ? Float32Array.from(ao) : undefined,
});
const file = (nodes: NodeFacts[], bytes = 100): FileFacts => ({ tag: "f-high", bytes, nodes });

describe("compareFiles", () => {
  it("passes identical files", () => {
    const r = compareFiles(file([node("a"), node("b")]), file([node("a"), node("b")]));
    expect(r.errors).toEqual([]);
    expect(r.nodeCount).toBe(2);
    expect(r.maxBoundsDelta).toBe(0);
  });

  it("reports nodes on one side only, and duplicates", () => {
    const r = compareFiles(file([node("a"), node("b")]), file([node("a"), node("c"), node("c")]));
    expect(r.errors).toContain("f-high: node b only in A");
    expect(r.errors).toContain("f-high: node c only in B");
    expect(r.errors).toContain("f-high: duplicate node names");
  });

  it("gates on node order", () => {
    const r = compareFiles(file([node("a"), node("b")]), file([node("b"), node("a")]));
    expect(r.errors).toEqual(["f-high: node order differs at #0 (a vs b)"]);
  });

  it("gates on triangles exactly", () => {
    const r = compareFiles(file([node("a", 0, 10)]), file([node("a", 0, 11)]));
    expect(r.errors).toEqual(["f-high: a has 10 triangles in A, 11 in B"]);
  });

  it("allows bounds within 0.01 mm and fails beyond", () => {
    expect(PARITY_TOL_M).toBe(1e-5);
    expect(compareFiles(file([node("a", 0)]), file([node("a", 0.9e-5)])).errors).toEqual([]);
    const r = compareFiles(file([node("a", 0)]), file([node("a", 2e-5)]));
    expect(r.errors).toEqual(["f-high: a bounds differ by 0.0200 mm"]);
    expect(r.maxBoundsDelta).toBeCloseTo(2e-5, 12);
  });

  it("reports AO and sizes without gating on them", () => {
    const r = compareFiles(
      file([node("a", 0, 10, [1, 0.5]), node("b", 0, 10, [1]), node("c", 0, 10, [0.2, 0.2])], 100),
      file([node("a", 0, 10, [1, 0.25]), node("b", 0, 10, [1, 1]), node("c", 0, 10, [0.2, 0.2])], 120),
    );
    expect(r.errors).toEqual([]);
    expect(r.bytes).toEqual([100, 120]);
    expect(r.ao).toMatchObject({ compared: 2, differing: 1, incomparable: 1, max: 0.25, maxNode: "a" });
    expect(r.ao.mean).toBeCloseTo(0.25 / 4, 9);
  });
});

describe("compareManifests", () => {
  const lod = (x: number, tris = 5) => ({ tris, bboxMin: [x, 0, 0], bboxMax: [x + 1, 1, 1], centroid: [x, 0.5, 0.5], origin: [x, 0, 0] }) as ManifestFacts["objects"][string]["lods"][string];
  const m = (objects: Record<string, Record<string, ReturnType<typeof lod>>>): ManifestFacts => ({
    objects: Object.fromEntries(Object.entries(objects).map(([id, lods]) => [id, { lods }])),
  });

  it("passes identical manifests", () => {
    const a = m({ x: { high: lod(0), low: lod(0) } });
    expect(compareManifests("m", a, a)).toEqual({ errors: [], maxDelta: 0 });
  });

  it("reports IDs, LODs, triangles and positions that differ", () => {
    const a = m({ x: { high: lod(0), low: lod(0) }, y: { high: lod(0) } });
    const b = m({ x: { high: lod(0, 6) }, z: { high: lod(0) } });
    const { errors } = compareManifests("m", a, b);
    expect(errors).toEqual(expect.arrayContaining(["m: y only in A", "m: z only in B", "m: x has LOD low only in A", "m: x high has 5 triangles in A, 6 in B"]));
    const moved = compareManifests("m", m({ x: { high: lod(0) } }), m({ x: { high: { ...lod(0), centroid: [3e-5, 0.5, 0.5] } } }));
    expect(moved.errors).toEqual(["m: x high centroid differs by 0.0300 mm"]);
  });
});

describe("check-models output", () => {
  it("masks sizes and bounds drift, keeps names, counts and triangles", () => {
    const a = maskCheckOutput("skeleton-high: 234 nodes, 499981 triangles, 2.59 MB, max bounds drift 0.010 mm\n  x-high: 3 nodes, 12.5 kB\ncheck-models: OK\n");
    const b = maskCheckOutput("skeleton-high: 234 nodes, 499981 triangles, 2.61 MB, max bounds drift 0.007 mm\n  x-high: 3 nodes, 13.0 kB\ncheck-models: OK");
    expect(a).toEqual(b);
    expect(a[0]).toBe("skeleton-high: 234 nodes, 499981 triangles, <size> MB, max bounds drift <d> mm");
  });

  it("diffs line by line", () => {
    expect(diffLines(["a", "b"], ["a", "b"])).toEqual([]);
    expect(diffLines(["a", "b"], ["a", "c", "d"])).toEqual(["- b", "+ c", "+ d"]);
  });
});

describe("manifestFile", () => {
  it("names the eager layer's manifest manifest.json and the others manifest-<id>.json", () => {
    expect(manifestFile(EAGER_LAYER)).toBe("manifest.json");
    for (const l of LAZY_LAYERS) expect(manifestFile(l)).toBe(`manifest-${l}.json`);
  });
});
