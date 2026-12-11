# Handoff: written 2026-12-11 at the end of M21 DY

## Next session
DZ (design): region chunking for real layers (plan `docs/PLAN-milestone-21.md`, spec §4.5, STATUS §11):
- one batch per layer, with the chunks merged;
- picking, outlines, sections and the governor;
- tested on the fixture.

Done when: the fixture tests and the new unit tests pass, and the draw calls are unchanged.

## State
- DY is done (see the plan's DY notes):
  - The cardiovascular system is registered with **one layer, `heart`** (code `h`), which changes plan decision 1. The arteries and veins join in EA, with their builds.
  - The models: `public/models/heart-{high,low}.glb` (59,990 / 19,991 triangles), `assets/build/manifest-heart.json`.
  - The report-back: `assets/audit/REPORT-heart.md`, `assets/audit/heart/`.
  - The user approved the goldens (written).
  - The user chose to leave the heart's open shells as they are (QUESTIONS 182).
- The heart's colour is `#d2603c`, with no dim (QUESTIONS 180; not the user's `#803020`, which failed the legend's 3:1). The fixture's widgets' Uniform colour is `#f86808`.
- Checks:
  - `npm run check` passes (1,136 tests);
  - e2e: the full run passes (233);
  - main chunk 509.1 kB (ceiling 519.7).
- QUESTIONS: 1–182, the next is 183.

## Waiting on the user
- QUESTIONS 180 (colour) and 181 (the heart's regions): both have defaults.
- Plan decisions 1–6. Decision 1 changed in DY.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- A registered layer must have a built model, because `check-models`, `regions` and `adjacency` all read it. So the arteries and veins are registered in EA, beside their build.
- A new layer's colour must pass all of these at once:
  - `tests/colourVision.test.ts` (the pairs, the legend's 3:1);
  - `tests/futureColours.test.ts`;
  - `tests/sectionClip.test.ts` (the caps);
  - the fixture's rerun.
  - QUESTIONS 180 describes the search.
- `git checkout tests/golden` also restores `tests/golden/harness.ts`.
- Gates later in M21: the duct membership goldens (EB), the user bench (EC).
