// Picking rules (spec §6 "Selection"), pure so Vitest covers them.
//
// Small objects get enlarged, invisible hit areas so they can be tapped on a
// phone. The hit areas are screen-space discs, not meshes: no geometry, no
// draw calls, nothing to keep in step with the model.

/**
 * Objects whose bounding sphere is smaller than this (metres) are "tiny" and
 * get a hit proxy. 2 cm covers every object the spec names (ossicles, distal
 * phalanges, sesamoids, teeth: 2.8 mm to 17.9 mm, the pisiforms 9 mm) and
 * some neighbours of the same size (carpals, middle phalanges, nasal and
 * lacrimal bones): 100 objects in all. The patellae (sesamoids too) are big
 * enough to tap.
 */
export const TINY_RADIUS_M = 0.02;

/**
 * A proxy's hit radius: 22 CSS px for touch (a 44 px target, WCAG 2.5.8 and
 * Apple's guideline), 6 px for a mouse, which is precise and shouldn't lose
 * the bone under the pointer to a tooth next to it.
 */
export const PROXY_RADIUS_PX = { touch: 22, mouse: 6 } as const;

export function tinyObjects(radii: ReadonlyMap<string, number>, threshold = TINY_RADIUS_M): Set<string> {
  const out = new Set<string>();
  for (const [id, r] of radii) if (r < threshold) out.add(id);
  return out;
}

/** The nearest surface under the pointer: which object, and how far along the view axis. */
export type RealHit = { id: string; depth: number };

/** A tiny object as seen on screen now. */
export type Proxy = {
  id: string;
  /** Projected centre, CSS px. */
  x: number;
  y: number;
  /** Depth of the centre along the view axis, metres (> 0 means in front of the camera). */
  depth: number;
  /** Bounding-sphere radius, metres. */
  radius: number;
  /** That radius on screen, CSS px. */
  radiusPx: number;
};

/**
 * Which object a click or tap at `pointer` picks.
 * 1. A real hit on a tiny object wins.
 * 2. Otherwise, the tiny object whose projected centre is nearest the pointer,
 *    if it is within `hitPx` and too small on screen to tap on its own
 *    (`radiusPx < hitPx`), and not hidden behind the real hit (its front,
 *    `depth - radius`, is nearer than the real hit), so a tooth behind the
 *    mandible can't take the tap.
 * 3. Otherwise the real hit (or nothing).
 */
export function pickWithProxies(
  real: RealHit | null,
  proxies: readonly Proxy[],
  pointer: { x: number; y: number },
  hitPx: number,
  isTiny: (id: string) => boolean,
): string | null {
  if (real && isTiny(real.id)) return real.id;
  let best: Proxy | null = null;
  let bestDist = Infinity;
  for (const p of proxies) {
    if (!(p.depth > 0) || p.radiusPx >= hitPx) continue;
    const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
    if (d > hitPx || d >= bestDist) continue;
    if (real && p.depth - p.radius >= real.depth) continue;
    best = p;
    bestDist = d;
  }
  return best ? best.id : (real?.id ?? null);
}

/** One ray hit on a layer's solid batch. */
export type LayerHit = { layer: string; id: string; distance: number };

/**
 * Picking across layers (M7 plan decision 11): one ray against every solid
 * batch drawn; the nearest hit on a pickable structure wins, whatever its
 * layer. Ghosts and hidden structures are skipped (they aren't in a solid
 * batch, and `isPickable` says no to them as well).
 */
export function nearestPickable<T extends LayerHit>(hits: readonly T[], isPickable: (layer: string, id: string) => boolean): T | null {
  let best: T | null = null;
  for (const h of hits) if ((best === null || h.distance < best.distance) && isPickable(h.layer, h.id)) best = h;
  return best;
}

/**
 * Picking along a tube (SPEC-circulatory §8.1, M22 EK): a curve-built structure (a vessel, a duct) is picked when
 * its centreline passes within 8 CSS px of a mouse pointer or 20 px of a finger, so a 1 mm tube needn't be hit
 * exactly.
 */
export const TUBE_HIT_PX = { touch: 20, mouse: 8 } as const;

/** A centreline sample on screen: CSS px and depth along the view axis (metres), or null when it isn't usable (behind the camera, cut away by a section). */
export type ScreenSample = { x: number; y: number; depth: number } | null;

/** The nearest point of one projected spline to the pointer: its distance on screen and its depth there. */
export function nearestOnSpline(samples: readonly ScreenSample[], pointer: { x: number; y: number }): { distPx: number; depth: number } | null {
  let best: { distPx: number; depth: number } | null = null;
  const consider = (d: number, depth: number) => {
    if (best === null || d < best.distPx) best = { distPx: d, depth };
  };
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i];
    if (!a) continue;
    const b = samples[i + 1];
    if (!b) {
      // An end of a run (or a spline of one usable sample): the sample itself.
      if (!samples[i - 1]) consider(Math.hypot(pointer.x - a.x, pointer.y - a.y), a.depth);
      continue;
    }
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.min(1, Math.max(0, ((pointer.x - a.x) * dx + (pointer.y - a.y) * dy) / len2)) : 0;
    consider(Math.hypot(pointer.x - (a.x + t * dx), pointer.y - (a.y + t * dy)), a.depth + t * (b.depth - a.depth));
  }
  return best;
}

/** The tube whose centreline passes nearest the pointer, within `hitPx`. */
export type TubeHit = { id: string; distPx: number; depth: number };

export function nearestTube(tubes: Iterable<{ id: string; splines: Iterable<readonly ScreenSample[]> }>, pointer: { x: number; y: number }, hitPx: number): TubeHit | null {
  let best: TubeHit | null = null;
  for (const t of tubes)
    for (const s of t.splines) {
      const n = nearestOnSpline(s, pointer);
      if (n && n.distPx <= hitPx && (best === null || n.distPx < best.distPx)) best = { id: t.id, ...n };
    }
  return best;
}

/**
 * The tube wins over the surface under the pointer only if nothing solid is nearer in depth (§8.1): no surface was
 * hit, the surface is the tube's own, or the centreline at that point is in front of the surface hit (a vessel
 * lying on a bone, the pointer just off it). A tube behind a surface never takes the click.
 */
export function preferTube(real: RealHit | null, tube: TubeHit | null): string | null {
  if (tube && (real === null || real.id === tube.id || tube.depth < real.depth)) return tube.id;
  return real?.id ?? null;
}
