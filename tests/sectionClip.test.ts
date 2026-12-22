// M18 DE: the section's rendering, the parts Vitest can reach: the shared
// clipping plane and the materials' roles (`src/scene/sectionClip.ts`), the cut
// point the `?debug` pixel check aims at (`cutCentroid`), and the cap colours.

import { DoubleSide, FrontSide, MeshStandardMaterial, Raycaster, ShaderMaterial, Vector3 } from "three";
import { afterEach, describe, expect, it } from "vitest";
import { CAP_SHADE, capColour, SCENE_BACKGROUND } from "../src/scene/material";
import { deltaE2000, linearToSrgb, parseHex, simulateCvd, srgbToLinear, toLab, type Rgb } from "../src/scene/regionColours";
import { clippedMaterials, clipRayToSection, clipWithSection, keptBySection, outlineSectionOffset, SECTION_PLANES, sectionPlaneNow, setHullWidth, setSectionPlane } from "../src/scene/sectionClip";
import { cutCentroid, cutInside, cutInsidePoints, keptStretch, type Plane, type Vec3 } from "../src/state/section";
import { LAYER_IDS, LAZY_LAYERS, layerDescriptor } from "../src/systems/registry";
import { layerContent } from "../src/systems/registry.content";
import type { ColourTable } from "../src/content/structureColours";
import { readJson } from "../scripts/lib/content-files";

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
    expect([hull.polygonOffset, hull.polygonOffsetFactor, hull.polygonOffsetUnits]).toEqual([true, outlineSectionOffset(1).factor, 8]);
    // The push follows the hull's width in device pixels, and covers its displacement on any slope.
    setHullWidth(hull, 6);
    expect(hull.polygonOffsetFactor).toBe(outlineSectionOffset(6).factor);
    for (const px of [1.5, 3, 6, 9]) expect(outlineSectionOffset(px).factor).toBeGreaterThan(Math.SQRT2 * px);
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

