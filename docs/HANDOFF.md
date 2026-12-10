# Handoff: written 2026-12-10 after the M21 handover

## Next session
DW (design): generic curve settings per LOD (`curves.high` / `curves.low` in `build.json`, the old single block still valid) and centreline samples (every 5 mm plus the ends) from the curve stage. Prove both on the organs and the synthetic curve tests. Plan: `docs/PLAN-milestone-21.md`.
Done when: the organs' models are identical (`npm run models:parity`); `npm run test:blender` passes; samples are written (plan decision 3: in the manifest, or a sibling file if too large).

## State
- M20 is done, merged (#44) and frozen at `2b98cd5`; `/m20/` was confirmed live by the user. `deploy/pages.json` `current` is 21; `README.md` has the M21 row.
- `docs/PLAN-milestone-21.md`: sessions DW–EC, the exit criteria and plan decisions 1–6.
- The branch `claude/keen-clarke-32a10a` was restarted from `main` after the merge.
- QUESTIONS: 1–168, the next is 169.

## Waiting on the user
- Plan decisions 1–6 (say if any should change).
- QUESTIONS 160, 162–168 have defaults; nothing is blocked on them.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first (DW runs Blender).
- Gates in M21: the heart report-back (DY), the duct membership goldens (EB), the user bench (EC).
- `docs/batches/DU/` is M20's record of the lymph-node brief; DW can leave it.
