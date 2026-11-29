# Handoff — written 2026-11-29 at the end of M15 CH

## Next session
CI (design): `STATUS.md` rewritten for the platform: the new-system checklist, the descriptor reference, the generated edge-type table (plan step 7, decision 6). Done when: `STATUS.md` rewritten; `npm run docs:tables -- --check` in `npm run check`.

## State
- Last commit: M15 CH (screenshot pairs, `scripts/curve-spike/`, `REPORT-curve-spike.md`)
- `npm run check`: pass (904 tests)
- Open fan-out work: none

## Waiting on the user
- QUESTIONS 140: still open. CH took the default (the 22 lung and heart vessels are left out of the pictures by name, and the limb is framed laterally of the rib cage; the numbers keep them). If the user wants them drawn, change `THORACIC` in `scripts/curve-spike/views.ts` and re-run `shots.ts`.

## Things the next session must know
- The curve spike verdict is 8 sides (recorded in `assets/audit/REPORT-curve-spike.md`).
- Re-running the screenshots needs `.cache/curve-spike/packed/` (CG's command in the plan notes, about 5 min), then `npx tsx scripts/curve-spike/shots.ts` (about 2 min).
- QUESTIONS: the next is 141. Kill stale `vite preview` servers before Playwright.
