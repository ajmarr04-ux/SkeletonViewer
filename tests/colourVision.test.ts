import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EAGER_LAYER, LAYER_IDS, layerDescriptor } from "../src/systems/registry";
import { ACCENT_COLOUR, BONE_COLOUR, capColour, SCENE_BACKGROUND } from "../src/scene/material";
import { OUTLINE } from "../src/scene/outline";
import { contrastRatio, parseHex, toLab, type Rgb } from "../src/scene/regionColours";
import { keyStrip } from "../src/content/structureColours";
import { colourTable, drawnColourMode, ghostSweep, hex, lightnessPairs, lowPairs, over, pairsOf, registryLayers, VISIONS } from "./lib/colourTable";
import { ghostOpacityFor, LAZY_LAYERS, systemOfLayer, type LazyLayerId } from "../src/systems/registry";
import { layerContent, SYSTEM_CONTENT } from "../src/systems/registry.content";
import type { ColourTable } from "../src/content/structureColours";
import { readAllowedTouches, readJson, readLayerColours } from "../scripts/lib/content-files";
import { TOUCH_DE, TOUCH_DL, touchingPairs, type Coloured } from "../scripts/lib/colour-pairs";
import { GHOST_OPACITY } from "../src/state/store";
import { LEGEND_SURFACE, needsRing, SWATCH_RING } from "../src/ui/swatchRing";

// M10 plan decision 3 (session AL), rebuilt from the registry in M14 BW (plan
// decision 7): every colour that can be on screen at once, and every pair of
// them that can actually meet, checked with the colour-vision rule: ΔE2000 ≥ 8
// under normal vision, deuteranopia and protanopia (spec §6.3, M5's
// colour-by-region rule), ≥ 20 for the tints' neighbours (M9 plan decision 8).
// The colours and which layers can meet come from the descriptors
// (`colour.material`, `colour.shades`, `colour.neverWith`); the pair rule and
// the drawing-rule exemptions are in tests/lib/colourTable.ts. If a pair
// fails, the colour changes, not the threshold.

/** A per-structure layer's swatches, from the colour table its content half names (M20 DN). */
const swatchesOf = (layer: string) => {
  const file = (LAZY_LAYERS as readonly string[]).includes(layer) ? layerContent(layer as LazyLayerId).colours : undefined;
  if (!file) return undefined;
  return Object.fromEntries(Object.entries((readJson(file) as ColourTable).swatches).map(([n, s]) => [n, s.hex]));
};
/**
 * Pairs a layer's *provisional* colour is known to fail until the user picks the real one (the nerves from M24 ET to EU,
 * QUESTIONS 206; none today). Held exactly: a new failure, or one that goes away, fails the test.
 */
const CONFLICTS = (readJson("tests/fixtures/future-colours.json") as { registered: { id: string; conflicts?: { pair: string; vision: string; dE: number }[] }[] }).registered.flatMap((r) => r.conflicts ?? []);
const LAYERS = registryLayers({ structures: swatchesOf });
const TABLE = colourTable(LAYERS, { dimmed: true });
const { all, checked, exemptWhy } = pairsOf(LAYERS, TABLE);
const byName = Object.fromEntries(TABLE.map((e) => [e.name, e]));
const ofRole = (role: string) => Object.fromEntries(TABLE.filter((e) => e.role === role).map((e) => [e.name, e.colour]));

/** Solid structures: every layer's material and shades (the bone ivory is also the teeth's). */
const SOLID = { ...ofRole("solid"), ...ofRole("shade") };
const TINTS = ofRole("tint");
const REGION = ofRole("region");

