// M25 EW: the nerves' relationships (SPEC-nervous.md §5.1–5.2, §5.4): the edge
// types, the schemas, the cross-file checks, the origins that wait for M26, and
// the tier rules and tree walk on a small tree written here in memory as the
// content sessions will write it (no nerve file exists until EX).
import { describe, expect, it } from "vitest";
import { readIds, readJson, readSoftIds } from "../scripts/lib/content-files";
import { edgeTypeIndex } from "../src/graph/edgeTypes";
import { createGraph } from "../src/graph/graph";
import { tierEngine, type LayerModes } from "../src/graph/query";
import type { EntryCheck, IdRow, LayerCheck } from "../src/systems/contentTypes";
import { AWAITING, awaitingNote, checkGanglion, checkNerve, ganglionSchema, nerveLoops, nerveSchema, type GanglionFm, type NerveFm } from "../src/systems/nervous/schema";
import { EDGE_TYPES, edgeTypeShipLayers, indexRank, LAYER_IDS, tierContext, tierWording, treeWalkSteps } from "../src/systems/registry";
import { compileContentGraph } from "../src/systems/registry.content";

const entries = [...readIds(), ...readSoftIds()].map((e) => ({ id: e.id, kind: e.kind as string }));
const kinds = new Map(entries.map((e) => [e.id, e.kind]));
const ALL = new Map((readSoftIds() as unknown as IdRow[]).map((r) => [r.id, r]));
const volumes = readJson("assets/build/region-volumes.json") as Record<"regions" | "coarse", { key: string }[]>;
const regions = [...volumes.regions, ...volumes.coarse].map((r) => r.key);
const shared = (id: string) => ({ id, name: ALL.get(id)!.name, latin: null, commonName: null, side: ALL.get(id)!.side, entry: ALL.get(id)!.major ? "full" : "brief", clinicalNote: null, reviewed: false });
const nerve = (id: string, f: Partial<NerveFm> = {}): NerveFm => ({ ...shared(id), kind: "nerve", innervates: [], ...f }) as NerveFm;
const ganglion = (id: string, f: Partial<GanglionFm>): GanglionFm => ({ ...shared(id), kind: "ganglion", ...f }) as GanglionFm;

/** The left arm's line from the roots, the trigeminal nerve with its ganglion, and the phrenic nerve from its plexus. */
const FM: Record<string, NerveFm | GanglionFm> = {
  roots_of_brachial_plexus_left: nerve("roots_of_brachial_plexus_left", { emergesFrom: ["anterior_roots_of_spinal_nerves_left"] }),
  anterior_roots_of_spinal_nerves_left: nerve("anterior_roots_of_spinal_nerves_left", { emergesFrom: ["spinal_cord"] }),
  lateral_cord_of_brachial_plexus_left: nerve("lateral_cord_of_brachial_plexus_left", { branchOf: ["roots_of_brachial_plexus_left"] }),
  medial_cord_of_brachial_plexus_left: nerve("medial_cord_of_brachial_plexus_left", { branchOf: ["roots_of_brachial_plexus_left"] }),
  musculocutaneous_nerve_left: nerve("musculocutaneous_nerve_left", { branchOf: ["lateral_cord_of_brachial_plexus_left"], continuesAs: "lateral_antebrachial_cutaneous_nerve_left", innervates: ["biceps_brachii_left"], fibreTypes: ["motor", "sensory"] }),
  lateral_antebrachial_cutaneous_nerve_left: nerve("lateral_antebrachial_cutaneous_nerve_left", { innervates: ["forearm_left"] }),
  median_nerve_left: nerve("median_nerve_left", { branchOf: ["lateral_cord_of_brachial_plexus_left", "medial_cord_of_brachial_plexus_left"], innervates: ["pronator_teres_left"] }),
  trigeminal_nerve_left: nerve("trigeminal_nerve_left", { emergesFrom: ["pons"] }),
  trigeminal_ganglion_left: ganglion("trigeminal_ganglion_left", { ganglionOf: ["trigeminal_nerve_left"] }),
  mandibular_nerve_left: nerve("mandibular_nerve_left", { emergesFrom: ["trigeminal_ganglion_left"], innervates: ["masseter_left"] }),
  inferior_alveolar_nerve_left: nerve("inferior_alveolar_nerve_left", { branchOf: ["mandibular_nerve_left"], innervates: ["tooth_36"] }),
  phrenic_nerve_left: nerve("phrenic_nerve_left", { emergesFrom: ["cervical_plexus_left"], innervates: ["diaphragm", "pleura"] }),
};

