// M17 CW: the organs system's authoring side (SPEC-organs.md §6.1, §7.1; plan
// step 3). Front matter files written here, in memory, against the real ID
// tables and the real content: the schemas, the cross-file checks
// (validate-content's), the edges each kind declares, and the measured
// neighbours as `adjacent_to`. No organ content file exists yet (CY to DA).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { stringify } from "yaml";
import { compileGraphFromDisk, glbNodeNames, makeOpposite, readBoneLandmarks, readContentFiles, readIds, readJson, readSoftFiles, readSoftIds, root } from "../scripts/lib/content-files";
import { checkNoJointLists, validateSoftContent } from "../src/content/softValidate";
import { splitFrontMatter } from "../src/content/frontmatter";
import { edgeTypeIndex } from "../src/graph/edgeTypes";
import type { Edge } from "../src/graph/types";
import { EDGE_TYPES, LAZY_LAYERS, layerDescriptor, REGIONS, type LazyLayerId } from "../src/systems/registry";
import { compileContentGraph, regionKeysOf } from "../src/systems/registry.content";

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const file = (fm: Record<string, unknown>, n = 50) => `---\n${stringify(fm, { lineWidth: 0 }).trimEnd()}\n---\n${words(n)}\n`;
const shared = (id: string, kind: string, name: string) => ({ id, kind, name, latin: null, commonName: null, side: "midline", clinicalNote: null, reviewed: false });

/** One valid file per kind (midline structures, so no mirror is involved). */
const VALID: Record<string, Record<string, unknown>> = {
  oesophagus: { ...shared("oesophagus", "organ", "Oesophagus"), organSystem: ["digestive"], parts: [], continuousWith: ["laryngopharynx", "stomach"], drainsInto: [], functions: ["Carries food"] },
  stomach: { ...shared("stomach", "organ", "Stomach"), organSystem: ["digestive"], parts: ["stomach_mucosa"], continuousWith: ["duodenum"], drainsInto: [], functions: ["Digests food"] },
  stomach_mucosa: { ...shared("stomach_mucosa", "organ_part", "Mucosa of stomach"), partType: "layer", parent: "stomach", functions: ["Secretes acid"] },
  pharynx: { ...shared("pharynx", "organ", "Pharynx"), organSystem: ["respiratory", "digestive"], parts: ["nasopharynx", "oropharynx", "laryngopharynx"], continuousWith: [], drainsInto: [], functions: ["Carries air and food"] },
  trachea: { ...shared("trachea", "duct", "Trachea"), organSystem: ["respiratory"], branchesFrom: [], functions: ["Carries air"] },
  bile_duct: { ...shared("bile_duct", "duct", "Bile duct"), organSystem: ["digestive"], branchesFrom: ["gallbladder"], drainsInto: ["duodenum"], functions: ["Carries bile"] },
  thyroid_gland: { ...shared("thyroid_gland", "gland", "Thyroid gland"), organSystem: ["endocrine"], hormones: ["Thyroxine"], functions: ["Sets the metabolic rate"] },
  pleura: { ...shared("pleura", "membrane", "Pleura"), covers: ["lung_left", "lung_right"], functions: ["Lets the lungs slide"] },
};
const LENGTH: Record<string, number> = { organ: 50, organ_part: 30, duct: 30, gland: 50, membrane: 50 };
const LAYER_OF: Record<string, LazyLayerId> = { membrane: "membranes" as LazyLayerId };

/** validate-content's soft-tissue run on the real content plus these organ files; the errors about them. */
function validate(fms: Record<string, Record<string, unknown>>): string[] {
  const files = readSoftFiles();
  for (const [id, fm] of Object.entries(fms)) {
    const kind = fm.kind as string;
    files[LAYER_OF[kind] ?? ("organs" as LazyLayerId)]!.set(id, file(fm, LENGTH[kind]));
  }
  const softIds = readSoftIds();
  const r = validateSoftContent(
    {
      softIds,
      boneIds: readIds().map((e) => e.id),
      boneLandmarks: readBoneLandmarks(readContentFiles()),
      files,
      meshes: Object.fromEntries(
        LAZY_LAYERS.flatMap((l) => (["high", "low"] as const).map((lod) => [`${l}-${lod}`, glbNodeNames(join(root, `public/models/${layerDescriptor(l).models.file}-${lod}.glb`))])),
      ),
      articulations: readJson("content/articulations.json") as { joint: string }[],
      joints: readJson("content/joints.json"),
      movements: readJson("content/movements.json"),
      muscleHierarchy: readJson("content/muscle-hierarchy.json"),
      opposite: makeOpposite(softIds),
      regions: regionKeysOf(readJson(REGIONS.volumesFile)),
      questions: readFileSync(join(root, "content/QUESTIONS.md"), "utf8"),
    },
    { allowMissingSoft: true },
  );
  return r.errors;
}
const errorsFor = (id: string, fm: Record<string, unknown>) => validate({ [id]: fm }).filter((e) => e.includes(`/${id}.md`));

