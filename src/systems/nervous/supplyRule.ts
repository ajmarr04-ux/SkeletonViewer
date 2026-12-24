// A muscle's nerve-supply text and the nerves' links must not contradict each
// other (SPEC-nervous.md D9; M25 FB): the panel shows both. Authoring half
// (validate-content), run with the nerves layer's checks.
//
// The text is read as the seeds were (`mapping/innervation.ts`, the wordings in
// content/nerves/aliases.json). For each muscle and part that has a text of its
// own:
// - a nerve it names must list the muscle in `innervates`, unless the wording's
//   confidence is "low" (the nearest structure with an ID, which a writer may
//   leave out: scalenus anterior, QUESTIONS 210);
// - a nerve that lists it, or one of its parts, must be named by the text;
// - a wording nobody has mapped is an error: add it to the alias table.
// A sided muscle is supplied from its own side.
import aliasFile from "../../../content/nerves/aliases.json" with { type: "json" };
import type { LayerCheck } from "../contentTypes";
import { innervationReader, type Alias } from "./mapping/innervation";

const sideFree = (id: string): string => id.replace(/_(left|right)$/, "");
const sideOf = (id: string): string | null => /_(left|right)$/.exec(id)?.[1] ?? null;

export function supplyAgrees(ctx: LayerCheck): string[] {
  const nerves = ctx.rows.filter((r) => r.kind === "nerve");
  if (nerves.length === 0) return []; // another set of tables (a test's), with no nerve to hold a text against
  const read = innervationReader(new Map(nerves.map((r) => [sideFree(r.id), r.name])), aliasFile.aliases as Alias[]);
  const supplying = new Map<string, string[]>();
  for (const { id } of nerves) for (const t of (ctx.parsed.get(id) as { innervates?: string[] } | undefined)?.innervates ?? []) supplying.set(t, [...(supplying.get(t) ?? []), id]);

  const errors: string[] = [];
  for (const row of ctx.rows) {
    if (row.kind !== "muscle" && row.kind !== "muscle_part") continue;
    const links = supplying.get(row.id) ?? [];
    const side = sideOf(row.id);
    for (const n of links) if (side && sideOf(n) && sideOf(n) !== side) errors.push(`${n}: innervates ${row.id}, on the other side`);
    const text = (ctx.parsed.get(row.id) as { innervation?: string } | undefined)?.innervation;
    if (!text || text === "inherit") continue;
    const { matches, unknown } = read(text);
    if (unknown) {
      errors.push(`${row.id}: no nerve recognised in its innervation "${text}" (add the wording to content/nerves/aliases.json)`);
      continue;
    }
    const linked = new Set(links.map(sideFree));
    // While content is being written, a nerve without a file can't link to anything yet.
    const unwritten = (n: string) => ctx.allowMissing && !nerves.some((r) => sideFree(r.id) === n && ctx.parsed.has(r.id));
    for (const n of new Set(matches.filter((m) => m.confidence !== "low").map((m) => m.nerve)))
      if (!linked.has(n) && !unwritten(n)) errors.push(`${row.id}: its innervation names the ${n.replace(/_/g, " ")}, whose file doesn't list it in innervates`);
    const named = new Set(matches.map((m) => m.nerve));
    const all = new Set([...links, ...(row.parts ?? []).flatMap((p) => supplying.get(p) ?? [])].map(sideFree));
    for (const n of all) if (!named.has(n)) errors.push(`${row.id}: ${n} lists it (or a part of it) in innervates, but its innervation "${text}" doesn't name that nerve`);
  }
  return errors;
}
