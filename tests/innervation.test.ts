// M25 EX: reading a nerve's name in a muscle's nerve-supply text (SPEC-nervous.md
// §5.3), and the seeds written from them.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { innervationReader, type Alias } from "../src/systems/nervous/mapping/innervation";

const json = <T>(p: string): T => JSON.parse(readFileSync(p, "utf8")) as T;
const rows = json<{ id: string; name: string; kind: string; side: string }[]>("content/nerve-ids.json");
const names = new Map(rows.filter((r) => r.kind === "nerve" && r.side !== "right").map((r) => [r.id.replace(/_left$/, ""), r.name]));
const read = innervationReader(names, json<{ aliases: Alias[] }>("content/nerves/aliases.json").aliases);
const of = (text: string) => read(text).matches.map((m) => `${m.nerve} ${m.confidence}${m.label ? ` [${m.label}]` : ""}`);

describe("nerve names in the muscles' texts", () => {
  it("a nerve's own name, with its brackets and the text's dropped", () => {
    expect(of("Facial nerve (CN VII), buccal branches")).toEqual(["facial_nerve high"]);
    expect(of("Superior gluteal nerve (L4–S1)")).toEqual(["superior_gluteal_nerve high"]);
  });

  it("the longest wording wins: a named branch, not the nerve it leaves", () => {
    expect(of("Deep branch of the ulnar nerve (C8–T1)")).toEqual(["deep_branch_of_ulnar_nerve high"]);
    expect(of("Obturator nerve, anterior branch (L2–L3)")).toEqual(["anterior_branch_of_obturator_nerve high"]);
    expect(of("Anterior interosseous branch of the median nerve (C7–C8)")).toEqual(["anterior_interosseous_nerve_of_forearm high"]);
  });

  it("“from the”: the origin of a nerve already named is left out; alone, it stands for a branch with no ID", () => {
    expect(of("Inferior rectal nerve, from the pudendal nerve (S2–S4)")).toEqual(["inferior_rectal_nerve high"]);
    expect(of("Masseteric nerve, from the mandibular nerve (CN V3)")).toEqual(["mandibular_nerve medium"]);
  });

  it("several nerves, and the parts they supply", () => {
    expect(of("Superficial head: recurrent branch of the median nerve; deep head: deep branch of the ulnar nerve (C8–T1)")).toEqual(["median_nerve high [superficial head]", "deep_branch_of_ulnar_nerve high [deep head]"]);
    expect(of("Upper and lower subscapular nerves (C5–C7)")).toEqual(["superior_subscapular_nerve high", "inferior_subscapular_nerve high"]);
    expect(of("Facial nerve (CN VII): temporal branches to the frontal belly")).toEqual(["facial_nerve high"]);
  });

  it("a wording that names no link gives its reason, and an unknown one says so", () => {
    expect(read("Anterior rami of S4–S5")).toMatchObject({ matches: [], unknown: false });
    expect(read("Anterior rami of S4–S5").noLink[0]).toMatch(/no ID/);
    expect(read("Tenth tentacular nerve").unknown).toBe(true);
  });
});

describe("the committed seeds", () => {
  const seeds = json<{ summary: { texts: number; withAliases: number }; pairs: { nerve: string; muscle: string }[]; unmatched: { muscle: string; reason: string }[] }>("assets/build/innervation-seeds.json");
  it("every text is matched or has a reason, and every pair names two IDs", () => {
    expect(seeds.summary.withAliases + seeds.unmatched.length).toBe(seeds.summary.texts);
    for (const u of seeds.unmatched) expect(u.reason, u.muscle).toMatch(/no ID/);
    const ids = new Set([...rows, ...json<{ id: string }[]>("content/soft-ids.json")].map((r) => r.id));
    for (const p of seeds.pairs) for (const id of [p.nerve, p.muscle]) expect(ids.has(id), id).toBe(true);
  });
});