describe("cutInside (M23 EO): a point on a hollow structure's cut face", () => {
  // A box's six faces, two triangles each, wound outward (or, with `inward`, reversed: a cavity's walls).
  const box = (lo: Vec3, hi: Vec3, inward = false): [Vec3, Vec3, Vec3][] => {
    const c = (i: number): Vec3 => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]];
    // Each face's corners counter-clockwise seen from outside.
    const quads = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
    return quads.flatMap(([p, q, r, t]) => {
      const f: [Vec3, Vec3, Vec3][] = [[c(p!), c(q!), c(r!)], [c(p!), c(r!), c(t!)]];
      return inward ? f.map(([x, y, z]) => [x, z, y] as [Vec3, Vec3, Vec3]) : f;
    });
  };
  const solid = box([-1, -1, -1], [1, 1, 1]);
  // A thick-walled shell: the outer box and a cavity 0.2 smaller each way (a chamber's wall).
  const shell = [...solid, ...box([-0.8, -0.8, -0.8], [0.8, 0.8, 0.8], true)];
  // An open shell: the same with the top (y = 1) of both boxes left out, so the wall ends in an open rim.
  const top = (t: [Vec3, Vec3, Vec3]) => t.every((p) => Math.abs(p[1]) > 0.79 && p[1] > 0);
  const open = shell.filter((t) => !top(t));
  const plane: Plane = { normal: [0, 1, 0], constant: -0.25 };

  it("a solid section: on the plane, near its middle", () => {
    const p = cutInside(solid, plane)!;
    expect(p[1]).toBeCloseTo(0.25, 9);
    expect(Math.max(Math.abs(p[0]), Math.abs(p[2]))).toBeLessThan(0.5);
  });

  it("a hollow section: in the wall, where the centroid falls in the cavity", () => {
    const centroid = cutCentroid(shell, plane)!;
    expect(Math.max(Math.abs(centroid[0]), Math.abs(centroid[2]))).toBeLessThan(0.8);
    const p = cutInside(shell, plane)!;
    expect(p[1]).toBeCloseTo(0.25, 9);
    const r = Math.max(Math.abs(p[0]), Math.abs(p[2]));
    expect(r).toBeGreaterThan(0.8);
    expect(r).toBeLessThan(1);
    // The middle of the wall's thickness.
    expect(r).toBeCloseTo(0.9, 1);
  });

  it("a winding check: the outer box is wound outward", () => {
    const [p, q, r] = solid[0]!;
    const e1 = q.map((x, i) => x - p[i]!);
    const e2 = r.map((x, i) => x - p[i]!);
    const nz = e1[0]! * e2[1]! - e1[1]! * e2[0]!;
    // The first face is z = lo, whose outward normal is −z.
    expect(nz).toBeLessThan(0);
  });

  it("an open shell (no top): still in the wall", () => {
    const p = cutInside(open, { normal: [1, 0, 0], constant: 0 })!;
    expect(p[0]).toBeCloseTo(0, 9);
    const r = Math.max(Math.abs(p[1]), Math.abs(p[2]));
    expect(r).toBeGreaterThan(0.8);
    expect(r).toBeLessThan(1);
  });

  it("an oblique plane", () => {
    const n: Vec3 = [Math.SQRT1_2, 0, -Math.SQRT1_2];
    const p = cutInside(shell, { normal: n, constant: -0.1 })!;
    expect(n[0] * p[0] + n[2] * p[2] - 0.1).toBeCloseTo(0, 9);
    expect(Math.max(...p.map(Math.abs))).toBeLessThanOrEqual(1);
    expect(Math.max(...p.map(Math.abs))).toBeGreaterThan(0.8);
  });

  it("cutInsidePoints: several candidates, best first, apart, all in the wall", () => {
    const pts = cutInsidePoints(shell, plane, 6);
    expect(pts.length).toBeGreaterThan(1);
    expect(pts[0]).toEqual(cutInside(shell, plane));
    for (const p of pts) {
      const r = Math.max(Math.abs(p[0]), Math.abs(p[2]));
      expect(r).toBeGreaterThan(0.8);
      expect(r).toBeLessThan(1);
    }
    for (let i = 0; i < pts.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(...pts[i]!.map((x, k) => x - pts[j]![k]!))).toBeGreaterThan(0.05);
    expect(cutInsidePoints([], plane, 3)).toEqual([]);
  });

  it("is null when nothing crosses the plane", () => {
    expect(cutInside(solid, { normal: [0, 1, 0], constant: -2 })).toBeNull();
    expect(cutInside([], plane)).toBeNull();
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

  // M20 DO: a per-structure layer's every colour is a surface with a cap of its own (found by the liver's
  // section e2e: a liver dark enough lost its cap against the background).
  it("every per-structure swatch's cap is ΔE2000 ≥ 8 from its own surface and from the background, under all three visions", () => {
    let n = 0;
    for (const layer of LAZY_LAYERS) {
      const file = layerContent(layer)?.colours;
      if (!file) continue;
      for (const [name, s] of Object.entries((readJson(file) as ColourTable).swatches)) {
        expect(dE(cap(s.hex), parseHex(s.hex)), `${layer} ${name} cap vs surface`).toBeGreaterThanOrEqual(8);
        expect(dE(cap(s.hex), parseHex(SCENE_BACKGROUND)), `${layer} ${name} cap vs background`).toBeGreaterThanOrEqual(8);
        n++;
      }
    }
    if (LAZY_LAYERS.some((l) => layerDescriptor(l).colour.mode === "per-structure")) expect(n).toBeGreaterThan(0);
  });

  it("two layers' caps side by side stay ΔE2000 ≥ 7 (darkening brings the light layers closer; their surfaces, ≥ 8 apart, are beside them)", () => {
    for (const [a, ca] of colours) for (const [b, cb] of colours) if (a < b) expect(dE(cap(ca), cap(cb)), `${a} / ${b}`).toBeGreaterThanOrEqual(7);
  });
});

