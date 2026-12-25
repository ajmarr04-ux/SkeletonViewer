import { describe, expect, it } from "vitest";
import nesting from "../assets/build/neuraxis-nesting.json";
import peel from "../assets/build/neuraxis-peel.json";
import depths from "../content/neuraxis/depth.json";
import raw from "../content/neuraxis-ids.json";
import { depthOf, type DepthEntry } from "../src/content/layerDepth";
import { peelHints } from "../src/content/peel";
import { shownIn, viewOf } from "../src/scene/isolation";
import { DEFAULT_MODES, depthSpec } from "../src/systems/registry";
import { containerOf, revealStop } from "../src/systems/nervous/mapping/neuraxis/rules";
import { measureAdjacency } from "../scripts/lib/adjacency";
import { TOUCH_DE, TOUCH_DL, touchingPairs, type Coloured } from "../scripts/lib/colour-pairs";
import { readLayerColours } from "../scripts/lib/content-files";
import { layerNodeMeshes } from "../scripts/lib/layer-models";

// M26 session FH: reaching the buried parts (SPEC-nervous.md §6.3, §7.1, §7.2; D4) and the natural colours (D2).
const L = "neuraxis";
const entries = raw as (DepthEntry & { meshAvailable: boolean })[];
const depth = new Map(entries.map((e) => [e.id, depthOf(e, { [L]: depths })!]));
const rows = peel.structures as { id: string; hidden: number[]; stop?: number; inside?: string }[];
const hints = peelHints({ structures: rows });

describe("the depth file", () => {
  it("uses each of the four depths, the deepest for what is never peeled", () => {
    expect(depthSpec(L)!.stops).toHaveLength(4);
    expect(new Set(depth.values())).toEqual(new Set([1, 2, 3, 4]));
    expect(["falx_cerebri", "precentral_gyrus_left", "sclera_left", "white_matter_of_spinal_cord", "pons", "lateral_corticospinal_tract", "red_nucleus_left", "hippocampus_right", "retina_left"].map((id) => depth.get(id))).toEqual([1, 2, 2, 2, 3, 3, 4, 4, 4]);
  });
  it("a structure buried in another is deeper than it, but for the cell columns and one tract inside the cord's grey matter", () => {
    const same = nesting.pairs.filter((p) => p.relation === "buried" && depth.get(p.a)! <= depth.get(p.in)!).map((p) => `${p.a} in ${p.in}`);
    expect(same).toEqual([
      "intermediolateral_nucleus in lateral_intermediate_substance_of_spinal_cord",
      "intermediomedial_nucleus in lateral_intermediate_substance_of_spinal_cord",
      "medial_vestibulospinal_tract in lateral_intermediate_substance_of_spinal_cord",
      "nucleus_proprius_of_spinal_cord in posterior_horn_of_spinal_cord",
    ]);
  });
});

describe("Peel to see", () => {
  it("the rules: the first stop that shows it and takes its container; else the last that leaves it; none for an outer surface", () => {
    expect(revealStop([1, 1, 0.5, 0.2], 4)).toBe(2);
    expect(revealStop([1, 0.5, 0.5, 0.2], 4, 2)).toBe(2);
    expect(revealStop([1, 1, 1, 0.99], 4)).toBe(3);
    expect(revealStop([1, 1, 0.1, 0.1], 2)).toBe(0);
    const pairs = [{ a: "x", in: "dura", inside: 1, depth: 4, relation: "buried" }, { a: "x", in: "cord", inside: 1, depth: 2, relation: "buried" }, { a: "x", in: "horn", inside: 1, depth: 1, relation: "buried" }];
    expect(containerOf("x", pairs, new Map([["x", 4], ["dura", 1], ["cord", 2], ["horn", 4]]))).toBe("cord");
    expect(containerOf("y", pairs, new Map())).toBeUndefined();
  });
  it("covers every mesh; every buried structure under the outer surfaces has a stop below its own depth that takes its container away", () => {
    expect(rows.map((r) => r.id).sort()).toEqual(entries.filter((e) => e.meshAvailable).map((e) => e.id).sort());
    for (const r of rows.filter((x) => x.stop !== undefined)) {
      if (depth.get(r.id)! > 2) expect(r.stop, r.id).toBeGreaterThan(0);
      if (!r.stop) continue;
      expect(r.stop, r.id).toBeLessThan(depth.get(r.id)!);
      if (r.inside) expect(depth.get(r.inside), r.id).toBeLessThanOrEqual(r.stop);
    }
    expect(hints.red_nucleus_left).toEqual({ stop: 3, inside: "midbrain" });
    expect(hints.lens_right).toEqual({ stop: 2, inside: "sclera_right" });
    expect(hints.thalamus_left).toEqual({ stop: 3 });
    expect(hints.precentral_gyrus_left).toBeUndefined();
  });
});

describe("a selected part in the view", () => {
  const view = (sel: string) => viewOf({ sel, tier: 0, ghostMode: "ghost", grp: null, joint: null, layers: { ...DEFAULT_MODES, [L]: "on", muscles: "on" }, hidden: new Set() }, () => true);
  it("its siblings are ghosted in this layer (the sclera would hide the lens), and stay solid beside a muscle's head", () => {
    expect(["lens_left", "sclera_left", "iris_left"].map((id) => shownIn(view("lens_left"), L, id))).toEqual(["solid", "ghost", "ghost"]);
    expect(["triceps_brachii_medial_head_left", "triceps_brachii_long_head_left"].map((id) => shownIn(view("triceps_brachii_medial_head_left"), "muscles", id))).toEqual(["solid", "solid"]);
  });
});

describe("the natural colours", () => {
  const colours = readLayerColours()[L]!;
  it("both sides of a pair share a colour, and white matter, grey matter and fluid look like it", () => {
    for (const [id, c] of Object.entries(colours)) if (id.endsWith("_left")) expect(colours[id.replace(/_left$/, "_right")]!.hex, id).toBe(c.hex);
    expect(colours.corpus_callosum!.swatch).toBe("cerebral_white_matter");
    expect(colours.putamen_left!.swatch).toBe("deep_nucleus");
    expect(colours.third_ventricle!.swatch).toBe("ventricle");
  });
  it(`touching structures of different tissue differ by ΔE2000 ≥ ${TOUCH_DE} and ΔL* ≥ ${TOUCH_DL}`, async () => {
    // Wider than the layer's own neighbours (1 mm, 10 %; M26 FI), which tests/colourVision.test.ts holds to the rule: at 4 mm also
    // what is seen side by side with a thin gap between.
    const meshes = await layerNodeMeshes(L as Parameters<typeof layerNodeMeshes>[0]);
    const pairs = measureAdjacency(meshes, [...meshes.keys()], { distance: 0.004, share: 0.05, samples: 1000 }, () => false);
    const all = new Map<string, Coloured>(Object.entries(colours).map(([id, r]) => [id, { hex: r.hex, layer: L, swatch: r.swatch }]));
    const touch = touchingPairs(pairs, all, new Set([L]));
    expect(touch.filter((r) => !r.exempt).length).toBeGreaterThan(500);
    expect(touch.filter((r) => !r.pass).map((r) => `${r.a}/${r.b}: ΔE ${r.de}, ΔL* ${r.dl}`)).toEqual([]);
  }, 60_000);
});
