// The colour-vision pair table (M10 plan decision 3, rebuilt from the registry
// in M14 BW, plan decision 7): every colour that can be on screen, and every
// pair of them that can meet, under one rule. Used by tests/colourVision.test.ts
// (the shipped layers) and tests/futureColours.test.ts (the proposed future
// systems, plan decision 10), so both run the same pairs and thresholds.
//
// Names: a layer's solid is its ID (`muscles`), a shade `<layer>:<shade>`
// (`muscles:tendon`), a ghost `ghost:<layer>@<opacity>`, a dimmed solid
// `dim:<layer>` / `dim:<layer>:<shade>`, a tint its role, a region colour
// `region:<region>`, and the marks `accent`, `outline`, `hover`, `background`.
// A per-structure layer's swatches (M20 DN) are `<layer>:@<swatch>`, with their
// ghosts `ghost:<layer>:@<swatch>@<opacity>` and dimmed forms `dim:<layer>:@<swatch>`.

import { drawnColourMode } from "../../src/scene/isolation";
import { dimHex } from "../../src/scene/dimming";
import { ACCENT_COLOUR, SCENE_BACKGROUND, SELECTION_OUTLINE_COLOUR } from "../../src/scene/material";
import { OUTLINE } from "../../src/scene/outline";
import { deltaE2000, linearToSrgb, parseHex, REGIONS, regionColour, simulateCvd, srgbToLinear, toLab, type Rgb } from "../../src/scene/regionColours";
import { TINT_COLOURS } from "../../src/scene/tints";
import { GHOST_OPACITY } from "../../src/state/store";
import { EAGER_LAYER, EAGER_SYSTEM, isLayerId, LAYER_IDS, layerDescriptor, systemOfLayer } from "../../src/systems/registry";

export { drawnColourMode };

/** One layer's colours: from its descriptor, or a proposed future layer's from tests/fixtures/future-colours.json. */
export type LayerColours = {
  id: string;
  material: string;
  shades?: Readonly<Record<string, string>>;
  dim?: number;
  neverWith?: readonly string[];
  lightness?: readonly { with: string; min: number }[];
  ghostMax?: number;
  /** A per-structure layer's swatches (name → hex), its Natural setting (M20 DN); `material` stays its Uniform one. */
  structures?: Readonly<Record<string, string>>;
};

/**
 * Every registered layer's colours, in registry order. With `structures`, a per-structure layer's swatches as its
 * content half's colour table has them (`swatches`: the colours drawn); without, its material only (the future-colours
 * test compares the proposed systems against the layers' own colours).
 */
export const registryLayers = (opts: { structures?: (layer: string) => Readonly<Record<string, string>> | undefined } = {}): LayerColours[] =>
  LAYER_IDS.map((id) => {
    const c = layerDescriptor(id).colour;
    const structures = c.mode === "per-structure" ? opts.structures?.(id) : undefined;
    return { id, material: c.material, shades: c.shades, dim: c.dim, neverWith: c.neverWith, lightness: c.lightness, ghostMax: c.ghostMax, ...(structures ? { structures } : {}) };
  });

export const hex = (c: Rgb): string => `#${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0")).join("")}`;
/** `fg` at `alpha` over `bg` (sRGB, as the browser composites). */
export const over = (fg: string, alpha: number, bg: string): string => {
  const f = parseHex(fg);
  const b = parseHex(bg);
  return hex(f.map((x, i) => x * alpha + b[i]! * (1 - alpha)) as Rgb);
};

/** Context dimming (M14 plan decision 9): the app's own rule, `src/scene/dimming.ts` (moved there in BY). */
export const dim = dimHex;

/** The opacity a layer's ghost is drawn at when the slider says `o` (the app's `ghostOpacityFor`). */
export const ghostAt = (l: LayerColours, o: number): number => Math.min(o, l.ghostMax ?? 1);

export type Role = "solid" | "shade" | "structure" | "ghost" | "dim" | "tint" | "region" | "mark";
/** `structure`: the row is a per-structure layer's swatch, in full, ghosted or dimmed form (M20 DN). */
export type Entry = { name: string; colour: string; role: Role; layer?: string; structure?: boolean };

export type TableOptions = {
  /** Add the dimmed solid and shades of each layer with a `dim` amount (plan decision 9). */
  dimmed?: boolean;
};

