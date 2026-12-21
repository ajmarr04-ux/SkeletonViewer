// The hidden list (SPEC-quick-hide.md §4): pure, so its rows are tested
// without a page. Generic: the caller passes how a structure's parent, parts
// and layer are looked up; nothing here names a layer or kind.

export type HiddenRow = {
  /** The structure the row names: a whole (a muscle, an organ) when all its parts are hidden, else the ID itself. */
  id: string;
  /** The hidden IDs the row's "Show" brings back (a whole's parts, or the ID). */
  targets: string[];
};

export type HiddenGroup = { layer: string; rows: HiddenRow[] };

export type HiddenListLookups = {
  parentOf: (id: string) => string | null;
  partsOf: (id: string) => readonly string[] | undefined;
  layerOf: (id: string) => string | null;
};

/**
 * The rows of the hidden list, newest first, grouped by layer (groups in the order of their newest row). `hidden`
 * is in the order the structures were hidden (the store's set keeps insertion order, `hid=` keeps the link's). A
 * part whose whole has every part hidden is folded into one row for the whole (hiding a muscle hides its parts), at
 * the place of its newest part; a part hidden on its own keeps its own row.
 */
export function hiddenRows(hidden: Iterable<string>, look: HiddenListLookups): HiddenGroup[] {
  const set = new Set(hidden);
  const newestFirst = [...set].reverse();
  const rows: HiddenRow[] = [];
  const seen = new Set<string>();
  for (const id of newestFirst) {
    const parent = look.parentOf(id);
    const parts = parent !== null ? look.partsOf(parent) : undefined;
    const whole = parent !== null && parts !== undefined && parts.length > 0 && parts.every((p) => set.has(p));
    const rowId = whole ? parent : id;
    if (seen.has(rowId)) continue;
    seen.add(rowId);
    rows.push({ id: rowId, targets: whole ? [...parts!] : [id] });
  }
  const groups = new Map<string, HiddenRow[]>();
  for (const row of rows) {
    const layer = look.layerOf(row.targets[0]!) ?? "";
    const g = groups.get(layer);
    if (g) g.push(row);
    else groups.set(layer, [row]);
  }
  return [...groups].map(([layer, rs]) => ({ layer, rows: rs }));
}

/** The hidden set with one row's structures shown again, in the same order. */
export function withoutRow(hidden: ReadonlySet<string>, targets: readonly string[]): string[] {
  const drop = new Set(targets);
  return [...hidden].filter((id) => !drop.has(id));
}
