# Handoff: written 2026-12-13 at the end of M21 EB

## Waiting on the user (first thing next session)
1. Nothing from EB: the user approved the 100 region changes (centreline membership and the mediastinum refit, QUESTIONS 185 (a), which settles 181), and the regions golden is written. `npm run check` passes.
2. Older, with defaults: QUESTIONS 180 (the user may want the heart back at `#803020` now that the ring exists; ask); plan decisions 1–6.

## Next session
EC (routine): the four bench links and the `?debug` load timings, the user's bench gate and the budget decision, then the wrap-up: fresh-clone check, Playwright, main chunk, STATUS notes and `/m21/` (plan `docs/PLAN-milestone-21.md`).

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
- Checks (EB): `npm run check` passes (1,172 tests), including `check-models` (both registries), regions, adjacency, sections, colours, `validate-content`, migrate-attachments, doc tables. `npm run test:blender`: 17. Playwright: 230 passed on the first full run; the 5 failures (the debug layer view for chunked layers, the last sidebar root) are fixed, and their rerun gave 20 passed.
- Budgets: everything at high is 2.72M, so the 2.0M desktop budget caps the muscles and the arteries. EC's bench decides 3.0M. Main chunk: 514.9 kB (ceiling 519.7).
- EB is done (see the plan's EB notes): centreline membership, the change list, the vessels' re-split chunks, no shoulder refit (§5.3), and the mediastinum refit (QUESTIONS 185 (a)).
- QUESTIONS: 1–185, the next is 186.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- A chunked layer's files are `<stem>-<coarse>-<lod>.glb`. Read them through `scripts/lib/layer-models.ts` (`layerNodeNames`, `layerNodePoints`) or `readChunkTable` (`scripts/lib/index-plugin.ts`), never as `<stem>-<lod>.glb`.
- A rebuild of the vessels: `npm run build-models -- --layer arteries --layer veins --write-manifests`, about 4 minutes in the background. The curve triangles plus the caps cleanup adds must fit under each LOD's `targetTris` (a ceiling).
- Gates later in M21: the user bench (EC).
