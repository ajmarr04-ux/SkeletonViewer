# Handoff: written 2026-12-12 at the end of M21 DZ

## Next session
EA (routine): build the arteries and veins (plan `docs/PLAN-milestone-21.md`, spec §4.4–§4.5, §5.2):
- per-LOD curves, region-chunked;
- tune `maxAngle`;
- the measured totals in the report;
- the arteries e2e: a region view and its bytes, then the whole body.

Done when: `check-models` passes, the budgets are recorded and the e2e passes.

## State
- DZ is done (see the plan's DZ notes):
  - The runtime already merged chunks into one batch per layer, and DZ found no bug there. A new fixture e2e proves it: the outline survives the rebuild, later chunks are picked and outlined, a section caps a later chunk's structure, and the draw calls and the governor's count equal a whole-body load.
  - The scripts no longer assume one file per layer. `scripts/lib/layer-models.ts` is read by `regions:volumes`, `regions:membership`, `adjacency` and `validate-content`.
  - The bootstrap for a new chunked layer is in `build-models.sh`, using `scripts/models/chunk-homes.ts` and the region scripts' `--from-build`.
- Checks:
  - `npm run check` passes (1,148 tests).
  - e2e: the fixture project passes (15). The app project wasn't re-run: DZ changed no app code.
  - The committed models and generated files are unchanged.
- QUESTIONS: 1–182, the next is 183.

## Waiting on the user
- QUESTIONS 180 (colour) and 181 (the heart's regions): both have defaults.
- Plan decisions 1–6. Decision 1 changed in DY.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- Register the arteries and veins (new codes, not `b c h l m o p w y`) beside their build. Set `chunking: "region"` in both `layer.ts` and `build.json`. `tests/regionChunks.test.ts:64` asserts that every real layer is single; change it.
- **The bootstrap is untested on a real layer.** `npm run build-models -- --layer <id>` should place the new structures from `.cache/build` (exit 3 from `chunk-homes.ts`, then `--from-build`), split, pack, and run `npm run regions` again. If it fails, the manual steps are:
  1. `npx tsx scripts/regions/volumes.ts --from-build .cache/build`
  2. `npx tsx scripts/regions/membership.ts --from-build .cache/build`
  3. `bash scripts/compress-models.sh .cache/build <stem>`
  4. `npm run regions`
- After the build, `npm run adjacency` (the lymph nodes measure against every layer) and `npm run docs:tables`.
- A new layer's colour must pass `tests/colourVision.test.ts`, `tests/futureColours.test.ts`, `tests/sectionClip.test.ts` and the fixture's rerun (QUESTIONS 180 describes the search).
- `git checkout tests/golden` also restores `tests/golden/harness.ts`.
- Gates later in M21: the duct membership goldens (EB), the user bench (EC).
