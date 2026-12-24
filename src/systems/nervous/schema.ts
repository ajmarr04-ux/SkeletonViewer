// The nervous system's front matter (SPEC-nervous.md §5.1, §5.4; M25 EW): the
// nerve's and the ganglion's schema, the summary lengths, the edges their front
// matter declares and the cross-file checks. Authoring half only (zod).
//
// Shared fields as for every kind: id, kind, name, latin, commonName, side,
// clinicalNote, reviewed, and `entry` (`full` exactly when the ID table's row
// is `major`, as the vessels').
//
// Two fields say where a nerve comes from, and never the same thing:
// - `branchOf`: the nerve, trunk, division or cord it leaves; a list, because
//   some nerves are formed from two (the median, the sural). The main one first.
// - `emergesFrom`: where the line starts: a plexus, the spinal roots, a
//   ganglion, or a part of the brain, cord or eye. The last aren't mapped until
//   M26: a file names one by its key in content/nerves/awaiting.json, which
//   makes no edge and is counted as a warning.
import { z } from "zod";
import awaitingFile from "../../../content/nerves/awaiting.json" with { type: "json" };
import { loopErrors } from "../../content/loops";
import { entryField } from "../../content/schema";
import { side, snake, text } from "../../content/softFields";
import type { Edge } from "../../graph/types";
import type { EntryCheck, LayerCheck } from "../contentTypes";

/** Keys of brain, cord and eye parts that M26 will map. */
export const AWAITING: ReadonlySet<string> = new Set(awaitingFile.targets.map((t) => t.key));
/** The `nerve` IDs (side-free) that others emerge from rather than branch from: the plexuses and the spinal roots. */
const ORIGINS: ReadonlySet<string> = new Set(["cervical_plexus", "pharyngeal_plexus", "anterior_roots_of_spinal_nerves", "posterior_roots_of_spinal_nerves", "cauda_equina"]);
/**
 * What a nerve may innervate, by kind: the spec's muscles, organs, glands and heart, and also teeth, ducts, membranes
 * (the phrenic nerve and the pleura) and lymphoid organs. Not bones, ligaments, vessels, lymph nodes or nerves.
 */
const INNERVATED: ReadonlySet<string> = new Set([
  "muscle", "muscle_part", "organ", "organ_part", "gland", "duct", "membrane", "heart", "heart_part", "lymphoid_organ", "tooth",
]);
export const FIBRE_TYPES = ["motor", "sensory", "autonomic"] as const;

const shared = {
  id: snake,
  name: text,
  latin: text.nullable(),
  commonName: text.nullable(),
  side,
  entry: entryField,
  clinicalNote: text.nullable(),
  reviewed: z.boolean(),
};
const list = z.array(snake).min(1);
const functions = z.array(text).min(1);

export const nerveSchema = z.strictObject({
  ...shared,
  kind: z.literal("nerve"),
  branchOf: list.optional(),
  continuesAs: snake.optional(),
  emergesFrom: list.optional(),
  /** Structures, or body region keys for skin; may be empty (a trunk or a root). */
  innervates: z.array(snake),
  fibreTypes: z.array(z.enum(FIBRE_TYPES)).min(1).optional(),
  /** Shown for a full entry, or a brief one that lists them. */
  functions: functions.optional(),
});
export const ganglionSchema = z.strictObject({
  ...shared,
  kind: z.literal("ganglion"),
  ganglionOf: list,
  functions: functions.optional(),
});

/** Until M27 writes the brain, spinal cord, eye and ear: enough for the validator and the compiler to read a file. */
export const placeholderSchema = (kinds: readonly [string, ...string[]]) =>
  z.strictObject({ id: snake, kind: z.enum(kinds), name: text, latin: text.nullable(), commonName: text.nullable().optional(), side, reviewed: z.boolean() });
export const PLACEHOLDER_WORDS = { min: 40, max: 80 } as const;

export type NerveFm = z.infer<typeof nerveSchema>;
export type GanglionFm = z.infer<typeof ganglionSchema>;

/** Summary lengths in words (spec §5.4): full when major, else brief. */
const LENGTHS = { full: { min: 40, max: 80 }, brief: { min: 12, max: 35 } } as const;
export const WORDS = { nerve: LENGTHS, ganglion: LENGTHS } as const;

// --- Edges (spec §5.1) ---

const each = (from: string, type: string, to: readonly string[] | undefined): Edge[] => (to ?? []).map((t) => ({ from, type, to: t }));

export const nerveEdges = (fm: NerveFm): Edge[] => [
  ...each(fm.id, "nerve_branch_of", fm.branchOf),
  ...each(fm.id, "nerve_continues_as", fm.continuesAs === undefined ? [] : [fm.continuesAs]),
  ...each(fm.id, "emerges_from", fm.emergesFrom?.filter((t) => !AWAITING.has(t))),
  ...each(fm.id, "innervates", fm.innervates),
];
export const ganglionEdges = (fm: GanglionFm): Edge[] => each(fm.id, "ganglion_of", fm.ganglionOf);

// --- Cross-file checks ---

