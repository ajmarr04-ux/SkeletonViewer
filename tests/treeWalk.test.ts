import { describe, expect, it } from "vitest";
import { walkAnnouncement, walkTarget } from "../src/state/treeWalk";
import { EDGE_TYPES, LAYER_IDS, layerDescriptor, treeWalkSteps, type KindId } from "../src/systems/registry";
import { edgeTypeIndex } from "../src/graph/edgeTypes";

const graph: Record<string, Record<string, string[]>> = {
  child: { up1: [], up2: ["parent"] },
  parent: { down2: ["hiddenKid", "child", "other"] },
};
const nb = (id: string, name: string) => graph[id]?.[name] ?? [];

describe("the tree walk (SPEC-circulatory §8.4)", () => {
  it("goes along the first step name with a neighbour, to the first one shown", () => {
    expect(walkTarget("child", ["up1", "up2"], nb, () => true)).toEqual({ target: "parent", notShown: null });
    expect(walkTarget("parent", ["down2"], nb, (id) => id !== "hiddenKid")).toEqual({ target: "child", notShown: null });
    expect(walkTarget("parent", ["down2"], nb, () => false)).toEqual({ target: null, notShown: "hiddenKid" });
    expect(walkTarget("child", ["up1"], nb, () => true)).toEqual({ target: null, notShown: null });
  });
  it("announces where it went, or why it didn't", () => {
    const name = (id: string) => id.toUpperCase();
    expect(walkAnnouncement("up", { target: "a", notShown: null }, name, "3 of 9.")).toBe("Up: A. 3 of 9.");
    expect(walkAnnouncement("down", { target: "a", notShown: null }, name, "4 of 9.")).toBe("Down: A. 4 of 9.");
    expect(walkAnnouncement("down", { target: null, notShown: "b" }, name, "")).toBe("B isn't shown.");
    expect(walkAnnouncement("up", { target: null, notShown: null }, name, "")).toBe("Nothing above it.");
    expect(walkAnnouncement("down", { target: null, notShown: null }, name, "")).toBe("No branches.");
  });
  it("every kind's walk names registered, directed step names, and down flips up in order", () => {
    const index = edgeTypeIndex(EDGE_TYPES);
    const kinds = LAYER_IDS.flatMap((l) => layerDescriptor(l).kinds).filter((k) => k.treeWalk);
    expect(kinds.map((k) => k.id).sort()).toEqual(["artery", "duct", "ganglion", "nerve", "vein"]);
    for (const k of kinds) {
      const up = treeWalkSteps(k.id as KindId, "up")!;
      const down = treeWalkSteps(k.id as KindId, "down")!;
      expect(down).toHaveLength(up.length);
      up.forEach((n, i) => {
        const u = index.byLabel(n)!;
        const d = index.byLabel(down[i]!)!;
        expect(u, n).toBeDefined();
        expect(u.type.symmetric).toBe(false);
        expect(d.type.id).toBe(u.type.id);
        expect(d.inverse).toBe(!u.inverse);
      });
    }
    expect(treeWalkSteps("artery", "down")).toEqual(["continues_as", "has branch", "gives rise to"]);
    expect(treeWalkSteps("bone", "up")).toBeNull();
  });
  it("every kind with a centreline label anchor is a curve-built kind (the nerves' walk waits for M25's branches)", () => {
    const kinds = LAYER_IDS.flatMap((l) => layerDescriptor(l).kinds).filter((k) => k.labelAnchor === "centreline");
    expect(kinds.map((k) => k.id).sort()).toEqual(["artery", "duct", "nerve", "vein"]);
  });
});
