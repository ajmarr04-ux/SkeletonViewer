// Builder `byField` (M17 CU, plan decision 4): a field of the layer's ID table
// rows (one value or a list) → structure → parts. A structure is listed under
// every value it has, in the spec's value order, then table order; parts sit
// under their structure, never at the top. A structure with no value goes under
// `other` (left out while empty); a value the spec doesn't list is an error.
import type { ByFieldTreeSpec } from "../systems/types";
import type { Leaves, TreeEntry, TreeInputs } from "./leaves";
import type { SoftTreeNode } from "./types";

const valuesOf = (e: TreeEntry, field: string): readonly string[] => {
  const v = (e as unknown as Record<string, unknown>)[field];
  if (v === undefined || v === null || v === "") return [];
  return (Array.isArray(v) ? v : [v]).map(String);
};

export function byField(spec: ByFieldTreeSpec, layer: string, inp: TreeInputs, l: Leaves): SoftTreeNode {
  const own = inp.entries.filter((e) => e.layer === layer);
  const inLayer = new Set(own.map((e) => e.id));
  const top = own.filter((e) => !e.parent || !inLayer.has(e.parent));
  const known = new Set(spec.values.map((v) => v.value));
  const under = new Map<string, string[]>();
  const others: string[] = [];
  for (const e of top) {
    const vs = valuesOf(e, spec.field);
    for (const v of vs) {
      if (!known.has(v)) throw new Error(`tree ${layer}: ${e.id} has ${spec.field} "${v}", which the byField spec doesn't list`);
      under.set(v, [...(under.get(v) ?? []), e.id]);
    }
    if (vs.length === 0) others.push(e.id);
  }
  const children: SoftTreeNode[] = spec.values.flatMap(({ value, label, name }) => {
    const ids = under.get(value) ?? [];
    return ids.length ? [{ key: `${layer}.${value}`, label, name, children: ids.map(l.leaf) }] : [];
  });
  if (others.length) {
    if (!spec.other) throw new Error(`tree ${layer}: ${others.join(", ")} have no ${spec.field}, and the byField spec has no \`other\` node`);
    children.push({ key: `${layer}.${spec.other.key}`, label: spec.other.label, name: spec.other.name, children: others.map(l.leaf) });
  }
  return { key: layer, label: spec.root.label, name: spec.root.name, children };
}
