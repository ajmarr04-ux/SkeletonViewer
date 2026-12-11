# Handoff: written 2026-12-11 at the end of M21 DY

## Next session
First, finish DY's gates with the user's answers:
- **Goldens:** once the user approves, run `npm run golden -- --write --force`. The changes are additive:
  - the 21 heart IDs in tiers, panels and regions;
  - the tree's new root (every root row's `size` goes from 9 to 10);
  - urls gain `heart: "off"`.
  - Then `npm run check` passes. Until then, `golden.test.ts` and `graphTiers.test.ts` fail; nothing else does.
- **Open shells** (QUESTIONS 182, `assets/audit/REPORT-heart.md`). If the user picks "cap the pinholes":
  1. Set `holeMaxEdges: 8` in `src/systems/cardiovascular/heart/build.json`.
  2. Run `npm run build-models -- --layer heart --write-manifests`.
  3. Re-run `npm run regions:volumes`, `npm run regions`, `npm run sections:report`, `npm run adjacency`, `npm run docs:tables` and the shots (`npx tsx src/systems/cardiovascular/mapping/shots/shots.ts`, `loops.ts`).
  4. Update the report.
- **Colour** (QUESTIONS 180) and **regions** (QUESTIONS 181), if the user answers them.

Then **DZ** (design): region chunking for real layers (plan `docs/PLAN-milestone-21.md`, spec §4.5, STATUS §11):
- one batch per layer, with the chunks merged;
- picking, outlines, sections and the governor;
- tested on the fixture.

## State
- DY done (see the plan's DY notes):
  - the cardiovascular system is registered with **one layer, `heart`** (code `h`), which changes plan decision 1. The arteries and veins join in EA with their builds;
  - the built models: `public/models/heart-{high,low}.glb` (59,990 / 19,991 triangles) and `assets/build/manifest-heart.json`;
  - the report-back: `assets/audit/REPORT-heart.md` and `assets/audit/heart/`.
- Generic changes:
  - a `build.json` weight rule on `partType`;
  - `holeMaxEdges` may be 0;
  - `IdRow` takes `valve` and `major`;
  - the lymphatic adjacency names its target layers.
- The heart's colour is `#d2603c`, with no dim (QUESTIONS 180). It is **not** the `#803020` the user picked, which failed the legend's 3:1. The fixture's widgets' Uniform colour is now `#f86808`.
- Checks:
  - `npm run check` passes except the goldens (1,130 tests pass);
  - e2e: the full run passes (233 tests);
  - main chunk 509.1 kB (ceiling 519.7).
- QUESTIONS: 1–182, the next is 183.

## Waiting on the user
- The golden approval (above).
- QUESTIONS 182: the open shells (the DY gate).
- QUESTIONS 180 (colour) and 181 (the heart's regions): they have defaults.
- Plan decisions 1–6. Decision 1 changed in DY.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- A registered layer must have a built model: `check-models`, `regions` and `adjacency` read it. So the arteries and veins are registered in EA, next to their build.
- A new layer's colour has to pass several tests at once:
  - `tests/colourVision.test.ts`: the pairs, plus the legend's 3:1;
  - `tests/futureColours.test.ts`;
  - `tests/sectionClip.test.ts`: the caps;
  - the fixture's rerun.
  - DY's search script is gone. Rebuild one from the steps in QUESTIONS 180 if the arteries' or veins' proposed colours fail.
- `git checkout tests/golden` also restores `tests/golden/harness.ts`. To preview the goldens, copy them first and restore only the `.json` files.
- Gates later in M21: the duct membership goldens (EB), the user bench (EC).
