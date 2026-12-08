# Handoff — written 2026-12-08 at the end of M19 session DI

## Next session
**The user bench gate** (not a Claude session): merge this branch to `main` (the PC links need DI's `?bench&budget=`), wait for the Deploy run, then run the six links in `docs/PLAN-milestone-19.md` (DI notes, "Instructions for the user") on the PC and the iPhone (Low Power Mode off) and paste the figures back; optionally answer QUESTIONS 158.

Then **M19 session DJ** (design): record the figures in the plan's DJ notes and STATUS §12, decide the desktop budget (decision 4: 2.0 M if PC 1 holds ≥ 71.3 fps median, 5th pct ≥ 90 % of it) and stencil capping (decision 5). Trigger: "begin session dj" with the figures.

## State
- `deviceBudget` reads `?budget=` with `?debug` or `?bench` (`src/scene/budget.ts`, tested).
- `DEVICE=m19 npm run bench-container` runs the six links in the container; `DEVICE=m19 DEVICE_BASE=<url> npx tsx scripts/bench-container.ts` prints them. (Not `DEVICE=organs`: the registry isolation test refuses a system ID in `scripts/`.)
- Thorax with every layer at low: 172,167 triangles (pinned in `tests/budget.test.ts`); exit criterion ticked.
- Container figures for the six links are in the DI notes.

## Things the next session must know
- If DJ raises `DESKTOP_BUDGET` to 2.0 M, `tests/budget.test.ts` ("everything on is over the desktop budget: the governor caps") and `tests/e2e/budget.spec.ts` change with it.
- QUESTIONS: the next is 159.