const compiled = compileContentGraph({ fm: FM, structures: entries, readJson });
const graph = createGraph(EDGE_TYPES);
graph.add("all", compiled.edges);
const engine = tierEngine(tierContext(graph, { kindOf: (id) => kinds.get(id), rank: indexRank(entries) }));
const t = (id: string, tier: "t1" | "t2") => engine.evaluate(id, tier) ?? [];
const ALL_ON = Object.fromEntries(LAYER_IDS.map((l) => [l, "on"])) as LayerModes;

describe("nervous edge types (spec §5.1)", () => {
  it("five types, shipped with the nervous system only (innervates also with the lazy layers whose panels read it, M25 FB), no name shared with another system", () => {
    const index = edgeTypeIndex(EDGE_TYPES); // throws on a repeated name
    for (const id of ["nerve_branch_of", "nerve_continues_as", "emerges_from", "innervates", "ganglion_of"]) {
      expect(index.edgeType(id)?.shipsWithOwnSystem, id).toBe(true);
      expect([...edgeTypeShipLayers(id)!], id).toEqual(id === "innervates" ? ["nerves", "muscles", "organs"] : ["nerves"]);
    }
    expect(index.edgeType("innervates")?.toRegion).toBe(true);
  });

  it("compiles the written links; an origin that waits for M26 makes no edge", () => {
    expect(compiled.errors).toEqual([]);
    const of = (type: string) => compiled.edges.filter((e) => e.type === type);
    expect(of("nerve_branch_of").filter((e) => e.from === "median_nerve_left")).toHaveLength(2);
    expect(of("innervates")).toContainEqual({ from: "lateral_antebrachial_cutaneous_nerve_left", type: "innervates", to: "forearm_left" });
    expect(of("emerges_from").map((e) => e.from).sort()).toEqual(["mandibular_nerve_left", "phrenic_nerve_left", "roots_of_brachial_plexus_left"]);
  });
});

