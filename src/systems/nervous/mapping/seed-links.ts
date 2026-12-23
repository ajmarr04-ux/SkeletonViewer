/**
 * M25 EX: link seeds for the nerve writers (SPEC-nervous.md §5.3, §5.4).
 *
 *   npm run nerve-seeds     writes assets/build/innervation-seeds.json, nerve-link-seeds.json and REPORT-nerve-seeds.md
 *
 * Measure only, no Blender: every seed is a suggestion the writer confirms from
 * standard anatomy.
 *
 * - `innervates`: the nerves the muscles' `innervation` texts name (the rules:
 *   ./innervation.ts; the wordings: content/nerves/aliases.json).
 * - `branchOf`, `emergesFrom`, `continuesAs`: the source's parent
 *   (assets/mapping/nerve-parents.json), `high` when an end of the nerve touches
 *   it and `medium` when not (the centrelines, as the vessels' seeds: within the
 *   two radii + 4 mm). Where the source files a nerve under a group, or under the
 *   wrong nerve, the ORIGIN table below says what standard anatomy says
 *   (`table`).
 * - `touches`: the nerves its ends reach, with no judgement.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { freeEnds, touchesOf, type Touch, type V3 } from "../../../../scripts/lib/centreline-touch";
import { root } from "../../../../scripts/lib/content-files";
import type { CentrelineFile } from "../../../../scripts/lib/layer-models";
import { innervationReader, type Alias, type Confidence } from "./innervation";

type Row = { id: string; name: string; kind: string; side: string; group: string[]; meshAvailable: boolean; major?: boolean; drawn?: boolean };
const readJson = <T>(rel: string): T => JSON.parse(readFileSync(join(root, rel), "utf8")) as T;
const write = (rel: string, v: unknown) => writeFileSync(join(root, rel), typeof v === "string" ? v : JSON.stringify(v, null, 1) + "\n");
const base = (id: string) => id.replace(/_(left|right)$/, "");

const rows = readJson<Row[]>("content/nerve-ids.json");
const ids = new Set(rows.map((r) => r.id));
const nerves = rows.filter((r) => r.kind === "nerve");
const written = rows.filter((r) => r.side !== "right");
/** A side-free key as an ID on this side (or midline). */
const at = (key: string, side: string): string => {
  const id = side !== "midline" && ids.has(`${key}_${side}`) ? `${key}_${side}` : key;
  return id;
};

