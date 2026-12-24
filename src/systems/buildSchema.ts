// A layer's build configuration, `build.json` (SPEC-platform.md §9.1; M15 plan
// decision 2): what its model files are built from and their budgets. One file
// per layer, beside its descriptor (`src/systems/<system>/<layer>/build.json`),
// named by the content half's `build`. The authoring half only: zod, so never
// in the main chunk. Read by `scripts/lib/build-config.ts` (check-models,
// perf-load) and, from M15 CE, by the Blender build (plain `json`, no
// re-validation: it fails on a missing key).

import { z } from "zod";

const repoPath = z.string().regex(/^[\w.-]+(\/[\w.() -]+)*$/, "a path relative to the repository root");
const positive = z.number().positive();
const count = z.number().int().positive();

/** One LOD of one model file: the triangle target (±15 % in check-models), the size cap, and the decimation exponent (Blender builds). */
const lodSchema = z.strictObject({
  targetTris: count,
  maxMiB: positive,
  /** Per-object budget t = k · w · n^alpha: below 1, big meshes give up proportionally more. */
  alpha: z.number().gt(0).lte(1).optional(),
});

/** A decimation weight rule over the ids file's fields; the first rule that matches wins, else 1. */
const weightSchema = z.union([
  z.strictObject({ kind: z.string(), weight: positive }),
  z.strictObject({ groupHas: z.string(), weight: positive }),
  z.strictObject({ idPrefix: z.string(), weight: positive }),
  /** M21 DY: the ID table row's `partType` (the heart's leaflets). */
  z.strictObject({ partType: z.string(), weight: positive }),
]);

const fileSchema = z.strictObject({
  /** `public/models/<stem>-<lod>.glb` (`<stem>-<coarse>-<lod>.glb` when chunked by region). */
  stem: z.string().regex(/^[a-z][a-z0-9-]*$/),
  /** The descriptor overlay this file is (`OverlaySpec.id`), or null for the layer's own structures. */
  overlay: z.string().nullable(),
  /** Which key of the mapping file lists this file's structures (`map`, or the overlay's `attachments`). Blender builds only. */
  mapKey: z.string().optional(),
  lods: z.strictObject({ high: lodSchema, low: lodSchema }),
  /** Per-object triangle floor (or the source count, if lower). Blender builds only. */
  minTris: count.optional(),
  /** First match wins; an empty list = every object weighs 1. Blender builds only. */
  weights: z.array(weightSchema).optional(),
  /** Smallest AO spread (p95 − p5) that counts as a real bake. Blender builds only. */
  aoMinSpread: z.number().nonnegative().optional(),
});

const blendSource = z.strictObject({
  /** The pinned source `scripts/setup-blender.sh` fetches; the only one today. */
  blend: z.literal("z-anatomy"),
  /** Source collections the layer's audit read (documentation; the build reads the mapping). */
  collections: z.array(z.string()).min(1),
  mapping: repoPath,
  ids: repoPath,
  audit: repoPath,
  /**
   * Curves this project drew because the source lacks the structure (M24, QUESTIONS 204): `{ curves: { <id>: … } }`,
   * made in the open source before the curve stage as `drawn:<id>`, the name the mapping gives them.
   */
  drawn: repoPath.optional(),
  /** Rows of `ids` that belong to this layer (soft layers share one ids file); null = every row. */
  filter: z.strictObject({ layer: z.string() }).nullable(),
});

const generatorSource = z.strictObject({
  /** A script that writes the layer's files itself (the fixture's widgets: no Blender). */
  generator: repoPath,
});

const compressSchema = z.strictObject({
  /** gltfpack position quantisation bits (`-vp`). */
  vp: z.number().int().min(8).max(16),
});

/** One setting of the curve stage. */
const curveSetting = {
  /** Sides of a round bevel (calibrated to `bevel_resolution`). An object (profile) bevel keeps its profile; only its length adapts. */
  sides: z.number().int().min(3),
  /** Degrees of turn per length segment: each spline's resolution is its sharpest Bezier segment's turn / maxAngle, at most the source's. */
  maxAngle: z.number().gt(0).lte(180),
};

