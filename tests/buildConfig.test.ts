// M15 CD (plan decision 2): every registered layer's build.json, the fixture's
// included, parses against src/systems/buildSchema.ts and agrees with its
// runtime descriptor (`models.file`, `models.chunking`, the overlays) and with
// the files it names.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildConfig, buildFileOf, lodBudget, parseBuildConfig } from "../scripts/lib/build-config";
import { centrelineFile } from "../scripts/lib/model-checks";
import type { BuildConfig } from "../src/systems/buildSchema";
import type { LayerId } from "../src/systems/registry";
import type { LayerDescriptor } from "../src/systems/types";
import { FIXTURE_CONTENT } from "./fixtures/systems/registry.content";
import { REGISTRY } from "./fixtures/systems/registry";

const LAYERS = REGISTRY as readonly LayerDescriptor[];
const readJson = (rel: string) => JSON.parse(readFileSync(rel, "utf8")) as unknown;

describe("build.json agrees with each layer's descriptor (real layers and the fixture's)", () => {
  for (const layer of LAYERS) {
    describe(layer.id, () => {
      const cfg = buildConfig(layer.id, FIXTURE_CONTENT);
      it("lives beside its descriptor", () => {
        expect(FIXTURE_CONTENT[layer.id]!.build).toMatch(new RegExp(`/${layer.id}/build\\.json$`));
      });
      it("its own file is the descriptor's `models.file`, chunked the same way", () => {
        expect(cfg.files[0]!.overlay).toBeNull();
        expect(cfg.files[0]!.stem).toBe(layer.models.file);
        expect(cfg.chunking).toBe(layer.models.chunking);
      });
      it("lists exactly the descriptor's overlays, with their stems", () => {
        const overlays = (layer.overlays ?? []).map((o) => [o.id, o.file]);
        expect(cfg.files.slice(1).map((f) => [f.overlay, f.stem])).toEqual(overlays);
      });
      it("names files that exist", () => {
        const paths = "blend" in cfg.source ? [cfg.source.mapping, cfg.source.ids, cfg.source.audit] : [cfg.source.generator];
        for (const p of paths) expect(existsSync(p), p).toBe(true);
      });
      if ("blend" in cfg.source) blendChecks(layer, cfg as Extract<BuildConfig, { source: { blend: string } }>);
    });
  }
});

function blendChecks(layer: LayerDescriptor, cfg: Extract<BuildConfig, { source: { blend: string } }>) {
  const src = cfg.source;
  const rows = readJson(src.ids) as { id: string; kind: string; layer?: string; group: string[]; partType?: string }[];
  const mine = src.filter ? rows.filter((r) => r.layer === src.filter!.layer) : rows;
  it("reads the layer's own ID table and rows", () => {
    expect(src.ids).toBe(FIXTURE_CONTENT[layer.id]!.idsFile ?? "content/ids.json");
    // The eager layer's table is its own (no filter); a lazy layer's rows are picked by its ID.
    expect(src.filter).toEqual(layer.models.eager ? null : { layer: layer.id });
    expect(mine.length).toBeGreaterThan(0);
  });
  it("each file's mapKey is a key of the mapping file", () => {
    const mapping = readJson(src.mapping) as Record<string, unknown>;
    for (const f of cfg.files) expect(Object.keys(mapping), `${f.stem}.mapKey`).toContain(f.mapKey);
  });
  it("each weight rule matches some structure of the layer", () => {
    const kinds = layer.kinds.map((k) => k.id);
    for (const f of cfg.files)
      for (const w of f.weights ?? []) {
        if ("kind" in w) expect(kinds).toContain(w.kind);
        else if ("groupHas" in w) expect(mine.some((r) => r.group.includes(w.groupHas)), w.groupHas).toBe(true);
        else if ("partType" in w) expect(mine.some((r) => r.partType === w.partType), w.partType).toBe(true);
        else expect(mine.some((r) => r.id.startsWith(w.idPrefix)), w.idPrefix).toBe(true);
      }
  });
}

describe("lookups", () => {
  it("finds an overlay's file in its layer's build.json", () => {
    expect(buildFileOf("attachments").stem).toBe("attachments");
    expect(lodBudget("attachments", "low")).toEqual({ maxBytes: 1024 * 1024, targetTris: 50_000, triTolerance: 0.15 });
  });
  it("reads the fixture's budgets through its content half", () => {
    expect(lodBudget("widgets", "high", FIXTURE_CONTENT).targetTris).toBe(144);
  });
});