// --- where nerves come from, when the source doesn't say (side-free; standard anatomy) ---
type Origin = { branchOf?: string[]; emergesFrom?: string[]; continuesAs?: string; ganglionOf?: string[]; why: string };
const ROOTS = ["anterior_roots_of_spinal_nerves", "posterior_roots_of_spinal_nerves"];
const spinal = (segments: string): Origin => ({ emergesFrom: ROOTS, why: `${segments}; the plexus or rami between have no ID, so it emerges from the spinal roots` });
const ORIGIN: Record<string, Origin> = {
  // Cranial nerves: the brainstem and eye wait for M26 (awaiting.json).
  olfactory_nerve: { why: "from the olfactory mucosa of the nose to the olfactory bulb: neither has an ID or a waiting key, so no origin" },
  optic_nerve: { emergesFrom: ["retina"], why: "from the retina" },
  oculomotor_nerve: { emergesFrom: ["midbrain"], why: "from the front of the midbrain" },
  trochlear_nerve: { emergesFrom: ["midbrain"], why: "from the back of the midbrain" },
  trigeminal_nerve: { emergesFrom: ["pons"], why: "from the side of the pons" },
  abducens_nerve: { emergesFrom: ["pons"], why: "at the lower border of the pons" },
  facial_nerve: { emergesFrom: ["pons"], why: "at the lower border of the pons (the cerebellopontine angle)" },
  vestibulocochlear_nerve: { emergesFrom: ["pons"], why: "at the lower border of the pons, beside the facial nerve" },
  glossopharyngeal_nerve: { emergesFrom: ["medulla_oblongata"], why: "from the side of the medulla" },
  vagus_nerve: { emergesFrom: ["medulla_oblongata"], why: "from the side of the medulla" },
  accessory_nerve: { emergesFrom: ["spinal_cord"], why: "its spinal roots, from the upper cervical cord" },
  hypoglossal_nerve: { emergesFrom: ["medulla_oblongata"], why: "from the front of the medulla" },
  ophthalmic_nerve: { branchOf: ["trigeminal_nerve"], emergesFrom: ["trigeminal_ganglion"], why: "first division, from the ganglion" },
  maxillary_nerve: { branchOf: ["trigeminal_nerve"], emergesFrom: ["trigeminal_ganglion"], continuesAs: "infraorbital_nerve", why: "second division, from the ganglion; becomes the infraorbital nerve at the inferior orbital fissure" },
  mandibular_nerve: { branchOf: ["trigeminal_nerve"], emergesFrom: ["trigeminal_ganglion"], why: "third division, from the ganglion, joined by the motor root" },
  infraorbital_nerve: { why: "the maxillary nerve's continuation (its continuesAs is the link)" },
  lacrimal_nerve: { branchOf: ["ophthalmic_nerve"], why: "a branch of the ophthalmic nerve" },
  nasociliary_nerve: { branchOf: ["ophthalmic_nerve"], why: "a branch of the ophthalmic nerve" },
  supraorbital_nerve: { branchOf: ["ophthalmic_nerve"], why: "through the frontal nerve, which has no ID" },
  superior_laryngeal_nerve: { branchOf: ["vagus_nerve"], why: "a branch of the vagus" },
  recurrent_laryngeal_nerve: { branchOf: ["vagus_nerve"], why: "a branch of the vagus" },
  pharyngeal_plexus: { branchOf: ["vagus_nerve", "glossopharyngeal_nerve"], why: "formed by the pharyngeal branches of the vagus (motor) and glossopharyngeal (sensory) nerves" },
  // Cervical plexus
  cervical_plexus: spinal("C1–C4"),
  phrenic_nerve: { emergesFrom: ["cervical_plexus"], why: "C3–C5, mainly C4" },
  great_auricular_nerve: { emergesFrom: ["cervical_plexus"], why: "C2–C3" },
  lesser_occipital_nerve: { emergesFrom: ["cervical_plexus"], why: "C2" },
  ansa_cervicalis: { emergesFrom: ["cervical_plexus"], why: "C1–C3; its upper root only travels with the hypoglossal nerve" },
  // Brachial plexus
  roots_of_brachial_plexus: spinal("C5–T1"),
  superior_trunk_of_brachial_plexus: { branchOf: ["roots_of_brachial_plexus"], why: "C5 and C6 unite" },
  middle_trunk_of_brachial_plexus: { branchOf: ["roots_of_brachial_plexus"], why: "C7" },
  inferior_trunk_of_brachial_plexus: { branchOf: ["roots_of_brachial_plexus"], why: "C8 and T1 unite" },
  lateral_cord_of_brachial_plexus: { branchOf: ["anterior_division_of_superior_trunk_of_brachial_plexus", "anterior_division_of_middle_trunk_of_brachial_plexus"], why: "two anterior divisions unite" },
  medial_cord_of_brachial_plexus: { branchOf: ["anterior_division_of_inferior_trunk_of_brachial_plexus"], why: "the lower trunk's anterior division" },
  posterior_cord_of_brachial_plexus: {
    branchOf: ["posterior_division_of_superior_trunk_of_brachial_plexus", "posterior_division_of_middle_trunk_of_brachial_plexus", "posterior_division_of_inferior_trunk_of_brachial_plexus"],
    why: "the three posterior divisions unite",
  },
  dorsal_scapular_nerve: { branchOf: ["roots_of_brachial_plexus"], why: "C5" },
  long_thoracic_nerve: { branchOf: ["roots_of_brachial_plexus"], why: "C5–C7" },
  suprascapular_nerve: { branchOf: ["superior_trunk_of_brachial_plexus"], why: "from the upper trunk" },
  subclavian_nerve: { branchOf: ["superior_trunk_of_brachial_plexus"], why: "from the upper trunk" },
  median_nerve: { branchOf: ["lateral_cord_of_brachial_plexus", "medial_cord_of_brachial_plexus"], why: "a root from each cord" },
  musculocutaneous_nerve: { branchOf: ["lateral_cord_of_brachial_plexus"], continuesAs: "lateral_antebrachial_cutaneous_nerve", why: "from the lateral cord; becomes the lateral cutaneous nerve of the forearm at the elbow" },
  lateral_antebrachial_cutaneous_nerve: { why: "the musculocutaneous nerve's continuation (its continuesAs is the link)" },
  deep_branch_of_radial_nerve: { branchOf: ["radial_nerve"], continuesAs: "posterior_interosseous_nerve_of_forearm", why: "becomes the posterior interosseous nerve as it leaves the supinator" },
  posterior_interosseous_nerve_of_forearm: { why: "the deep branch of the radial nerve's continuation (its continuesAs is the link)" },
  // Trunk
  intercostal_nerves: spinal("T1–T11"),
  subcostal_nerve: spinal("T12"),
  // Lumbar plexus
  iliohypogastric_nerve: spinal("L1"),
  ilio_inguinal_nerve: spinal("L1"),
  genitofemoral_nerve: spinal("L1–L2"),
  lateral_femoral_cutaneous_nerve: spinal("L2–L3"),
  femoral_nerve: spinal("L2–L4"),
  obturator_nerve: spinal("L2–L4"),
  // Sacral plexus
  sciatic_nerve: spinal("L4–S3"),
  superior_gluteal_nerve: spinal("L4–S1"),
  inferior_gluteal_nerve: spinal("L5–S2"),
  nerve_to_piriformis_muscle: spinal("S1–S2"),
  nerve_to_quadratus_femoris_muscle: spinal("L4–S1"),
  nerve_to_obturator_internus: spinal("L5–S2"),
  nerve_to_levator_ani: spinal("S4"),
  pudendal_nerve: spinal("S2–S4"),
  inferior_rectal_nerve: { branchOf: ["pudendal_nerve"], why: "a branch of the pudendal nerve" },
  perineal_nerve: { branchOf: ["pudendal_nerve"], why: "a branch of the pudendal nerve" },
  anterior_root_of_posterior_femoral_cutaneous_nerve: spinal("part of S1–S3"),
  posterior_root_of_posterior_femoral_cutaneous_nerve: spinal("part of S1–S3"),
  posterior_femoral_cutaneous_nerve: { branchOf: ["anterior_root_of_posterior_femoral_cutaneous_nerve", "posterior_root_of_posterior_femoral_cutaneous_nerve"], why: "S1–S3; the source draws two roots that unite" },
  sural_nerve: { branchOf: ["medial_sural_cutaneous_nerve", "sural_communicating_branch_of_common_fibular_nerve"], why: "the two unite in the calf" },
  // Spinal nerves
  anterior_roots_of_spinal_nerves: { emergesFrom: ["spinal_cord"], why: "motor rootlets from the front of the cord" },
  posterior_roots_of_spinal_nerves: { emergesFrom: ["spinal_cord"], why: "sensory rootlets at the back of the cord" },
  cauda_equina: { emergesFrom: ["spinal_cord"], why: "the lumbar, sacral and coccygeal roots below the end of the cord" },
  posterior_rami_of_spinal_nerves: spinal("every level"),
  greater_occipital_nerve: { branchOf: ["posterior_rami_of_spinal_nerves"], why: "the medial branch of C2's posterior ramus" },
  suboccipital_nerve: { branchOf: ["posterior_rami_of_spinal_nerves"], why: "C1's posterior ramus" },
  // Autonomic
  sympathetic_trunk: { emergesFrom: ["anterior_roots_of_spinal_nerves"], why: "its preganglionic fibres leave the cord in the anterior roots of T1 to L2" },
  sympathetic_nerves: { branchOf: ["sympathetic_trunk"], why: "the short strands between the trunk and each thoracic nerve: the rami communicantes" },
  greater_splanchnic_nerve: { branchOf: ["sympathetic_trunk"], why: "T5–T9" },
  lesser_splanchnic_nerve: { branchOf: ["sympathetic_trunk"], why: "T10–T11" },
  pelvic_splanchnic_nerves: { emergesFrom: ["anterior_roots_of_spinal_nerves"], why: "parasympathetic fibres of S2 to S4, which leave the cord in the anterior roots" },
  // Ganglia
  trigeminal_ganglion: { ganglionOf: ["trigeminal_nerve", "sensory_root_of_trigeminal_nerve"], why: "the sensory ganglion, at the end of the sensory root" },
  spinal_ganglia: { ganglionOf: ["posterior_roots_of_spinal_nerves"], why: "one on each posterior root" },
  ganglia_of_sympathetic_trunk: { ganglionOf: ["sympathetic_trunk"], why: "along the trunk" },
};
const awaiting = new Set(readJson<{ targets: { key: string }[] }>("content/nerves/awaiting.json").targets.map((t) => t.key));
for (const [k, o] of Object.entries(ORIGIN))
  for (const t of [k, ...(o.branchOf ?? []), ...(o.emergesFrom ?? []), ...(o.ganglionOf ?? []), ...(o.continuesAs ? [o.continuesAs] : [])])
    if (!awaiting.has(t) && !ids.has(at(t, "left"))) throw new Error(`ORIGIN names ${t}, which is not an ID`);

