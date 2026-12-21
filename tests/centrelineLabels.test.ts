import { describe, expect, it } from "vitest";
import { CENTRELINE_TRIES, midRun, spreadIndices } from "../src/scene/labels";

describe("centreline label anchors (SPEC-circulatory §8.3)", () => {
  it("spreads the tries over the spline, ends included", () => {
    expect(spreadIndices(4)).toEqual([0, 1, 2, 3]);
    const s = spreadIndices(100);
    expect(s).toHaveLength(CENTRELINE_TRIES);
    expect(s[0]).toBe(0);
    expect(s.at(-1)).toBe(99);
    expect(new Set(s).size).toBe(s.length);
  });
  it("anchors at the seen sample nearest the middle of the seen run", () => {
    expect(midRun([false, true, true, true, false])).toBe(2);
    expect(midRun([true, false, false, false, true])).toBe(0);
    expect(midRun([false, false, true, false, true, true, false])).toBe(4);
    expect(midRun([false, false])).toBeNull();
  });
});