/** The table: every layer's solid, shades and three ghosts, the tints, the region colours (bones only, spec §7.4) and the marks. */
export function colourTable(layers: readonly LayerColours[], opts: TableOptions = {}): Entry[] {
  const out: Entry[] = [];
  for (const l of layers) {
    out.push({ name: l.id, colour: l.material, role: "solid", layer: l.id });
    for (const [s, c] of Object.entries(l.shades ?? {})) out.push({ name: `${l.id}:${s}`, colour: c, role: "shade", layer: l.id });
    for (const [s, c] of Object.entries(l.structures ?? {})) out.push({ name: `${l.id}:@${s}`, colour: c, role: "structure", layer: l.id, structure: true });
  }
  // Ghosts are the layer's material only: the ghost batches carry no instance colours, so a ghosted tendon is drawn in
  // the muscle colour. A per-structure layer's ghosts carry its structures' colours (M20 DN), and its Uniform one.
  for (const l of layers)
    for (const o of [GHOST_OPACITY.min, GHOST_OPACITY.default, GHOST_OPACITY.max]) {
      out.push({ name: `ghost:${l.id}@${o}`, colour: over(l.material, ghostAt(l, o), SCENE_BACKGROUND), role: "ghost", layer: l.id });
      for (const [s, c] of Object.entries(l.structures ?? {}))
        out.push({ name: `ghost:${l.id}:@${s}@${o}`, colour: over(c, ghostAt(l, o), SCENE_BACKGROUND), role: "ghost", layer: l.id, structure: true });
    }
  if (opts.dimmed)
    for (const l of layers) {
      if (!l.dim) continue;
      out.push({ name: `dim:${l.id}`, colour: dim(l.material, l.dim), role: "dim", layer: l.id });
      for (const [s, c] of Object.entries(l.shades ?? {})) out.push({ name: `dim:${l.id}:${s}`, colour: dim(c, l.dim), role: "dim", layer: l.id });
      for (const [s, c] of Object.entries(l.structures ?? {})) out.push({ name: `dim:${l.id}:@${s}`, colour: dim(c, l.dim), role: "dim", layer: l.id, structure: true });
    }
  for (const [r, c] of Object.entries(TINT_COLOURS)) out.push({ name: r, colour: c, role: "tint" });
  for (const r of REGIONS) if (r.region !== "teeth") out.push({ name: `region:${r.region}`, colour: regionColour(r.region), role: "region", layer: EAGER_LAYER });
  out.push(
    { name: "accent", colour: ACCENT_COLOUR, role: "mark" },
    { name: "outline", colour: SELECTION_OUTLINE_COLOUR, role: "mark" },
    { name: "hover", colour: OUTLINE.hover.colour, role: "mark" },
    { name: "background", colour: SCENE_BACKGROUND, role: "mark" },
  );
  return out;
}

/** Layers that never meet (a descriptor's `neverWith`, either way round). */
const apart = (layers: readonly LayerColours[], a: Entry, b: Entry): boolean => {
  if (!a.layer || !b.layer || a.layer === b.layer) return false;
  const never = (x: string, y: string) => layers.find((l) => l.id === x)?.neverWith?.includes(y) ?? false;
  return never(a.layer, b.layer) || never(b.layer, a.layer);
};

const EAGER = EAGER_LAYER as string;
const is = (role: Role) => (e: Entry) => e.role === role;
const isName = (n: string) => (e: Entry) => e.name === n;
/** The eager layer's own colour, solid or dimmed (the ivory: bones and teeth). */
const ivory = (e: Entry) => e.layer === EAGER && (e.role === "solid" || e.role === "dim");
const either = (p: (e: Entry) => boolean, q: (e: Entry) => boolean) => (a: Entry, b: Entry) => (p(a) && q(b)) || (q(a) && p(b));

/**
 * Pairs that never meet on screen, or are tested elsewhere: the first rule that
 * matches gives the reason. These are drawing rules, not layers (plan decision
 * 7): which layers can meet is the descriptors' `neverWith`.
 */
/** A layer colour: a solid, shade or structure, in full, ghosted or dimmed form. */
const layerColourRow = (e: Entry) => e.layer !== undefined && ["solid", "shade", "structure", "ghost", "dim"].includes(e.role);