// --- what the muscles' texts say ---
const muscleDir = join(root, "content/muscles");
type Muscle = { id: string; kind: string; side: string; innervation?: string; parent?: string };
const muscles = readdirSync(muscleDir)
  .filter((f) => f.endsWith(".md") && !f.endsWith("_right.md"))
  .sort()
  .map((f) => parse(readFileSync(join(muscleDir, f), "utf8").split(/^---\r?$/m)[1]!) as Muscle);
const texts = muscles.filter((m) => m.innervation !== undefined);
const nameOf = (keep: (r: Row) => boolean) => new Map(nerves.filter((r) => r.side !== "right" && keep(r)).map((r) => [base(r.id), r.name]));
const aliases = readJson<{ aliases: Alias[] }>("content/nerves/aliases.json").aliases;
for (const a of aliases) for (const n of a.nerves) if (!ids.has(at(n, "left"))) throw new Error(`aliases.json: ${n} is not a nerve`);
const all = nameOf(() => true);
const read = innervationReader(all, aliases);
const matched = (r: (t: string) => { matches: unknown[] }) => texts.filter((m) => r(m.innervation!).matches.length > 0).length;
const counts = {
  texts: texts.length,
  sourceNames: matched(innervationReader(nameOf((r) => r.meshAvailable && !r.drawn), [])),
  allNames: matched(innervationReader(all, [])),
  withAliases: matched(read),
};

