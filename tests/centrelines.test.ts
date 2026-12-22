// M21 DW: the curve stage's centreline samples (SPEC-circulatory.md §5.2), written
// beside the manifest by the Blender build when a layer's build.json sets
// `curves.centrelineStep`. The committed files must agree with their build.json
// and manifest, and every sample must lie inside its structure's high-LOD bounds (within 0.1 mm;
// a layer whose high LOD turns more than 10° a segment cuts its bends by more, so
// it gets its build.json's own bounds tolerance: the nerves at 18°, M24 ET).

import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildConfig } from "../scripts/lib/build-config";
import { centrelineFile, manifestFile } from "../scripts/lib/model-checks";
import { LAYER_IDS } from "../src/systems/registry";

type Manifest = {
  centrelines?: { file: string; stepM: number; structures: number };
  curves?: { objects: Record<string, unknown> };
  objects: Record<string, { lods: { high: { bboxMin: number[]; bboxMax: number[] } } }>;
};
type Centrelines = { stepM: number; structures: Record<string, number[][][]> };

const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
/** The high LOD's curve setting: its own block, else the layer's one setting. */
const curvesAtHigh = (layer: (typeof LAYER_IDS)[number]): { maxAngle: number; boundsTol: number } => {
  const c = buildConfig(layer).curves! as { maxAngle?: number; boundsTol: number; high?: { maxAngle: number; boundsTol?: number } };
  return { maxAngle: c.high?.maxAngle ?? c.maxAngle!, boundsTol: c.high?.boundsTol ?? c.boundsTol };
};
const sampled = LAYER_IDS.filter((l) => buildConfig(l).curves?.centrelineStep !== undefined);

describe("centreline samples", () => {
  it("at least one layer writes them (the organs' ducts)", () => {
    expect(sampled.length).toBeGreaterThan(0);
  });
  for (const layer of sampled)
    it(`${layer}: the file agrees with build.json and the manifest, and every sample is inside its structure`, () => {
      const step = buildConfig(layer).curves!.centrelineStep!;
      const manifest = read<Manifest>(`assets/build/${manifestFile(layer)}`);
      const path = `assets/build/${centrelineFile(layer)}`;
      expect(existsSync(path), path).toBe(true);
      expect(manifest.centrelines).toEqual({ file: centrelineFile(layer), stepM: step, structures: expect.any(Number) });
      const file = read<Centrelines>(path);
      expect(file.stepM).toBe(step);
      const ids = Object.keys(file.structures);
      expect(ids.length).toBe(manifest.centrelines!.structures);
      const outside: string[] = [];
      const { maxAngle, boundsTol } = curvesAtHigh(layer);
      const tol = 1e-4 + (maxAngle > 10 ? boundsTol : 0);
      for (const id of ids) {
        const box = manifest.objects[id]?.lods.high;
        expect(box, `${id} is in the manifest`).toBeDefined();
        const splines = file.structures[id]!;
        expect(splines.length, `${id} has a spline`).toBeGreaterThan(0);
        for (const spline of splines) {
          expect(spline.length).toBeGreaterThan(0);
          // consecutive samples are at most one step apart (rounded to 0.01 mm)
          for (let i = 1; i < spline.length; i++) expect(Math.hypot(...spline[i]!.map((v, k) => v - spline[i - 1]![k]!))).toBeLessThanOrEqual(step + 2e-5);
          for (const p of spline) if (p.some((v, k) => v < box!.bboxMin[k]! - tol || v > box!.bboxMax[k]! + tol)) outside.push(id);
        }
      }
      expect([...new Set(outside)]).toEqual([]);
    });
});
