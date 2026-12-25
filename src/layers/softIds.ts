// The soft-tissue ID table as the viewer uses it (M7 plan decisions 12, 15).
// Pure: no three.js or React, so Vitest covers it directly.

import { partTypeShade, type LazyLayerId, type PartType, type SoftKind } from "../systems/registry";
import { depthOf, type Depth, type DepthTables } from "../content/layerDepth";

export type { PartType, SoftKind };

/** One entry of content/soft-ids.json (M6), as generated. */
export type RawSoftId = {
  id: string;
  name: string;
  kind: SoftKind;
  layer: LazyLayerId;
  side: "left" | "right" | "midline";
  meshAvailable: boolean;
  parent?: string | null;
  parts?: string[];
  partType?: PartType;
  drawn?: boolean;
  [other: string]: unknown;
};

/** The trimmed entry shipped to the browser. Optional fields are left out when empty. */
export type SoftId = {
  id: string;
  name: string;
  kind: SoftKind;
  layer: LazyLayerId;
  side: "left" | "right" | "midline";
  /** False for the 58 parent muscles and the structures the source lacks. */
  mesh: boolean;
  parent?: string;
  parts?: string[];
  partType?: PartType;
  /** Drawn by this project, not in the source model (M24, QUESTIONS 204). */
  drawn?: true;
  /** In a layer with a depth control: its depth from the layer's depth file, resolved (a part inherits its parent's). */
  depth?: Depth;
};

export function trimSoftIds(raw: readonly RawSoftId[], depths: DepthTables = {}): SoftId[] {
  return raw.map((e) => {
    const out: SoftId = { id: e.id, name: e.name, kind: e.kind, layer: e.layer, side: e.side, mesh: e.meshAvailable };
    if (e.parent) out.parent = e.parent;
    if (e.parts && e.parts.length > 0) out.parts = [...e.parts];
    if (e.partType) out.partType = e.partType;
    if (e.drawn) out.drawn = true;
    const depth = depthOf(e, depths);
    if (depth !== undefined) out.depth = depth;
    return out;
  });
}

/** A structure's shade of its layer colour, if its part type has one: tendons and aponeuroses get the lighter muscle colour (spec §6.3; the part types' `shade`). */
export function shadeOf(e: SoftId | undefined): string | undefined {
  return partTypeShade(e?.partType);
}

/** The IDs with a mesh in one layer's files, in table order. */
export function meshIdsOf(table: readonly SoftId[], layer: LazyLayerId): string[] {
  return table.filter((e) => e.layer === layer && e.mesh).map((e) => e.id);
}