type Pair = { nerve: string; muscle: string; confidence: Confidence; label: string | null; wording: string; why: string; text: string };
const pairs: Pair[] = [];
const unmatched: { muscle: string; text: string; reason: string }[] = [];
const partly: { muscle: string; text: string; reason: string }[] = [];
const used = new Set<string>();
for (const m of texts) {
  const text = m.innervation!;
  const r = read(text);
  // A midline muscle is supplied from both sides: the left nerve's file names it, and the mirror adds the right's.
  const side = m.side === "midline" ? "left" : m.side;
  const seen = new Set<string>();
  for (const x of r.matches) {
    if (x.by === "alias") used.add(x.wording);
    const nerve = at(x.nerve, side);
    if (seen.has(nerve)) continue;
    seen.add(nerve);
    pairs.push({ nerve, muscle: m.id, confidence: x.confidence, label: x.label, wording: x.wording, why: x.why, text });
  }
  if (r.matches.length === 0) unmatched.push({ muscle: m.id, text, reason: r.unknown ? "no wording recognised" : r.noLink.join("; ") });
  else if (r.noLink.length > 0) partly.push({ muscle: m.id, text, reason: r.noLink.join("; ") });
}
const noText = muscles.filter((m) => m.innervation === undefined);
if (noText.some((m) => m.kind !== "muscle_part")) throw new Error("a muscle has no innervation text");