describe("keptStretch: the part of a ray on the kept side (M18 DF, plan decision 9)", () => {
  // Transverse at y = 0.5, the part above removed: kept where y <= 0.5.
  it("Off: the whole ray", () => expect(keptStretch(null, [0, 2, 0], [0, -1, 0])).toEqual({ start: 0, end: Infinity }));
  it("from the removed side towards the kept side: starts at the plane", () => expect(keptStretch(PLANE, [0, 2, 0], [0, -1, 0])).toEqual({ start: 1.5, end: Infinity }));
  it("from the removed side away from it: nothing", () => {
    expect(keptStretch(PLANE, [0, 2, 0], [0, 1, 0])).toBeNull();
    expect(keptStretch(PLANE, [0, 2, 0], [1, 0, 0])).toBeNull();
  });
  it("from the kept side towards the removed side: ends at the plane", () => expect(keptStretch(PLANE, [0, 0, 0], [0, 1, 0])).toEqual({ start: 0, end: 0.5 }));
  it("from the kept side away from the plane, or along it: the whole ray", () => {
    expect(keptStretch(PLANE, [0, 0, 0], [0, -1, 0])).toEqual({ start: 0, end: Infinity });
    expect(keptStretch(PLANE, [0, 0, 0], [1, 0, 0])).toEqual({ start: 0, end: Infinity });
  });
});

describe("clipRayToSection and keptBySection: picking, hover and the label anchors", () => {
  afterEach(() => void setSectionPlane(null));
  const ray = (o: Vec3, d: Vec3, far = Infinity) => {
    const r = new Raycaster(new Vector3(...o), new Vector3(...d).normalize());
    r.far = far;
    return r;
  };

  it("Off: the ray and every point untouched", () => {
    const r = ray([0, 2, 0], [0, -1, 0], 5);
    expect(clipRayToSection(r)).toBe(true);
    expect(r.ray.origin.toArray()).toEqual([0, 2, 0]);
    expect(r.far).toBe(5);
    expect(keptBySection([0, 9, 0])).toBe(true);
  });

  it("On: a ray from the removed side starts at the plane, its far distance shortened to match", () => {
    setSectionPlane(PLANE);
    const r = ray([0, 2, 0], [0, -1, 0], 5);
    expect(clipRayToSection(r)).toBe(true);
    expect(r.ray.origin.y).toBeCloseTo(0.5, 9);
    expect(r.far).toBeCloseTo(3.5, 9);
    // A mesh just below the plane is hit, one above it is not reached.
    expect(keptBySection([0, 0.4, 0])).toBe(true);
    expect(keptBySection([0, 0.6, 0])).toBe(false);
  });

  it("On: a ray that never reaches the kept side hits nothing; one that ends before the plane is untouched", () => {
    setSectionPlane(PLANE);
    expect(clipRayToSection(ray([0, 2, 0], [0, 1, 0]))).toBe(false);
    expect(clipRayToSection(ray([0, 2, 0], [0, -1, 0], 1))).toBe(false);
    const r = ray([0, 0, 0], [0, 1, 0], 2);
    expect(clipRayToSection(r)).toBe(true);
    expect(r.far).toBeCloseTo(0.5, 9);
  });
});

describe("the legend's Section swatch", () => {
  it("is the cap colour", () => {
    const hex = capColour("#d8cdb8");
    const want = parseHex("#d8cdb8").map((c) => linearToSrgb(srgbToLinear(c) * CAP_SHADE));
    parseHex(hex).forEach((c, i) => expect(c).toBeCloseTo(want[i]!, 2));
  });
});

describe("the colour key's Section row (M18 DF, plan decision 10)", async () => {
  const { keyItems } = await import("../src/ui/Legend");
  const { useViewer } = await import("../src/state/store");
  it("is last, names the plane and only shows while a section is on", () => {
    const st = useViewer.getState();
    expect(keyItems({ ...st, section: null }, 0, false).some((k) => k.key === "section")).toBe(false);
    const items = keyItems({ ...st, section: { mode: "s", at: 0.4, flip: false } }, 0, false);
    expect(items.at(-1)).toMatchObject({ key: "section", name: "Section: sagittal", pattern: "none" });
  });
});
