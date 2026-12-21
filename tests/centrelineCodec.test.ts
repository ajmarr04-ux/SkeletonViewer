import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CENTRELINE_UNIT_M, packCentrelines, unpackCentrelines } from "../src/scene/centrelineCodec";
import { centrelineFileOf, centrelineImportersModule } from "../scripts/lib/centreline-plugin";
import { LAZY_LAYERS } from "../src/systems/registry";

describe("centreline codec (M22 EK)", () => {
  it("round-trips within half a unit, with the escape for long steps", () => {
    const structures = { b: [[[0, 0, 0], [0.005, -0.005, 0.0049], [0.5, 1.2, -0.3]]], a: [[[1.5, 1.6, -0.2], [1.5, 1.6, -0.2]], [[0.1, 0.2, 0.3], [0.1, 0.21, 0.3]]] } as const;
    const packed = packCentrelines(structures as never);
    expect(packed.ids).toEqual(["a", "b"]);
    expect(packed.splines).toEqual([[2, 2], [3]]);
    const back = unpackCentrelines(packed);
    for (const [id, splines] of Object.entries(structures))
      splines.forEach((s, i) => s.forEach((p, j) => p.forEach((v, k) => expect(Math.abs(back.get(id)![i]![j * 3 + k]! - v)).toBeLessThanOrEqual(CENTRELINE_UNIT_M / 2 + 1e-7))));
  });
  it("refuses a sample outside the int16 range", () => {
    expect(() => packCentrelines({ x: [[[4, 0, 0]]] })).toThrow(/int16/);
  });
  it("packs every committed layer's file: same IDs and counts, no drift, about 3 bytes a sample", () => {
    const layers = LAZY_LAYERS.filter((l) => centrelineFileOf(l) !== null);
    expect(layers.length).toBeGreaterThanOrEqual(3);
    for (const l of layers) {
      const structures = (JSON.parse(readFileSync(centrelineFileOf(l)!, "utf8")) as { structures: Record<string, [number, number, number][][]> }).structures;
      const packed = packCentrelines(structures);
      const back = unpackCentrelines(packed);
      expect([...back.keys()].sort()).toEqual(Object.keys(structures).sort());
      let samples = 0;
      let worst = 0;
      for (const [id, splines] of Object.entries(structures))
        splines.forEach((s, i) => {
          expect(back.get(id)![i]!.length).toBe(s.length * 3);
          s.forEach((p, j) => p.forEach((v, k) => (worst = Math.max(worst, Math.abs(back.get(id)![i]![j * 3 + k]! - v)))));
          samples += s.length;
        });
      expect(worst, l).toBeLessThan(CENTRELINE_UNIT_M);
      expect((packed.data.length * 3) / 4 / samples, l).toBeLessThan(3.6);
    }
  });
  it("the importers module names each layer once", () => {
    expect(centrelineImportersModule(["x", "y"])).toBe('export default {\n  "x": () => import("virtual:skeleton-centrelines-x"),\n  "y": () => import("virtual:skeleton-centrelines-y"),\n};\n');
  });
});
