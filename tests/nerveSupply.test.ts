// M25 FB (SPEC-nervous.md D9): "Nerve supply" on the muscles' and parts' panels,
// the edges it reads shipped with the muscles' chunk, and the rule that a
// muscle's nerve-supply text and the nerves' links don't contradict each other.
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compileAllSoftFromDisk, compileGraphFromDisk, readEagerContentEdges, readJson, readSoftFiles, shippedEdges } from "../scripts/lib/content-files";
import { splitFrontMatter } from "../src/content/frontmatter";
import { decodeEdges } from "../src/graph/codec";
import { createGraph } from "../src/graph/graph";
import { panelModel, type SectionModel } from "../src/panel/model";
import type { IdRow, LayerCheck } from "../src/systems/contentTypes";
import { EAGER_LAYER, EDGE_TYPES, kindDescriptor, type KindId } from "../src/systems/registry";
import { supplyAgrees } from "../src/systems/nervous/supplyRule";

const content = compileAllSoftFromDisk();
const EDGES = compileGraphFromDisk().edges;
const g = createGraph(EDGE_TYPES);
g.add("all", EDGES);
const panel = (id: string, graph = g) => panelModel(id, { content: (l) => (content as Record<string, unknown>)[l] as never, opposite: () => null, graph })!;
type Links = Extract<SectionModel, { render: "links" }>;
const supply = (id: string, graph = g) => (panel(id, graph).sections.find((s) => s.testId === "nerve-supply") as Links | undefined)?.links;
const MUSCLES = (readJson("content/soft-ids.json") as IdRow[]).filter((r) => r.kind === "muscle" || r.kind === "muscle_part");
const OTHERS = [...(readJson("content/ids.json") as IdRow[]).filter((r) => r.kind === "tooth"), ...(readJson("content/organ-ids.json") as IdRow[]).filter((r) => r.kind !== "membrane")];
const named = (id: string) => EDGES.filter((e) => e.type === "innervates" && e.to === id).map((e) => e.from).sort();

describe("Nerve supply (D9)", () => {
  it("every muscle and part: the nerves that list it, right after Innervation; left out while none does", () => {
    let shown = 0;
    for (const { id } of MUSCLES) {
      const want = named(id);
      expect((supply(id) ?? []).map((l) => l.id).sort(), id).toEqual(want);
      const at = panel(id).sections.map((s) => s.testId);
      if (want.length) expect(at[at.indexOf("innervation") + 1], id).toBe("nerve-supply");
      else expect(at, id).not.toContain("nerve-supply");
      if (want.length) shown++;
    }
    expect(shown).toBeGreaterThan(400);
  });

  it("two nerves by name; a midline muscle has both sides' nerve", () => {
    expect(supply("brachialis_left")!.map((l) => l.label)).toEqual(["Musculocutaneous nerve", "Radial nerve"]);
    expect(supply("diaphragm")!.map((l) => l.label)).toEqual(["Phrenic nerve (left)", "Phrenic nerve (right)"]);
  });

  it("organs, their parts, ducts, glands and teeth (QUESTIONS 215): before Blood supply; the kinds left without it", () => {
    const shown = OTHERS.filter((r) => named(r.id).length > 0);
    expect(shown).toHaveLength(58);
    for (const r of OTHERS) {
      const want = named(r.id);
      expect((supply(r.id) ?? []).map((l) => l.id).sort(), r.id).toEqual(want);
      const at = panel(r.id).sections.map((s) => s.testId);
      if (want.length && at.includes("blood-supply")) expect(at.indexOf("nerve-supply"), r.id).toBe(at.indexOf("blood-supply") - 1);
    }
    for (const id of ["heart", "pleura", "palatine_tonsil_left"]) {
      expect(named(id).length, id).toBeGreaterThan(0);
      expect(supply(id), id).toBeUndefined();
    }
  });

  it("fills with the muscles' chunk alone (the nerves Off)", () => {
    const shipped = shippedEdges(EDGES);
    const alone = createGraph(EDGE_TYPES);
    alone.add(EAGER_LAYER, shipped[EAGER_LAYER]!);
    alone.add("muscles", shipped.muscles!);
    for (const { id } of MUSCLES) expect((supply(id, alone) ?? []).map((l) => l.id), id).toEqual((supply(id) ?? []).map((l) => l.id));
    // The organs' chunk, and the teeth's edges in the eager layer's content chunk.
    const organs = createGraph(EDGE_TYPES);
    organs.add("organs", shipped.organs!);
    organs.add("eager", decodeEdges(readEagerContentEdges()));
    for (const { id } of OTHERS) expect((supply(id, organs) ?? []).map((l) => l.id), id).toEqual((supply(id) ?? []).map((l) => l.id));
  });

  it("no muscle tier follows the type", () => {
    for (const k of ["muscle", "muscle_part", "organ", "organ_part", "duct", "gland", "tooth"]) expect(JSON.stringify(kindDescriptor(k as KindId).tiers)).not.toMatch(/innervate/);
  });

  if (process.env.SUPPLY_LIST)
    it("writes the review list", () => {
      const row = ({ id }: IdRow) => `| \`${id}\` | ${text(id)} | ${supply(id)!.map((l) => l.label).join("; ")} |`;
      const text = (id: string) => (REAL.get(id) as { innervation?: string }).innervation ?? "–";
      const has = MUSCLES.filter((r) => supply(r.id));
      const none = MUSCLES.filter((r) => r.kind === "muscle" && !supply(r.id));
      writeFileSync(
        process.env.SUPPLY_LIST!,
        [
          "# M25 FB: the changed muscle panels (D9)",
          "",
          'Every muscle and muscle part whose panel gains "Nerve supply", the nerves as links under the written Innervation text. Generated by `SUPPLY_LIST=<file> npx vitest run tests/nerveSupply.test.ts`.',
          "",
          `**${has.length} entries:** ${has.filter((r) => r.kind === "muscle").length} muscles and ${has.filter((r) => r.kind === "muscle_part").length} parts, both sides. The right side mirrors the left, so the table lists the left and midline ones.`,
          "",
          `No section (${none.length}): ${none.map((r) => `\`${r.id}\``).join(", ")}. Their nerves are the lumbar or sacral anterior rami, which have no ID (QUESTIONS 208).`,
          "",
          "| Muscle | Innervation (written) | Nerve supply (new) |",
          "| --- | --- | --- |",
          ...has.filter((r) => !r.id.endsWith("_right")).map(row),
          "",
          "## Organs, organ parts, ducts, glands and teeth (QUESTIONS 215)",
          "",
          "| Structure | Kind | Nerve supply (new) |",
          "| --- | --- | --- |",
          ...OTHERS.filter((r) => supply(r.id)).map((r) => `| \`${r.id}\` | ${r.kind.replace("_", " ")} | ${supply(r.id)!.map((l) => l.label).join("; ")} |`),
          "",
        ].join("\n"),
      );
    });
});

