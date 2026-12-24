// Builder `byField` (M17 CU, plan decision 4): a field of the layer's ID table
// rows (one value or a list) → structure → parts. A structure is listed under
// every value it has, in the spec's value order, then table order; parts sit
// under their structure, never at the top. A structure with no value goes under
// `other` (left out while empty); a value the spec doesn't list is an error.
// With a list of fields, a row's values come from the first field it has one for.
// With `parts: "grouped"` (M22 EJ: the heart) the parts are grouped instead: the
// structures with parts come first as leaves without them, then the value nodes
// hold the parts.
// With `trunks` (M25 FA: the nerves) a value's structures are listed by trunk,
// as `byRegion` does within a region, and a value's `network` is one node.
import type { ByFieldTreeSpec } from "../systems/types";
import { sideOf, withSide, type Leaves, type TreeEntry, type TreeInputs } from "./leaves";
import type { SoftTreeItem, SoftTreeLeaf, SoftTreeNode } from "./types";

/** A structure listed without its parts (they are grouped elsewhere in the root). */
const bare = (leaf: SoftTreeLeaf): SoftTreeLeaf => {
  const { parts: _parts, ...rest } = leaf;
  return rest;
};

const valuesOfOne = (e: TreeEntry, field: string): readonly string[] => {
  const v = (e as unknown as Record<string, unknown>)[field];
  if (v === undefined || v === null || v === "") return [];
  return (Array.isArray(v) ? v : [v]).map(String);
};
const valuesOf = (e: TreeEntry, field: string | readonly string[]): readonly string[] => {
  for (const f of typeof field === "string" ? [field] : field) {
    const vs = valuesOfOne(e, f);
    if (vs.length) return vs;
  }
  return [];
};
const fieldName = (field: string | readonly string[]): string => (typeof field === "string" ? field : field.join(" or "));

const sideFree = (id: string): string => id.replace(/_(left|right)$/, "");

/** The IDs with those listed in `first` (side-free) ahead, in its order; the rest keep theirs. */
function ordered(ids: readonly string[], first: readonly string[] = []): string[] {
  const rank = (id: string) => {
    const i = first.indexOf(sideFree(id));
    return i < 0 ? first.length : i;
  };
  return ids.map((id, i) => ({ id, i })).sort((a, b) => rank(a.id) - rank(b.id) || a.i - b.i).map((x) => x.id);
}

type Trunks = NonNullable<ByFieldTreeSpec["trunks"]>;
/** One step up a structure's tree (the first link it has), or null. */
function stepUp(up: Trunks["up"], ids: readonly string[], inp: TreeInputs): (id: string) => string | null {
  const target = (id: string, field: string): string | null => {
    const v = inp.field(id, field);
    const one: unknown = Array.isArray(v) ? v[0] : v;
    return typeof one === "string" && one ? one : null;
  };
  const inverse = new Map<string, Map<string, string>>();
  for (const u of up) {
    if (!u.inverse) continue;
    const m = new Map<string, string>();
    for (const id of ids) {
      const t = target(id, u.field);
      if (t !== null && !m.has(t)) m.set(t, id);
    }
    inverse.set(u.field, m);
  }
  return (id) => {
    for (const u of up) {
      const t = u.inverse ? (inverse.get(u.field)!.get(id) ?? null) : target(id, u.field);
      if (t !== null && t !== id) return t;
    }
    return null;
  };
}

/** A value's structures by trunk: the network's nodes first (one per side), then each trunk as a node with its tree, or a leaf. */
function byTrunk(key: string, value: ByFieldTreeSpec["values"][number], ids: readonly string[], trunks: Trunks, up: (id: string) => string | null, l: Leaves): SoftTreeItem[] {
  const own = new Set(ids);
  const net = value.network;
  const inNet = (id: string) => net !== undefined && net.ids.includes(sideFree(id));
  /** The structure it is listed under: one step up, if that has the same value and isn't the network's. */
  const parentOf = (id: string): string | null => {
    const p = up(id);
    return p !== null && own.has(p) && !inNet(p) ? p : null;
  };
  const kids = new Map<string, string[]>();
  const tops: string[] = [];
  for (const id of ids) {
    if (inNet(id)) continue;
    let p = parentOf(id);
    // A cycle in the links: the structure becomes a trunk.
    for (let at = p, n = 0; at !== null; at = parentOf(at), n++)
      if (at === id || n > ids.length) {
        p = null;
        break;
      }
    if (p === null) tops.push(id);
    else kids.set(p, [...(kids.get(p) ?? []), id]);
  }
  const treeOf = (id: string): string[] => [id, ...(kids.get(id) ?? []).flatMap(treeOf)];
  const out: SoftTreeItem[] = [];
  if (net) {
    for (const side of ["left", "right", null] as const) {
      const mine = ordered(ids.filter((id) => inNet(id) && sideOf(id) === side), net.ids);
      if (mine.length) out.push({ key: `${key}.${mine[0]}`, label: withSide(net.label, side), name: withSide(net.name, side), children: mine.map(l.leaf) });
    }
  }
  for (const id of ordered(tops, value.first)) {
    const members = treeOf(id);
    if (members.length === 1) {
      out.push(l.leaf(id));
      continue;
    }
    const e = l.byId.get(id)!;
    const label = withSide(e.name, e.side);
    out.push({ key: `${key}.${id}`, label, name: trunks.name(label), children: members.map(l.leaf) });
  }
  return out;
}

export function byField(spec: ByFieldTreeSpec, layer: string, inp: TreeInputs, l: Leaves): SoftTreeNode {
  const own = inp.entries.filter((e) => e.layer === layer);
  const inLayer = new Set(own.map((e) => e.id));
  const top = own.filter((e) => !e.parent || !inLayer.has(e.parent));
  const grouped = spec.parts === "grouped";
  const listed = grouped ? own.filter((e) => e.parent && inLayer.has(e.parent)) : top;
  const known = new Set(spec.values.map((v) => v.value));
  const under = new Map<string, string[]>();
  const others: string[] = [];
  for (const e of listed) {
    const vs = valuesOf(e, spec.field);
    for (const v of vs) {
      if (!known.has(v)) throw new Error(`tree ${layer}: ${e.id} has ${fieldName(spec.field)} "${v}", which the byField spec doesn't list`);
      under.set(v, [...(under.get(v) ?? []), e.id]);
    }
    if (vs.length === 0) others.push(e.id);
  }
  // Grouped parts are plain leaves (their own parts, if any, still open under them).
  const item = l.leaf;
  const children: (SoftTreeNode | SoftTreeLeaf)[] = grouped ? top.map((e) => bare(l.leaf(e.id))) : [];
  const up = spec.trunks && stepUp(spec.trunks.up, own.map((e) => e.id), inp);
  children.push(...spec.values.flatMap((v) => {
    const ids = under.get(v.value) ?? [];
    const key = `${layer}.${v.value}`;
    return ids.length ? [{ key, label: v.label, name: v.name, children: up ? byTrunk(key, v, ids, spec.trunks!, up, l) : ordered(ids, v.first).map(item) }] : [];
  }));
  if (others.length) {
    if (!spec.other) throw new Error(`tree ${layer}: ${others.join(", ")} have no ${fieldName(spec.field)}, and the byField spec has no \`other\` node`);
    children.push({ key: `${layer}.${spec.other.key}`, label: spec.other.label, name: spec.other.name, children: others.map(item) });
  }
  return { key: layer, label: spec.root.label, name: spec.root.name, children };
}