// Each validate() runs the whole content validation (about 1 s here, more on CI runners; the M19 deploy timed out at 5 s).
describe("organ front matter (spec §7.1)", { timeout: 30_000 }, () => {
  it("accepts one valid file of every kind, with the real content unchanged", () => {
    expect(validate(VALID)).toEqual([]);
  });

  it("checks the ID table: organSystem is the row's group, parts, parent and partType are the row's", () => {
    expect(errorsFor("pharynx", { ...VALID.pharynx, organSystem: ["digestive", "respiratory"] }).join("\n")).toMatch(/organSystem is \[digestive, respiratory\]; organ-ids.json says \[respiratory, digestive\]/);
    expect(errorsFor("stomach", { ...VALID.stomach, parts: [] }).join("\n")).toMatch(/parts is \[\]; organ-ids.json says \[stomach_mucosa\]/);
    expect(errorsFor("stomach_mucosa", { ...VALID.stomach_mucosa, parent: "oesophagus" }).join("\n")).toMatch(/parent is oesophagus; organ-ids.json says stomach[\s\S]*oesophagus doesn't list stomach_mucosa/);
    expect(errorsFor("stomach_mucosa", { ...VALID.stomach_mucosa, partType: "lobe" }).join("\n")).toMatch(/partType is lobe/);
  });

  it("checks each relationship's targets exist and are of a kind that makes sense", () => {
    expect(errorsFor("bile_duct", { ...VALID.bile_duct, branchesFrom: ["no_such_organ"] }).join("\n")).toMatch(/branchesFrom no_such_organ doesn't exist/);
    // A duct branches from a duct or an organ, not a part or a bone.
    expect(errorsFor("bile_duct", { ...VALID.bile_duct, branchesFrom: ["stomach_mucosa"] }).join("\n")).toMatch(/branchesFrom stomach_mucosa is a organ_part; it must be duct or organ/);
    expect(errorsFor("bile_duct", { ...VALID.bile_duct, drainsInto: ["sternum"] }).join("\n")).toMatch(/drainsInto sternum is not in an organ ID table/);
    // A membrane covers organs or parts, not a duct.
    expect(errorsFor("pleura", { ...VALID.pleura, covers: ["trachea"] }).join("\n")).toMatch(/covers trachea is a duct; it must be organ or organ_part/);
    expect(errorsFor("oesophagus", { ...VALID.oesophagus, continuousWith: ["oesophagus"] }).join("\n")).toMatch(/names the structure itself/);
    expect(errorsFor("oesophagus", { ...VALID.oesophagus, continuousWith: ["stomach", "stomach"] }).join("\n")).toMatch(/lists stomach twice/);
  });

  it("refuses fields a kind doesn't have, a gland outside the endocrine system, and a missing function", () => {
    expect(errorsFor("thyroid_gland", { ...VALID.thyroid_gland, organSystem: ["digestive"] }).length).toBeGreaterThan(0);
    expect(errorsFor("trachea", { ...VALID.trachea, hormones: ["x"] }).length).toBeGreaterThan(0);
    expect(errorsFor("trachea", { ...VALID.trachea, functions: [] }).length).toBeGreaterThan(0);
    // The derived type can't be written by a file: there's no field for it.
    expect(errorsFor("stomach", { ...VALID.stomach, adjacentTo: ["pancreas"] }).length).toBeGreaterThan(0);
  });
});

// Each validate() runs the whole content validation (about 1 s here, more on CI runners; the M19 deploy timed out at 5 s).
describe("twins (M17 CY): hand-written pairs and right-side structures with no twin", { timeout: 30_000 }, () => {
  const files = () => readSoftFiles();
  const run = (edit: (f: ReturnType<typeof readSoftFiles>) => void) => {
    const f = files();
    edit(f);
    const softIds = readSoftIds();
    return validateSoftContent(
      {
        softIds,
        boneIds: readIds().map((e) => e.id),
        boneLandmarks: readBoneLandmarks(readContentFiles()),
        files: f,
        meshes: Object.fromEntries(
          LAZY_LAYERS.flatMap((l) => (["high", "low"] as const).map((lod) => [`${l}-${lod}`, glbNodeNames(join(root, `public/models/${layerDescriptor(l).models.file}-${lod}.glb`))])),
        ),
        articulations: readJson("content/articulations.json") as { joint: string }[],
        joints: readJson("content/joints.json"),
        movements: readJson("content/movements.json"),
        muscleHierarchy: readJson("content/muscle-hierarchy.json"),
        opposite: makeOpposite(softIds),
        regions: regionKeysOf(readJson(REGIONS.volumesFile)),
        questions: readFileSync(join(root, "content/QUESTIONS.md"), "utf8"),
      },
      { allowMissingSoft: true },
    ).errors;
  };
  const organs = "organs" as LazyLayerId;

  it("the real content passes: hand-written twins differ from the mirror, twinless right-side files stand alone", () => {
    expect(run(() => {})).toEqual([]);
    const f = files()[organs]!;
    expect(f.get("lung_right")).not.toMatch(/Generated from/);
    expect(f.has("middle_lobe_lung_right")).toBe(true);
  });

  it("a twin that isn't listed must still be the mirror of its left file", () => {
    const errs = run((f) => f[organs]!.set("superior_segmental_bronchus_right", f[organs]!.get("superior_segmental_bronchus_right")!.replace("first branch", "second branch")));
    expect(errs.join("\n")).toMatch(/superior_segmental_bronchus_right.md: differs from the mirror/);
  });

  it("a right-side file whose twin has no left file is still an error; a twinless one isn't", () => {
    const errs = run((f) => f[organs]!.delete("superior_segmental_bronchus_left"));
    expect(errs.join("\n")).toMatch(/superior_segmental_bronchus_right.md: right-side file without its left-side file \(superior_segmental_bronchus_left.md\)/);
    expect(errs.join("\n")).not.toMatch(/middle_lobe_lung_right/);
  });

  it("every hand-written twin key names a left/right pair", () => {
    expect(checkNoJointLists(readSoftIds())).toEqual([]);
  });
});

describe("the edges each kind declares (spec §6.1)", () => {
  const fm = Object.fromEntries(Object.entries(VALID).map(([id, f]) => [id, splitFrontMatter(file(f, LENGTH[f.kind as string])).data]));
  const structures = [...readIds(), ...readSoftIds()].map((e) => ({ id: e.id, kind: e.kind as string }));
  const g = compileContentGraph({ fm, structures, readJson });
  const of = (type: string) => g.edges.filter((e) => e.type === type && (e.from in VALID || e.to in VALID));
  const pairs = (es: Edge[]) => es.map((e) => `${e.from} ${e.to}`);

  it("compiles without errors", () => expect(g.errors).toEqual([]));
  it("part_of_organ from the part to its organ, once, whether the organ, the part or both say so", () => {
    expect(pairs(of("part_of_organ")).sort()).toEqual(["laryngopharynx pharynx", "nasopharynx pharynx", "oropharynx pharynx", "stomach_mucosa stomach"]);
  });
  it("continuous_with stored once per pair (symmetric), drains_into, branches_from and covers as written", () => {
    expect(pairs(of("continuous_with")).sort()).toEqual(["duodenum stomach", "laryngopharynx oesophagus", "oesophagus stomach"]);
    expect(pairs(of("drains_into"))).toEqual(["bile_duct duodenum"]);
    expect(pairs(of("branches_from"))).toEqual(["bile_duct gallbladder"]);
    expect(pairs(of("covers"))).toEqual(["pleura lung_left", "pleura lung_right"]);
  });
  it("labels: unique across every system (the index throws on a reused step name), and the inverses name the reverse steps", () => {
    const labels = EDGE_TYPES.flatMap((t) => [t.label, ...(t.inverse ? [t.inverse] : [])]);
    expect(new Set(labels).size).toBe(labels.length);
    const index = edgeTypeIndex(EDGE_TYPES);
    expect(index.byLabel("gives off")).toMatchObject({ type: { id: "branches_from" }, inverse: true });
    expect(index.byLabel("has organ part")).toMatchObject({ type: { id: "part_of_organ" }, inverse: true });
    expect(index.byLabel("adjacent_to")).toMatchObject({ type: { id: "adjacent_to" }, inverse: false });
  });
});

describe("the measured neighbours as adjacent_to (spec §6.3)", () => {
  const g = compileGraphFromDisk();
  const file = readJson("assets/build/adjacency-organs.json") as { pairs: { a: string; b: string }[] };
  const near = g.edges.filter((e) => e.type === "adjacent_to");
  it("one symmetric edge per pair of the committed file, hand-added pairs included", () => {
    expect(near.map((e) => `${e.from} ${e.to}`)).toEqual(file.pairs.map((p) => `${p.a} ${p.b}`));
    expect(near).toContainEqual({ from: "kidney_left", type: "adjacent_to", to: "quadratus_lumborum_left" });
    for (const e of near) expect(e.from < e.to).toBe(true);
  });
  it("is written by the organs system's rule, never by a file", () => {
    const w = g.where.filter((_, i) => g.edges[i]!.type === "adjacent_to");
    expect(new Set(w)).toEqual(new Set(["organs rule adjacentTo"]));
  });
});
