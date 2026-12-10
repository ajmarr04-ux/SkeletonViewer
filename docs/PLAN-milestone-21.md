# Milestone 21 Plan: Cardiovascular geometry (SPEC-circulatory M21)

Source of truth: `SPEC-circulatory.md` (M20–M23), §11 M21, with §3, §4.2–4.5, §5.2–5.3, §10 and §12. The groundwork measurements are `docs/HANDOVER-M19.md` §6 ("HANDOVER §6"). The steps follow `docs/ADDING-A-SYSTEM.md`; note every gap it has (M23 fixes the doc).

`SPEC-circulatory.md` wins over the earlier specs where they conflict. `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **169**.

Subagents: none planned. The mapping is done by a script with judgement tables in the main session (about 650 curves, decided by rules, not per-item prose). Content is M22's.

## Goal

The cardiovascular system's geometry, built and placed, with no content yet:

- **Mapping (§4.2–4.3):**
  - `src/systems/cardiovascular/mapping/generate_vessel_ids.py` → `content/vessel-ids.json`, `assets/mapping/vessel-to-id.json`, with `map`, `missing`, `excluded` and `policies`;
  - vessels are classed by the spike's name rules, sided three ways, selected by rule B, and cleaned up through the defect table (each entry with a QUESTIONS number);
  - `content/vessels/keep.json` (empty by default), `content/vessels/major.json`, `assets/mapping/vessel-parents.json`;
  - the heart's 17 meshes become one no-mesh `heart` with its parts, plus no-mesh IDs for the 3 missing parts.
- **Heart report-back (§4.3), a gate:** screenshots (front, left, a coronal section, the leaflets by valve), the open-edge loops per chamber, the missing parts. **The user decides** whether the open shells stay as they are (default) or whether non-orifice gaps are capped.
- **Generic pipeline pieces, each tested before use:**
  - curve settings per LOD (`curves.high` / `curves.low`); the old single block stays valid and the organs' models don't change (parity);
  - centreline samples (every 5 mm, plus the ends) written for every curve-built structure;
  - region chunking for real layers: one batch per layer with the chunks merged into it; picking, outlines, sections and the governor work across chunks.
- **Builds:** the heart (high 60k, low 20k; the leaflets protected), the arteries and veins (8 sides / 10° high, 6 / 20° low to start; low ≤ about 40 % of high), both vessel layers region-chunked.
- **Centreline membership (§5.2, generic):** curve-built structures are placed by their centreline samples. That includes the organs' 39 ducts: every change is listed for the user's approval (a golden change). The shoulder is refitted only if §5.3's re-measure calls for it.
- **The bench gate (§10), with the user:** four bench links. The PC's result decides the desktop budget (3.0M or stay at 2.0M).

**Nothing else changes:**
- existing goldens stay identical, apart from the approved duct memberships;
- no regression with the new layers Off;
- the main chunk stays ≤ 519.7 kB (§2.4, the M20 ceiling). It is 508.5 kB at M20; the new IDs grow the index, so measure it after the mapping is registered.

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m20` at the #44 merge (`2b98cd5`), `current` 21, this plan | none | the user (`/m20/` live) | `m20` frozen, plan written | **Done** (2026-12-10) |
| DW | design | Generic curve settings per LOD and centreline samples in the curve stage (schema, `pipeline_lib.py`, manifests, parity tool), proven on the organs and the synthetic curve tests | none | §4.4, §5.2 | organs' models identical (`models:parity`); `npm run test:blender` passes; samples written | **Done** (2026-12-10). See DW notes |
| DX | design | Vessel mapping script: classes, sides, rule B, defect table, keep-list, `major.json`, `vessel-parents.json` (QUESTIONS from 169) | none | §3, §4.2, §6.2, HANDOVER §6 | every curve mapped or excluded with a reason; tests like `tests/lymph-ids.test.ts` | Not started |
| DY | design | Heart mapping, register the cardiovascular system minimally (three layers, placeholder kinds), build the heart, the report-back screenshots and loop table | none | §3, §4.3 | report written; **gate: the user's decision on the open shells** | Not started |
| DZ | design | Region chunking for real layers (one batch per layer, chunks merged; picking, outlines, sections, governor), tested on the fixture | none | §4.5, STATUS §11 | fixture tests and new unit tests pass; draw calls unchanged | Not started |
| EA | routine | Build the arteries and veins (per-LOD curves, region-chunked), tune `maxAngle`, the measured totals in the report, the arteries e2e (region view bytes, then whole body) | none | DW, DX, DZ | `check-models` passes; budgets recorded; e2e passes | Not started |
| EB | design | Centreline membership (generic), the organs' duct changes listed, §5.3 shoulder re-measure (refit only if needed) | none | DW, EA, §5 | changes listed; **gate: the user approves the duct goldens** | Not started |
| EC | routine | The four bench links and `?debug` load timings, the user bench gate and the budget decision, then the wrap-up (fresh-clone check, Playwright, main chunk, STATUS notes, `/m21/`) | none | everything above | **gate: the user's bench figures**; exit criteria ticked | Not started |

The order follows the dependencies: the pipeline first (DW), so the vessel build (EA) uses it; the heart report-back (DY) early, since it waits on the user; chunking (DZ) before the vessel build.

## Exit criteria (spec §11 M21)

- [x] The M20 freeze and handover (`m20` at `2b98cd5`).
- [ ] The vessel and heart mapping, with the defect table and QUESTIONS entries; `vessel-parents.json`; `keep.json`; `major.json`.
- [ ] **Heart report-back** (§4.3), with the user's decision on the open shells.
- [ ] Curve LODs per LOD (generic); centreline samples in the manifests; organs' parity.
- [ ] Arteries and veins built and region-chunked; heart built.
- [ ] Centreline membership (generic); the organs' duct changes approved; the shoulder re-measured and refitted only if needed (§5.3).
- [ ] **User bench gate** (§10) and the budget decision.
- [ ] Main chunk ≤ 519.7 kB; no regression with the new layers Off; registry isolation allowlist empty.
- [ ] **Hosted copy is live and linked below**: `/m21/`.

