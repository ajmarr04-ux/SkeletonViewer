// Per-structure colours (M20 DN): a layer whose descriptor has
// `colour.mode: "per-structure"` names a colour table in its content half
// (`LayerContent.colours`). The table names swatches (a hex each, with the
// atlas colour it started from and the reason) and assigns them by ID, by part
// type and by kind; this resolves every row of the layer. Pure: the content
// compiler ships the result in the layer's lazy content chunk, the scripts and
// tests read it from disk. Names no layer, kind or structure.

export type Swatch = {
  /** The colour drawn (sRGB hex). */
  hex: string;
  /** The colour it started from, when a readability nudge moved it (`hex` differs). */
  atlas?: string;
  /** Why this colour (what the tissue looks like), and why a nudge if there was one. */
  why: string;
};

export type ColourTable = {
  $comment?: string;
  swatches: Readonly<Record<string, Swatch>>;
  /** Swatches allowed to touch another layer's one colour at a similar lightness (M26 FI), each with why; ΔE must still hold. */
  allowed?: readonly { swatch: string; layer: string; why: string }[];
  /** Swatch by structure ID: wins over everything else. */
  ids?: Readonly<Record<string, string>>;
  /** Swatch by part type (an `organ_part`'s `partType`), before the parent's. */
  partTypes?: Readonly<Record<string, string>>;
  /** Swatch by kind: the default. */
  kinds?: Readonly<Record<string, string>>;
};

/** The ID table's fields the resolution reads. */
export type ColourRow = { id: string; kind: string; layer?: string; partType?: string | null; parent?: string | null; meshAvailable: boolean };

/** A structure's resolved colour: its swatch name and hex. */
export type Resolved = { swatch: string; hex: string };

/**
 * Every row's colour: its own ID's swatch, else its part type's, else its
 * parent's own (by ID), else its kind's. A no-mesh structure with no swatch of
 * its own takes its first meshed part's (a parent drawn as its parts). Throws on
 * a row with no colour, an unknown swatch, a bad hex or an entry for an ID not
 * in the rows.
 */
export function resolveColours(table: ColourTable, rows: readonly ColourRow[]): Record<string, Resolved> {
  const errors: string[] = [];
  for (const [name, s] of Object.entries(table.swatches)) {
    if (!/^#[0-9a-f]{6}$/.test(s.hex)) errors.push(`swatch ${name}: hex ${s.hex} is not #rrggbb (lower case)`);
    if (s.atlas !== undefined && !/^#[0-9a-f]{6}$/.test(s.atlas)) errors.push(`swatch ${name}: atlas ${s.atlas} is not #rrggbb (lower case)`);
    if (!s.why.trim()) errors.push(`swatch ${name}: no reason`);
  }
  const known = new Set(rows.map((r) => r.id));
  const swatch = (name: string | undefined, where: string): string | undefined => {
    if (name === undefined) return undefined;
    if (!(name in table.swatches)) errors.push(`${where}: unknown swatch ${name}`);
    return name;
  };
  for (const id of Object.keys(table.ids ?? {})) if (!known.has(id)) errors.push(`ids.${id}: not in the layer's ID table`);
  const own = (r: ColourRow) => swatch(table.ids?.[r.id], `ids.${r.id}`);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const out: Record<string, Resolved> = {};
  const direct = (r: ColourRow): string | undefined => {
    const parent = r.parent ? byId.get(r.parent) : undefined;
    return (
      own(r) ??
      (r.partType ? swatch(table.partTypes?.[r.partType], `partTypes.${r.partType}`) : undefined) ??
      (parent ? own(parent) : undefined)
    );
  };
  const partsOf = (id: string) => rows.filter((r) => r.parent === id && r.meshAvailable);
  for (const r of rows) {
    let name = direct(r);
    if (name === undefined && !r.meshAvailable) {
      const first = partsOf(r.id)[0];
      name = first ? (direct(first) ?? swatch(table.kinds?.[first.kind], `kinds.${first.kind}`)) : undefined;
    }
    name ??= swatch(table.kinds?.[r.kind], `kinds.${r.kind}`);
    if (name === undefined) {
      errors.push(`${r.id}: no colour (no swatch for its ID, part type, parent or kind)`);
      continue;
    }
    const s = table.swatches[name];
    if (s) out[r.id] = { swatch: name, hex: s.hex };
  }
  if (errors.length > 0) throw new Error(`colour table: ${errors.join("; ")}`);
  return out;
}

/** The hexes a content chunk ships: ID → `#rrggbb`. */
export const colourHexes = (resolved: Readonly<Record<string, Resolved>>): Record<string, string> =>
  Object.fromEntries(Object.entries(resolved).map(([id, r]) => [id, r.hex]));

/** The lightest a key-strip colour may be below (CIE L*): darker ones fall under 3:1 on the colour key's dark background. */
export const STRIP_MIN_L = 50;

/**
 * The colour key's strip for a per-structure layer (M20 DN): up to `n` of its distinct colours, evenly spread from
 * dark to light among those light enough to keep 3:1 on the key's background (tests/colourVision.test.ts).
 */
export function keyStrip(hexes: Iterable<string>, lightness: (hex: string) => number, n = 4): string[] {
  const shown = [...new Set(hexes)].filter((h) => lightness(h) >= STRIP_MIN_L).sort((a, b) => lightness(a) - lightness(b) || a.localeCompare(b));
  if (shown.length <= n) return shown;
  return Array.from({ length: n }, (_, i) => shown[Math.round((i * (shown.length - 1)) / (n - 1))]!);
}
