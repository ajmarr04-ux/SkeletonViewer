# Handoff: written 2026-12-20 at the end of M22 EI (QUESTIONS 190 done)

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186, 180 (190 was answered (a) and done on 2026-12-20).

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking, until the end of the cardiovascular work (the exact wording is in the plan's "Nothing else changes"). Count and list them in the session notes, and stop for the user if any other system's entry changes.

## Next session
**EJ** (design): panels, tree (arteries and veins grouped by region, then by trunk; the heart by chambers and valves), search and the six presets for the cardiovascular kinds (`SPEC-circulatory.md` §6, §11 M22). The heart's panels are still the placeholder's Summary.
Done when: panel and tree tests pass; the presets are in `tests/layers.test.ts`; goldens are listed (cardiovascular-only changes may be written under the standing approval).

## State
- EI: the right side (255 mirrored, 19 by hand, `handWrittenTwins` on both vessel layers), 25 synonyms, `contentPending` removed from both vessel layers. QUESTIONS 190 is done: the unsuffixed thigh artery is now `descending_branch_of_lateral_circumflex_femoral_artery_right` (631 IDs). Every vessel is written, and `npm run check` passes.
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
