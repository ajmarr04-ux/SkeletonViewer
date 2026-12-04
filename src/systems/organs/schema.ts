// The organs system's front matter (SPEC-organs.md §7.1; M17 CW, plan
// decision 1): one schema per kind, the summary lengths, the edges each kind's
// front matter declares, and the cross-file checks. Authoring half only (zod).
//
// Shared fields as for every kind: id, kind, name, latin, commonName, side,
// clinicalNote, reviewed. The ID table (content/organ-ids.json) already holds
// the structure: `organSystem` must be the row's `group` (a list, primary first:
// the pharynx is respiratory and digestive), `parts`, `parent` and `partType`
// must be the row's. Relationship targets must be organs-system structures of
// the kinds that make sense (spec §6.1, plan step 3).
import { z } from "zod";
import { side, snake, text } from "../../content/softFields";
import type { Edge } from "../../graph/types";
import type { EntryCheck } from "../contentTypes";
import { ORGAN_PART_TYPE_LIST, ORGAN_SYSTEM_LIST } from "./systems";

/** The organ systems (spec §7.1), the values of the ID table's `group`. */
export const ORGAN_SYSTEMS = ORGAN_SYSTEM_LIST.map((s) => s.value) as unknown as readonly ["respiratory", "digestive", "urinary", "endocrine"];
/** The organ parts' `partType` values, as the mapping writes them (M16 CM; `band` for the taeniae, QUESTIONS 146). */
export const ORGAN_PART_TYPES = ORGAN_PART_TYPE_LIST.map((t) => t.id) as unknown as readonly ["lobe", "segment", "layer", "portion", "band"];

const shared = {
  id: snake,
  name: text,
  latin: text.nullable(),
  commonName: text.nullable(),
  side,
  clinicalNote: text.nullable(),
  reviewed: z.boolean(),
};
const organSystem = z.array(z.enum(ORGAN_SYSTEMS)).min(1);
const ids = z.array(snake);
const functions = z.array(text).min(1);

export const organSchema = z.strictObject({
  ...shared,
  kind: z.literal("organ"),
  organSystem,
  parts: ids,
  continuousWith: ids,
  drainsInto: ids,
  functions,
});
export const organPartSchema = z.strictObject({
  ...shared,
  kind: z.literal("organ_part"),
  partType: z.enum(ORGAN_PART_TYPES),
  parent: snake,
  continuousWith: ids.optional(),
  functions,
});
export const ductSchema = z.strictObject({
  ...shared,
  kind: z.literal("duct"),
  organSystem,
  branchesFrom: ids,
  drainsInto: ids.optional(),
  continuousWith: ids.optional(),
  functions,
});
export const glandSchema = z.strictObject({
  ...shared,
  kind: z.literal("gland"),
  organSystem: z.tuple([z.literal("endocrine")]),
  hormones: z.array(text).min(1),
  functions,
});
export const membraneSchema = z.strictObject({
  ...shared,
  kind: z.literal("membrane"),
  covers: z.array(snake).min(1),
  functions,
});

export type OrganFm = z.infer<typeof organSchema>;
export type OrganPartFm = z.infer<typeof organPartSchema>;
export type DuctFm = z.infer<typeof ductSchema>;
export type GlandFm = z.infer<typeof glandSchema>;
export type MembraneFm = z.infer<typeof membraneSchema>;

/** Summary lengths in words (spec §7.1). */
export const WORDS = { organ: { min: 40, max: 80 }, organ_part: { min: 20, max: 60 }, duct: { min: 20, max: 60 }, gland: { min: 40, max: 80 }, membrane: { min: 40, max: 80 } } as const;

// --- Edges (spec §6.1) ---

const to = (from: string, type: string, list: readonly string[] | undefined): Edge[] => (list ?? []).map((t) => ({ from, type, to: t }));

