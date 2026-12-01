// The model build's plan (M15 plan decision 3): the registry's layers in
// registry order, each with its build.json and the model files it builds.
// scripts/models/build-plan.ts prints it for scripts/build-models.sh and writes
// the Blender half as JSON for scripts/blender/build_layer.py, so the Python
// names no layer: the manifest file names come from here (`manifestFile`).

import type { LayerContent } from "../../src/systems/contentTypes";
import type { LayerDescriptor } from "../../src/systems/types";
import { buildConfig } from "./build-config";
import { manifestFile } from "./model-checks";

export type PlanFile = {
  stem: string;
  /** The layer's ID for its own file, else the overlay's ID: what the manifest and the logs call it. */
  name: string;
  /** The manifest's file name (`manifest.json` for the eager layer, else `manifest-<name>.json`). */
  manifest: string;
};
export type PlanLayer =
  | { id: string; kind: "blend"; config: string; vp: number; files: PlanFile[] }
  | { id: string; kind: "generator"; config: string; generator: string; files: PlanFile[] };

/** Every layer with a build.json, in registry order; `only` keeps the named layers (unknown names throw). */
export function buildPlan(
  layers: readonly LayerDescriptor[],
  content: Readonly<Record<string, LayerContent>>,
  only: readonly string[] = [],
): PlanLayer[] {
  const known = new Set(layers.map((l) => l.id));
  const bad = only.filter((id) => !known.has(id));
  if (bad.length) throw new Error(`unknown layer(s): ${bad.join(", ")}; the registry has ${[...known].join(", ")}`);
  const out: PlanLayer[] = [];
  for (const l of layers) {
    if (only.length && !only.includes(l.id)) continue;
    const config = content[l.id]?.build;
    if (!config) throw new Error(`layer ${l.id} has no build.json (LayerContent.build)`);
    const cfg = buildConfig(l.id, content);
    const files = cfg.files.map((f) => {
      const name = f.overlay ?? l.id;
      return { stem: f.stem, name, manifest: manifestFile(name as Parameters<typeof manifestFile>[0]) };
    });
    out.push(
      "generator" in cfg.source
        ? { id: l.id, kind: "generator", config, generator: cfg.source.generator, files }
        : { id: l.id, kind: "blend", config, vp: cfg.compress.vp, files },
    );
  }
  return out;
}

/** The plan as build-models.sh reads it: one tab-separated line per layer (kind, ID, config, vp or generator, stems). */
export function planLines(plan: readonly PlanLayer[]): string[] {
  return plan.map((l) =>
    [l.kind, l.id, l.config, l.kind === "blend" ? String(l.vp) : l.generator, l.files.map((f) => f.stem).join(" ")].join("\t"),
  );
}

/** What build_layer.py reads (`--plan`): the Blender layers only. */
export function pythonPlan(plan: readonly PlanLayer[]): { layers: { id: string; config: string; files: PlanFile[] }[] } {
  return { layers: plan.filter((l) => l.kind === "blend").map(({ id, config, files }) => ({ id, config, files })) };
}
