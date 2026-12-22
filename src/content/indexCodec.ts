// The ID index's wire format (M12 BB, plan decision 7; columns since M23 EPA).
// The index ships in the main chunk, so it is packed:
// - one column per field instead of one row per structure, each value a number
//   into a short table (kind, layer, part type), so gzip sees runs;
// - IDs as one joined string, and a name only where it isn't the ID's own words
//   (`plainName`: "femoral_artery_left" → "Femoral artery"), which it is for
//   most structures;
// - parts as distances to the part's place in the index, not as IDs;
// - a right-side structure (or joint node) that is the exact mirror of its left
//   one (`_left` → `_right` in its ID, parent and parts; everything else equal)
//   is a reference instead of a row.
// Lossless by construction: the encoder only leaves a value out where the
// decoder gives it back exactly, and refuses data it can't write
// (tests/idIndex.test.ts checks the round trip on the real and the fixture data).
//
// `decodeIndex` is the main chunk's half; `encodeIndex` runs in the Vite plugin.

import type { GraphNode } from "../graph/types";
import type { SoftId } from "../layers/softIds";
import type { IndexData } from "./index";

/** One code per entry: midline, left, left followed by its mirror, right (not a mirror), or the mirror of an earlier left one. */
const enum Side {
  Midline = 0,
  Left = 1,
  LeftThenMirror = 2,
  Right = 3,
  Mirror = 4,
}
const SIDES = ["midline", "left", "left", "right"] as const;

/** Per row (an entry that isn't a mirror), in order. `ids` joined by a space, `names` by "|" (empty: `plainName(id)`). */
type Named = { ids: string; names: string };
/** A column of values: the table, then per row the value's place in it. */
type Column = [table: string[], rows: number[]];
export type PackedIndex = {
  eager: IndexData["eager"];
  entries: Named & {
    /** Per entry (mirrors too): its `Side`. A `LeftThenMirror` stands for two entries. */
    side: number[];
    /** Per `Side.Mirror`, in order: how many entries back its left one is. */
    back: number[];
    kind: Column;
    layer: Column;
    /** The table's first value is "" (none). */
    partType: Column;
    mesh: number[];
    /** The rows (not entries) marked `drawn`: few, so a list and not a column. */
    drawn: number[];
    /** 0 = none. */
    depth: number[];
    /** Per row: 0, or each part's place in the index less the structure's own. */
    parts: (number[] | 0)[];
  };
  /** `back`: per node, 0 for a row, or how many nodes back the one it mirrors is. */
  nodes: Named & { back: number[]; node: Column };
};

const toRight = (s: string): string => s.replace(/_left$/, "_right");