describe("parseBuildConfig rejects", () => {
  const good = readFileSync("src/systems/musculoskeletal/ligaments/build.json", "utf8");
  const edit = (f: (c: Record<string, any>) => void) => {
    const c = JSON.parse(good);
    f(c);
    return JSON.stringify(c);
  };
  it("accepts a real file unchanged", () => {
    expect(() => parseBuildConfig(good, "x")).not.toThrow();
  });
  it("an unknown or missing key (Python reads keys without defaults)", () => {
    expect(() => parseBuildConfig(edit((c) => (c.extra = 1)), "x")).toThrow();
    expect(() => parseBuildConfig(edit((c) => delete c.ao.samples), "x")).toThrow(/samples/);
    expect(() => parseBuildConfig(edit((c) => delete c.files[0].minTris), "x")).toThrow(/minTris/);
    expect(() => parseBuildConfig(edit((c) => delete c.files[0].lods.low.alpha), "x")).toThrow(/alpha/);
  });
  it("flipBelow without the AO orientation check, and the reverse", () => {
    expect(() => parseBuildConfig(edit((c) => (c.cleanup.orient = "volume")), "x")).toThrow(/flipBelow/);
  });
  it("a high target below the low one, a stem twice, an overlay first", () => {
    expect(() => parseBuildConfig(edit((c) => (c.files[0].lods.high.targetTris = 10)), "x")).toThrow(/high target/);
    expect(() => parseBuildConfig(edit((c) => c.files.push(c.files[0])), "x")).toThrow(/twice/);
    expect(() => parseBuildConfig(edit((c) => (c.files[0].overlay = "attachments")), "x")).toThrow(/first file/);
  });
  it("a curves block: accepted on a Blender build, rejected on a generator or with a bad field", () => {
    const curves = { sides: 8, maxAngle: 10, cap: 10000, fillCaps: true, boundsTol: 0.0005 };
    expect(() => parseBuildConfig(edit((c) => (c.curves = curves)), "x")).not.toThrow();
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...curves, boundsTol: undefined })), "x")).toThrow(/boundsTol/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...curves, sides: 2 })), "x")).toThrow(/sides/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...curves, extra: 1 })), "x")).toThrow();
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...curves, centrelineStep: 0.005 })), "x")).not.toThrow();
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...curves, centrelineStep: 0 })), "x")).toThrow(/centrelineStep/);
    const fixture = JSON.parse(readFileSync("tests/fixtures/systems/demo/widgets/build.json", "utf8"));
    expect(() => parseBuildConfig(JSON.stringify(fixture), "x")).not.toThrow();
    expect(() => parseBuildConfig(JSON.stringify({ ...fixture, curves }), "x")).toThrow(/curves is for a Blender build/);
  });
  it("a curves block per LOD (M21 DW): high and low, or sides and maxAngle, never both or half", () => {
    const shared = { cap: 10000, fillCaps: true, boundsTol: 0.0005 };
    const perLod = { ...shared, high: { sides: 8, maxAngle: 10 }, low: { sides: 6, maxAngle: 20 } };
    expect(() => parseBuildConfig(edit((c) => (c.curves = perLod)), "x")).not.toThrow();
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...perLod, sides: 8, maxAngle: 10 })), "x")).toThrow(/not both/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...shared, high: perLod.high })), "x")).toThrow(/not both/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...shared, sides: 8 })), "x")).toThrow(/not both/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = shared)), "x")).toThrow(/not both/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...perLod, low: { sides: 10, maxAngle: 20 } })), "x")).toThrow(/finer/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...perLod, low: { sides: 6, maxAngle: 5 } })), "x")).toThrow(/finer/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...perLod, low: { sides: 6 } })), "x")).toThrow(/maxAngle/);
    expect(() => parseBuildConfig(edit((c) => (c.curves = { ...perLod, low: { ...perLod.low, boundsTol: 0.001 } })), "x")).not.toThrow();
  });
  it("a repairs block (M26 FG): side-free IDs, every key, and not with curves per LOD", () => {
    const repairs = { joinCut: 0.0002, innerSheets: 0.0003, specks: 1e-7, trimSleeves: [], recess: { a_b: 0.001 }, keepOpen: ["c"] };
    expect(() => parseBuildConfig(edit((c) => (c.repairs = repairs)), "x")).not.toThrow();
    expect(() => parseBuildConfig(edit((c) => (c.repairs = { ...repairs, keepOpen: ["c_left"] })), "x")).toThrow(/without its side/);
    expect(() => parseBuildConfig(edit((c) => (c.repairs = { ...repairs, joinCut: undefined })), "x")).toThrow(/joinCut/);
    const curves = { cap: 10000, fillCaps: true, boundsTol: 0.0005, high: { sides: 8, maxAngle: 10 }, low: { sides: 6, maxAngle: 20 } };
    expect(() => parseBuildConfig(edit((c) => Object.assign(c, { repairs, curves })), "x")).toThrow(/repairs can't be combined/);
  });
  it("names the centreline file after the manifest", () => {
    expect(centrelineFile("widgets" as LayerId)).toBe("centrelines-widgets.json");
  });
  it("a weight rule with two matchers", () => {
    expect(() => parseBuildConfig(edit((c) => (c.files[0].weights = [{ kind: "x", idPrefix: "y", weight: 1 }])), "x")).toThrow();
  });
});
