// The lymphatic system's front matter (SPEC-circulatory.md §6.1–6.2; M20 DT):
// one schema per kind, the summary lengths, the edges each kind's front matter
// declares and the cross-file checks. Authoring half only (zod).
//
// Shared fields as for every kind: id, kind, name, latin, commonName, side,
// clinicalNote, reviewed, and `entry` (brief or full, M20 DQ). The ID table
// (content/lymph-ids.json) already holds the structure: `group` must be the
// row's group (plan decision: the ID table's regional groups, which the tree
// uses, not a second vocabulary), `inconstant` the row's (true for a
// bracketed source name; the panel's badge), `parts`, `parent` and `partType`
// the row's.
import { z } from "zod";
import { entryField } from "../../content/schema";
import { side, snake, text } from "../../content/softFields";
import type { Edge } from "../../graph/types";
import type { EntryCheck } from "../contentTypes";
import { LYMPH_GROUP_LIST, LYMPH_PART_TYPE_LIST } from "./groups";

const GROUPS = LYMPH_GROUP_LIST.map((g) => g.value) as unknown as readonly [string, ...string[]];
const PART_TYPES = LYMPH_PART_TYPE_LIST.map((t) => t.id) as unknown as readonly ["lobe"];

const shared = {
  id: snake,
  name: text,
  latin: text.nullable(),
  commonName: text.nullable(),
  side,
  clinicalNote: text.nullable(),
  reviewed: z.boolean(),
};
const functions = z.array(text).min(1);

export const lymphNodeSchema = z.strictObject({
  ...shared,
  kind: z.literal("lymph_node"),
  entry: entryField,
  group: z.enum(GROUPS),
  /** Structures of any system, or body region keys (a `toRegion` edge type). */
  drainsFrom: z.array(snake).min(1),
  inconstant: z.literal(true).optional(),
  /** Shown for a full entry, or a brief one that lists them (the section is `fullOnly`). */
  functions: functions.optional(),
});
export const lymphoidOrganSchema = z.strictObject({
  ...shared,
  kind: z.literal("lymphoid_organ"),
  // One range (spec §6.2: full entries); `entry` may say so, never brief (the length check refuses it).
  entry: entryField.optional(),
  group: z.enum(GROUPS),
  parts: z.array(snake).optional(),
  parent: snake.optional(),
  partType: z.enum(PART_TYPES).optional(),
  functions,
});

export type LymphNodeFm = z.infer<typeof lymphNodeSchema>;
export type LymphoidOrganFm = z.infer<typeof lymphoidOrganSchema>;

/** Summary lengths in words (spec §6.1–6.2): brief entries for the nodes, full for the organs and lobes. */
export const WORDS = {
  lymph_node: { full: { min: 40, max: 80 }, brief: { min: 12, max: 35 } },
  lymphoid_organ: { min: 40, max: 80 },
} as const;

// --- Edges (spec §7.1) ---

export const lymphNodeEdges = (fm: LymphNodeFm): Edge[] => fm.drainsFrom.map((to) => ({ from: fm.id, type: "drains_lymph_from", to }));
/** A lobe's organ, and an organ's lobes (the ID table says the same; the compiler keeps one edge). */
export const lymphoidOrganEdges = (fm: LymphoidOrganFm): Edge[] => [
  ...(fm.parts ?? []).map((p) => ({ from: p, type: "part_of_lymphoid_organ", to: fm.id })),
  ...(fm.parent ? [{ from: fm.id, type: "part_of_lymphoid_organ", to: fm.parent }] : []),
];

// --- Cross-file checks ---

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

function groupCheck(ctx: EntryCheck, group: string): string[] {
  const want = ctx.entry.group;
  return want.length === 1 && want[0] === group ? [] : [`${ctx.where}: group is ${group}; lymph-ids.json says [${want.join(", ")}]`];
}

/** What a node drains: structures (any system, the right side) or body regions (the right side); none twice, never itself. */
function drainsFromCheck(d: LymphNodeFm, ctx: EntryCheck): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of d.drainsFrom) {
    if (seen.has(t)) out.push(`${ctx.where}: drainsFrom lists ${t} twice`);
    seen.add(t);
    if (t === d.id) {
      out.push(`${ctx.where}: drainsFrom names the structure itself`);
      continue;
    }
    if (ctx.known(t)) {
      out.push(...ctx.ref("drainsFrom", t));
      continue;
    }
    if (!ctx.isRegion(t)) {
      out.push(`${ctx.where}: drainsFrom ${t} is neither a structure nor a body region`);
      continue;
    }
    if ((d.side === "left" && t.endsWith("_right")) || (d.side === "right" && t.endsWith("_left"))) out.push(`${ctx.where}: drainsFrom ${t} is on the other side`);
  }
  return out;
}

export function checkLymphNode(d: LymphNodeFm, ctx: EntryCheck): string[] {
  const out = [...groupCheck(ctx, d.group), ...drainsFromCheck(d, ctx)];
  if ((d.inconstant ?? false) !== (ctx.entry.inconstant ?? false))
    out.push(`${ctx.where}: inconstant is ${d.inconstant ?? false}; lymph-ids.json says ${ctx.entry.inconstant ?? false}`);
  return out;
}

export function checkLymphoidOrgan(d: LymphoidOrganFm, ctx: EntryCheck): string[] {
  const e = ctx.entry;
  const out = groupCheck(ctx, d.group);
  if (!sameSet(d.parts ?? [], e.parts ?? [])) out.push(`${ctx.where}: parts is [${(d.parts ?? []).join(", ")}]; lymph-ids.json says [${(e.parts ?? []).join(", ")}]`);
  if ((d.parent ?? null) !== (e.parent ?? null)) out.push(`${ctx.where}: parent is ${d.parent ?? null}; lymph-ids.json says ${e.parent ?? null}`);
  if ((d.partType ?? null) !== (e.partType ?? null)) out.push(`${ctx.where}: partType is ${d.partType ?? null}; lymph-ids.json says ${e.partType ?? null}`);
  return out;
}
