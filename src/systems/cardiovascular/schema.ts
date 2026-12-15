// The cardiovascular system's front matter (SPEC-circulatory.md §6.2, §7.1;
// M22 ED): one schema per kind, the summary lengths, the edges each kind's
// front matter declares, and the cross-file checks. Authoring half only (zod).
//
// Shared fields as for every kind: id, kind, name, latin, commonName, side,
// clinicalNote, reviewed, and `entry` (brief or full, M20 DQ). The ID table
// (content/vessel-ids.json) already holds the structure: the heart's `parts`
// and a part's `partType` and `valve` must be the row's (a part's
// `part_of_heart` comes from the table, the system's `sources`), and a
// vessel's `entry` is `full` exactly when its row is `major` (spec §6.2).
//
// Relationship targets (plan step 3 of the organs, as here): a branch of an
// artery, a tributary of a vein, a continuation of the same kind; a chamber for
// `arisesFrom` / `opensInto`; any structure but a vessel for `supplies` /
// `drains` (the heart and its parts included: the coronary vessels). None may
// name the vessel itself or a structure on the other side; branching and
// continuation never loop (the layer check).
import { z } from "zod";
import { entryField } from "../../content/schema";
import { side, snake, text } from "../../content/softFields";
import type { Edge } from "../../graph/types";
import type { EntryCheck, LayerCheck } from "../contentTypes";
import { HEART_PART_TYPE_LIST, HEART_VALVE_LIST } from "./groups";

const PART_TYPES = HEART_PART_TYPE_LIST.map((t) => t.id) as unknown as readonly ["chamber", "papillary_muscle", "leaflet"];
const VALVES = HEART_VALVE_LIST.map((v) => v.value) as unknown as readonly ["mitral", "tricuspid", "aortic", "pulmonary"];
const VESSEL_KINDS = ["artery", "vein"];

const shared = {
  id: snake,
  name: text,
  latin: text.nullable(),
  commonName: text.nullable(),
  side,
  clinicalNote: text.nullable(),
  reviewed: z.boolean(),
};
const ids = z.array(snake);
const functions = z.array(text).min(1);

export const heartSchema = z.strictObject({
  ...shared,
  kind: z.literal("heart"),
  // One range (spec §6.2: full entries); `entry` may say so, never brief (the length check refuses it).
  entry: entryField.optional(),
  parts: ids,
  functions,
});
export const heartPartSchema = z.strictObject({
  ...shared,
  kind: z.literal("heart_part"),
  entry: entryField.optional(),
  partType: z.enum(PART_TYPES),
  valve: z.enum(VALVES).optional(),
  functions,
});
export const arterySchema = z.strictObject({
  ...shared,
  kind: z.literal("artery"),
  entry: entryField,
  branchOf: snake.optional(),
  continuesAs: snake.optional(),
  /** A chamber (the aorta, the pulmonary trunk). */
  arisesFrom: snake.optional(),
  /** Structures of any system but the vessels; may be empty (a segment named for its course). */
  supplies: ids,
  /** Shown for a full entry, or a brief one that lists them. */
  functions: functions.optional(),
});
export const veinSchema = z.strictObject({
  ...shared,
  kind: z.literal("vein"),
  entry: entryField,
  tributaryOf: snake.optional(),
  continuesAs: snake.optional(),
  /** A chamber (the venae cavae, the coronary sinus, the pulmonary veins). */
  opensInto: snake.optional(),
  drains: ids,
  functions: functions.optional(),
});

export type HeartFm = z.infer<typeof heartSchema>;
export type HeartPartFm = z.infer<typeof heartPartSchema>;
export type ArteryFm = z.infer<typeof arterySchema>;
export type VeinFm = z.infer<typeof veinSchema>;

/** Summary lengths in words (spec §6.1–6.2): the heart and its parts full; the vessels full when major, else brief. */
export const WORDS = {
  heart: { min: 40, max: 80 },
  heart_part: { min: 40, max: 80 },
  artery: { full: { min: 40, max: 80 }, brief: { min: 12, max: 35 } },
  vein: { full: { min: 40, max: 80 }, brief: { min: 12, max: 35 } },
} as const;

// --- Edges (spec §7.1) ---

const one = (from: string, type: string, to: string | undefined): Edge[] => (to === undefined ? [] : [{ from, type, to }]);

/** The heart's parts come from the ID table (the system's `sources`): its file declares no edge. */
export const heartEdges = (): Edge[] => [];
export const heartPartEdges = (): Edge[] => [];
export const arteryEdges = (fm: ArteryFm): Edge[] => [
  ...one(fm.id, "branch_of", fm.branchOf),
  ...one(fm.id, "arises_from", fm.arisesFrom),
  ...one(fm.id, "continues_as", fm.continuesAs),
  ...fm.supplies.map((to) => ({ from: fm.id, type: "supplies", to })),
];
export const veinEdges = (fm: VeinFm): Edge[] => [
  ...one(fm.id, "tributary_of", fm.tributaryOf),
  ...one(fm.id, "opens_into", fm.opensInto),
  ...one(fm.id, "continues_as", fm.continuesAs),
  ...fm.drains.map((to) => ({ from: fm.id, type: "drains_blood_from", to })),
];

// --- Cross-file checks ---

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function checkHeart(d: HeartFm, ctx: EntryCheck): string[] {
  const want = ctx.entry.parts ?? [];
  return sameSet(d.parts, want) ? [] : [`${ctx.where}: parts is [${d.parts.join(", ")}]; vessel-ids.json says [${want.join(", ")}]`];
}

