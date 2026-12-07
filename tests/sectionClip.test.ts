// M18 DE: the section's rendering, the parts Vitest can reach: the shared
// clipping plane and the materials' roles (`src/scene/sectionClip.ts`), the cut
// point the `?debug` pixel check aims at (`cutCentroid`), and the cap colours.

import { DoubleSide, FrontSide, MeshStandardMaterial, ShaderMaterial } from "three";
import { afterEach, describe, expect, it } from "vitest";
import { CAP_SHADE, SCENE_BACKGROUND } from "../src/scene/material";
import { deltaE2000, linearToSrgb, parseHex, simulateCvd, srgbToLinear, toLab, type Rgb } from "../src/scene/regionColours";
import { clippedMaterials, clipWithSection, OUTLINE_SECTION_OFFSET, SECTION_PLANES, sectionPlaneNow, setSectionPlane } from "../src/scene/sectionClip";
import { cutCentroid, type Plane, type Vec3 } from "../src/state/section";
import { LAYER_IDS, layerDescriptor } from "../src/systems/registry";

const PLANE: Plane = { normal: [0, -1, 0], constant: 0.5 };

describe("sectionClip: one shared plane on every batch material", () => {
  afterEach(() => void setSectionPlane(null));

  it("registers materials by role and shares one plane array, empty while Off", () => {
    const before = clippedMaterials();
    const cap = clipWithSection(new MeshStandardMaterial(), "cap");
    const ghost = clipWithSection(new MeshStandardMaterial(), "clip");
    const hull = clipWithSection(new ShaderMaterial(), "outline");
    expect(clippedMaterials()).toEqual({ cap: before.cap + 1, clip: before.clip + 1, outline: before.outline + 1 });
    for (const m of [cap, ghost, hull]) expect(m.clippingPlanes).toBe(SECTION_PLANES);
    expect(hull.clipping).toBe(true);
    expect(SECTION_PLANES).toHaveLength(0);
    expect(cap.side).toBe(FrontSide);
    expect(hull.polygonOffset).toBe(false);
    cap.dispose();
    ghost.dispose();
    hull.dispose();
    expect(clippedMaterials()).toEqual(before);
  });

  it("On: one plane, caps double-sided, hulls pushed back; Off restores M17's state", () => {
    const cap = clipWithSection(new MeshStandardMaterial(), "cap");
    const ghost = clipWithSection(new MeshStandardMaterial(), "clip");
    const hull = clipWithSection(new ShaderMaterial(), "outline");
    expect(setSectionPlane(PLANE)).toBe(true);
    expect(sectionPlaneNow()).toEqual(PLANE);
    expect(SECTION_PLANES).toHaveLength(1);
    expect(SECTION_PLANES[0]!.normal.toArray()).toEqual(PLANE.normal);
    expect(SECTION_PLANES[0]!.constant).toBe(PLANE.constant);
    expect(cap.side).toBe(DoubleSide);
    expect(ghost.side).toBe(FrontSide);
    expect([hull.polygonOffset, hull.polygonOffsetFactor, hull.polygonOffsetUnits]).toEqual([true, OUTLINE_SECTION_OFFSET.factor, OUTLINE_SECTION_OFFSET.units]);
    // A material made while the section is on starts in the On state.
    const late = clipWithSection(new MeshStandardMaterial(), "cap");
    expect(late.side).toBe(DoubleSide);
    expect(setSectionPlane(null)).toBe(true);
    expect(sectionPlaneNow()).toBeNull();
    expect(SECTION_PLANES).toHaveLength(0);
    expect([cap.side, late.side]).toEqual([FrontSide, FrontSide]);
    expect([hull.polygonOffset, hull.polygonOffsetFactor, hull.polygonOffsetUnits]).toEqual([false, 0, 0]);
    for (const m of [cap, ghost, hull, late]) m.dispose();
  });

  it("moving the plane updates it in place; the same plane again is no change", () => {
    setSectionPlane(PLANE);
    const shared = SECTION_PLANES[0];
    const cap = clipWithSection(new MeshStandardMaterial(), "cap");
    const version = cap.version;
    expect(setSectionPlane({ ...PLANE, normal: [...PLANE.normal] })).toBe(false);
    expect(setSectionPlane({ normal: [0, 0, -1], constant: 0.1 })).toBe(true);
    expect(SECTION_PLANES[0]).toBe(shared);
    expect(SECTION_PLANES[0]!.constant).toBe(0.1);
    // No recompile while the section stays on.
    expect(cap.version).toBe(version);
    cap.dispose();
  });
});

describe("cutCentroid: the point the cap pixel check aims at", () => {
  const cube = (h: number): [Vec3, Vec3, Vec3][] => {
    const v = (x: number, y: number, z: number): Vec3 => [x * h, y * h, z * h];
    const c = [v(-1, -1, -1), v(1, -1, -1), v(1, 1, -1), v(-1, 1, -1), v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)];
    const quads = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]];
    return quads.flatMap(([a, b, cc, d]) => [[c[a!]!, c[b!]!, c[cc!]!], [c[a!]!, c[cc!]!, c[d!]!]] as [Vec3, Vec3, Vec3][]);
  };

  it("lies on the plane, inside the cut face", () => {
    const p = cutCentroid(cube(1), { normal: [0, 1, 0], constant: -0.25 })!;
    expect(p[1]).toBeCloseTo(0.25, 9);
    expect(Math.abs(p[0])).toBeLessThan(1);
    expect(Math.abs(p[2])).toBeLessThan(1);
  });

  it("is null when nothing crosses the plane", () => {
    expect(cutCentroid(cube(1), { normal: [0, 1, 0], constant: -2 })).toBeNull();
    expect(cutCentroid([], PLANE)).toBeNull();
  });
});

describe("cap colours (M18 decision 8): the layer colour darkened, lit flat", () => {
  const cap = (h: string): Rgb => parseHex(h).map((c) => linearToSrgb(srgbToLinear(c) * CAP_SHADE)) as Rgb;
  const seen = (c: Rgb) => [c, simulateCvd(c, "deuteranopia"), simulateCvd(c, "protanopia")].map(toLab);
  const dE = (a: Rgb, b: Rgb) => Math.min(...seen(a).map((x, i) => deltaE2000(x, seen(b)[i]!)));
  const colours = LAYER_IDS.map((id) => [id, layerDescriptor(id).colour.material] as const);

  it("every layer's cap is ΔE2000 ≥ 8 from its own surface and from the background, under normal vision, deuteranopia and protanopia", () => {
    for (const [id, c] of colours) {
      expect(dE(cap(c), parseHex(c)), `${id} cap vs surface`).toBeGreaterThanOrEqual(8);
      expect(dE(cap(c), parseHex(SCENE_BACKGROUND)), `${id} cap vs background`).toBeGreaterThanOrEqual(8);
    }
  });

  it("two layers' caps side by side stay ΔE2000 ≥ 7 (darkening brings the light layers closer; their surfaces, ≥ 8 apart, are beside them)", () => {
    for (const [a, ca] of colours) for (const [b, cb] of colours) if (a < b) expect(dE(cap(ca), cap(cb)), `${a} / ${b}`).toBeGreaterThanOrEqual(7);
  });
});