describe("nervous tiers (spec §5.2)", () => {
  it("a nerve, 'Show branches': its parents, its branches, its continuation both ways, where it emerges from", () => {
    expect(t("median_nerve_left", "t1")).toEqual(["lateral_cord_of_brachial_plexus_left", "medial_cord_of_brachial_plexus_left"]);
    expect(t("musculocutaneous_nerve_left", "t1")).toEqual(["lateral_antebrachial_cutaneous_nerve_left", "lateral_cord_of_brachial_plexus_left"]);
    expect(t("lateral_antebrachial_cutaneous_nerve_left", "t1")).toEqual(["musculocutaneous_nerve_left"]);
    expect(t("mandibular_nerve_left", "t1")).toEqual(["inferior_alveolar_nerve_left", "trigeminal_ganglion_left"]);
    // A plexus: the nerves that emerge from it.
    expect(t("cervical_plexus_left", "t1")).toEqual(["phrenic_nerve_left"]);
    expect(tierWording("nerve", "t1")?.button.text).toBe("Show branches");
    expect(tierWording("nerve", "t2")?.button.text).toBe("Show territory");
  });

  it("a nerve, 'Show territory': the whole downstream tree and what it and the tree innervate, never upstream or a region", () => {
    const t2 = t("lateral_cord_of_brachial_plexus_left", "t2");
    expect(t2.slice(0, 3)).toEqual(t("lateral_cord_of_brachial_plexus_left", "t1"));
    expect(t2.slice(3).filter((x) => kinds.has(x))).toEqual(["biceps_brachii_left", "lateral_antebrachial_cutaneous_nerve_left", "pronator_teres_left"]);
    expect(t2).not.toContain("medial_cord_of_brachial_plexus_left");
    expect(engine.related("musculocutaneous_nerve_left", "t2", ALL_ON)).not.toContain("forearm_left");
    expect(engine.related("musculocutaneous_nerve_left", "t2", { ...ALL_ON, muscles: "off" })).not.toContain("biceps_brachii_left");
    expect(t("cervical_plexus_left", "t2")).toEqual(["phrenic_nerve_left", "diaphragm", "pleura"]);
  });

  it("a ganglion: the nerves it belongs to and those that arise in it, then their trees and territories", () => {
    expect(t("trigeminal_ganglion_left", "t1")).toEqual(["mandibular_nerve_left", "trigeminal_nerve_left"]);
    expect(t("trigeminal_ganglion_left", "t2")).toEqual(["mandibular_nerve_left", "trigeminal_nerve_left", "inferior_alveolar_nerve_left", "masseter_left", "tooth_36"]);
  });

  it("other kinds' tiers don't follow the nerves' links", () => {
    for (const id of ["biceps_brachii_left", "tooth_36", "diaphragm", "pleura"])
      for (const tier of ["t1", "t2"] as const) expect(t(id, tier).filter((x) => FM[x]), id).toEqual([]);
  });

  it("the tree walk (§8.3): up the line, down its branches; a ganglion between its nerve and the nerves that arise in it", () => {
    expect(treeWalkSteps("nerve", "up")).toEqual(["nerve continuation of", "nerve_branch_of", "emerges_from"]);
    expect(treeWalkSteps("nerve", "down")).toEqual(["nerve_continues_as", "gives off nerve branch", "gives rise to nerve"]);
    expect(treeWalkSteps("ganglion", "down")).toEqual(["has ganglion", "gives rise to nerve"]);
  });
});

