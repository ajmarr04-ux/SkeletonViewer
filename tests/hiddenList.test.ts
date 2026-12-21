import { describe, expect, it } from "vitest";
import { hiddenRows, withoutRow, type HiddenListLookups } from "../src/state/hiddenList";

// A made-up layout: layer "a" with a whole "w" of parts w1, w2; layer "b" with x, y.
const look: HiddenListLookups = {
  parentOf: (id) => (id === "w1" || id === "w2" ? "w" : null),
  partsOf: (id) => (id === "w" ? ["w1", "w2"] : undefined),
  layerOf: (id) => (id.startsWith("w") || id === "z" ? "a" : "b"),
};

describe("hidden list rows (SPEC-quick-hide §4)", () => {
  it("lists newest first, grouped by layer in the order of their newest row", () => {
    expect(hiddenRows(["x", "z", "y"], look)).toEqual([
      { layer: "b", rows: [{ id: "y", targets: ["y"] }, { id: "x", targets: ["x"] }] },
      { layer: "a", rows: [{ id: "z", targets: ["z"] }] },
    ]);
  });
  it("folds a whole with every part hidden into one row, at its newest part", () => {
    expect(hiddenRows(["w1", "x", "w2"], look)).toEqual([
      { layer: "a", rows: [{ id: "w", targets: ["w1", "w2"] }] },
      { layer: "b", rows: [{ id: "x", targets: ["x"] }] },
    ]);
  });
  it("keeps a part hidden on its own as its own row", () => {
    expect(hiddenRows(["w2"], look)).toEqual([{ layer: "a", rows: [{ id: "w2", targets: ["w2"] }] }]);
  });
  it("is empty with nothing hidden", () => {
    expect(hiddenRows([], look)).toEqual([]);
  });
  it("shows one row again, keeping the order of the rest", () => {
    expect(withoutRow(new Set(["x", "w1", "y", "w2"]), ["w1", "w2"])).toEqual(["x", "y"]);
  });
});
