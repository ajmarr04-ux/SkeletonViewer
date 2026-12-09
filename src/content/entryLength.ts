// Brief entries (SPEC-circulatory §6.1; M20 DQ). A kind's summary length is
// either one range (`{ min, max }`, every kind before M20) or a pair
// (`{ full, brief }`): then each file declares `entry: full | brief` and its
// summary is held to that entry's range. Pure and generic (no zod, no registry):
// `validate-content`, the fixture's test and the panel model read it.

/** A summary's length in words. */
export type WordRange = { readonly min: number; readonly max: number };
/** One range, or a range per entry length. */
export type BodyWords = WordRange | { readonly full: WordRange; readonly brief: WordRange };
export type EntryLength = "full" | "brief";
export const ENTRY_LENGTHS: readonly EntryLength[] = ["full", "brief"];

/** The kind allows brief entries (the pair form). */
export const allowsBrief = (w: BodyWords): w is { full: WordRange; brief: WordRange } => "full" in w;

/** Every range a kind allows, by entry length (the one-range form is `full`). */
export const wordRanges = (w: BodyWords): Partial<Record<EntryLength, WordRange>> => (allowsBrief(w) ? { full: w.full, brief: w.brief } : { full: w as WordRange });

/** A content record's declared entry length (`entry` in its front matter); a record that declares none is full. */
export const entryOf = (record: Readonly<Record<string, unknown>> | undefined): EntryLength => (record?.entry === "brief" ? "brief" : "full");

/**
 * The summary-length errors of one parsed entry: a pair-form kind's file must declare `entry`, a one-range kind's
 * file must not declare `brief`, and the summary must be in the matching range.
 */
export function summaryLengthErrors(where: string, kind: string, w: BodyWords, fm: Readonly<Record<string, unknown>>, words: number): string[] {
  const declared = fm.entry;
  if (declared !== undefined && declared !== "full" && declared !== "brief") return [`${where}: entry is ${String(declared)}; it must be full or brief`];
  if (allowsBrief(w) && declared === undefined) return [`${where}: declares no entry (full or brief); ${kind} allows both`];
  if (!allowsBrief(w) && declared === "brief") return [`${where}: entry is brief, but ${kind} has no brief entries`];
  const entry: EntryLength = declared === "brief" ? "brief" : "full";
  const range = wordRanges(w)[entry]!;
  if (words >= range.min && words <= range.max) return [];
  const label = allowsBrief(w) ? `${kind}, ${entry}` : kind;
  return [`${where}: summary is ${words} words (${range.min} to ${range.max} for ${label})`];
}
