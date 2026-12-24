// M23 EM: "Blood supply" and "Venous drainage" on the organ, muscle and bone
// kinds (SPEC-circulatory.md §7.3; plan decisions 1–4): the inverse of the
// vessels' `supplies` / `drains_blood_from`, left out while empty, after the
// kind's relationship sections and before Functions and the clinical note; and
// the edges they read shipped with the reading layer, so the sections fill with
// the vessel layers Off.
import { describe, expect, it } from "vitest";
import { compileAllSoftFromDisk, compileGraphFromDisk, readEagerContentEdges, shippedEdges } from "../scripts/lib/content-files";
import { decodeEdges } from "../src/graph/codec";
import { createGraph } from "../src/graph/graph";
import { layerOfId } from "../src/content/index";
import { panelModel, type SectionModel } from "../src/panel/model";
import { EAGER_LAYER, EDGE_TYPES, LAYER_IDS, kindDescriptor, layerDescriptor, panelEdgeTypes, type KindId } from "../src/systems/registry";

const content = compileAllSoftFromDisk();
const EDGES = compileGraphFromDisk().edges;
const g = createGraph(EDGE_TYPES);
g.add("all", EDGES);
const panel = (id: string, graph = g) => panelModel(id, { content: (l) => (content as Record<string, unknown>)[l] as never, opposite: () => null, graph })!;
type Links = Extract<SectionModel, { render: "links" }>;
const testIds = (id: string) => panel(id).sections.map((s) => s.testId);
const ids = (id: string, testId: string, graph = g) => (panel(id, graph).sections.find((s) => s.testId === testId) as Links | undefined)?.links?.map((l) => l.id);
const TYPES = ["supplies", "drains_blood_from"];
const SECTIONS = ["blood-supply", "venous-drainage"];
/** What the vessels' front matter names, by target. */
const named = (type: string, to: string) => EDGES.filter((e) => e.type === type && e.to === to).map((e) => e.from).sort();

describe("Blood supply and Venous drainage (spec §7.3)", () => {
  it("a muscle: the vessels that name it, after Innervation and before the clinical note", () => {
    const id = "abductor_digiti_minimi_foot_left";
    expect(ids(id, "blood-supply")).toEqual(named("supplies", id));
    expect(ids(id, "venous-drainage")).toEqual(named("drains_blood_from", id));
    expect(testIds(id).slice(-4)).toEqual(["nerve-supply", "blood-supply", "venous-drainage", "clinical"]);
  });

  it("an organ, an organ part and a gland: after Lies against and before Functions", () => {
    for (const id of ["ileum", "ascending_colon", "suprarenal_gland_left"]) {
      expect(ids(id, "blood-supply"), id).toEqual(named("supplies", id));
      expect(ids(id, "venous-drainage"), id).toEqual(named("drains_blood_from", id));
      expect(testIds(id).filter((t) => t !== "nerve-supply").slice(-5), id).toEqual(["lies-against", "blood-supply", "venous-drainage", "functions", "clinical"]);
    }
  });

  it("a bone and a tooth: after Attached muscles; an empty section is left out", () => {
    for (const id of ["calcaneus_left", "tooth_16"]) {
      expect(ids(id, "blood-supply"), id).toEqual(named("supplies", id));
      expect(testIds(id).filter((t) => t !== "nerve-supply").slice(-3), id).toEqual(["muscles", "blood-supply", "clinical"]);
    }
    expect(named("supplies", "femur_left")).toEqual([]);
    expect(testIds("femur_left").some((t) => SECTIONS.includes(t))).toBe(false);
  });

  it("a part shows only its own vessels, never its whole's (plan decision 1)", () => {
    const part = "biceps_femoris_long_head_left";
    expect(ids(part, "blood-supply")).toEqual(named("supplies", part));
  });

  it("a ligament (the user's answer to QUESTIONS 195): right after Connects", () => {
    for (const id of ["anterior_cruciate_ligament_left", "posterior_cruciate_ligament_right"]) {
      expect(ids(id, "blood-supply"), id).toEqual(named("supplies", id));
      expect(ids(id, "blood-supply")!.length, id).toBeGreaterThan(0);
      expect(testIds(id).indexOf("blood-supply"), id).toBe(testIds(id).indexOf("connects") + 1);
    }
  });

  it("the kinds the vessels name but plan decision 1 leaves without them (cartilage, membranes, lymph structures) get neither section", () => {
    const named = new Set(EDGES.filter((e) => TYPES.includes(e.type)).map((e) => e.to));
    const without = ["greater_omentum", "spleen", "thymus"];
    for (const id of without) {
      expect(named.has(id), id).toBe(true);
      expect(testIds(id).some((t) => SECTIONS.includes(t)), id).toBe(false);
    }
  });

  it("no tier rule of a kind with the sections follows the two types (panels only, plan decision 2)", () => {
    for (const layer of LAYER_IDS) {
      if (!layerDescriptor(layer).kinds.some((k) => k.panel?.some((s) => SECTIONS.includes(s.testId)))) continue;
      for (const k of layerDescriptor(layer).kinds) expect(JSON.stringify(kindDescriptor(k.id as KindId).tiers ?? null), k.id).not.toMatch(/"(supplies|supplied by|drains_blood_from|drained by)"/);
    }
  });
});

describe("the edges the sections read ship with the reading layer", () => {
  const shipped = shippedEdges(EDGES);
  const readers = LAYER_IDS.filter((l) => TYPES.every((t) => panelEdgeTypes(l).has(t)));

  it("every layer with the sections reads both types; none is the vessels' own", () => {
    expect(readers.length).toBeGreaterThanOrEqual(3);
    expect(readers).toContain(EAGER_LAYER);
  });

  it("each lazy reader's chunk holds every such edge that reaches one of its structures, and no other", () => {
    for (const layer of readers.filter((l) => l !== EAGER_LAYER)) {
      const want = EDGES.filter((e) => TYPES.includes(e.type) && layerOfId(e.to) === layer).map((e) => `${e.type} ${e.from} ${e.to}`).sort();
      const got = shipped[layer]!.filter((e) => TYPES.includes(e.type)).map((e) => `${e.type} ${e.from} ${e.to}`).sort();
      expect(want.length, layer).toBeGreaterThan(0);
      expect(got, layer).toEqual(want);
    }
  });

  it("the eager layer's come in its content chunk, never the main chunk", () => {
    expect(shipped[EAGER_LAYER]!.filter((e) => TYPES.includes(e.type))).toEqual([]);
    const content = decodeEdges(readEagerContentEdges()).filter((e) => TYPES.includes(e.type));
    expect(content.length).toBeGreaterThan(0);
    for (const e of content) expect(layerOfId(e.to)).toBe(EAGER_LAYER);
  });

  it("with only the muscles' chunk and the eager edges registered, a muscle's sections are full", () => {
    const muscles = layerOfId("abductor_digiti_minimi_foot_left")!;
    const alone = createGraph(EDGE_TYPES);
    alone.add(EAGER_LAYER, shipped[EAGER_LAYER]!);
    alone.add(muscles, shipped[muscles]!);
    expect(ids("abductor_digiti_minimi_foot_left", "blood-supply", alone)).toEqual(ids("abductor_digiti_minimi_foot_left", "blood-supply"));
    expect(ids("abductor_digiti_minimi_foot_left", "venous-drainage", alone)).toEqual(ids("abductor_digiti_minimi_foot_left", "venous-drainage"));
  });
});