/** Every lazy file's front matter, as the validator hands it over. */
const REAL = new Map(Object.values(readSoftFiles()).flatMap((m) => [...m].map(([name, t]) => [name, splitFrontMatter(t).data as unknown] as const)));
const ROWS = [...MUSCLES, ...(readJson("content/nerve-ids.json") as IdRow[])];
const check = (change: (m: Map<string, unknown>) => void = () => {}, allowMissing = false) => {
  const parsed = new Map(REAL);
  change(parsed);
  return supplyAgrees({ rows: ROWS, parsed, allowMissing, opposite: () => null, input: {} } as LayerCheck);
};
const edit = (m: Map<string, unknown>, id: string, more: Record<string, unknown>) => m.set(id, { ...(m.get(id) as object), ...more });

describe("the text and the links agree", () => {
  it("on the committed content", () => expect(check()).toEqual([]));

  it("a nerve the text names but that doesn't list the muscle; low-confidence wordings are left to the writer", () => {
    const e = check((m) => edit(m, "axillary_nerve_left", { innervates: [] }));
    expect(e.some((x) => x.startsWith("deltoid_left: its innervation names the axillary nerve"))).toBe(true);
    // Scalenus anterior's "C4–C6" could mean the cervical plexus (QUESTIONS 210): not an error on the real content.
    expect(named("scalenus_anterior_left")).toEqual(["roots_of_brachial_plexus_left"]);
  });

  it("a nerve that lists a muscle whose text names another", () => {
    const e = check((m) => edit(m, "deltoid_left", { innervation: "Radial nerve (C5–C6)" }));
    expect(e).toEqual([
      "deltoid_left: its innervation names the radial nerve, whose file doesn't list it in innervates",
      'deltoid_left: axillary_nerve lists it (or a part of it) in innervates, but its innervation "Radial nerve (C5–C6)" doesn\'t name that nerve',
    ]);
  });

  it("the wrong side, and a wording nobody has mapped", () => {
    const axillary = (REAL.get("axillary_nerve_left") as { innervates: string[] }).innervates;
    expect(check((m) => edit(m, "axillary_nerve_left", { innervates: [...axillary, "deltoid_right"] }))).toEqual(["axillary_nerve_left: innervates deltoid_right, on the other side"]);
    expect(check((m) => edit(m, "deltoid_left", { innervation: "Tenth tentacular nerve" }))[0]).toMatch(/^deltoid_left: no nerve recognised/);
  });

  it("while content is missing, an unwritten nerve is not held against the muscle", () => {
    const gone = (m: Map<string, unknown>) => void m.delete("trochlear_nerve_left");
    expect(check(gone, true).some((x) => x.startsWith("superior_oblique_left"))).toBe(true); // the right one is written
    expect(check((m) => ["left", "right"].forEach((s) => m.delete(`trochlear_nerve_${s}`)), true)).toEqual([]);
  });
});
