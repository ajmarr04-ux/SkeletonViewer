// Validation of the layers' depth files (`content/muscle-depth.json`; spec §10
// "a muscle has no depth"; any layer since M26 FF), for `npm run
// validate-content`. Kept apart from `layerDepth.ts` so zod stays out of the
// viewer's main chunk.

import type { ZodError } from "zod";
import type { LayerContent } from "../systems/contentTypes";
import type { LayerDescriptor } from "../systems/types";
import { depthOf, sideFree, type DepthEntry } from "./layerDepth";
import { depthTableSchema } from "./schema";

/**
 * One layer's depth file: the schema (depths 1 to the number of stops); every
 * structure of the layer has a depth, its own or its parent's; keys are real
 * IDs of the layer without a side; a part's entry must differ from its
 * parent's (else it is redundant).
 */
export function validateDepth(layer: Pick<LayerDescriptor, "id" | "depth" | "kinds">, file: string, raw: unknown, entries: readonly DepthEntry[]): string[] {
  const name = file.split("/").at(-1)!;
  const res = depthTableSchema(layer.depth!.stops.length).safeParse(raw);
  if (!res.success) return zodErrors(name, res.error);
  const tables = { [layer.id]: res.data };
  const nouns = new Map(layer.kinds.map((k) => [k.id, k.noun.one]));
  const errors: string[] = [];
  const mine = entries.filter((e) => e.layer === layer.id);
  const keys = new Set(mine.map((e) => sideFree(e.id)));
  for (const key of Object.keys(res.data)) {
    if (/_(left|right)$/.test(key)) errors.push(`${name} ${key}: write the key without the side`);
    else if (!keys.has(key)) errors.push(`${name} ${key}: no such structure in the ${layer.id} layer`);
  }
  const seen = new Set<string>();
  for (const e of mine) {
    const key = sideFree(e.id);
    if (seen.has(key)) continue;
    seen.add(key);
    if (depthOf(e, tables) === undefined) errors.push(`${name}: ${nouns.get(e.kind) ?? e.kind} ${key} has no depth`);
    if (e.parent && res.data[key] !== undefined && res.data[key] === res.data[sideFree(e.parent)]) {
      errors.push(`${name} ${key}: same depth as its parent ${sideFree(e.parent)}; leave it out`);
    }
  }
  return errors;
}

/** Every layer's depth file checked; a depth control without a file, or a file without a control, is an error too. */
export function validateDepthFiles(
  layers: readonly LayerDescriptor[],
  content: Readonly<Record<string, Pick<LayerContent, "depthFile" | "idsFile">>>,
  read: (rel: string) => unknown,
): string[] {
  return layers.flatMap((l) => {
    const { depthFile, idsFile } = content[l.id] ?? {};
    if (!l.depth && !depthFile) return [];
    if (!l.depth || !depthFile || !idsFile) return [`${l.id}: a depth control needs the descriptor's \`depth\`, a \`depthFile\` and an \`idsFile\``];
    if (l.depth.hides.length !== l.depth.stops.length - 1) return [`${l.id}: \`depth.hides\` needs one entry per stop after the first`];
    return validateDepth(l, depthFile, read(depthFile), read(idsFile) as DepthEntry[]);
  });
}

function zodErrors(name: string, e: ZodError): string[] {
  return e.issues.map((i) => `${name} ${i.path.join(".")}: ${i.message}`);
}
