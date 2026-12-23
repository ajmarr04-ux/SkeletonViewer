// A layer check (authoring half): following written links never comes back to
// where it started (a branch of a branch…, a continuation of a continuation…).
// Generic: the caller names the kind and the front matter fields. M22 ED, for
// the vessels; moved here in M25 EW, when a field may also hold a list (a nerve
// formed by two others).
import type { LayerCheck } from "../systems/contentTypes";

const targets = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Following `fields` from any entry of `kind` never comes back to it. Each loop is reported once, by its smallest ID. */
export function loopErrors(kind: string, fields: readonly string[]) {
  return (ctx: LayerCheck): string[] => {
    const next = new Map<string, string[]>();
    for (const [id, fm] of ctx.parsed) {
      const f = fm as Record<string, unknown>;
      if (f.kind !== kind) continue;
      next.set(id, fields.flatMap((k) => targets(f[k])));
    }
    const out: string[] = [];
    const done = new Set<string>();
    for (const start of [...next.keys()].sort()) {
      // Walk depth-first from `start`; a path back to it is a loop. Whether a structure leads back doesn't depend on the path to it.
      const path: string[] = [];
      const seen = new Set<string>();
      const visit = (id: string): string[] | null => {
        if (id === start && path.length > 0) return [...path, id];
        if (seen.has(id) || done.has(id)) return null;
        seen.add(id);
        path.push(id);
        for (const n of next.get(id) ?? []) {
          const loop = visit(n);
          if (loop) return loop;
        }
        path.pop();
        return null;
      };
      const loop = visit(start);
      if (loop) out.push(`${kind}: ${fields.join(" / ")} loop: ${loop.join(" → ")}`);
      done.add(start);
    }
    return out;
  };
}