/** The name an ID spells out: its words without the side, the first capitalised. */
export function plainName(id: string): string {
  const s = id.replace(/_(left|right)$/, "").replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function mirrorEntry(e: SoftId): SoftId {
  const out: SoftId = { ...e, id: toRight(e.id), side: "right" };
  if (e.parent) out.parent = toRight(e.parent);
  if (e.parts) out.parts = e.parts.map(toRight);
  return out;
}
const mirrorNode = (n: GraphNode): GraphNode => ({ ...n, id: toRight(n.id) });

function unpackNames(p: Named): { id: string; name: string }[] {
  if (p.ids === "") return [];
  const names = p.names.split("|");
  return p.ids.split(" ").map((id, i) => ({ id, name: names[i] || plainName(id) }));
}

export function decodeIndex(p: PackedIndex): IndexData {
  const c = p.entries;
  const value = <T extends string>([table, rows]: Column, r: number) => table[rows[r]!] as T;
  const entries: SoftId[] = [];
  const named = unpackNames(c);
  const mirrors: [left: SoftId, right: SoftId][] = [];
  const mirror = (left: SoftId) => {
    const right = mirrorEntry(left);
    mirrors.push([left, right]);
    entries.push(right);
  };
  const partsAt: [e: SoftId, at: number, parts: number[]][] = [];
  const drawn = new Set(c.drawn);
  let r = 0;
  let m = 0;
  for (const side of c.side) {
    if (side === Side.Mirror) {
      mirror(entries[entries.length - c.back[m++]!]!);
      continue;
    }
    const e: SoftId = { ...named[r]!, kind: value(c.kind, r), layer: value(c.layer, r), side: SIDES[side]!, mesh: c.mesh[r] === 1 };
    const partType = value<NonNullable<SoftId["partType"]>>(c.partType, r);
    if (partType) e.partType = partType;
    if (drawn.has(r)) e.drawn = true;
    if (c.depth[r]) e.depth = c.depth[r] as SoftId["depth"];
    const parts = c.parts[r];
    if (parts) partsAt.push([e, entries.length, parts]);
    entries.push(e);
    if (side === Side.LeftThenMirror) mirror(e);
    r++;
  }
  for (const [e, at, parts] of partsAt) e.parts = parts.map((d) => entries[at + d]!.id);
  for (const [left, right] of mirrors) if (left.parts) right.parts = left.parts.map(toRight);
  // A part's parent is the structure that lists it (the encoder checks they agree).
  const parentOf = new Map(entries.flatMap((e) => (e.parts ?? []).map((part) => [part, e.id] as const)));
  for (const e of entries) {
    const parent = parentOf.get(e.id);
    if (parent) e.parent = parent;
  }
  const nodes: GraphNode[] = [];
  const nodeNames = unpackNames(p.nodes);
  r = 0;
  for (const back of p.nodes.back) {
    if (back) nodes.push(mirrorNode(nodes[nodes.length - back]!));
    else nodes.push({ ...nodeNames[r]!, node: value(p.nodes.node, r++) });
  }
  return { eager: p.eager, entries, nodes };
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function packNames(list: readonly { id: string; name: string }[]): Named {
  for (const { id, name } of list) {
    if (id === "" || id.includes(" ") || name === "" || name.includes("|")) throw new Error(`ID index: can't write the ID "${id}" with the name "${name}"`);
  }
  return { ids: list.map((x) => x.id).join(" "), names: list.map((x) => (x.name === plainName(x.id) ? "" : x.name)).join("|") };
}

function column(values: readonly string[], table: string[] = []): Column {
  const rows = values.map((v) => {
    const i = table.indexOf(v);
    return i >= 0 ? i : table.push(v) - 1;
  });
  return [table, rows];
}

export function encodeIndex(data: IndexData): PackedIndex {
  const E = data.entries;
  // Parents are rebuilt from the parts lists: refuse data where they disagree.
  const listedBy = new Map(E.flatMap((e) => (e.parts ?? []).map((part) => [part, e.id] as const)));
  for (const e of E) {
    if ((e.parent ?? null) !== (listedBy.get(e.id) ?? null)) {
      throw new Error(`ID index: ${e.id}'s parent (${e.parent ?? "none"}) isn't the structure listing it as a part (${listedBy.get(e.id) ?? "none"})`);
    }
  }
  const at = new Map(E.map((e, i) => [e.id, i]));
  const side: Side[] = [];
  const back: number[] = [];
  const rows: SoftId[] = [];
  for (let i = 0; i < E.length; i++) {
    const e = E[i]!;
    if (e.side === "right") {
      const l = at.get(e.id.replace(/_right$/, "_left"));
      if (l !== undefined && l < i && same(mirrorEntry(E[l]!), e)) {
        side.push(Side.Mirror);
        back.push(i - l);
        continue;
      }
    }
    const thenMirror = e.side === "left" && i + 1 < E.length && same(mirrorEntry(e), E[i + 1]);
    side.push(e.side === "midline" ? Side.Midline : e.side === "right" ? Side.Right : thenMirror ? Side.LeftThenMirror : Side.Left);
    rows.push(e);
    if (thenMirror) i++;
  }
  const partsOf = (e: SoftId): number[] | 0 =>
    e.parts
      ? e.parts.map((part) => {
          const k = at.get(part);
          if (k === undefined) throw new Error(`ID index: ${e.id}'s part ${part} isn't in the index`);
          return k - at.get(e.id)!;
        })
      : 0;
  const N = data.nodes;
  const nodeAt = new Map(N.map((n, i) => [n.id, i]));
  const nodeBack = N.map((n, i) => {
    const l = /_right$/.test(n.id) ? nodeAt.get(n.id.replace(/_right$/, "_left")) : undefined;
    return l !== undefined && l < i && same(mirrorNode(N[l]!), n) ? i - l : 0;
  });
  const nodeRows = N.filter((_, i) => nodeBack[i] === 0);
  return {
    eager: data.eager,
    entries: {
      ...packNames(rows),
      side,
      back,
      kind: column(rows.map((e) => e.kind)),
      layer: column(rows.map((e) => e.layer)),
      partType: column(rows.map((e) => e.partType ?? ""), [""]),
      mesh: rows.map((e) => (e.mesh ? 1 : 0)),
      drawn: rows.flatMap((e, i) => (e.drawn ? [i] : [])),
      depth: rows.map((e) => e.depth ?? 0),
      parts: rows.map(partsOf),
    },
    nodes: { ...packNames(nodeRows), back: nodeBack, node: column(nodeRows.map((n) => n.node)) },
  };
}
