// The curve-built structures' centrelines at run time (SPEC-circulatory.md §8;
// M22 EK): each layer's packed samples (its own lazy chunk,
// scripts/lib/centreline-plugin.ts) are fetched once the layer's batch is built,
// then answer for picking along a tube, hover brightening and centreline label
// anchors. Generic: a layer has centrelines when its manifest names a file;
// nothing here names a layer or kind.
import importers from "virtual:skeleton-centreline-importers";
import { create } from "zustand";
import { unpackCentrelines, type Centreline } from "./centrelineCodec";
import { useLayerBatches } from "./layerRegistry";

/** One spline with its bounding sphere (for culling before projecting its samples). */
export type CentrelineSpline = { points: Float32Array; centre: [number, number, number]; radius: number };

const byId = new Map<string, CentrelineSpline[]>();
const requested = new Set<string>();

/** Bumped when a layer's centrelines arrive (labels and hover re-read). */
export const useCentrelines = create<{ version: number }>(() => ({ version: 0 }));

/** A spline's bounding sphere: the box's centre and the farthest sample from it. */
export function splineSphere(points: Float32Array): { centre: [number, number, number]; radius: number } {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k]!, points[i + k]!);
      hi[k] = Math.max(hi[k]!, points[i + k]!);
    }
  const centre: [number, number, number] = [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2];
  let r = 0;
  for (let i = 0; i < points.length; i += 3) r = Math.max(r, Math.hypot(points[i]! - centre[0], points[i + 1]! - centre[1], points[i + 2]! - centre[2]));
  return { centre, radius: r };
}

/** Register a layer's decoded centrelines (also used by tests). */
export function addCentrelines(lines: ReadonlyMap<string, Centreline>): void {
  for (const [id, splines] of lines) byId.set(id, splines.map((points) => ({ points, ...splineSphere(points) })));
  useCentrelines.setState((s) => ({ version: s.version + 1 }));
}

/** Fetch a layer's centrelines once (a layer without a file: nothing). */
export function loadCentrelines(layer: string): void {
  const load = importers[layer];
  if (!load || requested.has(layer)) return;
  requested.add(layer);
  void load().then(
    (m) => addCentrelines(unpackCentrelines(m.default)),
    () => requested.delete(layer), // a failed fetch is retried when the layer's batch is built again
  );
}

/** A structure's centreline splines, once its layer's are loaded. */
export const centrelineOf = (id: string): readonly CentrelineSpline[] | undefined => byId.get(id);
/** Is this a curve-built structure whose centreline is loaded? */
export const hasCentreline = (id: string): boolean => byId.has(id);
/** Every loaded curve-built structure. */
export const centrelineIds = (): IterableIterator<string> => byId.keys();

// A layer's centrelines follow its batch: fetched the first time the batch is built.
const follow = (batches: ReturnType<typeof useLayerBatches.getState>) => {
  for (const layer of Object.keys(batches)) if ((batches as Record<string, unknown>)[layer]) loadCentrelines(layer);
};
useLayerBatches.subscribe(follow);
follow(useLayerBatches.getState());