/** One LOD's setting in the per-LOD form: fewer sides move a tube's bounds further from the source's, so it may carry its own `boundsTol`. */
const curveLodSetting = z.strictObject({ ...curveSetting, boundsTol: z.number().nonnegative().optional() });

/**
 * The curve stage (SPEC-organs.md §4.4; M16 plan decision 8): bevelled curve
 * objects of the mapping are rebuilt with the M15 spike's rules before they are
 * converted to meshes and go through clean-up, origins, bounds and AO. Absent:
 * the layer has no curves (a curve object in its mapping then fails the build).
 * Blender builds only (`buildConfigErrors`).
 *
 * Two forms (SPEC-circulatory.md §4.4, M21 DW; exactly one, `buildConfigErrors`):
 * - `sides` and `maxAngle`: one rebuild, and both LODs decimated from it like any mesh (M16);
 * - `high` and `low`, a setting each: each LOD rebuilt from the source at its own
 *   setting, and a curve-built structure never decimated (the LOD's target is shared
 *   by the file's other structures). The low LOD's AO is carried over from the high one.
 */
const curvesSchema = z.strictObject({
  sides: curveSetting.sides.optional(),
  maxAngle: curveSetting.maxAngle.optional(),
  high: curveLodSetting.optional(),
  low: curveLodSetting.optional(),
  /** Triangles per object: over it, a coarser angle (15° … 180°), then fewer sides, until it fits. */
  cap: count,
  /** Close each spline's ends (`use_fill_caps`). */
  fillCaps: z.boolean(),
  /** Added to `cleanup.bboxTol` for a curve's bounds against the source curve's (m): the bevel change (M16 CL measured at most 0.34 mm). A per-LOD setting's own `boundsTol` wins for that LOD. */
  boundsTol: z.number().nonnegative(),
  /**
   * Sample each curve-built structure's path every this many metres, plus its ends
   * (SPEC-circulatory.md §5.2, M21 DW): written beside the manifest as
   * `centrelines-<layer>.json` (`centrelineFile`), for centreline membership. Absent: none.
   */
  centrelineStep: z.number().positive().optional(),
});

/** A structure's ID without its side: both sides are meant. */
const sideFreeId = z.string().regex(/^[a-z][a-z0-9_]*(?<!_left|_right)$/, "an ID without its side");

/**
 * The repair stage (M26 FG, scripts/blender/repair_lib.py), between extraction and clean-up, for source meshes that need
 * more than one hole size: the mapping's `joins` table says which IDs are joined and how (`midline`: two mirrored halves,
 * each closed by a wall at the midline), then every open edge is closed but the real openings, and the winding is judged on
 * the closed surface. Absent: no repairs. Blender builds only, with one curve setting at most (`buildConfigErrors`).
 */
const repairsSchema = z.strictObject({
  /** How far from the midline each half is cut (m), which takes its wall off; also how far a join may move its bounds. */
  joinCut: positive,
  /** Single sheets hanging inside a surface, all within this distance of the midline (m), come off. */
  innerSheets: positive,
  /** Single triangles joined to nothing and smaller than this (m²) come off. */
  specks: positive,
  /** A tube with sleeves that start inside it: each sleeve is cut back to the tube's wall. */
  trimSleeves: z.array(sideFreeId),
  /** Cut ends closed with a lid this far below the rim (m), where the contents end level with their container. */
  recess: z.record(sideFreeId, positive),
  /** Structures whose open edges are real openings: they stay open. */
  keepOpen: z.array(sideFreeId),
});

const common = {
  /** Every model file the layer builds, its own first, then its overlays'. */
  files: z.array(fileSchema).min(1),
  /** Must equal the descriptor's `models.chunking` (tests/buildConfig.test.ts). */
  chunking: z.enum(["single", "region"]),
  compress: compressSchema,
  /** Blender builds only; see `curvesSchema`. */
  curves: curvesSchema.optional(),
};

