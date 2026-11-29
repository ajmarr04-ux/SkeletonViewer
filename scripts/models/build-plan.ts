// Print the model build's plan (M15 plan decision 3; logic in
// scripts/lib/build-plan.ts): one line per layer with a build.json, registry
// order, tab-separated: kind (blend | generator), layer ID, build.json, the
// gltfpack -vp bits or the generator script, the file stems.
//   npx tsx scripts/models/build-plan.ts [--layer <id> …] [--json <path>]
//   --json <path>          also write the Blender layers' plan for build_layer.py --plan
//   SKV_REGISTRY=fixture   the test registry (adds the fixture's widgets, a generator)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { CONTENT_REGISTRY } from "../../src/systems/registry.content";
import { REGISTRY } from "../../src/systems/registry";
import { buildPlan, planLines, pythonPlan } from "../lib/build-plan";
import { registryOption } from "../lib/registry-option";

const args = process.argv.slice(2);
const only: string[] = [];
let json: string | undefined;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const v = args[i + 1];
  if ((a === "--layer" || a === "--json") && (!v || v.startsWith("--"))) throw new Error(`${a} needs a value`);
  if (a === "--layer") only.push(v!), i++;
  else if (a === "--json") (json = v), i++;
  else throw new Error(`unknown argument ${a}`);
}
const reg = await registryOption();
const plan = buildPlan(reg?.layers ?? REGISTRY, reg?.content ?? CONTENT_REGISTRY, only);
if (json) {
  mkdirSync(dirname(json), { recursive: true });
  writeFileSync(json, JSON.stringify(pythonPlan(plan), null, 1) + "\n");
}
for (const line of planLines(plan)) console.log(line);