// --- the centrelines ---
type AuditObject = { name: string; radiusMm?: number };
const audit = new Map(readJson<{ objects: AuditObject[] }>("assets/audit/nervous.json").objects.map((o) => [o.name, (o.radiusMm ?? 1) / 1000]));
const mapping = readJson<{ map: Record<string, string[]> }>("assets/mapping/nerve-to-id.json").map;
const radius = (id: string) => Math.max(...(mapping[id] ?? []).map((n) => audit.get(n) ?? audit.get(`(${n})`) ?? 0.0005), 0.0005);
const lines = new Map(Object.entries(readJson<CentrelineFile>("assets/build/centrelines-nerves.json").structures) as [string, V3[][]][]);
const ends = new Map(rows.map((r) => [r.id, freeEnds(lines.get(r.id) ?? [])]));
const touches = touchesOf(rows, lines, ends, radius, 0.004);

// --- the seeds ---
type ParentEntry = { sourceParent: string | null; parent: string | null; sourceGroup?: string };
const parents = readJson<{ parents: Record<string, ParentEntry> }>("assets/mapping/nerve-parents.json").parents;
type Seed = {
  kind: string;
  side: string;
  major: boolean;
  branchOf?: string[];
  emergesFrom?: string[];
  continuesAs?: string;
  ganglionOf?: string[];
  from: "high" | "medium" | "table";
  why: string;
  sourceParent: string | null;
  touches: Touch[];
  innervates: { id: string; confidence: Confidence; text: string }[];
};
const seeds: Record<string, Seed> = {};
for (const r of written) {
  const src = parents[r.id]?.parent ?? null;
  const ts = (touches.get(r.id) ?? []).filter((t) => !t.id.endsWith("_right"));
  const o = ORIGIN[base(r.id)];
  const on = (xs: string[]) => xs.map((x) => (awaiting.has(x) ? x : at(x, r.side)));
  const common = {
    kind: r.kind,
    side: r.side,
    major: r.major === true,
    sourceParent: src,
    touches: ts,
    innervates: pairs.filter((p) => p.nerve === r.id).map((p) => ({ id: p.muscle, confidence: p.confidence, text: p.text })),
  };
  if (o) {
    const links = {
      ...(o.branchOf && { branchOf: on(o.branchOf) }),
      ...(o.continuesAs && { continuesAs: at(o.continuesAs, r.side) }),
      ...(o.emergesFrom && { emergesFrom: on(o.emergesFrom) }),
      ...(o.ganglionOf && { ganglionOf: on(o.ganglionOf) }),
    };
    seeds[r.id] = { ...links, from: "table", why: o.why, ...common };
  } else if (src) {
    const touched = ts.some((t) => t.id === src);
    seeds[r.id] = { branchOf: [src], from: touched ? "high" : "medium", why: touched ? "the source parent, and an end touches it" : "the source parent; no end touches it", ...common };
  } else throw new Error(`${r.id}: no source parent and no ORIGIN row`);
}

