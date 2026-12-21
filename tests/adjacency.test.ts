// The generic adjacency lib (M17 CV, plan decision 6), on the fixture's widget
// boxes (60 mm cubes): two boxes 3 mm apart are neighbours, 10 mm apart are not;
// since M22 EDA every pair both ways and each hit's distance checked.
import { describe, expect, it } from "vitest";
import { applyAdjacencyOverrides, measureAdjacency, probePair, sampleIndices, type AdjacencyPair } from "../scripts/lib/adjacency";
import type { WorldMesh } from "../scripts/lib/glb-points";
import { HALF } from "./fixtures/systems/demo/widgets/membership";
import { boxMesh } from "./fixtures/systems/demo/widgets/generate";

const opts = { distance: 0.004, share: 0.05, samples: 4000 };
/** Box `b` beside box `a` along x with a gap (metres) between their faces. */
const pair = (gap: number, dy = 0): Map<string, WorldMesh> =>
  new Map([
    ["a", boxMesh([0, 0, 0])],
    ["b", boxMesh([2 * HALF + gap, dy, 0])],
  ]);

describe("measureAdjacency", () => {
  it("makes two boxes 3 mm apart neighbours", () => {
    const [p] = measureAdjacency(pair(0.003), ["a"], opts);
    expect(p).toMatchObject({ a: "a", b: "b" });
    // The facing face's corners: 12 of a box's 24 vertices (each corner is listed once per face it bounds).
    expect(p!.share).toBeCloseTo(0.5, 6);
    expect(p!.min).toBeCloseTo(0.003, 6);
    // Every pair is measured both ways (M22 EDA).
    expect(Object.keys(p!.ways).sort()).toEqual(["a", "b"]);
  });

  it("checks each hit's distance: a box inside a bigger box's bounds, 30 mm from its walls, is no neighbour (QUESTIONS 188)", () => {
    // The 120 mm box's surface is 30 mm from every vertex of the 60 mm box at its centre; until M22 EDA every one counted, being inside the padded bounds.
    const big = boxMesh([0, 0, 0]);
    for (let i = 0; i < big.positions.length; i++) big.positions[i] = big.positions[i]! * 2;
    expect(measureAdjacency(new Map([["a", boxMesh([0, 0, 0])], ["b", big]]), ["a"], opts)).toEqual([]);
  });

  it("measures a source against a target both ways: a big source passes from the small target's side", () => {
    // A 600 mm box 3 mm beside a 60 mm one: of the big box's 24 vertices none is within 4 mm; of the small box's, half are.
    const big = boxMesh([0, 0, 0]);
    for (let i = 0; i < big.positions.length; i++) big.positions[i] = big.positions[i]! * 10 - (i % 3 === 0 ? 11 * HALF + 0.003 : 0);
    const out = measureAdjacency(new Map([["big", big], ["small", boxMesh([0, 0, 0])]]), ["big"], opts);
    expect(out).toHaveLength(1);
    expect(out[0]!.ways.big?.share ?? 0).toBe(0);
    expect(out[0]!.ways.small!.share).toBeCloseTo(0.5, 6);
  });

  it("doesn't make two boxes 10 mm apart neighbours", () => {
    expect(measureAdjacency(pair(0.01), ["a"], opts)).toEqual([]);
  });

  it("measures the surface, not the vertices: a face offset sideways is still 3 mm away", () => {
    const [p] = measureAdjacency(pair(0.003, 0.02), ["a"], opts);
    expect(p!.min).toBeCloseTo(0.003, 6);
  });

  it("measures a pair of two sources both ways, once, keeping the larger share", () => {
    const meshes = pair(0.003);
    const out = measureAdjacency(meshes, ["b", "a"], opts);
    expect(out).toHaveLength(1);
    expect(Object.keys(out[0]!.ways).sort()).toEqual(["a", "b"]);
    expect(out[0]!.share).toBe(Math.max(...Object.values(out[0]!.ways).map((w) => w.share)));
  });

  it("keeps a pair when only one way passes the share", () => {
    // A small box (a third of a cube's face) against a big one: from the small box half its corners are near; from the big one, a few of its 24 vertices aren't.
    const small = boxMesh([0, 0, 0]);
    const big = boxMesh([0, 0, 0]);
    for (let i = 0; i < big.positions.length; i++) big.positions[i] = big.positions[i]! * 10 + (i % 3 === 0 ? 11 * HALF + 0.003 : 0);
    const out = measureAdjacency(new Map([["s", small], ["t", big]]), ["s", "t"], { ...opts, share: 0.3 });
    expect(out).toHaveLength(1);
    expect(out[0]!.ways.s!.share).toBeCloseTo(0.5, 6);
    expect(out[0]!.ways.t?.share ?? 0).toBeLessThan(0.3);
  });

  it("leaves out pairs the caller skips (a structure and its own part)", () => {
    expect(measureAdjacency(pair(0.003), ["a"], opts, (x, y) => x + y === "ab")).toEqual([]);
  });

  it("probes a missed pair whatever the thresholds", () => {
    const m = probePair(boxMesh([0, 0, 0]), boxMesh([2 * HALF + 0.01, 0, 0]), opts);
    expect(m.share).toBe(0);
    expect(m.min).toBeCloseTo(0.01, 6);
  });
});

describe("sampleIndices", () => {
  it("takes every vertex up to the cap, else evenly strided", () => {
    expect(sampleIndices(5, 10)).toEqual([0, 1, 2, 3, 4]);
    expect(sampleIndices(10, 4)).toEqual([0, 2, 5, 7]);
    expect(new Set(sampleIndices(10_000, 4000)).size).toBe(4000);
  });
});

describe("applyAdjacencyOverrides", () => {
  const measured: AdjacencyPair[] = [{ a: "a", b: "b", share: 0.5, min: 0.003, ways: { a: { share: 0.5, min: 0.003 } } }];
  const known = (id: string) => ["a", "b", "c"].includes(id);
  const source = (id: string) => id === "a";
  it("adds and removes pairs", () => {
    const r = applyAdjacencyOverrides(measured, { add: [{ a: "c", b: "a", reason: "r" }], remove: [{ a: "b", b: "a", reason: "r" }] }, known, source);
    expect(r.errors).toEqual([]);
    expect(r.pairs).toEqual([{ a: "a", b: "c", share: 0, min: 0, ways: {}, override: "add" }]);
    expect(r.removed).toEqual(measured);
  });
  it("reports overrides that change nothing, name unknown IDs, have no source or no reason", () => {
    const r = applyAdjacencyOverrides(
      measured,
      {
        add: [
          { a: "a", b: "b", reason: "r" },
          { a: "a", b: "zz", reason: "r" },
          { a: "b", b: "c", reason: "r" },
          { a: "a", b: "c", reason: " " },
        ],
        remove: [{ a: "a", b: "c", reason: "r" }],
      },
      known,
      source,
    );
    expect(r.errors).toHaveLength(5);
    expect(r.errors.join("\n")).toMatch(/already measured[\s\S]*unknown ID zz[\s\S]*neither is a source[\s\S]*no reason/);
    expect(r.errors[0]).toMatch(/remove a ↔ c: not measured/);
  });
});