/** An organ's parts (`part_of_organ`, from the part: the part's own file says it too, and the compiler keeps one), what it is continuous with and drains into. */
export const organEdges = (fm: OrganFm): Edge[] => [
  ...fm.parts.map((p) => ({ from: p, type: "part_of_organ", to: fm.id })),
  ...to(fm.id, "continuous_with", fm.continuousWith),
  ...to(fm.id, "drains_into", fm.drainsInto),
];
export const organPartEdges = (fm: OrganPartFm): Edge[] => [{ from: fm.id, type: "part_of_organ", to: fm.parent }, ...to(fm.id, "continuous_with", fm.continuousWith)];
export const ductEdges = (fm: DuctFm): Edge[] => [...to(fm.id, "branches_from", fm.branchesFrom), ...to(fm.id, "drains_into", fm.drainsInto), ...to(fm.id, "continuous_with", fm.continuousWith)];
export const membraneEdges = (fm: MembraneFm): Edge[] => to(fm.id, "covers", fm.covers);

// --- Cross-file checks (spec §10; plan decision 8) ---

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

/**
 * Each target of a relationship field: it exists (and isn't on the other
 * side: `ref`), it is one of the kinds the field allows, and it isn't the entry
 * itself; no target twice.
 */
function targets(ctx: EntryCheck, id: string, field: string, list: readonly string[] | undefined, kinds: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of list ?? []) {
    if (seen.has(t)) out.push(`${ctx.where}: ${field} lists ${t} twice`);
    seen.add(t);
    if (t === id) {
      out.push(`${ctx.where}: ${field} names the structure itself`);
      continue;
    }
    const r = ctx.ref(field, t);
    if (r.length) {
      out.push(...r);
      continue;
    }
    const k = ctx.row(t)?.kind;
    if (!k || !kinds.includes(k)) out.push(`${ctx.where}: ${field} ${t} is ${k ? `a ${k}` : "not in an organ ID table"}; it must be ${kinds.join(" or ")}`);
  }
  return out;
}

/** What a passage of the tract (`continuousWith`) or a drainage (`drainsInto`) may name. */
const TUBES = ["organ", "organ_part", "duct"] as const;

const systemCheck = (ctx: EntryCheck, organSystem: readonly string[]) =>
  sameList(organSystem, ctx.entry.group) ? [] : [`${ctx.where}: organSystem is [${organSystem.join(", ")}]; organ-ids.json says [${ctx.entry.group.join(", ")}]`];

export function checkOrgan(d: OrganFm, ctx: EntryCheck): string[] {
  const e = ctx.entry;
  return [
    ...systemCheck(ctx, d.organSystem),
    ...(sameSet(d.parts, e.parts ?? []) ? [] : [`${ctx.where}: parts is [${d.parts.join(", ")}]; organ-ids.json says [${(e.parts ?? []).join(", ")}]`]),
    ...targets(ctx, d.id, "continuousWith", d.continuousWith, TUBES),
    ...targets(ctx, d.id, "drainsInto", d.drainsInto, TUBES),
  ];
}

export function checkOrganPart(d: OrganPartFm, ctx: EntryCheck): string[] {
  const e = ctx.entry;
  const out: string[] = [];
  if (d.parent !== (e.parent ?? null)) out.push(`${ctx.where}: parent is ${d.parent}; organ-ids.json says ${e.parent ?? null}`);
  if (d.partType !== e.partType) out.push(`${ctx.where}: partType is ${d.partType}; organ-ids.json says ${e.partType}`);
  const p = ctx.row(d.parent);
  if (!p || p.kind !== "organ") out.push(`${ctx.where}: parent ${d.parent} is not an organ`);
  else if (!(p.parts ?? []).includes(d.id)) out.push(`${ctx.where}: ${d.parent} doesn't list ${d.id} as a part`);
  out.push(...targets(ctx, d.id, "continuousWith", d.continuousWith, TUBES));
  return out;
}

export function checkDuct(d: DuctFm, ctx: EntryCheck): string[] {
  return [
    ...systemCheck(ctx, d.organSystem),
    // Spec §6.1, plan step 3: a duct branches from a duct or an organ.
    ...targets(ctx, d.id, "branchesFrom", d.branchesFrom, ["duct", "organ"]),
    ...targets(ctx, d.id, "drainsInto", d.drainsInto, TUBES),
    ...targets(ctx, d.id, "continuousWith", d.continuousWith, TUBES),
  ];
}

export const checkGland = (d: GlandFm, ctx: EntryCheck): string[] => systemCheck(ctx, d.organSystem);

/** Spec §6.1, plan step 3: a membrane covers organs or their parts. */
export const checkMembrane = (d: MembraneFm, ctx: EntryCheck): string[] => targets(ctx, d.id, "covers", d.covers, ["organ", "organ_part"]);