const level = (c: Confidence) => pairs.filter((p) => p.confidence === c).length;
const fromCount = (f: Seed["from"]) => Object.values(seeds).filter((s) => s.from === f).length;
const summary = { ...counts, pairs: pairs.length, high: level("high"), medium: level("medium"), low: level("low"), partsWithoutText: noText.length, unmatched: unmatched.length };
write("assets/build/innervation-seeds.json", {
  $comment: "Generated by src/systems/nervous/mapping/seed-links.ts (npm run nerve-seeds). Which nerve each muscle's nerve-supply text names, left and midline muscles. Suggestions: a writer confirms every link.",
  summary,
  pairs,
  unmatched,
  partly,
});
write("assets/build/nerve-link-seeds.json", {
  $comment: "Generated by src/systems/nervous/mapping/seed-links.ts (npm run nerve-seeds). Suggested links per left and midline nerve or ganglion; a writer confirms every one. `from`: high = the source's parent, touched by an end; medium = the source's parent alone; table = the script's ORIGIN table.",
  seeds,
});

const table = (head: string[], body: string[][]) => [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...body.map((b) => `| ${b.join(" | ")} |`)];
const differs = Object.entries(seeds).filter(([, s]) => s.sourceParent !== null && !(s.branchOf ?? s.ganglionOf ?? []).includes(s.sourceParent));
write(
  "assets/build/REPORT-nerve-seeds.md",
  [
    "# Nerve link seeds (M25 EX)",
    "",
    "Generated by `src/systems/nervous/mapping/seed-links.ts` (`npm run nerve-seeds`). Suggestions only: a writer confirms every link.",
    "",
    "## Which muscles' nerve-supply texts name a nerve",
    "",
    `${muscles.length} left and midline muscle files; ${texts.length} have a text. The other ${noText.length} are parts, supplied as their muscle is.`,
    "",
    ...table(
      ["Matched by", "Muscles", "Share"],
      ([["the names of the nerves the source draws", counts.sourceNames], ["+ the nerves M24 added (drawn and text only)", counts.allNames], ["+ `content/nerves/aliases.json`", counts.withAliases]] as [string, number][]).map(([a, n]) => [a, String(n), `${Math.round((100 * n) / texts.length)} %`]),
    ),
    "",
    `**${pairs.length} links suggested:** ${summary.high} high, ${summary.medium} medium, ${summary.low} low.`,
    "",
    `### Unmatched (${unmatched.length})`,
    "",
    ...table(["Muscle", "Text", "Reason"], unmatched.map((u) => [u.muscle, u.text, u.reason])),
    "",
    `### Matched, with a part left out (${partly.length})`,
    "",
    ...table(["Muscle", "Text", "Left out because"], partly.map((u) => [u.muscle, u.text, u.reason])),
    "",
    "### Medium and low links",
    "",
    ...table(["Nerve", "Muscle", "Confidence", "Text", "Why"], pairs.filter((p) => p.confidence !== "high").map((p) => [p.nerve, p.muscle, p.confidence, p.text, p.why])),
    "",
    "## Where each nerve comes from",
    "",
    `${written.length} nerves and ganglia: ${fromCount("high")} the source's parent, touched by an end; ${fromCount("medium")} the source's parent alone; ${fromCount("table")} the script's table of standard anatomy.`,
    "",
    `### The table differs from the source's parent (${differs.length})`,
    "",
    ...table(["Nerve", "Source parent", "Why"], differs.map(([id, s]) => [id, s.sourceParent!, s.why])),
    "",
    "### The source's parent, not touched by an end",
    "",
    ...table(["Nerve", "Parent"], Object.entries(seeds).filter(([, s]) => s.from === "medium").map(([id, s]) => [id, s.branchOf!.join(", ")])),
    "",
  ].join("\n"),
);
const idle = aliases.filter((a) => a.nerves.length > 0 && !used.has(a.text)).map((a) => a.text);
if (idle.length > 0) throw new Error(`aliases.json rows that match nothing: ${idle.join("; ")}`);
console.log(JSON.stringify(summary));