## Decisions made in this plan (say if any should change)

1. **Three layers in one system, registered in DY with placeholder kinds,** as M16 CQ and M20 DS did. `build-models`, `check-models`, `regions` and `adjacency` all enumerate the registry, so the layers must exist before they are built. The real kinds, tiers and panels are M22's (`contentPending: "M22"`).
2. **Layer codes:** new letters, chosen in DY so they don't clash with the codes in use: `b c l m o p y` and the fixture's `w`. The spec leaves the letters open.
3. **Centreline samples go into the layer's manifest, as the spec says,** as a new optional field per structure. The parity tool (`scripts/lib/parity.ts`) compares names, order, triangles and bounds, so a new field doesn't break the organs' parity. If the samples would bloat a committed manifest (the organs' 39 ducts are small; the vessels' 600 are not), DW measures the size and may move them to a sibling file (`centrelines-<layer>.json`). That is a recorded decision, not a silent change.
4. **The heart stays a single file** (`chunking: "single"`, spec §3). Only the arteries and veins are region-chunked.
5. **No content in M21.** The vessels, the heart and its parts get placeholder panels (Summary, name search) until M22, as the lymph nodes did in DS.
6. **The bench links come from the registry,** not from hand-typed layer lists: `bench-container`'s `EVERY=1` already builds the every-layer link generically (M16 CT). The user's device links are written into this plan in EC.

## Session notes

(Each session adds its notes here, newest first.)

### DW notes

- **Per-LOD curves (generic, §4.4).** `curves` takes exactly one of two forms (`buildConfigErrors`):
  - `sides` + `maxAngle`: M16's single setting, unchanged (one rebuild, both LODs decimated from it);
  - `high` + `low`, each `{ sides, maxAngle, boundsTol? }`; `cap`, `fillCaps`, `boundsTol` and `centrelineStep` stay shared. A low setting finer than the high one is refused.

  In the per-LOD form, `build_layer.py` rebuilds the curves a second time at the low setting while the source is still open, and extracts the curve-built IDs again. The low objects are cleaned like the high ones, take the high object's origin (`set_origin_to`), are checked against the source, and take their AO from the nearest high vertex (`transfer_ao`). A curve-built structure is **never decimated** in this form: each LOD takes its own rebuild as it is, the LOD's `targetTris` is shared by the file's other structures, and the manifest records `lods.<lod>.curveBuiltTris`, `curves.lowObjects` and `curves.lowCleanup`.
- **Decision: the low rebuild follows the source's rules.** `rebuild_curves(…, memo)` keeps each curve's untouched state and source row from the first call, so the low setting's resolution ceiling is the source's, not the high rebuild's.
- **Decision: a LOD's own `boundsTol`.** The end-to-end test showed why: a 6-sided rebuild of a 5 mm tube moves its bounds 0.67 mm, beyond a tolerance sized for 8 sides. Each LOD may set its own (the shared one otherwise). EA sizes the vessels' tolerances from the aorta's radius.
- **Centreline samples (generic, §5.2).** `curves.centrelineStep` (m, optional). Each curve-built structure's path is sampled every step plus its ends (`centreline`, `resample_polyline`):
  - read from the splines' control points (Bezier sampled at `BEZIER_SAMPLES` per segment, poly splines as they are, other types fail), so they don't depend on the rebuild setting;
  - each object's own world matrix, so mirrored duplicates come out mirrored;
  - glTF coordinates, rounded to 0.01 mm.
- **Plan decision 3 settled: a sibling file, not the manifest.** The manifest is written with `indent=1`, one number per line, and the vessels will have tens of thousands of samples. So the samples go to `centrelines-<layer>.json` beside the manifest (`centrelineFile` in `scripts/lib/model-checks.ts`): one line per structure, one list per spline. The manifest's `centrelines` names the file, the step and the count.
- **The organs** set `centrelineStep: 0.005`: 39 ducts, 1,838 samples, 51 kB, every sample inside its duct's high-LOD bounds (`tests/centrelines.test.ts`, which holds every layer that sets the step to its build.json and manifest). The organs keep the single form.
- **Parity:** a rebuild of the organs layer (`BUILD=.cache/parity/dw …`) against the committed files: every file `same` (names, order, triangles, bounds; sizes equal to the byte), `check-models` output the same. One liver segment's AO differs by up to 0.035 in both LODs (Cycles noise; not a curve-built structure; AO is reported, not gated). The committed models stay. Into `assets/build/manifest-organs.json` the rebuild's `centrelines` entry was spliced and `curves.settings` updated to the build.json; `assets/build/centrelines-organs.json` is the rebuild's.
- **Tests:** `npm run test:blender` 16 passed (5 new: samples on a straight curve and an arc, mirrored and poly splines, the second setting from the source rules, origin and AO transfer, and an end-to-end per-LOD `build_file` on a saved synthetic file with two curves and a mesh). `tests/buildConfig.test.ts` (both forms, half and mixed forms, a finer low, a LOD's `boundsTol`, `centrelineStep`), `tests/centrelines.test.ts`. `npm run check` passes.
- **For ADDING-A-SYSTEM (M23):** a layer of curves should use the per-LOD form and set `centrelineStep`; size `boundsTol` per LOD from the thickest tube's radius (about r × (1 − cos(180°/sides)) from the source's 12 sides).