export const blendBuildSchema = z.strictObject({
  source: blendSource,
  ...common,
  repairs: repairsSchema.optional(),
  cleanup: z.strictObject({
    /** Merge vertices by distance (m). */
    mergeDist: positive,
    /** Holes with more boundary edges than this stay open; 0 fills none (M21 DY: the heart keeps the source's open shells until the user decides, SPEC-circulatory §4.3). */
    holeMaxEdges: z.number().int().nonnegative(),
    /** World bounding box against the audit's (m). */
    bboxTol: positive,
    /** "volume": reverse a structure whose signed volume is negative; "volume+ao": then also reverse one that bakes darker than `ao.flipBelow` if that makes it lighter. */
    orient: z.enum(["volume", "volume+ao"]),
  }),
  ao: z.strictObject({
    /** Cycles CPU bake, falling back to the scripted ray-cast. */
    method: z.enum(["cycles", "raycast"]),
    /** "object": each structure only occludes itself; "layer": one bake with the whole layer visible. */
    scope: z.enum(["object", "layer"]),
    samples: count,
    /** Occlusion search distance (m). */
    distance: positive,
    /** Mean AO below which `orient: "volume+ao"` tries the reverse winding; null without it. */
    flipBelow: z.number().gt(0).lt(1).nullable(),
  }),
  /** The material the AO bake assigns (the files are exported without materials). */
  material: z.string(),
});

export const generatorBuildSchema = z.strictObject({ source: generatorSource, ...common });

export const buildConfigSchema = z.union([blendBuildSchema, generatorBuildSchema]);

export type BuildConfig = z.infer<typeof buildConfigSchema>;
export type BuildFile = BuildConfig["files"][number];
export type BuildLod = BuildFile["lods"]["high"];

/** Rules a schema can't state: unique stems, a Blender file's own fields, `volume+ao` ⇔ `flipBelow`, no `curves` on a generator. Error lines, empty when fine. */
export function buildConfigErrors(c: BuildConfig, where: string): string[] {
  const errors: string[] = [];
  const stems = c.files.map((f) => f.stem);
  if (new Set(stems).size !== stems.length) errors.push(`${where}: a file stem is listed twice (${stems.join(", ")})`);
  if (c.files[0]!.overlay !== null) errors.push(`${where}: the first file must be the layer's own (overlay null)`);
  if ("blend" in c.source) {
    const b = c as z.infer<typeof blendBuildSchema>;
    for (const f of c.files) {
      for (const key of ["mapKey", "minTris", "weights", "aoMinSpread"] as const) if (f[key] === undefined) errors.push(`${where}: ${f.stem} needs ${key} (a Blender build)`);
      for (const lod of ["high", "low"] as const) if (f.lods[lod].alpha === undefined) errors.push(`${where}: ${f.stem} ${lod} needs alpha (a Blender build)`);
    }
    if (b.repairs && b.curves?.high) errors.push(`${where}: repairs can't be combined with curves set per LOD`);
    if ((b.cleanup.orient === "volume+ao") !== (b.ao.flipBelow !== null)) errors.push(`${where}: ao.flipBelow is set exactly when cleanup.orient is "volume+ao"`);
  }
  if ("generator" in c.source && c.curves !== undefined) errors.push(`${where}: curves is for a Blender build (a generator writes its own geometry)`);
  const cv = c.curves;
  if (cv) {
    const single = cv.sides !== undefined || cv.maxAngle !== undefined;
    const perLod = cv.high !== undefined || cv.low !== undefined;
    if (single === perLod || (single && (cv.sides === undefined || cv.maxAngle === undefined)) || (perLod && (!cv.high || !cv.low)))
      errors.push(`${where}: curves needs either sides and maxAngle (one setting) or high and low (one per LOD), not both`);
    else if (cv.high && cv.low && (cv.low.sides > cv.high.sides || cv.low.maxAngle < cv.high.maxAngle))
      errors.push(`${where}: curves.low is finer than curves.high (more sides or a smaller maxAngle)`);
  }
  for (const f of c.files) if (f.lods.high.targetTris < f.lods.low.targetTris) errors.push(`${where}: ${f.stem}'s high target is below its low one`);
  return errors;
}
