# Milestone 15 Plan: Pipeline and curve spike (Platform spec, M15)

Source of truth: `SPEC-platform.md` §2 (hard rules), §9 (asset pipeline: §9.1 config per layer, §9.2 curve spike), §10 (registry isolation, fixture), §11 (M15) and §13 (working rules). The earlier specs and `CLAUDE.md`'s ground rules still apply. Workflow: `docs/WORKFLOW_NEW.md`. **This phase adds no anatomy and ships no new geometry:** `git diff 85c43d3 -- public/ content/ assets/build/manifest*.json assets/mapping/ content/ids.json content/soft-ids.json` stays empty in every session. QUESTIONS start at **140**.

## Goal

The last platform milestone makes the **asset pipeline** as registry-driven as the app. Each layer gets one `build.json` beside its descriptor (source, budgets, `MIN_TRIS`, AO, chunking, overlay files); one generic Blender build reads it, and `build-models.sh` loops over the registry. Rebuilding the four layers from config must give the same files as today's (names, bounds within 0.01 mm, triangle counts), and `check-models` must report no change. The system-specific mapping scripts move into the system's own folder, so the registry allowlist ends the phase with **no file entries**. A **curve spike** measures, without shipping anything, what re-tessellating the vessels and nerves (collections 5 and 7, about 4.8 M curve triangles) would cost, so the next spec can set real budgets. Finally `STATUS.md` is rewritten for the platform, and a short `docs/ADDING-A-SYSTEM.md` gives the next spec its step-by-step.

The app looks and behaves **exactly as at M14**. All six goldens (`tiers`, `panels`, `urls`, `search`, `tree`, `regions`) stay unchanged; no golden is rewritten in M15.

Out of scope: new anatomy or content; shipping any curve geometry or a new layer; changing the committed model files (a rebuild goes to `.cache/`, decision 1); a second asset source; device benches (nothing drawn changes, decision 9).

## What exists already (M1 to M14)

