# Handoff — written 2026-12-05 at the end of M17 session DB

## Next session
**Session DC** ("begin session dc", plan step 9, wrap-up): the organ e2e of spec §10 (organs On → click a lobe → the lung → click again → the lobe → Show connections → Show neighbours, diaphragm and ribs with bones and muscles On → Back ×3); `npm run check` in a fresh clone (`node_modules` symlinked); Playwright, both projects, in the background with a log grep; `perf-load` and `bench-container` against M16 (organs Off for parity; `EVERY=1` for organs On); the main-chunk size; the ADDING-A-SYSTEM findings from the plan notes; a short M17 note in `STATUS.md`; the `/m17/` snapshot and the README link.

## State
- DA done (all 112 organs-system IDs written, synonyms, sets; goldens approved and written). DB done: labels only for the topmost visible structure (plan notes, DB).
- `npm run check` passes (1,018 tests).

## Things the next session must know
- DB's open point for the user: rib labels around the lungs (anchor at the bounding-sphere centre; plan notes, DB, "Known limit"). Don't change it without the user's answer.
- `polish.spec.ts` "share link … restores the same view" is flaky on the build before DB too (the pose still settling when the link is copied); look at it in DC's Playwright run.
- Label e2e tests that check which labels show must wait for `window.__viewer.labelsAnchored()`.
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- QUESTIONS: the next is 158.
