// M25 EX: the nerves a muscle's `innervation` text names (SPEC-nervous.md §5.3).
// Pure: the text, the nerves' own names and the alias table in, links out.
//
// The text is lowered and its round brackets dropped (spinal segments, "CN VII").
// Clauses split at ";"; a clause's "Deep head:" label is kept with its links. In
// each clause the longest wording wins (an alias before a name of the same
// length). In "nerve to mylohyoid, from the mandibular nerve" a nerve after
// "from the" is only where the first one comes from; with no nerve before it, it
// stands for a branch with no ID ("masseteric nerve, from the mandibular nerve")
// and its confidence is medium.

export type Confidence = "high" | "medium" | "low";
export type Alias = { text: string; nerves: string[]; confidence: Confidence; reason: string };
export type Match = { nerve: string; confidence: Confidence; label: string | null; by: "name" | "alias"; wording: string; why: string };
export type Read = { matches: Match[]; /** Alias rows that name no link (their reasons). */ noLink: string[]; /** No wording was recognised at all. */ unknown: boolean };

const flat = (s: string) => s.toLowerCase().replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").replace(/ ([,;:])/g, "$1").trim();

type Phrase = { text: string; nerves: string[]; confidence: Confidence; by: "name" | "alias"; why: string };

/** `names`: side-free nerve ID → display name; its brackets are dropped too ("Facial nerve (VII)"). */
export function innervationReader(names: ReadonlyMap<string, string>, aliases: readonly Alias[]): (text: string) => Read {
  const phrases: Phrase[] = [
    ...aliases.map((a): Phrase => ({ text: a.text, nerves: a.nerves, confidence: a.confidence, by: "alias", why: a.reason })),
    ...[...names].map(([id, name]): Phrase => ({ text: flat(name), nerves: [id], confidence: "high", by: "name", why: "the nerve's name" })),
  ].sort((a, b) => b.text.length - a.text.length || (a.by === "alias" ? -1 : 1));
  const wordAt = (s: string, i: number, n: number) => !/[a-z0-9]/.test(s[i - 1] ?? " ") && !/[a-z0-9]/.test(s[i + n] ?? " ");
  return (text) => {
    const matches: Match[] = [];
    const noLink: string[] = [];
    let any = false;
    for (const clause of flat(text).split(/;\s*/)) {
      const colon = clause.indexOf(":");
      const before = colon < 0 ? "" : clause.slice(0, colon);
      // "Facial nerve: temporal branches to the frontal belly…" is a nerve with its branches, not a labelled part.
      const labelled = colon >= 0 && !/\bnerves?\b/.test(before);
      const label = labelled ? before : null;
      const s = labelled ? clause.slice(colon + 1).trim() : clause;
      let i = 0;
      let found = 0;
      while (i < s.length) {
        const p = phrases.find((x) => s.startsWith(x.text, i) && wordAt(s, i, x.text.length));
        if (!p) {
          i++;
          continue;
        }
        any = true;
        const from = /\bfrom the $/.test(s.slice(0, i));
        if (p.nerves.length === 0) noLink.push(p.why);
        else if (!from || found === 0) {
          for (const nerve of p.nerves) {
            if (matches.some((m) => m.nerve === nerve && m.label === label)) continue;
            matches.push({ nerve, confidence: from ? "medium" : p.confidence, label, by: p.by, wording: p.text, why: from ? "a branch of this nerve that has no ID" : p.why });
          }
          found++;
        }
        i += p.text.length;
      }
    }
    return { matches, noLink, unknown: !any };
  };
}
