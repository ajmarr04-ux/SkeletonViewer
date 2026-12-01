// M15 CE (plan decision 3): the model build's plan (scripts/lib/build-plan.ts)
// covers every registered layer in registry order, names each file's manifest
// as check-models reads it, hands only the Blender layers to build_layer.py,
// and every key the Python reads is one the Blender build.json files have.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildConfig } from "../scripts/lib/build-config";
import { buildPlan, planLines, pythonPlan } from "../scripts/lib/build-plan";
import { manifestFile } from "../scripts/lib/model-checks";
import type { LayerDescriptor } from "../src/systems/types";
import { FIXTURE_CONTENT } from "./fixtures/systems/registry.content";
import { REGISTRY } from "./fixtures/systems/registry";

const LAYERS = REGISTRY as readonly LayerDescriptor[];
const plan = buildPlan(LAYERS, FIXTURE_CONTENT);

describe("build plan", () => {
  it("has every layer, in registry order, with its build.json", () => {
    expect(plan.map((l) => l.id)).toEqual(LAYERS.map((l) => l.id));
    for (const l of plan) expect(l.config).toBe(FIXTURE_CONTENT[l.id]!.build);
  });

  it("lists each build.json's files, named by layer or overlay, with check-models' manifest names", () => {
    for (const l of plan) {
      const cfg = buildConfig(l.id, FIXTURE_CONTENT);
      expect(l.files.map((f) => f.stem)).toEqual(cfg.files.map((f) => f.stem));
      expect(l.files.map((f) => f.name)).toEqual(cfg.files.map((f) => f.overlay ?? l.id));
      for (const f of l.files) if (l.kind === "blend") expect(f.manifest).toBe(manifestFile(f.name as Parameters<typeof manifestFile>[0]));
    }
  });

  it("splits Blender layers from generators; only the Blender ones go to build_layer.py", () => {
    const gen = plan.filter((l) => l.kind === "generator").map((l) => l.id);
    expect(gen).toEqual(LAYERS.filter((l) => "generator" in buildConfig(l.id, FIXTURE_CONTENT).source).map((l) => l.id));
    expect(gen.length).toBeGreaterThan(0); // the fixture's widgets
    expect(pythonPlan(plan).layers.map((l) => l.id)).toEqual(plan.filter((l) => l.kind === "blend").map((l) => l.id));
  });

  it("prints one tab-separated line per layer: kind, ID, config, vp or generator, stems", () => {
    const lines = planLines(plan).map((s) => s.split("\t"));
    expect(lines.map((c) => c.length)).toEqual(plan.map(() => 5));
    for (const [i, l] of plan.entries()) {
      const c = lines[i]!;
      expect(c.slice(0, 3)).toEqual([l.kind, l.id, l.config]);
      expect(c[3]).toBe(l.kind === "blend" ? String(l.vp) : l.generator);
      expect(c[4]!.split(" ")).toEqual(l.files.map((f) => f.stem));
    }
  });

  it("filters by layer and rejects unknown ones", () => {
    const last = LAYERS.at(-1)!.id;
    expect(buildPlan(LAYERS, FIXTURE_CONTENT, [last]).map((l) => l.id)).toEqual([last]);
    expect(() => buildPlan(LAYERS, FIXTURE_CONTENT, ["nope"])).toThrow(/unknown layer/);
  });
});

describe("build_layer.py reads only keys the Blender build.json files have", () => {
  const py = readFileSync("scripts/blender/build_layer.py", "utf8");
  const read = new Set([...py.matchAll(/req\([^,()]+,\s*"(\w+)"/g)].map((m) => m[1]!));
  const keys = new Set<string>();
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) keys.add(k), walk(x);
  };
  for (const l of plan) if (l.kind === "blend") walk(buildConfig(l.id, FIXTURE_CONTENT));
  it("finds the reads", () => expect(read.size).toBeGreaterThan(15));
  for (const k of read) it(k, () => expect(keys.has(k)).toBe(true));
});
