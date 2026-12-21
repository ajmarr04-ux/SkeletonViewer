import { describe, expect, it } from "vitest";
import { nearestOnSpline, nearestTube, preferTube, TUBE_HIT_PX } from "../src/scene/pick";

const s = (x: number, y: number, depth = 1) => ({ x, y, depth });

describe("picking along a tube (SPEC-circulatory §8.1)", () => {
  it("measures to the segment, not just the samples, and interpolates the depth", () => {
    expect(nearestOnSpline([s(0, 0, 1), s(100, 0, 2)], { x: 50, y: 6 })).toEqual({ distPx: 6, depth: 1.5 });
    expect(nearestOnSpline([s(0, 0), s(100, 0)], { x: -3, y: 4 })!.distPx).toBe(5);
  });
  it("skips unusable samples: a run's lone sample counts as a point", () => {
    expect(nearestOnSpline([s(0, 0), null, s(50, 0), null], { x: 50, y: 3 })).toEqual({ distPx: 3, depth: 1 });
    expect(nearestOnSpline([null, null], { x: 0, y: 0 })).toBeNull();
  });
  it("the nearest tube within the tolerance wins (8 px mouse, 20 px touch)", () => {
    expect(TUBE_HIT_PX).toEqual({ mouse: 8, touch: 20 });
    const tubes = [
      { id: "a", splines: [[s(0, 10), s(100, 10)]] },
      { id: "b", splines: [[s(0, 20), s(100, 20)], [s(0, 4), s(100, 4)]] },
    ];
    expect(nearestTube(tubes, { x: 50, y: 0 }, 8)?.id).toBe("b");
    expect(nearestTube(tubes, { x: 50, y: 40 }, 8)).toBeNull();
    expect(nearestTube(tubes, { x: 50, y: 40 }, 20)?.id).toBe("b");
  });
  it("a tube takes the click only if nothing solid is nearer", () => {
    const tube = { id: "vessel", distPx: 4, depth: 1.0 };
    expect(preferTube(null, tube)).toBe("vessel");
    expect(preferTube({ id: "femur", depth: 1.02 }, tube)).toBe("vessel");
    expect(preferTube({ id: "muscle", depth: 0.98 }, tube)).toBe("muscle");
    expect(preferTube({ id: "vessel", depth: 0.99 }, tube)).toBe("vessel");
    expect(preferTube({ id: "femur", depth: 1 }, null)).toBe("femur");
    expect(preferTube(null, null)).toBeNull();
  });
});

describe("hover brightening (SPEC-circulatory §8.2)", async () => {
  const { Vector4 } = await import("three");
  const { HOVER_GAIN, liftColour } = await import("../src/scene/tints");
  it("multiplies the instance colour (white included, the material carries the layer's colour) and keeps the pattern", () => {
    const out = liftColour(new Vector4(), new Vector4(1, 0.5, 0, 0.75));
    expect(out.x).toBeCloseTo(HOVER_GAIN);
    expect(out.y).toBeCloseTo(0.5 * HOVER_GAIN);
    expect(out.z).toBe(0);
    expect(out.w).toBe(0.75);
  });
});
