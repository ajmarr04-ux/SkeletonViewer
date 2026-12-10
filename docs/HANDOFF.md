# Handoff: written 2026-12-10 at the end of M20 DV

## Next session
M20 is finished on the branch `claude/keen-clarke-32a10a`. Before merging, the user (or a session) merges it to `main` after `npm run check` in a fresh clone (CLAUDE.md: git-ignored files can hide failures). Deploy then rebuilds `/m20/`, which follows `main` until frozen.
Then the **M21 handover** (CLAUDE.md "Milestone handover"): freeze `m20` at the merge commit in `deploy/pages.json`, set `current` to 21, confirm `/m20/` is live, then tick "Hosted copy is live" (both lists in `docs/PLAN-milestone-20.md`) and update `README.md`. Write `docs/PLAN-milestone-21.md` from `SPEC-circulatory.md` §11 M21 (the cardiovascular system begins).

## State
- DV done (see the plan's DV notes):
  - lymph batches A and B were written, read in full and fixed; the right side was mirrored;
  - `contentPending` was removed (every lymph structure is written);
  - synonyms were added for 14 lymph IDs;
  - the goldens were approved and written (lymph IDs only).
- `npm run check` passes. Full Playwright run: 231 passed; the 2 failures were stale `End`-key expectations, fixed and passing on re-run. Bench: no regression. Main chunk 508.5 kB (≤ 519.7).
- `STATUS.md` §1–2 are updated for the lymphatic system; the phase's full STATUS / ADDING-A-SYSTEM update is due at M23.
- QUESTIONS: 1–168, the next is 169. 166–168 (DV) have defaults.

## Waiting on the user
- Merging this branch to `main` (and saying when `/m20/` is live).
- QUESTIONS 160, 162–168 have defaults; nothing is blocked on them.

## Things the next session must know
- `docs/batches/DU/` (brief and items) can stay as the record, or be deleted at the handover.
- The tree's last rows are now the lymphatic system's: any e2e that walks the sidebar with `End` must expect `lymph_nodes` (and the cardiovascular system will move it again).