describe("nervous front matter (spec §5.4)", () => {
  const ctx = (id: string): EntryCheck => {
    const where = `content/nerves/${id}.md`;
    const known = (x: string) => kinds.has(x);
    return {
      where,
      entry: ALL.get(id)!,
      row: (x) => ALL.get(x),
      known,
      ref: (field, x) => (!known(x) ? [`${where}: ${field} ${x} doesn't exist`] : x.endsWith("_right") && id.endsWith("_left") ? [`${where}: ${field} ${x} is on the other side`] : []),
      isJoint: () => false,
      isRegion: (k) => regions.includes(k),
      eager: (x) => known(x) && !ALL.has(x),
      landmarksOf: () => undefined,
      movements: new Set(),
      questions: "",
    };
  };
  const check = (id: string, f: Partial<NerveFm>) => checkNerve(nerve(id, f), ctx(id)).map((e) => e.replace(`content/nerves/${id}.md: `, ""));

  it("every entry above parses and passes", () => {
    for (const [id, fm] of Object.entries(FM)) {
      expect((fm.kind === "nerve" ? nerveSchema : ganglionSchema).safeParse(fm).success, id).toBe(true);
      expect(fm.kind === "nerve" ? checkNerve(fm, ctx(id)) : checkGanglion(fm, ctx(id)), id).toEqual([]);
    }
  });

  it("the schema: lists aren't empty, fibre types are three, a ganglion innervates nothing", () => {
    expect(nerveSchema.safeParse(nerve("median_nerve_left", { branchOf: [] })).success).toBe(false);
    expect(nerveSchema.safeParse(nerve("median_nerve_left", { fibreTypes: ["mixed"] as never })).success).toBe(false);
    expect(ganglionSchema.safeParse({ ...FM.trigeminal_ganglion_left, innervates: [] }).success).toBe(false);
  });

  it("checks: the entry length, the target's kind, side and number", () => {
    const m = "median_nerve_left";
    expect(check(m, { entry: "brief" })).toEqual(["entry is brief; a major nerve's is full (nerve-ids.json)"]);
    expect(check(m, { branchOf: ["axillary_artery_left"] })).toEqual(["branchOf axillary_artery_left is an artery, not a nerve"]);
    expect(check(m, { branchOf: [m] })).toEqual(["branchOf names the structure itself"]);
    expect(check(m, { branchOf: ["radial_nerve_left"], continuesAs: "radial_nerve_left" })).toEqual(["continuesAs is a nerve it branches from"]);
    expect(check(m, { innervates: ["pronator_teres_left", "pronator_teres_left"] })).toEqual(["innervates lists pronator_teres_left twice"]);
    expect(check(m, { innervates: ["pronator_teres_right"] })).toEqual(["innervates pronator_teres_right is on the other side"]);
    expect(check(m, { innervates: ["wrist_hand_right"] })).toEqual(["innervates wrist_hand_right is on the other side"]);
    expect(check(m, { innervates: ["thenar"] })).toEqual(["innervates thenar is neither a structure nor a body region"]);
    expect(check(m, { innervates: ["humerus_left"] })).toEqual(["innervates humerus_left is a bone, which a nerve entry doesn't list"]);
    expect(check(m, { innervates: ["ulnar_nerve_left"] })[0]).toMatch(/is a nerve, which/);
    expect(check(m, { fibreTypes: ["motor", "motor"] })).toEqual(["fibreTypes lists one twice"]);
  });

  it("checks: branchOf and emergesFrom never stand for each other", () => {
    expect(check("phrenic_nerve_left", { branchOf: ["cervical_plexus_left"] })).toEqual(["branchOf cervical_plexus_left is a plexus or the spinal roots: use emergesFrom"]);
    expect(check("median_nerve_left", { emergesFrom: ["medial_cord_of_brachial_plexus_left"] })).toEqual([
      "emergesFrom medial_cord_of_brachial_plexus_left is a nerve that others branch from: use branchOf",
    ]);
    expect(check("trochlear_nerve_left", { emergesFrom: ["cerebellum"] })).toEqual(["emergesFrom cerebellum doesn't exist"]);
  });

  it("the origins that wait for M26: none is an ID yet, and the entries that name one are counted", () => {
    for (const k of AWAITING) for (const id of [k, `${k}_left`]) expect(kinds.has(id), id).toBe(false);
    const layer = (fm: Record<string, unknown>): LayerCheck => ({ rows: [], parsed: new Map(Object.entries(fm)), allowMissing: true, opposite: () => null, input: {} });
    expect(awaitingNote(layer(FM))).toEqual([expect.stringMatching(/^2 nerves emerge from/)]);
    expect(awaitingNote(layer({}))).toEqual([]);
    // Once M26 gives the key an ID, the check asks for the change.
    const c = ctx("trigeminal_nerve_left");
    expect(checkNerve(FM.trigeminal_nerve_left as NerveFm, { ...c, known: (x) => x === "pons" || c.known(x) })[0]).toMatch(/exists now/);
  });

  it("the layer check: the links never loop, a list included", () => {
    const layer = (fm: Record<string, unknown>): LayerCheck => ({ rows: [], parsed: new Map(Object.entries(fm)), allowMissing: true, opposite: () => null, input: {} });
    expect(nerveLoops(layer(FM))).toEqual([]);
    const loop = { ...FM, medial_cord_of_brachial_plexus_left: nerve("medial_cord_of_brachial_plexus_left", { branchOf: ["roots_of_brachial_plexus_left", "median_nerve_left"] }) };
    expect(nerveLoops(layer(loop))).toEqual(["nerve: branchOf / continuesAs / emergesFrom loop: medial_cord_of_brachial_plexus_left → median_nerve_left → medial_cord_of_brachial_plexus_left"]);
  });
});