export const EXEMPT: { test: (a: Entry, b: Entry) => boolean; why: string }[] = [
  // Per-structure layers (M20 DN). What they are still held to: the focus accent, the selection and hover outlines,
  // the role tints and the background, against every swatch in full, ghosted and dimmed form.
  {
    test: (a, b) => !!a.structure && !!b.structure && a.layer === b.layer,
    why: "two structures of one per-structure layer: only touching ones need telling apart, by the touching-pair rule (tests/colourVision.test.ts, the adjacency file)",
  },
  {
    test: (a, b) => a.layer !== undefined && a.layer === b.layer && !!a.structure !== !!b.structure && layerColourRow(a) && layerColourRow(b),
    why: "a per-structure layer's Natural and Uniform colours are never drawn together (the Settings choice)",
  },
  {
    test: (a, b) => (!!a.structure || !!b.structure) && a.layer !== b.layer && layerColourRow(a) && layerColourRow(b),
    why: "per-structure layers are exempt from the layer-identity pairs: the hue tells the structure, not the layer (contacts with other systems are in assets/build/REPORT-colours.md)",
  },
  { test: (a, b) => is("region")(a) && is("region")(b), why: "two region colours: tests/regionColours.test.ts (M5)" },
  { test: (a, b) => either(is("region"), (e) => e.layer === EAGER && e.role === "solid")(a, b), why: "the teeth keep the ivory in colour-by-region: tests/regionColours.test.ts (M5)" },
  { test: either(is("region"), is("tint")), why: "colour-by-region pauses while any tint or patch is drawn (drawnColourMode, tested below)" },
  { test: either(is("region"), is("dim")), why: "context dimming is off with colour-by-region (plan decision 9)" },
  {
    test: either(is("region"), (e) => e.layer !== undefined && isLayerId(e.layer) && systemOfLayer(e.layer) !== EAGER_SYSTEM),
    why: "colour-by-region pauses while another system's layer is drawn (pausesRegionColours, SPEC-organs §7.3, M16 CQ)",
  },
  {
    test: either(isName("accent"), (e) => ivory(e) || is("region")(e)),
    why: "the pale accent on ivory and the region colours: the selection outline carries the selection (M3; outline/bone and outline/regions are checked)",
  },
  { test: either(isName("accent"), isName("outline")), why: "the outline is drawn around the accent on purpose: two cues for one selection (M3)" },
  { test: either(isName("hover"), isName("accent")), why: "the hover outline is never drawn on the focus (Isolation.tsx: hover skips focusIds)" },
  { test: either(isName("hover"), isName("outline")), why: "the hover outline and the selection outline are never on the same structure; the joint partner's outline uses the selection blue on purpose" },
  {
    test: (a, b) => (is("ghost")(a) || isName("background")(a)) && (is("ghost")(b) || isName("background")(b)),
    why: "ghosts are faint context, not told apart by colour: the Layers panel names which layer is ghosted",
  },
  { test: either(isName("accent"), (e) => is("ghost")(e) || isName("background")(e)), why: "the focus against ghosts and the background is outlined (outline/ghost and outline/background are checked)" },
  {
    test: (a, b) => a.layer !== undefined && a.layer === b.layer && (is("dim")(a) !== is("dim")(b)) && !is("ghost")(a) && !is("ghost")(b),
    why: "dimming takes a whole layer: a layer's dimmed colours never sit beside its own full ones (plan decision 9)",
  },
];

/**
 * Pairs that sit side by side and need the stronger ≥ 20 (M9 plan decision 8),
 * by name. Since M14 BX the tints carry a pattern (stripes, dots, cross-hatch:
 * `src/scene/patterns.ts`), so a tint against a layer colour needs only the
 * ordinary ≥ 8 (SPEC-platform §7.2: role tints "only need to differ from each
 * other, not from every layer colour"). The tints against each other stay ≥ 20,
 * and so do the tints against the selection accent (a mark, not a layer).
 */
export const STRONG = new Set(
  [
    ["origin", "insertion"],
    ["origin", "antagonist"],
    ["accent", "origin"],
    ["accent", "insertion"],
  ].map(([a, b]) => `${a}/${b}`),
);
export const need = (a: string, b: string): number => (STRONG.has(`${a}/${b}`) || STRONG.has(`${b}/${a}`) ? 20 : 8);
export const MIN_DE = 8;

export type Pairs = { all: (readonly [Entry, Entry])[]; checked: (readonly [Entry, Entry])[]; exemptWhy: (a: Entry, b: Entry) => string | undefined };

