# Handoff: written 2026-12-12 at the end of M21 EA

## Waiting on the user (first thing next session)
1. **Answered after EA:** the goldens were approved and written. The colours (QUESTIONS 183) are the arteries `#2a66fc` (blue) and the veins `#b40404` (red); the user's seed was `#ba0707`.
   - A legend swatch under 3:1 gets a light ring (`src/ui/swatchRing.ts`).
   - The fixture's widgets are now `#967ec6`.
   - The nerves' proposal has a recorded conflict (QUESTIONS 184).
   - The reply pointed out that the atlas convention is the reverse (red arteries, blue veins). If the user swaps them, exchange the two `material`s, and the `registered` entries in `tests/fixtures/future-colours.json`, then recompute `nearest` and the nerves' `conflicts`.
2. The ring may reopen QUESTIONS 180: the user's first heart choice, `#803020`, failed only on the legend's 3:1 there. Ask before changing it.
3. Older, with defaults: QUESTIONS 181 (the heart's regions); plan decisions 1–6.

## Next session
EB (design): centreline membership, generic (plan `docs/PLAN-milestone-21.md`, spec §5.2–5.3):
- curve-built structures are placed by their centreline samples (`assets/build/centrelines-<layer>.json`, every layer that sets `curves.centrelineStep`: organs, arteries, veins);
- list the organs' duct changes for the user;
- re-measure the shoulder (§5.3) and refit only if needed.

Done when: the changes are listed. **Gate: the user approves the duct goldens.** EA's goldens are written, so EB's diff holds only its own changes.

## State
- EA is done (see the plan's EA notes and `assets/build/REPORT-vessels.md`):
  - the arteries (code `r`) and veins (code `v`) are registered and built, region-chunked;
  - curves at 8 / 10° high and 6 / 30° low;
  - 510,044 / 180,932 and 269,998 / 89,998 triangles;
  - `check-models` passes;
  - the arteries e2e passes (`tests/e2e/vessels.spec.ts`: the left upper limb fetches 62.3 kB of 1,314.8 kB at low, then the whole body).
- Two generic fixes:
  - `pipeline_lib.centreline` skips one-point splines (they draw nothing; the source's lie up to 15 cm away). The organs' centreline file lost two one-sample lists; the organs' models are unchanged.
  - The M6 debug layer view (`?debug&layers=all`) loads every chunk of a chunked layer.
- Checks: `npm run check` passes (goldens written after the user's approval). Every step after Vitest passes when run alone: `check-models` (both registries), regions, adjacency, sections, colours, `validate-content`, migrate-attachments, doc tables. `npm run test:blender`: 17. Playwright: 230 passed on the first full run; the 5 failures (the debug layer view for chunked layers, the last sidebar root) are fixed, and their rerun gave 20 passed.
- Budgets: everything at high is 2.72M, so the 2.0M desktop budget caps the muscles and the arteries. EC's bench decides 3.0M. Main chunk: 514.9 kB (ceiling 519.7).
- QUESTIONS: 1–184, the next is 185.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- A chunked layer's files are `<stem>-<coarse>-<lod>.glb`. Read them through `scripts/lib/layer-models.ts` (`layerNodeNames`, `layerNodePoints`) or `readChunkTable` (`scripts/lib/index-plugin.ts`), never as `<stem>-<lod>.glb`.
- A rebuild of the vessels: `npm run build-models -- --layer arteries --layer veins --write-manifests`, about 4 minutes in the background. The curve triangles plus the caps cleanup adds must fit under each LOD's `targetTris` (a ceiling).
- Gates later in M21: the duct membership goldens (EB), the user bench (EC).
