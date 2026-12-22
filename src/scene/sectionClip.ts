// Cross-sections, rendering (SPEC-organs.md §8.2; M18 plan decisions 6–8): one
// shared clipping plane on every batch material. Generic: names no layer.
//
// Every material that draws a batch is registered here with its role:
// - "cap": the solid batches (`createBoneMaterial`). While a section is on they
//   are drawn double-sided, and their back faces (the inside of a cut structure)
//   take the cap branch of the shared shader (`material.ts`).
// - "clip": clipped only (the ghosts, the role patches).
// - "outline": the inverted-hull outlines, clipped and pushed back in depth by
//   their width while a section is on, so a cut structure's hull stays behind its cap.
//
// With the section Off the shared array is empty, so three.js compiles exactly
// M17's programs (its clipping define is the plane count, 0) and the solid
// materials are front-sided as before.

import { DoubleSide, FrontSide, Plane, Vector3, type Material, type Raycaster, type ShaderMaterial } from "three";
import { keptBy, keptStretch, type Plane as SectionPlane } from "../state/section";

export type ClipRole = "cap" | "clip" | "outline";

/** The array every registered material's `clippingPlanes` points at: empty, or the one section plane. */
export const SECTION_PLANES: Plane[] = [];
const PLANE = new Plane();
const registered = new Map<Material, ClipRole>();
let current: SectionPlane | null = null;

/**
 * Depth push of an outline hull while a section is on (polygon offset factor
 * and units), from the hull's width in device pixels. The hull is moved that
 * far across the screen but keeps its depth, so on a sloping face it lies up to
 * `width × slope` in front of the face it came from: pushed back less, it beats
 * the cap (whose depth is that far wall's) and shows in patches on the cut
 * (M23 EO). The factor multiplies the larger of the x and y slopes, which is
 * down to 1/√2 of the slope itself; one pixel to spare.
 */
export const outlineSectionOffset = (hullPx: number): { factor: number; units: number } => ({ factor: Math.ceil(Math.SQRT2 * hullPx) + 1, units: 8 });
const hullPxOf = new WeakMap<Material, number>();

/** Tell the section how wide an outline material's hull is (device pixels); its depth push follows. */
export function setHullWidth(m: Material, hullPx: number): void {
  hullPxOf.set(m, hullPx);
  if (registered.has(m)) applyTo(m, "outline");
}

function applyTo(m: Material, role: ClipRole): void {
  const on = current !== null;
  if (role === "cap") {
    const side = on ? DoubleSide : FrontSide;
    if (m.side !== side) {
      m.side = side;
      m.needsUpdate = true;
    }
  } else if (role === "outline") {
    m.polygonOffset = on;
    const push = outlineSectionOffset(hullPxOf.get(m) ?? 1);
    m.polygonOffsetFactor = on ? push.factor : 0;
    m.polygonOffsetUnits = on ? push.units : 0;
  }
}

/** Clip `m` with the section from now on (its `dispose` unregisters it). */
export function clipWithSection<M extends Material>(m: M, role: ClipRole): M {
  m.clippingPlanes = SECTION_PLANES;
  if ((m as unknown as Partial<ShaderMaterial>).isShaderMaterial) (m as unknown as ShaderMaterial).clipping = true;
  registered.set(m, role);
  m.addEventListener("dispose", () => registered.delete(m));
  applyTo(m, role);
  return m;
}

/** Set the section plane (null = Off) on every registered material. True when anything changed. */
export function setSectionPlane(plane: SectionPlane | null): boolean {
  const was = current;
  const same =
    (was === null && plane === null) ||
    (was !== null && plane !== null && was.constant === plane.constant && was.normal.every((x, i) => x === plane.normal[i]));
  if (same) return false;
  current = plane === null ? null : { normal: [...plane.normal], constant: plane.constant };
  if (plane) PLANE.set(new Vector3(...plane.normal), plane.constant);
  const onBefore = was !== null;
  const onNow = plane !== null;
  if (onBefore !== onNow) {
    SECTION_PLANES.length = 0;
    if (onNow) SECTION_PLANES.push(PLANE);
    for (const [m, role] of registered) applyTo(m, role);
  }
  return true;
}

/** The plane in force, or null (for picking, labels and the debug hooks). */
export const sectionPlaneNow = (): SectionPlane | null => current;

/** How many materials are clipped now, by role (the `?debug` line and the tests). */
export function clippedMaterials(): Record<ClipRole, number> {
  const out: Record<ClipRole, number> = { cap: 0, clip: 0, outline: 0 };
  for (const role of registered.values()) out[role]++;
  return out;
}

/**
 * Puts a raycaster's ray on the kept side of the section (M18 plan decision 9):
 * its origin moved to where the ray enters the kept side, its `far` cut to where
 * it leaves it, so the first hit is the first surface seen there (a ray through
 * a cap meets the cut structure's far wall, which is what the cap shows). Set the
 * ray and `far` first. False when the ray never reaches the kept side (then
 * nothing is hit). Does nothing while the section is Off.
 */
export function clipRayToSection(raycaster: Raycaster): boolean {
  const s = keptStretch(current, raycaster.ray.origin.toArray(), raycaster.ray.direction.toArray());
  if (s === null) return false;
  if (s.start > 0) raycaster.ray.origin.addScaledVector(raycaster.ray.direction, s.start);
  raycaster.far = Math.min(raycaster.far, s.end) - s.start;
  return raycaster.far > raycaster.near;
}

/** Is a world point kept by the section (true while Off)? Proxies of tiny structures and label anchors. */
export const keptBySection = (p: readonly number[]): boolean => current === null || keptBy(current, p);