- **Two Blender builds.** `scripts/blender/build_skeleton.py` (bones and teeth: `LOD_TARGETS` 500k/150k, `LOD_ALPHA` 0.85/0.6, `LOD_WEIGHTS` as lambdas over kind, group and ID prefix; reads `source-to-id.json`, `z-anatomy.json`, `ids.json`) and `scripts/blender/build_soft_tissue.py` (`LAYERS`, `LOD_TARGETS`, `MIN_TRIS`, `AO_MIN_SPREAD` per layer, `AO_FLIP_BELOW` 0.3, the attachments overlay from `soft-to-id.json`'s `attachments`). Shared steps in `scripts/blender/pipeline_lib.py` (`MERGE_DIST`, `BBOX_TOL`, `HOLE_MAX_EDGES`, `MIN_TRIS`, `AO_SAMPLES` 32, `AO_DISTANCE` 0.02, the material name `"bone"`). AO is a Cycles CPU bake per structure (`assets/build/REPORT.md`).
- **Shell.** `build-models.sh` (bones) and `build-soft-tissue.sh` (its own layer list), both → `compress-models.sh` (gltfpack `-cc -kn -kv -vp 14`, region split first for a `chunking: "region"` layer, M13 BO) → `check-models`.
- **Budgets live twice.** The Python `LOD_TARGETS` and each descriptor's `models.budgets` (`targetTris`, `maxMiB`), which only `check-models` reads (`scripts/lib/model-checks.ts`, `scripts/check-models.ts`). `models.file` and `models.chunking` are read at run time by the loader.
- **Mapping.** `scripts/mapping/generate_ids.py` (bones/teeth → `ids.json`, `source-to-id.json`), `classify_soft_tissue.py` (M6 audit classes, its own `BUDGET_HIGH` table, `REPORT-soft-tissue.md`), `generate_soft_ids.py` (→ `soft-ids.json`, `soft-to-id.json`). They are judgement tables for one system: regexes and lists that send each source object to a layer and kind.
- **Allowlist.** Six M15 entries, all Python: the three build files and the three mapping files (`tests/registry-allowlist.json`).
- **Fixture.** `tests/fixtures/systems/demo/widgets/generate.ts` writes the widgets' `.glb` in TypeScript (no Blender), region-chunked, checked by `SKV_REGISTRY=fixture npm run check-models`.
- **Curves.** Collections `5: Cardiovascular system` (654 curves, 3.65 M tris) and `7: Nervous system & sense organs` (249 curves, 1.15 M tris) in the same pinned `Startup.blend`; audit rows in `assets/audit/body-systems.json`, summary in `STATUS-M10.md` §9. The central retinal arteries are 207k triangles each.
- **Docs.** `STATUS.md` describes M1–M10 with M11–M14 additions bolted on; `STATUS-M10.md` is the frozen starting point for the phase. There is no `docs/ADDING-A-SYSTEM.md`.
- **Main chunk at M14:** 494,550 B (budget 500.1 kB). M15 should only shrink it (decision 2 removes `budgets` from the runtime descriptors).

## Progress

Session kinds: **design** = strong model; **routine** = Sonnet is fine. No subagents (spec §2.5). Session IDs continue from M14 (CC onwards). Each Blender session runs `bash scripts/setup-blender.sh` first.

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (planning) | design | M14 → M15 handover and this plan (step 0) | none | `SPEC-platform.md` | `current` 15, plan written | **Done** (2026-11-28). See step 0 |
| CC | design | The parity tool and the baseline: rebuild all five files with today's unchanged scripts into `.cache/`, and compare them with the committed ones (step 1) | none | decision 1 | `npm run models:parity` with unit tests; baseline result in CC's notes; **gate only if today's build doesn't reproduce the committed files** | **Done** (2026-11-28). Reproduces; no gate. See CC notes |
| CD | design | `build.json` per layer (schema, four files plus the fixture's), `check-models` reading budgets from it, `budgets` off the runtime descriptors (step 2) | none | decision 2, CC | `check-models` output identical to CC's; descriptor/`build.json` agreement test; main chunk measured | **Done** (2026-11-29). See CD notes |
| CE | design | One generic Blender build reading `build.json`, and `build-models.sh` looping over the registry (step 3) | none | decision 3, CD | parity with CC's baseline for all five files; the three build entries gone from the allowlist | **Done** (2026-11-29). See CE notes |
| CF | routine | The mapping scripts move into the musculoskeletal system's folder, outputs byte-identical (step 4) | none | decision 4 | `npm run ids`, `audit-soft`, `soft-ids` give byte-identical files; the allowlist has no file entries | **Done** (2026-11-29). See CF notes |
| CG | design | `rebuild_curves.py` and the measurements: triangles for collections 5 and 7 at three settings, the left upper limb's files packed (step 5) | none | decision 5 | numbers table in CG's notes; region files in `.cache/curve-spike/`; nothing in `public/` | Done |
| CH | routine | The curve spike's screenshot pairs and `assets/audit/REPORT-curve-spike.md` (step 6) | none | decision 5, CG | report with triangles, sizes, screenshot pairs and projected totals; **checkpoint: the user looks at the pairs** | Done (user: 8 sides) |
| CI | design | `STATUS.md` rewritten for the platform: the new-system checklist, the descriptor reference, the generated edge-type table (step 7) | none | decision 6 | `STATUS.md` rewritten; `npm run docs:tables -- --check` in `npm run check` | **Done** (2026-11-29). See CI notes |
| CJ | routine | `docs/ADDING-A-SYSTEM.md`, each step pointing at the fixture file that does it (step 8) | none | decision 7, CI | the doc written; its path test passes; **checkpoint: the user reads it** | **Done** (2026-12-01), waiting for the user's read. See CJ notes |
| CK | routine | Wrap-up: goldens, parity, full e2e in the background, docs, `/m15/` (step 9) | none | everything above | exit criteria ticked; `/m15/` live | **Done** (2026-12-01; merged in #34, deploy fix #35, `/m15/` confirmed live by the user, frozen at `c978fb8`). See CK notes |

Triggers: "begin session CC" to "begin session CK". Every session follows `docs/WORKFLOW_NEW.md` §7: read `docs/HANDOFF.md` and this file, do the one serial task, end with `npm run check` (and any e2e spec it touched), commit, push to the session branch, tick the row, write `docs/HANDOFF.md`, and stop.

**Order:**
- CC → CD → CE: each one's acceptance is a comparison with CC's baseline.
- CF needs nothing from CC–CE and can run any time (not in parallel with CE: both edit the allowlist).
- CG → CH. CG needs only the setup script, so it can run before CC if the user prefers.
- CI after CE and CF (it documents the finished pipeline), then CJ, then CK.

**User checkpoints**
- **Decisions 1 to 9 below.** Sessions build them as written unless the user says otherwise. Decisions 1 (what parity means), 4 (where the mapping scripts go) and 5 (the spike's settings) are the ones most worth a look.
- **CC, only if needed:** if today's unchanged scripts don't reproduce the committed files within decision 1's rule, CC stops and reports what differs (most likely AO noise or a tool version); the user chooses whether the acceptance compares against the committed files or against CC's rebuild.
- **CH: the screenshot pairs.** Not a gate on M15 (nothing ships), but the user's verdict on which setting looks acceptable goes into the report for the next spec.
- **CJ: `ADDING-A-SYSTEM.md`.** The user reads it; it's what the next spec will point at.
- **Any golden difference** stops the session that caused it.

## Exit criteria (from `SPEC-platform.md` §11, M15)

- [x] `build.json` per layer; the build loops over the registry; rebuild parity with M10's files (CC, CD, CE; again in CK).
- [x] `rebuild_curves.py` and the curve spike report (CG, CH). The user chose 8 sides (recorded in the report).
- [x] `STATUS.md` rewritten for the platform: what a new system needs (a checklist), the descriptor reference, and the edge type table (CI).
- [x] A short `docs/ADDING-A-SYSTEM.md`: the step-by-step for the next spec to point at (CJ; read by the user).
- [x] All six goldens unchanged; old URLs open the same view; `git diff 85c43d3` empty for the paths in the header (except `content/QUESTIONS.md`: question 140 and two script paths, no anatomy; CK notes).
- [x] No regression: every unit and e2e test passes unchanged, except where a step lists why (spec §2.1). Performance parity (bench, perf-load, main chunk ≤ 500.1 kB).
- [x] The registry allowlist has **no file entries** (only `otherVocabulary`), so `src/` and `scripts/` outside `src/systems/**` name no layer or kind.
- [x] **Hosted copy is live and linked below** (an extra requirement for every milestone). `/m15/`: https://ajmarr04-ux.github.io/SkeletonViewer/m15/

---

## Step 0: M14 close-out and handover (done in the planning session)

- `/m14/`: confirmed live by the user and frozen at `85c43d3` in the M14 wrap-up (`docs/PLAN-milestone-14.md` exit criteria). This session sets `deploy/pages.json` `current` from `null` to **15**, adds an M15 row to `README.md` marked "In progress", and updates `CLAUDE.md`'s status paragraph.
- **Still open, carried over:** QUESTIONS 1–139 (content review, any time); the per-browser `?bench` table (M5 step 12). From the M14 handoff: the surface-locked pattern shader is 15–25 % slower in the container with no pattern drawn, and no device frame rates were taken on it. M15 draws nothing new, so it doesn't bench on devices (decision 9); the item stays open for the next spec's first device run (include M14 BZ's link 3, with the iPhone's Low Power Mode off).

## Decisions made in this plan (say if any should change)

1. **Parity is measured against a baseline taken first, and the committed files never change** (spec §9.1 acceptance, §13 "goldens before refactors").
   - CC writes `scripts/models/parity.ts` (`npm run models:parity -- <dir A> <dir B>`), pure comparison logic in `scripts/lib/parity.ts` with Vitest coverage. For each file stem and LOD it compares: **node names** (same set, same order), **triangle count per node** (exact), **world bounds per node** (≤ 0.01 mm, spec §9.1), and the **manifests** (`manifest*.json`: same IDs, triangle counts exact, bounds and centroids ≤ 0.01 mm). It reports, without gating: file sizes, and the AO (`COLOR_0`) difference per node (mean and max).
   - It also diffs `check-models`' output for the two directories (spec: "a diff in `check-models` shows no change"); `check-models` gets a `--models <dir> --manifests <dir>` option for that, default unchanged.
   - **Baseline:** CC rebuilds all five files (bones, muscles, ligaments, cartilage, attachments) with **today's unchanged scripts** into `.cache/parity/m14/`, then compares them with `public/models/` and `assets/build/`. The decimation is deterministic, so names, triangles and bounds should match exactly; the Cycles AO might not. If the gated items match, CD and CE are compared with the committed files. If they don't, CC stops (gate) and reports why.
   - **The committed models and manifests are not replaced in M15**, even by an identical rebuild. Rebuilds go to `.cache/`. (Only if a rebuild came out byte-identical would committing it be a no-op anyway.)

2. **`build.json` per layer** (spec §9.1), at `src/systems/<system>/<layer>/build.json`. One file per layer, listing every model file the layer builds, so the muscles' file also holds the attachments overlay. Shape (CD fixes the details; names here are the plan's):

   ```jsonc
   {
     "source": {
       "blend": "z-anatomy",                       // which pinned source (setup-blender.sh); the only one today
       "collections": ["1: Skeletal system"],      // what the audit read; the build reads the mapping below
       "mapping": "assets/mapping/source-to-id.json", "mapKey": "map",
       "ids": "content/ids.json", "audit": "assets/audit/z-anatomy.json",
       "filter": { "layer": "bones" }              // soft layers share one ids file
     },
     "files": [{
       "stem": "skeleton", "overlay": null,        // the muscles' build.json adds { "stem": "attachments", "overlay": "attachments", "mapKey": "attachments", … }
       "lods": { "high": { "targetTris": 500000, "maxMiB": 15, "alpha": 0.85 },
                 "low":  { "targetTris": 150000, "maxMiB": 6,  "alpha": 0.6 } },
       "minTris": 300,
       "weights": [{ "kind": "tooth", "weight": 2.5 }, { "groupHas": "ossicles", "weight": 2.5 },
                   { "idPrefix": "scapula", "weight": 0.6 }]   // first match wins, as LOD_WEIGHTS today
     }],
     "cleanup": { "mergeDist": 1e-6, "holeMaxEdges": 100, "orient": "volume" },   // soft layers: "volume+ao" (AO_FLIP_BELOW)
     "ao": { "method": "cycles", "scope": "object", "samples": 32, "distance": 0.02, "minSpread": 0.05, "flipBelow": null },
     "material": "bone",
     "chunking": "single",
     "compress": { "vp": 14 }
   }
   ```

   - The weight rules become data with three generic matchers over the ids file's fields (`kind`, `groupHas`, `idPrefix`). The values are registry IDs, which is fine inside `src/systems/**`.
   - **Validation:** a zod schema in the authoring half (`src/systems/buildSchema.ts`, never in the main chunk), checked by `check-models` and a Vitest test over every registered layer (and the fixture's under its registry). Python reads the same JSON with plain `json` and fails on a missing key; it doesn't re-validate the schema.
   - **Budgets move.** `models.budgets` leaves `ModelSpec` and `OverlaySpec` (only `check-models` read it); `check-models` reads `build.json` through the content half (`LayerContent.build`, its path). `models.file` and `models.chunking` stay on the runtime descriptor, because the loader needs them from the first frame; a Vitest test fails if they disagree with `build.json`'s `stem` and `chunking`. `classify_soft_tissue.py`'s own `BUDGET_HIGH` is an M6 audit table, left for CF to read from `build.json` too.
   - **The fixture** gets a `build.json` too (`"source": { "generator": "tests/fixtures/systems/demo/widgets/generate.ts" }`, its budgets, `"chunking": "region"`), so the loop and `check-models` treat it like any layer.

3. **One generic Blender build** (spec §9.1: "`build-models.sh` loops over the registry").
   - `scripts/blender/build_layer.py <Startup.blend> <out_dir> --config <build.json> [--config …] [--ao cycles|raycast]` replaces `build_skeleton.py` and `build_soft_tissue.py`, which are deleted. Every constant they and `pipeline_lib.py` hold becomes a `build.json` field (decision 2), so neither names a layer, kind or material. The differences between today's two builds become config switches (`orient`, `ao.scope`, `ao.flipBelow`), not code paths keyed by layer.
   - `scripts/models/build-plan.ts` prints the registry's layers and their `build.json` paths (registry order, `SKV_REGISTRY` respected, `--layer` filter). `build-models.sh` runs it, builds every Blender layer in one Python run (the source opens once, about 5 s), packs each file with `compress-models.sh` (the `vp` from config), and runs `check-models`. A layer whose source is a `generator` runs that instead. `npm run build-models [-- --layer <id>]` replaces both `build-models` and `build-soft`; `build-soft` and `build-soft-tissue.sh` go.
   - The build writes to `.cache/build/` and, for parity runs, a `--manifest-dir` under `.cache/`; it writes `assets/build/manifest*.json` only when asked to (`--write-manifests`), so a parity run can't overwrite them.
   - **Acceptance:** `npm run models:parity` against CC's baseline passes for all five files, and `check-models`' output is unchanged.

4. **The mapping scripts move into the system** (allowlist "M15's per-system mapping").
   - `generate_ids.py`, `classify_soft_tissue.py` and `generate_soft_ids.py` are one system's judgement: which Z-Anatomy object is which bone, muscle or ligament. A new system will write its own mapping, beside its own descriptors. So they move, unchanged apart from paths, to `src/systems/musculoskeletal/mapping/`, and the npm scripts (`ids`, `audit-soft`, `soft-ids`) point there. `BUDGET_HIGH` reads the layers' `build.json`.
   - **Acceptance:** each script's outputs (`content/ids.json`, `assets/mapping/*.json`, `content/soft-ids.json`, `assets/audit/REPORT-soft-tissue.md`) come out byte-identical, and the allowlist has no file entries.
   - The Blender audit scripts (`audit_source.py`, `audit_soft_tissue.py`) name no layer, so they stay in `scripts/blender/`.
   - Rejected: turning the regex tables into JSON. It would rewrite reviewed M6 judgement for no gain, and the next system's mapping won't look like this one's.

5. **The curve spike** (spec §9.2). Measure only; nothing in `public/`, no descriptor, no layer.
   - `scripts/blender/rebuild_curves.py <Startup.blend> <out_dir> --collection <name> … --sides 6 8 12 [--region upper_limb_left] [--cap <tris>]`. It names collections (source facts), not registry IDs.
   - **Sides:** the round bevel's profile set to N sides around the tube. Blender gives a round bevel `2 × (bevel_resolution + 2)` sides, so 6, 8 and 12 are resolutions 1, 2 and 4; the report records what Blender actually produced.
   - **Adaptive length:** Blender's length resolution (`resolution_u`) is per spline, so "adaptive" is per spline: each spline's resolution comes from its sharpest turn per control-point segment (aim: no more than about 10° per tessellated segment, at least 1), so straight runs get one segment. The per-spline limit goes in the report.
   - **Cap:** no object above `--cap` triangles (default 10,000): an object over it gets a lower length resolution, then fewer sides. The report lists the objects that hit the cap (the central retinal arteries should).
   - **End caps:** tubes are closed (`use_fill_caps`), since open ends are most of the 701 + 509 non-manifold objects (STATUS-M10 §9); the report gives what closing costs.
   - **The region:** the left upper limb is M13's coarse region `upper_limb_left`, its volumes from `assets/build/region-volumes.json`. An object is in it if ≥ 15 % of its evaluated vertices are inside, the same rule as membership. Arteries, veins and nerves are reported separately (from the source names; CG writes the rule into the report).
   - **Measured, not extrapolated, where it's cheap:** triangles are counted for **every** curve in collections 5 and 7 at each setting (counting needs no export), so the whole-body triangle totals are measured. Only the bytes are projected: the region's files are exported and packed with the same gltfpack flags (`.cache/curve-spike/`), and whole-body bytes are projected from the region's bytes per triangle. The non-curve meshes of 5 and 7 are counted at their source size and shown on their own line.
   - **Screenshots:** source and each setting from the same camera, rendered by the same three.js lighting in Chromium through Playwright (`scripts/curve-spike/shots.ts`), not in Blender, so the quantisation shows too. Two views: the whole limb, and a close-up of the cubital fossa. PNGs at deviceScaleFactor 2 in `assets/audit/curve-spike/` (the user will look at them).
   - Report: `assets/audit/REPORT-curve-spike.md` (spec §9.2 point 4).

6. **`STATUS.md` is rewritten for the platform** (spec §11).
   - One document for the build as it stands at M15, not M1–M10 with additions: what the app is; system, layer, kind; **"What a new system needs"** (the checklist); the **descriptor reference** (every field of the system, layer and kind descriptors and their content halves, and `build.json`, each with the code that reads it); the **edge type table**; then the still-true parts of today's STATUS (loading and rendering, content formats, selection and tiers, colour, regions, measured performance, differences from the specs, known bugs), shortened.
   - The edge type table is **generated** from the registry (`EDGE_TYPES`: name, symmetric, from and to kinds, where the edges come from, derived or authored) by `scripts/docs/tables.ts` between marker comments in `STATUS.md`; `npm run docs:tables -- --check` joins `npm run check`, so the table can't drift.
   - `STATUS-M10.md` stays as it is (the frozen starting point of the phase). `CLAUDE.md`'s key-files table is updated for the files M15 moves, not rewritten.

7. **`docs/ADDING-A-SYSTEM.md`** (spec §11): short, a numbered list of what to write for a new system (audit, mapping, IDs, descriptors and content halves, `build.json`, edge types and tier rules, colours through the colour-vision test, regions membership, goldens, the isolation test). Each step names the **fixture** file that does the same for `demo`, because the fixture is the proof that the steps are enough. A Vitest test (`tests/docsPaths.test.ts`) fails if a repo path in backticks in the doc doesn't exist.

8. **Registry isolation ends clean.** After CE and CF the allowlist's `files` is empty; `otherVocabulary` (the colour mode "bone", the material name, the migration record's `bones`, the `section-muscles` test ID) stays, since those aren't layer or kind names. Two of them may go: the material name if CE moves it into `build.json` and the viewer reads it from the descriptor; CE decides by the main-chunk cost.

9. **No device runs in M15.** Nothing drawn changes, so performance parity is the container table (`npm run bench-container`, `perf-load`, main chunk) at the wrap-up, compared with M14 CB's.

## Step 1 (CC): parity tool and baseline
Run setup; write `scripts/lib/parity.ts` and `scripts/models/parity.ts`, the `check-models --models/--manifests` option and their tests; rebuild with `npm run build-models` and `npm run build-soft` redirected to `.cache/parity/m14/` (temporary environment variables or arguments on today's scripts; no change to what they write by default); compare; record the result and the timings in CC's notes.

## Step 2 (CD): `build.json`
The schema, five configs (bones, cartilage, ligaments, muscles with the attachments overlay; the fixture's widgets), `LayerContent.build`, `check-models` from `build.json`, `budgets` removed from `ModelSpec`/`OverlaySpec`, the agreement test. No Python change. `check-models` output before and after: identical.

## Step 3 (CE): one build
`build_layer.py`, `pipeline_lib.py` without constants, `build-plan.ts`, the new `build-models.sh`; delete the two old builds and `build-soft-tissue.sh`; full rebuild into `.cache/`; parity with CC; allowlist −3; `CLAUDE.md` rows updated.

## Step 4 (CF): mapping into the system
Move the three scripts, fix their paths and the npm scripts, `BUDGET_HIGH` from `build.json`; re-run all three; `git diff` empty for their outputs; allowlist −3.

## Step 5 (CG): curve measurements
The script, a dry run on a few curves, then all of 5 and 7 counted at 6, 8 and 12 sides, the region's files exported and packed. Numbers table in CG's notes.

## Step 6 (CH): screenshots and report
`shots.ts`, the pairs, `REPORT-curve-spike.md`. The user's look at the pairs is recorded in the report.

## Step 7 (CI): `STATUS.md`
The rewrite, `scripts/docs/tables.ts` and its check.

## Step 8 (CJ): `ADDING-A-SYSTEM.md`
The doc and `tests/docsPaths.test.ts`.

## Step 9 (CK): wrap-up
`npm run check`; all six goldens unchanged; `git diff 85c43d3` empty for the header's paths; parity against CC's baseline once more; the full Playwright run in the background with a log grep (both projects); the container parity table (bench, perf-load, main chunk) against M14 CB; `CLAUDE.md`, `README.md`, `STATUS.md`; merge to `main`; `/m15/` checked by the user. The `m15` freeze is the next milestone's handover (`CLAUDE.md` "Milestone handover"); since M15 ends the platform phase, `current` goes to `null` until a new spec exists.

## Session notes

### CC (2026-11-28, design): parity tool and baseline
- **Tool.** `scripts/lib/parity.ts` (pure: `compareFiles`, `compareManifests`, `maskCheckOutput`, `diffLines`, `PARITY_TOL_M` = 1e-5 m), `scripts/models/parity.ts` (`npm run models:parity -- [A=committed] <B>`; a build directory holds `models/` and `manifests/`; the files come from the registry, `EAGER_LAYER` + `LAYER_FILES`, and a chunked layer's `<stem>-<chunk>-<lod>.glb` are read as one union). Gated: node names and order, triangles per node, world bounds per node, manifests (IDs, LODs, triangles, `bboxMin`/`bboxMax`/`centroid`/`origin`), both `check-models` runs passing and their output identical with sizes and drift masked. Reported only: bytes and the AO (`COLOR_0` first channel) difference per node. Tests: `tests/parity.test.ts` (12).
- `check-models` takes `--models <dir> --manifests <dir>` (default unchanged; the fixture's run maps its manifest's file name into `--manifests`). `manifestFile(layer)` in `scripts/lib/model-checks.ts` replaces the two hard-coded manifest paths.
- **Baseline:** today's unchanged scripts, redirected with their existing `--manifest`/`--manifest-dir` options and `OUT=` (no script change needed): `.cache/parity/m14/run.sh` → `.cache/parity/m14/{build,build-soft,manifests,models}`. The recipe (`P=.cache/parity/<name>`, `SRC=.cache/z-anatomy/Z-Anatomy/Startup.blend`): `.cache/venv/bin/python -I scripts/blender/build_skeleton.py $SRC $P/build --manifest $P/manifests/manifest.json`; `… build_soft_tissue.py $SRC $P/build-soft --manifest-dir $P/manifests`; `OUT=$P/models bash scripts/compress-models.sh $P/build`; `OUT=$P/models bash scripts/compress-models.sh $P/build-soft muscles ligaments cartilage attachments`; then `npm run models:parity -- $P`. Timings in the container: bones Blender 47 s, soft tissue Blender 426 s, gltfpack 8 s (≈ 8 min in all).
- **Result: reproduces, no gate.** `models:parity` against the committed files passes for all ten files and five manifests: names, order, triangles and bounds exact (max Δ 0.0000 mm), `check-models` output the same. Six packed files are byte-identical (cartilage, ligaments, attachments). The other four differ only in AO noise from the Cycles bake: `ethmoid_bone` (max 0.020 high, 0.008 low) and both `extensor_digitorum_longus_tendon_*` (max 0.031 high, 0.012 low); every other node's AO is bit-identical, and muscles-high is 20 bytes larger. The manifests differ only in `seconds` and the **order** of the cleanup log's `holesFilled`/`holesLeftOpen` lists (same sizes) for 6 bones and 3 muscles: the hole walk isn't ordered. Neither is gated.
- So CD and CE compare against the **committed files** (decision 1), with `npm run models:parity -- <rebuild dir>`. The baseline in `.cache/parity/m14/` is a container-local cross-check only (it doesn't survive the session).

### CD (2026-11-29, design): `build.json`
- **Schema:** `src/systems/buildSchema.ts` (zod, authoring half only): two strict shapes chosen by the source, a Blender one (`source.blend` + `collections`, `mapping`, `ids`, `audit`, `filter`; `cleanup`, `ao`, `material`) and a generator one (`source.generator`: the fixture), both with `files`, `chunking`, `compress`. Each file: `stem`, `overlay` (null = the layer's own), `lods.{high,low}.{targetTris,maxMiB[,alpha]}`, and for Blender builds `mapKey`, `minTris`, `weights` (first match wins; matchers `kind`, `groupHas`, `idPrefix`), `aoMinSpread`. No defaults: every key the Python will read is required (`buildConfigErrors` adds the Blender-only file fields, unique stems, own file first, high ≥ low, `flipBelow` set exactly when `orient` is `"volume+ao"`).
- **Details fixed here** (differences from the plan's sketch): `minTris`, `weights` and `aoMinSpread` are per file, since the attachments overlay differs from the muscles (64 and 0.01 against 300 and 0.05); `cleanup.bboxTol` (1e-4, `BBOX_TOL`) added; `ao.scope` is `"object" | "layer"` (pipeline_lib's `"skeleton"` scope, renamed for CE); the bones' `cranial or facial` rule is two rules. `material` is `"bone"` in all four files, because that is what `pipeline_lib.bake_ao_cycles` names the bake material today for every layer (exported without materials). Soft layers' `collections` are `audit_soft_tissue.py`'s `ROOTS`.
- **Files:** `src/systems/musculoskeletal/{bones,cartilage,ligaments,muscles}/build.json` (the muscles' also lists the attachments overlay) and `tests/fixtures/systems/demo/widgets/build.json` (`generator`, `"chunking": "region"`). Values copied from `build_skeleton.py`, `build_soft_tissue.py`, `pipeline_lib.py`, `compress-models.sh` and the removed `budgets`.
- **Reading:** `LayerContent.build` (required) names the file. `scripts/lib/build-config.ts`: `parseBuildConfig`, `buildConfig(layer, content)`, `buildFileOf` (an overlay's file found in its layer's config), and `lodBudget`, `layerBudget`, `largestLazyLayer` moved here from `model-checks.ts` (which stays pure and descriptor-only, since `src/scene/debugLayers.ts` bundles it). `check-models` caps every file's target at its manifest's `sourceTris` now, the bones included (580,201 > 500k, so no change), so the eager and lazy paths are the same rule. `perf-load` and `tests/e2e/layers-debug.spec.ts` import from `build-config.ts` (an import moved, the spec unchanged; `playwright test --list` still collects 205 tests).
- **Removed:** `budgets` from `ModelSpec`, `OverlaySpec` and the five descriptors; `ModelBudget`.
- **Acceptance.** `check-models` output identical before and after, real and fixture (`diff` empty). Mutation check: a 0.5 MiB ligaments cap and a 100-triangle widgets target both fail `check-models`, so the budgets are read from `build.json`. `tests/buildConfig.test.ts` (39): every layer of the test registry (four real + widgets) parses, `files[0].stem` = `models.file`, `chunking` agrees, overlays agree by ID and stem, the named files exist, `ids`/`filter` match the content half, each `mapKey` is a key of the mapping, each weight rule matches some structure; and the rejections. `npm run check` passes (873 tests).
- **Main chunk: 494,496 B** (`gzip -9` CLI over index + modulepreloads; M14 494,550, −54 B). Node's `zlib` level 9 gives about 1.7 kB more on the same files (HEAD 496,295 → CD 496,193), so the CLI is the method to keep.

### CE (2026-11-29, design): one generic build
- **Python.** `scripts/blender/build_layer.py <Startup.blend> <out_dir> --plan <plan.json> [--ao cycles|raycast] [--manifest-dir <dir>] [--only <stem>]` replaces `build_skeleton.py` and `build_soft_tissue.py` (deleted, with `build-soft-tissue.sh` and the `build-soft` npm script). It reads every value from the layers' `build.json` with plain `json` (`req`: a missing key fails naming the file); per file: the idmap from `mapping[mapKey]` (the layer's own file filtered by `source.filter` against the ids file; an overlay's whole key, entries with a `source`), weights by the three matchers, `orient: "volume+ao"` runs `fix_orientation_by_ao` (moved into `pipeline_lib.py` with `reverse_faces`), the target capped at the source total for every file. `pipeline_lib.py` has no constants left: `cleanup`, `build_objects`, `check_bounds`, `bake_ao_*`, `check_ao`, `lod_budget` take their values as arguments; the AO scope `"skeleton"` is now `"layer"`.
- **Plan instead of `--config`** (a change from the plan's CLI): the Python needs each file's manifest name, and the eager layer's is `manifest.json`, which only the registry knows (`manifestFile`). So `scripts/lib/build-plan.ts` (`buildPlan`, `planLines`, `pythonPlan`) builds the plan from the registry, and `scripts/models/build-plan.ts` prints it (tab-separated: kind, layer, config, vp or generator, stems) and writes the Blender half with `--json`; the Python names no layer.
- **Manifests**: one shape for every file now (`generator: build_layer.py`, `layer` = layer or overlay ID, `config`, `plannedTargetTris`, `orientationFixedByAo`, `seconds`); `classWeights` is derived from the rules (bones: `tooth/ossicles/phalanges` 2.5, `scapula/ribs/cranial/facial` 0.6, `other` 1; "tooth" where the hand-written summary said "teeth"). None of these is gated; the committed manifests are untouched (decision 1).
- **Shell.** `build-models.sh` loops over the plan: one Python run for the Blender layers, a generator layer runs its script (`SKV_REGISTRY=fixture npm run build-models -- --layer widgets` regenerates the fixture, committed files unchanged), `compress-models.sh` per layer with `VP` from `compress.vp`, then `check-models --models $OUT --manifests $MANIFESTS` (and the fixture's own check after a generator). `BUILD`/`OUT`/`MANIFESTS` redirect it; manifests go to `assets/build` only with `--write-manifests`; an outside `OUT`/`MANIFESTS` starts as a copy of the committed files so a `--layer` run is checked against the rest.
- **Result.** Full rebuild `BUILD=$P/build OUT=$P/models MANIFESTS=$P/manifests npm run build-models` with `P=.cache/parity/ce`: 7 min 41 s. `npm run models:parity -- .cache/parity/ce`: **OK** against the committed files (names, order, triangles, bounds exact; manifests same; `check-models` output same). Six files byte-identical (skeleton ×2, cartilage ×2, attachments ×2); ligaments and muscles differ only in Cycles AO noise on `ligament_head_femur_right` (max 0.020) and the two `extensor_digitorum_longus_tendon_*` (max 0.024); the ethmoid's noise from CC didn't recur. Not gated.
- **Allowlist:** the three build entries removed; `pipeline_lib.py` and `build_layer.py` name no registry ID. Decision 8's material name: `build.json` `material` now drives the bake material; the viewer's three.js material name `"bone"` (`src/scene/material.ts`) stays in `otherVocabulary` (moving it would put a descriptor read in the main chunk for a name nobody sees). Tests: `tests/buildPlan.test.ts` (plan order, files, manifest names, generator split, the line format, and every `req` key in `build_layer.py` exists in the Blender configs). `npm run check` passes (904 tests).

### CF (2026-11-29, routine): mapping into the system
- **Moved** with `git mv`: `generate_ids.py`, `classify_soft_tissue.py`, `generate_soft_ids.py` from `scripts/mapping/` (now gone) to `src/systems/musculoskeletal/mapping/`. Changes: the repo root (`parents[4]`, four `..`), the usage lines and path strings, and `BUDGET_HIGH`, now read from each soft layer's `build.json` (`files[0].lods.high.targetTris`, plain `json`; 800,000 / 120,000 / 80,000 as before). npm `ids`, `audit-soft`, `soft-ids` point to the new folder.
- **Acceptance, in two passes.** (1) Moved, root and `BUDGET_HIGH` fixed, path text untouched: all three scripts re-run, `git diff` empty on `content/ids.json`, `content/soft-ids.json`, `assets/mapping/source-to-id.json`, `assets/mapping/soft-to-id.json` and `REPORT-soft-tissue.md`. So the logic and the budgets are unchanged. (2) Then the path text updated on purpose: `REPORT-soft-tissue.md` differs in **two lines only**: its header names the new `classify_soft_tissue.py` path, and the negative-scale note says `build_layer.py` (the deleted `build_skeleton.py` before). The other four outputs stay byte-identical. `generate_soft_ids.py`'s "Generated by …" string never reaches `soft-to-id.json`: its `doc` dict has a second `notes` key that replaces it (left as found).
- **Allowlist:** `files` is empty (decision 8). The scripts are inside `src/systems/**`, which the isolation test leaves out.
- Path references updated in `CLAUDE.md`, `STATUS.md`, `assets/audit/REPORT.md`, `content/QUESTIONS.md` and `scripts/blender/audit_soft_tissue.py`'s docstring; `STATUS-M10.md` (frozen) and the older plans left as written. `npm run check` passes (904 tests).

### CG (2026-11-29, design): curve measurements
- **Script.** `scripts/blender/rebuild_curves.py <Startup.blend> <out_dir> --collection <name> … --sides 6 8 12 [--region upper_limb_left] [--cap 10000] [--max-angle 10] [--only <substr> …] [--no-export] [--json <path>]`. It names collections, never registry IDs (the isolation test passes). It reuses `pipeline_lib.extract_open` (world space, winding flipped where the matrix mirrors) and `export_glb`, and packs with the build's flags (`-cc -kn -kv -vp 14`). Output: `<out_dir>/curve-spike.json`, plus `raw/` and `packed/` region files. **Committed copy: `assets/audit/curve-spike.json`** (per-object rows, totals, file bytes; one row per line, 0.8 MB), so CH can write the report without re-running. Re-running takes **4 min 37 s** (the source opens once; every curve evaluated at each setting; the source is never saved).
- **Command used:** `.cache/venv/bin/python -I scripts/blender/rebuild_curves.py .cache/z-anatomy/Z-Anatomy/Startup.blend .cache/curve-spike --collection "5: Cardiovascular system" --collection "7: Nervous system & Sense organs" --sides 6 8 12 --region upper_limb_left --json assets/audit/curve-spike.json`. Dry run first: `--only "brachial artery" "Central retinal" "median nerve" --no-export` (18 curves, 12 s).
- **Source facts found.** Every curve is a 3D Bezier curve with a round bevel, `bevel_resolution` 4 and `resolution_u` 12 on every spline; no taper or bevel objects, per-point radii vary (kept). End caps are off everywhere except 49 nerve curves. Subdivision (viewport level 1) sits on 8 pelvic arteries (superior gluteal, internal pudendal, the internal iliac divisions, each side); a Mirror on the cauda equina. Two curves have zero bevel depth and no faces (`Ciliary body-curve.l/.r`). 490 of 654 vessel curves and 242 of 249 nerve curves share their data with the other side (left = negative scale).
- **Sides, measured:** a scratch two-point curve gives `bevel_resolution` r → 2(r + 2) sides (0 → 4, 1 → 6, 2 → 8, 4 → 12, up to 6 → 16), so 6, 8 and 12 sides are resolutions 1, 2 and 4. The source is 12 sides; the 12-sided setting differs from the source only in length resolution, caps and the cap.
- **Rules as built.** Adaptive length: each Bezier segment's turn is summed over 32 sampled chords (object space); a spline's `resolution_u` = max over its segments of ceil(turn / 10°), at least 1, at most the source's 12. Cap 10,000 triangles: angle limits 15, 20, 30, 45, 60, 90, 180°, then fewer sides; **no object stays over the cap** at any setting. Subdivision modifiers are turned off in the rebuild (listed per row, `modifiersOff`); the Mirror stays. Caps closed (`use_fill_caps`); each row also has the open count (`trisOpen`). Class by source name (`CLASS_RULES`): collection 5 `vein|vena|venous|sinus` → vein, then `arter|aort|trunk|arch|anastomosis|branch` → artery; collection 7 `nerve|plexus|trunk|cord|cauda equina|chorda tympani|roots` → nerve; else "other" (6 curves: two unnamed `????????`/`?x` vessels, the central canal, the ciliary body curves). Region: ≥ 15 % of the source's evaluated vertices inside the union of `upper_limb_left`'s five fine boxes (glTF Y-up, `assets/build/region-volumes.json`).

**Triangles (measured for every curve, caps closed):**

| | Objects | Source | 6 sides | 8 sides | 12 sides |
| --- | ---: | ---: | ---: | ---: | ---: |
| All curves, 5 + 7 | 903 | 4,802,524 | 930,552 | 1,190,284 | 1,665,276 |
| 5 Cardiovascular | 654 | 3,654,432 | 698,132 | 887,676 | 1,257,092 |
| 7 Nervous & sense organs | 249 | 1,148,092 | 232,420 | 302,608 | 408,184 |
| Arteries | 423 | 2,466,432 | 458,276 | 578,384 | 818,600 |
| Veins | 228 | 1,159,776 | 233,696 | 301,068 | 429,596 |
| Nerves | 246 | 1,147,516 | 232,364 | 302,532 | 408,068 |
| Other | 6 | 28,800 | 6,216 | 8,300 | 9,012 |
| Closing the ends costs (all) | | (open) | +21,288 (2.3 %) | +31,308 (2.7 %) | +51,348 (3.2 %) |
| Objects reduced by the cap | | | 10 | 20 | 32 |
| Non-curve meshes of 5 and 7 (source size, not rebuilt) | 520 | 1,449,612 (189,336 + 1,260,276) | same | same | same |

The cap list (32 at 12 sides) is the central retinal arteries (207,360 → 9,408 at 6 sides; at 8 and 12 they drop to 6 sides at 180°, 9,336), the intercostal vessels and nerves, superior intercostal veins, coronary and intrarenal vessels, the posterior cerebral, pericallosal, posterior inferior cerebellar and superficial temporal arteries, the facial and vagus nerves and the sympathetic trunks (rows with `capped: true`).

**The left upper limb (136 objects: 51 arteries, 32 veins, 53 nerves), packed with gltfpack:**

| | Source | 6 sides | 8 sides | 12 sides |
| --- | ---: | ---: | ---: | ---: |
| Triangles: arteries / veins / nerves | 235,296 / 228,384 / 172,800 | 44,016 / 39,160 / 30,960 | 55,612 / 50,168 / 38,864 | 80,916 / 72,808 / 51,672 |
| Triangles, all | 636,480 | 114,136 | 144,644 | 205,396 |
| Packed bytes: arteries / veins / nerves | 810,044 / 779,036 / 563,072 | 198,548 / 170,892 / 149,908 | 236,604 / 207,448 / 170,456 | 314,072 / 276,468 / 208,728 |
| Packed, all | 2.15 MB | 0.52 MB | 0.61 MB | 0.80 MB |
| Bytes per triangle | 3.38 | 4.55 | 4.25 | 3.89 |
| **Projected whole body, 5 + 7 curves** (all-curve triangles × the region's bytes per triangle) | 16.2 MB | **4.2 MB** | **5.1 MB** | **6.5 MB** |
| Of the region: the 22 lung and heart vessels (below) | 132,480 | 23,316 | 31,220 | 47,028 |

- Bytes per triangle rise as tubes get thinner, because the per-node and per-vertex overhead is shared over fewer triangles; the projection uses each setting's own ratio. The non-curve meshes (1.45 M triangles) would come on top at the source size; the nervous system's 1.26 M of them (brain, eye, ear) is the bigger share.
- **Nothing moved:** the packed files' overall bounds agree with the source's within 0.1 mm per class and setting (decoded with `@gltf-transform/core`, a scratch check; not gated). Left-side curves are negative-scale, flipped on export.
- **Finding: the region takes in thoracic vessels** (QUESTIONS 140). The shoulder box, fitted around the scapula, reaches over the left lung, so 22 lung and heart vessels count as upper limb (lung segmental vessels up to 100 % inside; circumflex artery 76 %). Kept, since the rule is the plan's; the table's last row gives their share, and the bytes per triangle barely change without them. CH should frame the limb itself in its screenshots.
- Nothing in `public/`, no descriptor, no layer. `git diff 85c43d3` for the header's paths: only `content/QUESTIONS.md` (CF's two path lines and question 140).

### CH (2026-11-29, routine): screenshot pairs and report
- **Script.** `npx tsx scripts/curve-spike/shots.ts [packed_dir=.cache/curve-spike/packed] [out_dir=assets/audit/curve-spike]` (about 2 min). Vite serves `scripts/curve-spike/page.tsx` (packed files under `/packed/`); two R3F canvases side by side, the source and one setting, each with the app's own `<Lighting />` (imported, not copied), `FOV_DEG`, the packed files through the Meshopt decoder, one `MeshStandardMaterial` per class in the proposed future-system colours (`tests/fixtures/future-colours.json`). Views and the thoracic filter in `views.ts`. Playwright's Chromium at deviceScaleFactor 2; `shots.json` records the triangles drawn per pane.
- The region files from CG were still in `.cache/curve-spike/packed/` (sizes checked against `curve-spike.json`), so CG's rebuild wasn't re-run.
- **QUESTIONS 140 (no answer yet): default taken.** The 22 lung and heart vessels are left out of the pictures (name filter `/lung|heart|cardiac|ventric|pulmonary/i`, exactly 22 matched, 132,480 source triangles), and the limb view is framed laterally of the rib cage (x 0.128 to 0.376 m); a few intercostal curves still show at its left edge. All numbers keep them.
- **Output.** `assets/audit/REPORT-curve-spike.md` (rules, triangles, region files, projected totals, the pairs, what I see, the verdict section waiting for the user) and six PNGs in `assets/audit/curve-spike/` (`limb-{6,8,12}.png`, `cubital-{6,8,12}.png`, about 4.5 MB in all). Nothing in `public/`.
- **What I see:** at limb scale none of the settings can be told from the source. In the close-up, smooth normals hide the 6-sided facets; the visible difference is small length kinks where the 10° rule leaves few segments on a bend (the same at every number of sides).
- **Verdict (user, after CH):** 8 sides, "a good mix of triangles and quality"; written into the report.

### CI (2026-11-29, design): `STATUS.md` for the platform
- **`STATUS.md` rewritten** as one document (15 sections): what the app is; systems, layers and kinds (the two halves, isolation, the fixture, goldens); **§3 "What a new system needs"** (checklist: source and IDs, descriptors, content, geometry, checks); **§4 descriptor reference** (every field of `SystemDescriptor`, `EdgeTypeDescriptor`, `LayerDescriptor`, `KindDescriptor`, `RegionsDescriptor`, `LayerContent`/`KindContent`/`SystemContent` and `build.json`, each with what reads it); **§5 the generated edge type table**; then the still-true parts shortened (pipeline with CC–CH, loading and rendering, content formats as one table, selection/tiers/panels/search, colour, body regions, performance, differences from the three specs (a new platform-spec table), known bugs, folder layout). `STATUS-M10.md` untouched.
- **Generated table.** `scripts/docs/tables.ts` (`npm run docs:tables [-- --check]`, the check appended to `npm run check`) splices between `<!-- generated:edge-types … -->` markers; pure helpers in `scripts/lib/doc-tables.ts` (`edgeTypeRows`, `renderEdgeTable`, `sourceLabel`, `spliceMarked`), tests `tests/docTables.test.ts` (8). Columns: edge type, label (inverse), symmetric, derived or authored, edge count, from → to kinds with counts (symmetric as `a ↔ b`), where the edges come from (front-matter folder, JSON file or rule, with counts). The content graph comes from `compileGraphFromDisk`; `located_in` from `REGIONS.membershipFile` (never in the content graph). 14 types, 20,054 edges (17,640 + 2,414).
- **To know where each edge came from**, `compileGraph` now also returns `where` (parallel to `edges`: the source or rule that wrote each kept edge), and a rule's `where` is `<owner> rule <function name>` (was `<owner> rules`; only error messages read it). No edge, order or golden changes.
- Counts are in the table on purpose: a content change that changes the edge counts fails `npm run check` until `npm run docs:tables` is re-run (said in `CLAUDE.md`'s new key-files row).
- Found while writing: the old STATUS called `region_neighbour` symmetric; it is stored as written (`symmetric: false`). `.claude/agents/` still has `mesh-auditor.md` and `verifier.md` (WORKFLOW_NEW §8 says delete them); listed in §14, not changed here.
- `CLAUDE.md`: the STATUS description, the section references (§7, §10, §11, §12), QUESTIONS 1–140 (next 141), and a key-files row for the tables script.

### CJ (2026-12-01, routine): `ADDING-A-SYSTEM.md`
- **`docs/ADDING-A-SYSTEM.md`**: 18 numbered steps in `STATUS.md` §3's order (source and IDs, descriptors, content, geometry, checks), each naming the fixture file that does it for `demo`, and a musculoskeletal file to copy where the fixture shows less than a real system needs. Steps with no fixture counterpart say so: the audit and mapping (the widgets are generated by `generate.ts`), synonyms and depth, the goldens (the fixture isn't in them). Step 8 says a real system needs no `vite.ts`/`option.ts`/`compile.ts`: those exist only because the fixture is swapped in.
- **`tests/docsPaths.test.ts`** (3 tests): every backticked span holding a slash (no spaces, `<…>`, globs, braces or URL scheme) must exist in the repo; bare file names (`layer.ts`, `build.json`) name a role, not a path, and aren't checked. Mutation check: a misspelt `demo/edgez.ts` fails it. 40-odd paths checked.
- `npm run check` passes (915 tests). **Checkpoint:** the user reads the doc before CK.

### CK (2026-12-01): wrap-up
- **Goldens.** `npm run golden`: pass; `git diff 85c43d3 -- tests/golden` empty (all six unchanged, so old URLs open the same view).
- **Header paths.** `git diff 85c43d3 -- public/ content/ assets/build/manifest*.json assets/mapping/ content/ids.json content/soft-ids.json`: only `content/QUESTIONS.md` (question 140 from CG, and two script paths updated for CF's move). No anatomy, model, manifest or mapping change.
- **Allowlist:** `"files": {}`; four `otherVocabulary` entries.
- **Parity, once more.** `BUILD=$P/build OUT=$P/models MANIFESTS=$P/manifests npm run build-models` with `P=.cache/parity/ck`, then `npm run models:parity -- .cache/parity/ck`: **OK** against the committed files. Names, order, triangles and bounds exact (max Δ 0.0000 mm) for all ten files; the five manifests the same; `check-models` output the same. Eight files have bit-identical AO; muscles high/low differ only on the two `extensor_digitorum_longus_tendon_*` (max 0.031 / 0.024), the Cycles noise CC and CE saw.
- **Full e2e** (`--workers 2`, 51.7 min, both projects): **201 of 205 passed.** The 4 failures are the timing-under-load set M14 CB saw: `keyboard` ×2 (M7 Layers panel, M10 journey: timeouts), `nested` (the hover tooltip not up in 5 s) and `polish`'s share link (`cam=` taken while the camera was settling). Re-run alone, one worker: **4 passed** (9.1 min).
- **Container parity table** against M14 (`85c43d3` in a scratch worktree, same `node_modules`, alternated, three runs per link per round; bench from inside each build's own folder):

| Measure | M14 (`85c43d3`) | M15 CK |
| --- | --- | --- |
| Triangles / draw calls, bones only; all four layers | 499,981 / 1; 1,499,634 / 4 | identical |
| `?bench` bones only, median / 5th pct FPS (rounds 1; 2) | 2.2 / 1.9; 2.3 / 1.9 | 2.2 / 1.9, 2.2 / 1.7, 2.2 / 0.5*, 2.0 / 1.2* |
| `?bench` all four layers | 0.6 / 0.5 (both rounds) | 0.6 / 0.5 (all four rounds) |
| Device link 1, all four layers | 0.6 / 0.5; labels 1.0–1.4 ms (60) | 0.6 / 0.5; labels 0.9–1.3 ms (60) |
| Device link 2, `reg=forearm_left` | 4.6 / 3.5, 4.1 / 3.0; labels 0.5–0.6 ms (27) | 4.5 / 3.3, 4.5 / 3.5; labels 0.5 ms (27) |
| Device link 3, FCR tier 2 `ant=1` | 0.6 / 0.5; 9 draw calls; labels 0.6–0.8 ms (31) | 0.6 / 0.5; 9 draw calls; labels 0.5–0.7 ms (31) |
| `perf-load` desktop: skeleton / full detail / muscles (run 1; run 2) | 2.08 / 6.46 / 9.41 s; 2.05 / 6.31 / 9.68 s | 2.05 / 6.34 / 9.34 s; 2.07 / 6.52 / 9.50 s |
| `perf-load` phone: same | 2.08 / 6.64 / 11.48 s; 2.12 / 6.55 / 10.46 s | 2.05 / 6.44 / 10.64 s; 2.08 / 6.60 / 10.72 s |
| Main chunk, `gzip -9` index + modulepreloads | 494,595 B | **494,496 B** (−99 B; budget 500.1 kB) |
| Lazy chunks | | within 4 B of M14 (registry 10,058 → 9,962 B) |

  (* one slow run in three, a 0.5 floor, as M14's own runs showed in round 1 of the first attempt.) Link 3's triangle count varies by a few thousand between runs in both builds (1.33–1.34 M: what the tier-2 view draws at high LOD as it settles), not a difference between builds. The muscles layer misses its 3 s / 5 s `perf-load` budget in both builds, as in every container run since M7 (STATUS §12). M14's own CB measured the main chunk at 494,550 B; built again today it is 494,595 B, so only same-day figures compare.
- **Found:** `bench-container.ts` joins its directory argument onto the working directory, so an absolute path is read as relative (the first M14 bench attempt failed with "index.html is missing"); run it from inside the other build's folder. Noted in STATUS §14, not changed.
- **Docs.** `STATUS.md` (status line, main chunk row, the bench note), `README.md` (row 15: built, hosted check pending), `CLAUDE.md` (status: M15 built; the platform phase ends, so the next handover freezes `m15` and sets `current` to `null`).
- **`deploy/pages.json` keeps `"current": 15`** until `/m15/` is live: `scripts/build-pages.sh` builds `/m<current>/` from the branch head, so setting `null` now would leave `/m15/` unbuilt. The freeze and `null` are the next handover (CLAUDE.md "Milestone handover").
- **Checks.** `npm run check`: pass (915 tests, 1 skipped).
- **Merge and deploy.** Merged as ajmarr04-ux/SkeletonViewer#34; Deploy then failed in `npm run check`: `tests/docsPaths.test.ts` checked paths on disk, and `.cache/` (git-ignored, named in the doc) exists in the container but not in the workflow's fresh checkout. Fixed in ajmarr04-ux/SkeletonViewer#35: the test checks `git ls-files` (a tracked file or a folder holding one), and the doc no longer backticks `.cache/`; `npm run check` passed in a fresh clone first. **Lesson:** run `npm run check` in a fresh clone before a milestone merge.
- **Handover (2026-12-01).** The user confirmed `/m15/` live. `deploy/pages.json`: `"m15": "c978fb8…"` (the merge of #35), `"current": null` (the platform phase is over; no new spec yet). README row 15 Live.