const sideFree = (id: string) => id.replace(/_(left|right)$/, "");
const kindOf = (ctx: EntryCheck, id: string) => ctx.row(id)?.kind ?? (ctx.eager(id) ? (id.startsWith("tooth_") ? "tooth" : "bone") : undefined);
const article = (kind: string) => `${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind.replace(/_/g, " ")}`;

/** A full entry exactly for a major nerve (spec §5.4). */
function entryCheck(ctx: EntryCheck, entry: "full" | "brief"): string[] {
  const want = ctx.entry.major ? "full" : "brief";
  return entry === want ? [] : [`${ctx.where}: entry is ${entry}; a ${ctx.entry.major ? "major" : "minor"} nerve's is ${want} (nerve-ids.json)`];
}

/** A list of references: none twice, none to the entry itself; `one` checks each. */
function listed(ctx: EntryCheck, self: string, field: string, ids: readonly string[], one: (id: string) => string[]): string[] {
  const seen = new Set<string>();
  return ids.flatMap((id) => {
    if (seen.has(id)) return [`${ctx.where}: ${field} lists ${id} twice`];
    seen.add(id);
    return id === self ? [`${ctx.where}: ${field} names the structure itself`] : one(id);
  });
}

/** An existing structure on the right side, of a kind `ok` accepts (a reason when it doesn't). */
function structure(ctx: EntryCheck, field: string, id: string, ok: (kind: string | undefined) => string | null): string[] {
  const ref = ctx.ref(field, id);
  if (ref.length > 0) return ref;
  const why = ok(kindOf(ctx, id));
  return why === null ? [] : [`${ctx.where}: ${field} ${id} ${why}`];
}
const aNerve = (kind: string | undefined) => (kind === "nerve" ? null : `is ${article(kind ?? "structure")}, not a nerve`);

function innervated(ctx: EntryCheck, side: string, id: string): string[] {
  if (ctx.known(id)) return structure(ctx, "innervates", id, (k) => (k !== undefined && INNERVATED.has(k) ? null : `is ${article(k ?? "structure")}, which a nerve entry doesn't list`));
  if (!ctx.isRegion(id)) return [`${ctx.where}: innervates ${id} is neither a structure nor a body region`];
  return (side === "left" && id.endsWith("_right")) || (side === "right" && id.endsWith("_left")) ? [`${ctx.where}: innervates ${id} is on the other side`] : [];
}

function emergence(ctx: EntryCheck, id: string): string[] {
  if (AWAITING.has(id)) return []; // mapped since M26 FG; the links are made, and the file emptied, in FI
  return structure(ctx, "emergesFrom", id, (k) => {
    if (k === "ganglion" || (k === "nerve" && ORIGINS.has(sideFree(id)))) return null;
    return k === "nerve" ? "is a nerve that others branch from: use branchOf" : `is ${article(k ?? "structure")}, not a plexus, the spinal roots or a ganglion`;
  });
}

export function checkNerve(d: NerveFm, ctx: EntryCheck): string[] {
  const out = entryCheck(ctx, d.entry);
  const parents = d.branchOf ?? [];
  out.push(
    ...listed(ctx, d.id, "branchOf", parents, (id) =>
      structure(ctx, "branchOf", id, (k) => aNerve(k) ?? (ORIGINS.has(sideFree(id)) ? "is a plexus or the spinal roots: use emergesFrom" : null)),
    ),
  );
  if (d.continuesAs !== undefined) {
    out.push(...listed(ctx, d.id, "continuesAs", [d.continuesAs], (id) => structure(ctx, "continuesAs", id, aNerve)));
    if (parents.includes(d.continuesAs)) out.push(`${ctx.where}: continuesAs is a nerve it branches from`);
  }
  out.push(...listed(ctx, d.id, "emergesFrom", d.emergesFrom ?? [], (id) => emergence(ctx, id)));
  out.push(...listed(ctx, d.id, "innervates", d.innervates, (id) => innervated(ctx, d.side, id)));
  if (new Set(d.fibreTypes).size !== (d.fibreTypes?.length ?? 0)) out.push(`${ctx.where}: fibreTypes lists one twice`);
  return out;
}

export const checkGanglion = (d: GanglionFm, ctx: EntryCheck): string[] => [
  ...entryCheck(ctx, d.entry),
  ...listed(ctx, d.id, "ganglionOf", d.ganglionOf, (id) => structure(ctx, "ganglionOf", id, aNerve)),
];

/** Layer check: branching, continuation and emergence never loop. */
export const nerveLoops = loopErrors("nerve", ["branchOf", "continuesAs", "emergesFrom"]);

/** Layer warning: how many entries name a brain, cord or eye part that M26 will map. */
export function awaitingNote(ctx: LayerCheck): string[] {
  const waiting = [...ctx.parsed.values()].filter((fm) => (fm as Partial<NerveFm>).kind === "nerve" && ((fm as NerveFm).emergesFrom ?? []).some((t) => AWAITING.has(t)));
  return waiting.length === 0 ? [] : [`${waiting.length} nerves emerge from a part of the brain, spinal cord or eye that isn't linked yet (M26 FI, content/nerves/awaiting.json)`];
}
