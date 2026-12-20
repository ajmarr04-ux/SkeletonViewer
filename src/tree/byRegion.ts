// Builder `byRegion` (M22 EJ, SPEC-circulatory.md §6: the arteries and veins):
// body region → trunk → the trunk's tree. A structure's region is its home coarse
// region in the membership file; one with no home (no mesh, nothing inherited)
// takes the first home up its tree, else `other`. One step up is the spec's `up`
// links in order (an artery's `branchOf`, else the artery that `continuesAs` it;
// a vein's `tributaryOf`, else its `continuesAs`). A structure's trunk is the
// highest structure up its tree in the same region and layer. Regions follow the
// volumes' coarse order, empty ones left out; trunks follow table order. A trunk
// with a tree in its region is a node (the trunk, then its tree depth first, each
// structure's children in table order); a trunk alone is a leaf. Generic: names
// no layer or kind, and adds no anatomy (the links are the written content's).
import type { ByRegionTreeSpec } from "../systems/types";
import { withSide, type Leaves, type TreeInputs } from "./leaves";
import type { SoftTreeItem, SoftTreeNode } from "./types";

type Membership = { structures: Record<string, { home?: string | null } | undefined> };
type Volumes = { coarse: readonly { key: string; name: string }[] };

export function byRegion(spec: ByRegionTreeSpec, layer: string, inp: TreeInputs, l: Leaves): SoftTreeNode {
  const own = inp.entries.filter((e) => e.layer === layer);
  const inLayer = new Set(own.map((e) => e.id));
  const membership = inp.readJson(spec.membership) as Membership;
  const coarse = (inp.readJson(spec.volumes) as Volumes).coarse;
  const known = new Set(coarse.map((c) => c.key));
  const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

  // Inverse links: for each field marked inverse, target → the structure naming it (the first in table order).
  const inverse = new Map<string, Map<string, string>>();
  for (const u of spec.up) {
    if (!u.inverse) continue;
    const m = new Map<string, string>();
    for (const e of own) {
      const t = str(inp.field(e.id, u.field));
      if (t !== null && !m.has(t)) m.set(t, e.id);
    }
    inverse.set(u.field, m);
  }
  /** One step up (any layer: a home may come from outside it), or null. */
  const upOf = (id: string): string | null => {
    for (const u of spec.up) {
      const t = u.inverse ? inverse.get(u.field)!.get(id) ?? null : str(inp.field(id, u.field));
      if (t !== null && t !== id) return t;
    }
    return null;
  };
  const ownHome = (id: string): string | null => {
    const h = membership.structures[id]?.home ?? null;
    if (h !== null && !known.has(h)) throw new Error(`tree ${layer}: ${id} has home "${h}", which isn't a coarse region`);
    return h;
  };
  const homes = new Map<string, string | null>();
  const homeOf = (id: string): string | null => {
    if (homes.has(id)) return homes.get(id)!;
    const seen = new Set<string>();
    let at: string | null = id;
    let h: string | null = null;
    while (at !== null && !seen.has(at)) {
      seen.add(at);
      h = ownHome(at);
      if (h !== null) break;
      at = upOf(at);
    }
    homes.set(id, h);
    return h;
  };
  const OTHER = `\u0000${spec.other.key}`;
  const regionOf = (id: string): string => homeOf(id) ?? OTHER;

  /** The parent in the tree: one step up, if it is in the layer and the same region. */
  const parentOf = (id: string): string | null => {
    const p = upOf(id);
    return p !== null && inLayer.has(p) && regionOf(p) === regionOf(id) ? p : null;
  };
  const kids = new Map<string, string[]>();
  const roots = new Map<string, string[]>();
  for (const e of own) {
    let p = parentOf(e.id);
    // A cycle in the links: the structure becomes a trunk.
    for (let at = p, n = 0; at !== null; at = parentOf(at), n++) {
      if (at === e.id || n > own.length) {
        p = null;
        break;
      }
    }
    if (p === null) {
      const r = regionOf(e.id);
      roots.set(r, [...(roots.get(r) ?? []), e.id]);
    } else kids.set(p, [...(kids.get(p) ?? []), e.id]);
  }
  const treeOf = (id: string): string[] => [id, ...(kids.get(id) ?? []).flatMap(treeOf)];

  const regionNode = (key: string, label: string, name: string, trunks: readonly string[]): SoftTreeNode => ({
    key: `${layer}.${key}`,
    label,
    name,
    children: trunks.map((t): SoftTreeItem => {
      const members = treeOf(t);
      if (members.length === 1) return l.leaf(t);
      const e = l.byId.get(t)!;
      const tl = withSide(e.name, e.side);
      return { key: `${layer}.${key}.${t}`, label: tl, name: spec.trunkName(tl), children: members.map(l.leaf) };
    }),
  });
  const children: SoftTreeNode[] = coarse.flatMap((c) => {
    const trunks = roots.get(c.key) ?? [];
    return trunks.length ? [regionNode(c.key, c.name, spec.regionName(c.name), trunks)] : [];
  });
  const lost = roots.get(OTHER) ?? [];
  if (lost.length) children.push(regionNode(spec.other.key, spec.other.label, spec.other.name, lost));
  return { key: layer, label: spec.root.label, name: spec.root.name, children };
}