export function checkHeartPart(d: HeartPartFm, ctx: EntryCheck): string[] {
  const e = ctx.entry;
  const out: string[] = [];
  if (d.partType !== e.partType) out.push(`${ctx.where}: partType is ${d.partType}; vessel-ids.json says ${e.partType ?? null}`);
  if ((d.valve ?? null) !== (e.valve ?? null)) out.push(`${ctx.where}: valve is ${d.valve ?? null}; vessel-ids.json says ${e.valve ?? null}`);
  return out;
}

/** A reference to one structure: it exists, isn't on the other side or the vessel itself, and passes `kindOk`. */
function target(ctx: EntryCheck, self: string, field: string, id: string, kindOk: (kind: string | undefined) => string | null): string[] {
  if (id === self) return [`${ctx.where}: ${field} names the vessel itself`];
  const ref = ctx.ref(field, id);
  if (ref.length > 0) return ref;
  const why = kindOk(ctx.row(id)?.kind);
  return why === null ? [] : [`${ctx.where}: ${field} ${id} ${why}`];
}

const kindIs =
  (want: string) =>
  (kind: string | undefined): string | null =>
    kind === want ? null : `is ${kind === undefined ? "not a vessel" : `a ${kind}`}, not ${want === "artery" ? "an" : "a"} ${want}`;

/** A chamber of the heart (the ID table's heart part with `partType: chamber`). */
const chamber = (ctx: EntryCheck) => (id: string) => (kind: string | undefined) =>
  kind === "heart_part" && ctx.row(id)?.partType === "chamber" ? null : "is not a chamber of the heart";

/** Supplied or drained: any structure (bones, organs, muscles, the heart and its parts…) but a vessel; none twice. */
function territory(ctx: EntryCheck, self: string, field: string, list: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of list) {
    if (seen.has(t)) out.push(`${ctx.where}: ${field} lists ${t} twice`);
    seen.add(t);
    out.push(...target(ctx, self, field, t, (k) => (k !== undefined && VESSEL_KINDS.includes(k) ? `is ${k === "artery" ? "an" : "a"} ${k}: a vessel's links are its branching and continuation` : null)));
  }
  return out;
}

/** A full entry exactly for a major vessel (spec §6.2). */
function entryCheck(ctx: EntryCheck, entry: "full" | "brief"): string[] {
  const want = ctx.entry.major ? "full" : "brief";
  return entry === want ? [] : [`${ctx.where}: entry is ${entry}; a ${ctx.entry.major ? "major" : "minor"} vessel's is ${want} (vessel-ids.json)`];
}

export function checkArtery(d: ArteryFm, ctx: EntryCheck): string[] {
  const out = entryCheck(ctx, d.entry);
  if (d.branchOf !== undefined && d.arisesFrom !== undefined) out.push(`${ctx.where}: an artery branches from an artery or arises from a chamber, not both`);
  if (d.branchOf !== undefined) out.push(...target(ctx, d.id, "branchOf", d.branchOf, kindIs("artery")));
  if (d.continuesAs !== undefined) {
    out.push(...target(ctx, d.id, "continuesAs", d.continuesAs, kindIs("artery")));
    if (d.continuesAs === d.branchOf) out.push(`${ctx.where}: continuesAs is the artery it branches from`);
  }
  if (d.arisesFrom !== undefined) out.push(...target(ctx, d.id, "arisesFrom", d.arisesFrom, chamber(ctx)(d.arisesFrom)));
  return [...out, ...territory(ctx, d.id, "supplies", d.supplies)];
}

export function checkVein(d: VeinFm, ctx: EntryCheck): string[] {
  const out = entryCheck(ctx, d.entry);
  if (d.tributaryOf !== undefined && d.opensInto !== undefined) out.push(`${ctx.where}: a vein is a tributary of a vein or opens into a chamber, not both`);
  if (d.tributaryOf !== undefined) out.push(...target(ctx, d.id, "tributaryOf", d.tributaryOf, kindIs("vein")));
  if (d.continuesAs !== undefined) {
    out.push(...target(ctx, d.id, "continuesAs", d.continuesAs, kindIs("vein")));
    if (d.continuesAs === d.tributaryOf) out.push(`${ctx.where}: continuesAs is the vein it is a tributary of`);
  }
  if (d.opensInto !== undefined) out.push(...target(ctx, d.id, "opensInto", d.opensInto, chamber(ctx)(d.opensInto)));
  return [...out, ...territory(ctx, d.id, "drains", d.drains)];
}

/**
 * Branching and continuation never loop (layer check): following `fields` from
 * any entry of `kind` never comes back to it. Each loop is reported once, by
 * its smallest ID.
 */
export function loopErrors(kind: string, fields: readonly string[]) {
  return (ctx: LayerCheck): string[] => {
    const next = new Map<string, string[]>();
    for (const [id, fm] of ctx.parsed) {
      const f = fm as Record<string, unknown>;
      if (f.kind !== kind) continue;
      next.set(id, fields.flatMap((k) => (typeof f[k] === "string" ? [f[k] as string] : [])));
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

export const arteryLoops = loopErrors("artery", ["branchOf", "continuesAs"]);
export const veinLoops = loopErrors("vein", ["tributaryOf", "continuesAs"]);