export function pairsOf(layers: readonly LayerColours[], table: readonly Entry[]): Pairs {
  const all = table.flatMap((a, i) => table.slice(i + 1).map((b) => [a, b] as const));
  const exemptWhy = (a: Entry, b: Entry) => (apart(layers, a, b) ? "the layers never meet (neverWith)" : EXEMPT.find((e) => e.test(a, b))?.why);
  return { all, checked: all.filter(([a, b]) => exemptWhy(a, b) === undefined), exemptWhy };
}

export type Vision = null | "deuteranopia" | "protanopia";
export const VISIONS: readonly Vision[] = [null, "deuteranopia", "protanopia"];
export const deltaUnder = (kind: Vision, a: string, b: string): number => {
  const lab = (c: string) => toLab(kind ? simulateCvd(parseHex(c), kind) : parseHex(c));
  return deltaE2000(lab(a), lab(b));
};
const round1 = (x: number) => Math.round(x * 10) / 10;

/** Every checked pair under `kind` that falls below its threshold. */
export function lowPairs(pairs: readonly (readonly [Entry, Entry])[], kind: Vision): { pair: string; d: number; need: number }[] {
  return pairs
    .map(([a, b]) => ({ pair: `${a.name}/${b.name}`, d: round1(deltaUnder(kind, a.colour, b.colour)), need: need(a.name, b.name) }))
    .filter((p) => p.d < p.need);
}

/** L* of a colour under `kind`. */
const lightnessUnder = (kind: Vision, c: string): number => toLab(kind ? simulateCvd(parseHex(c), kind) : parseHex(c))[0];
const opaque = (e: Entry) => ["solid", "shade", "structure", "dim"].includes(e.role);

/**
 * The brightness rule (M24 EU): for each layer pair a descriptor names (`colour.lightness`), every solid form of the one
 * (its colour, shades, swatches, dimmed forms) against every solid form of the other, under each kind of vision.
 */
export function lightnessPairs(layers: readonly LayerColours[], table: readonly Entry[]): { pair: string; vision: string; dL: number; min: number }[] {
  return layers.flatMap((l) =>
    (l.lightness ?? []).flatMap(({ with: other, min }) =>
      table
        .filter((a) => a.layer === l.id && opaque(a))
        .flatMap((a) =>
          table
            .filter((b) => b.layer === other && opaque(b))
            .flatMap((b) =>
              VISIONS.map((v) => ({ pair: `${a.name}/${b.name}`, vision: v ?? "normal", dL: Math.abs(lightnessUnder(v, a.colour) - lightnessUnder(v, b.colour)), min })),
            ),
        ),
    ),
  );
}

/**
 * The Ghost opacity slider, every 1 % step (M24 EU): the settings at which a layer's ghost falls under the pair rule
 * against anything it can meet, with the lowest ΔE. The pair table holds only the slider's ends and its default, and a
 * light colour can pass there and match a mid-tone solid in between.
 */
export function ghostSweep(layers: readonly LayerColours[], table: readonly Entry[], slider: { min: number; max: number }): Record<string, { from: number; to: number; worst: number; dE: number; pair: string }> {
  const { checked } = pairsOf(layers, table);
  const seen = (c: string) => VISIONS.map((v) => toLab(v ? simulateCvd(parseHex(c), v) : parseHex(c)));
  const out: ReturnType<typeof ghostSweep> = {};
  for (const l of layers) {
    const row = table.find((e) => e.role === "ghost" && e.layer === l.id && !e.structure && e.name === `ghost:${l.id}@${slider.max}`)!;
    const others = checked.filter((p) => p.includes(row)).map(([a, b]) => (a === row ? b : a)).map((e) => ({ name: e.name, lab: seen(e.colour) }));
    for (let pct = Math.round(slider.min * 100); pct <= Math.round(slider.max * 100); pct++) {
      const lab = seen(over(l.material, ghostAt(l, pct / 100), SCENE_BACKGROUND));
      for (const o of others)
        VISIONS.forEach((v, i) => {
          const d = round1(deltaE2000(lab[i]!, o.lab[i]!));
          if (d >= MIN_DE) return;
          const s = (out[l.id] ??= { from: pct, to: pct, worst: pct, dE: d, pair: "" });
          s.to = pct;
          if (d <= s.dE && (d < s.dE || !s.pair)) Object.assign(s, { worst: pct, dE: d, pair: `${o.name} ${v ?? "normal"}` });
        });
    }
  }
  return out;
}
