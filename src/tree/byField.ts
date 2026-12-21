// Builder `byField` (M17 CU, plan decision 4): a field of the layer's ID table
// rows (one value or a list) → structure → parts. A structure is listed under
// every value it has, in the spec's value order, then table order; parts sit
// under their structure, never at the top. A structure with no value goes under
// `other` (left out while empty); a value the spec doesn't list is an error.
// With a list of fields, a row's values come from the first field it has one for.
// With `parts: "grouped"` (M22 EJ: the heart) the parts are grouped instead: the
// structures with parts come first as leaves without them, then the value nodes
// hold the parts.
import type { ByFieldTreeSpec } from "../systems/types";
import type { Leaves, TreeEntry, TreeInputs } from "./leaves";
import type { SoftTreeLeaf, SoftTreeNode } from "./types";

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
  children.push(...spec.values.flatMap(({ value, label, name }) => {
    const ids = under.get(value) ?? [];
    return ids.length ? [{ key: `${layer}.${value}`, label, name, children: ids.map(item) }] : [];
  }));
  if (others.length) {
    if (!spec.other) throw new Error(`tree ${layer}: ${others.join(", ")} have no ${fieldName(spec.field)}, and the byField spec has no \`other\` node`);
    children.push({ key: `${layer}.${spec.other.key}`, label: spec.other.label, name: spec.other.name, children: others.map(item) });
  }
  return { key: layer, label: spec.root.label, name: spec.root.name, children };
}
