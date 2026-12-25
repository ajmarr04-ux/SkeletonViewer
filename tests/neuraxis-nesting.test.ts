import { describe, expect, it } from "vitest";
import data from "../assets/build/neuraxis-nesting.json";
import ids from "../content/neuraxis-ids.json";
import build from "../src/systems/nervous/neuraxis/build.json";
import { decideHole, REAL_OPENINGS, relationOf, type Hole } from "../src/systems/nervous/mapping/neuraxis/rules";

// M26 session FE: what lies inside what, and the decision for each open edge (SPEC-nervous.md §6.2).
type Pair = { a: string; in: string; inside: number; depth: number; near: number; relation: string };
const pairs = data.pairs as Pair[];
const withMesh = (ids as { id: string; meshAvailable: boolean }[]).filter((r) => r.meshAvailable).map((r) => r.id);
const relation = (a: string, b: string) => pairs.find((p) => p.a === a && p.in === b)?.relation;
const holes = data.holes as unknown as Record<string, Hole[]>;
const twin = (id: string) => id.replace(/_(left|right)$/, (_, s: string) => (s === "left" ? "_right" : "_left"));

describe("the rules", () => {
  it("names a relation from the measured shares", () => {
    expect(relationOf(0.95, 1, 0.3)).toBe("buried");
    expect(relationOf(0.2, 0.8, 0.3)).toBe("shell");
    expect(relationOf(0.4, 0.6, 3)).toBe("partly");
    expect(relationOf(0.02, 0.3, 0)).toBe("touching");
  });
  it("the build leaves the same structures open (M26 FG)", () => {
    expect([...build.repairs.keepOpen].sort()).toEqual(Object.keys(REAL_OPENINGS).sort());
  });
  it("closes a gap, leaves a real opening and skips a seam", () => {
    expect(decideHole("culmen", { close: "fill" })).toBe("close");
    expect(decideHole("sclera_left", { close: "fill" })).toBe("open");
    expect(decideHole("pons", { close: "seam" })).toBe("seam");
  });
});

describe("the measured nesting", () => {
  it("covers every structure with a mesh and names no other", () => {
    expect(Object.keys(data.hidden).sort()).toEqual([...withMesh].sort());
    const known = new Set(withMesh);
    for (const p of pairs) expect(known.has(p.a) && known.has(p.in), `${p.a} in ${p.in}`).toBe(true);
    for (const id of Object.keys(holes)) expect(known.has(id), id).toBe(true);
  });
  it("finds the nuclei inside the brainstem, the tracts inside the cord and the lens inside the eye", () => {
    expect(relation("red_nucleus_left", "midbrain")).toBe("buried");
    expect(relation("motor_nucleus_of_facial_nerve_right", "pons")).toBe("buried");
    expect(relation("olive_left", "medulla_oblongata")).toBe("buried");
    expect(relation("lateral_corticospinal_tract", "white_matter_of_spinal_cord")).toBe("buried");
    expect(relation("lens_right", "sclera_right")).toBe("buried");
    expect(relation("precentral_gyrus_left", "white_matter_of_cerebral_hemisphere_left")).toBe("shell");
    expect(relation("thalamus_left", "white_matter_of_cerebral_hemisphere_left")).not.toBe("buried");
  });
  it("has no ring: nothing is buried in a structure that is buried in it", () => {
    for (const p of pairs.filter((q) => q.relation === "buried")) expect(relation(p.in, p.a), `${p.a} in ${p.in}`).not.toBe("buried");
  });
  it("agrees on the two sides", () => {
    for (const p of pairs.filter((q) => q.relation === "buried")) expect(relation(twin(p.a), twin(p.in)), `${p.a} in ${p.in}`).toBe("buried");
  });
});

describe("the open edges", () => {
  it("has a decision for each, by the rule, and none it can't close", () => {
    for (const [id, l] of Object.entries(holes))
      for (const h of l) {
        expect(h.close, id).not.toBe("branched");
        expect(h.decision, id).toBe(decideHole(id, h));
      }
  });
});