describe("colour vision: every colour that can be on screen at once (M10 decision 3, from the registry since M14 BW)", () => {
  it("the table is the registry's layers, shades and ghosts, the tints, the region colours and the marks", () => {
    const shades = LAYERS.reduce((n, l) => n + Object.keys(l.shades ?? {}).length, 0);
    const swatches = LAYERS.reduce((n, l) => n + Object.keys(l.structures ?? {}).length, 0);
    expect(Object.keys(SOLID)).toHaveLength(LAYER_IDS.length + shades);
    // Every per-structure layer's swatches are in (M20 DN: the organs).
    expect(LAYERS.filter((l) => layerDescriptor(l.id as never).colour.mode === "per-structure").every((l) => Object.keys(l.structures ?? {}).length > 0)).toBe(true);
    expect(Object.keys(ofRole("structure"))).toHaveLength(swatches);
    expect(Object.keys(ofRole("ghost"))).toHaveLength(3 * (LAYER_IDS.length + swatches));
    // Dimmed rows for each layer with a `dim` amount (the muscles: their colour and the tendon shade; the organs: their colour and every swatch).
    expect(Object.keys(ofRole("dim"))).toHaveLength(LAYERS.filter((l) => l.dim).reduce((n, l) => n + 1 + Object.keys(l.shades ?? {}).length + Object.keys(l.structures ?? {}).length, 0));
    expect(Object.keys(TINTS)).toHaveLength(3);
    expect(Object.keys(REGION)).toHaveLength(7);
    expect(TABLE.filter((e) => e.role === "mark").map((e) => e.name)).toEqual(["accent", "outline", "hover", "background"]);
    expect(byName[EAGER_LAYER]!.colour).toBe(BONE_COLOUR);
  });

  it("every layer meets every other (no descriptor declares neverWith today) and is checked against it", () => {
    for (const l of LAYERS) expect(l.neverWith ?? [], l.id).toEqual([]);
    // Every pair a solid structure (not the ivory, which the accent and region rules cover) takes part in with another solid, a tint or a region colour is checked.
    const solidish = (n: string) => n in SOLID;
    for (const [a, b] of all) {
      const [x, y] = [a.name, b.name];
      if (x === EAGER_LAYER || y === EAGER_LAYER) continue;
      // A region colour never meets another system's layer (pausesRegionColours, M16 CQ).
      if ((x in REGION || y in REGION) && exemptWhy(a, b)?.startsWith("colour-by-region pauses while another system")) continue;
      if ((solidish(x) && (solidish(y) || y in TINTS || y in REGION)) || (solidish(y) && (x in TINTS || x in REGION))) expect(exemptWhy(a, b), `${x}/${y}`).toBeUndefined();
    }
    // Every pair with the selection outline is checked, except with the accent it surrounds and the hover outline.
    for (const e of TABLE) if (!["outline", "accent", "hover"].includes(e.name)) expect(exemptWhy(byName.outline!, e), e.name).toBeUndefined();
    // Every swatch, in every form, is checked against the accent (full form), the outlines and every tint (M20 DN).
    for (const e of TABLE.filter((x) => x.structure)) {
      for (const m of ["outline", "hover", ...Object.keys(TINTS)]) if (!(m === "hover" && e.role === "ghost")) expect(exemptWhy(byName[m]!, e), `${m}/${e.name}`).toBeUndefined();
      if (e.role !== "ghost") expect(exemptWhy(byName.accent!, e), `accent/${e.name}`).toBeUndefined();
    }
    expect(checked.length).toBeGreaterThan(150);
  });

  for (const kind of VISIONS) {
    it(`ΔE2000 ≥ 8 (≥ 20 for the tints' neighbours) for every pair that can meet${kind ? ` under ${kind}` : ""}, but a provisional colour's recorded conflicts`, () => {
      const known = CONFLICTS.filter((c) => c.vision === (kind ?? "normal")).map((c) => ({ pair: c.pair, d: c.dE }));
      expect(lowPairs(checked, kind).map(({ pair, d }) => ({ pair, d }))).toEqual(known);
    });
  }

  it("the brightness rule: the layer pairs the descriptors name differ in L* by their minimum under every vision (M24 EU)", () => {
    const pairs = lightnessPairs(LAYERS, TABLE);
    const named = LAYERS.flatMap((l) => (l.lightness ?? []).map((x) => [l.id, x.with] as const));
    for (const [a, b] of named) {
      expect(LAYER_IDS as readonly string[], b).toContain(b);
      expect(pairs.some((p) => p.pair === `${a}/${b}`), `${a}/${b}`).toBe(true);
    }
    expect(pairs.filter((p) => p.dL < p.min).map((p) => `${p.pair} ${p.vision}: ΔL* ${p.dL.toFixed(1)} < ${p.min}`)).toEqual([]);
  });

  it("the brightness rule finds a pair of equal lightness, and dimmed forms count (synthetic)", () => {
    const two = [
      { id: "a", material: "#777777", lightness: [{ with: "b", min: 12 }] },
      { id: "b", material: "#787878", dim: 0.4 },
    ];
    const low = lightnessPairs(two, colourTable(two, { dimmed: true })).filter((p) => p.dL < p.min);
    expect(new Set(low.map((p) => p.pair))).toEqual(new Set(["a/b", "a/dim:b"]));
    expect(low).toHaveLength(6);
  });

  // The pair table holds the slider's ends and default; this holds every step between (M24 EU, QUESTIONS 206 and 207).
  it("no layer's ghost looks like another layer's solid colour at any Ghost opacity setting, but the recorded ranges", () => {
    const found = ghostSweep(LAYERS, TABLE, GHOST_OPACITY);
    expect(found).toEqual((readJson("tests/fixtures/future-colours.json") as { ghostSweep: unknown }).ghostSweep);
  });

  it("a layer's own ghost limit holds the sweep (synthetic)", () => {
    const layers = (ghostMax?: number) => LAYERS.map((l) => (l.id === "nerves" ? { ...l, ghostMax } : l));
    const run = (max?: number) => ghostSweep(layers(max), colourTable(layers(max), { dimmed: true }), GHOST_OPACITY);
    if (!LAYERS.some((l) => l.id === "nerves")) return;
    // The app draws the nerves at their limit whatever the slider says, and another layer at the slider's value.
    expect([0.1, 0.25, 0.5].map((o) => ghostOpacityFor("nerves" as LazyLayerId, o))).toEqual([0.1, 0.25, 0.25]);
    expect(ghostOpacityFor("muscles" as LazyLayerId, 0.5)).toBe(0.5);
    expect(run().nerves).toBeDefined();
    expect(run(0.26).nerves).toBeDefined();
    expect(run(0.25).nerves).toBeUndefined();
  });

  it(`touching structures of a per-structure layer differ by ΔE2000 ≥ ${TOUCH_DE} and ΔL* ≥ ${TOUCH_DL} (M20 DO: the adjacency files)`, () => {
    const colours = new Map<string, Coloured>();
    for (const [layer, rows] of Object.entries(readLayerColours())) for (const [id, r] of Object.entries(rows!)) colours.set(id, { hex: r.hex, layer, swatch: r.swatch });
    // The system's other layers' structures, in their layer's colour (the organs' membranes).
    for (const l of LAZY_LAYERS) {
      if (layerDescriptor(l).colour.mode === "per-structure") continue;
      const lc = layerContent(l);
      if (!lc.idsFile) continue;
      for (const r of readJson(lc.idsFile) as { id: string; layer: string }[]) if (r.layer === l && !colours.has(r.id)) colours.set(r.id, { hex: layerDescriptor(l).colour.material, layer: l });
    }
    let held = 0;
    let measured = 0;
    for (const sys of SYSTEM_CONTENT) {
      if (!sys.adjacency) continue;
      const within = new Set<string>(LAYER_IDS.filter((l) => systemOfLayer(l) === sys.id));
      // A system whose layers aren't registered (the fixture registry has no organs) has nothing to check.
      if (![...within].some((l) => layerDescriptor(l as never).colour.mode === "per-structure")) continue;
      measured++;
      const rows = touchingPairs((readJson(sys.adjacency.out) as { pairs: { a: string; b: string }[] }).pairs, colours, within, readAllowedTouches());
      held += rows.filter((r) => !r.exempt).length;
      expect(rows.filter((r) => !r.pass).map((r) => `${r.a}/${r.b}: ΔE ${r.de}, ΔL* ${r.dl}`)).toEqual([]);
    }
    // The real registry: the organs' touching pairs held to the rule (200 since M22 EDA's adjacency fix, 200-odd before).
    if (measured > 0) expect(held).toBeGreaterThanOrEqual(200);
  });

  it("colour-by-region pauses while a tint or a patch is drawn", () => {
    const none = { tints: new Map(), patches: new Map() };
    expect(drawnColourMode("region", none)).toBe("region");
    expect(drawnColourMode("bone", none)).toBe("bone");
    expect(drawnColourMode("region", { tints: new Map([["humerus_left", "origin" as const]]), patches: new Map() })).toBe("bone");
    expect(drawnColourMode("region", { tints: new Map(), patches: new Map([["biceps_brachii_left", "insertion" as const]]) })).toBe("bone");
    expect(drawnColourMode("bone", { tints: new Map([["humerus_left", "origin" as const]]), patches: new Map() })).toBe("bone");
  });
});

// The overlays' colours come from the stylesheet, so the test reads them there.
const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
function rule(selector: string): string {
  const m = css.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`));
  if (!m) throw new Error(`no rule ${selector} in styles.css`);
  return m[2]!;
}
/** A `background`/`color` value as [hex, alpha]: `#rrggbb` or `rgb(r g b / a)`. */
function colourOf(block: string, prop: "background" | "color"): [string, number] {
  const m = block.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+);`));
  if (!m) throw new Error(`no ${prop} in ${block}`);
  const v = m[1]!.trim();
  if (v.startsWith("#")) return [v, 1];
  const n = v.match(/rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)/);
  if (!n) throw new Error(`can't read ${v}`);
  return [hex([n[1], n[2], n[3]].map((x) => Number(x) / 255) as Rgb), n[4] === undefined ? 1 : Number(n[4])];
}

describe("legend chips and label boxes (M10 decision 3)", () => {
  // The legend sits over the scene's background (bottom left, clear of the skeleton framing).
  const [legendBg, legendAlpha] = colourOf(rule(".legend"), "background");
  const legend = over(legendBg, legendAlpha, SCENE_BACKGROUND);

  it("every legend swatch keeps 3:1 against the legend background (WCAG 1.4.11)", () => {
    // The Section row (M18 DF) shows the eager layer's cap colour.
    // A per-structure layer's chip is a strip of its colours (M20 DN, `keyStrip`).
    const strips = Object.fromEntries(
      Object.entries(readLayerColours()).flatMap(([l, rows]) => keyStrip(Object.values(rows!).map((r) => r.hex), (h) => toLab(parseHex(h))[0]).map((c, i) => [`strip:${l}:${i}`, c])),
    );
    expect(Object.keys(strips).length).toBeGreaterThan(1);
    const swatches: Record<string, string> = { ...ofRole("solid"), ...strips, ...TINTS, ...REGION, section: capColour(layerDescriptor(EAGER_LAYER).colour.material) };
    const low = Object.entries(swatches)
      .map(([n, c]) => ({ n, r: Math.round(contrastRatio(parseHex(c), parseHex(legend)) * 100) / 100 }))
      .filter((x) => x.r < 3);
    // A swatch under 3:1 is drawn with the light ring (M21 EA, src/ui/swatchRing.ts): its edge keeps the contrast.
    expect(low.filter((x) => !needsRing(swatches[x.n]!))).toEqual([]);
    expect(contrastRatio(parseHex(SWATCH_RING), parseHex(legend))).toBeGreaterThanOrEqual(3);
  });

  it("the ring's surface is the legend's background over the scene (M21 EA)", () => {
    expect(LEGEND_SURFACE).toBe(legend);
  });

  it("legend text keeps 4.5:1", () => {
    for (const sel of [".legend-chip", ".legend-item"]) expect(contrastRatio(parseHex(colourOf(rule(sel), "color")[0]), parseHex(legend)), sel).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(parseHex(colourOf(rule(".legend-note"), "color")[0]), parseHex(legend))).toBeGreaterThanOrEqual(4.5);
  });

  it("label text keeps 4.5:1 against its box over any structure, the scene and white", () => {
    const label = rule(".label");
    const [text] = colourOf(label, "color");
    const boxes = { label: colourOf(label, "background"), focus: colourOf(rule(".label-focus"), "background") };
    const under = { ...SOLID, ...ofRole("structure"), ...TINTS, ...REGION, accent: ACCENT_COLOUR, hover: OUTLINE.hover.colour, background: SCENE_BACKGROUND, white: "#ffffff" };
    const low: string[] = [];
    for (const [box, [bg, a]] of Object.entries(boxes))
      for (const [n, c] of Object.entries(under)) {
        const r = contrastRatio(parseHex(text), parseHex(over(bg, a, c)));
        if (r < 4.5) low.push(`${box} over ${n}: ${r.toFixed(2)}`);
      }
    expect(low).toEqual([]);
  });
});
