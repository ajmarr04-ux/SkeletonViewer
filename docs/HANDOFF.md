# Handoff — written 2026-12-08 at the end of M18 session DG

## Next session
**M18 session DH** (routine, the wrap-up): `npm run check` in a fresh clone (`node_modules` symlinked); Playwright, both projects, in the background with a log grep; `perf-load` and `bench-container` against M17 (section Off for parity; a section on, with `EVERY=1`, reported); draw calls with everything on, a muscle at tier 2 and a section on (under 20); the main-chunk size (≤ 509.5 kB); the ADDING-A-SYSTEM findings for M19 collected in the plan's notes; a short M18 note in `STATUS.md`; the exit criteria; then the PR when the user asks, and the `/m18/` snapshot and README link after the merge. Plan `docs/PLAN-milestone-18.md`, step 5. Trigger: "begin session dh".

## State
- DD: section state, URL, keys, announcements. DE: clipping and caps. DF: the toolbar Section control, picking/hover/labels on the kept side, the legend and screenshot rows. DG: `REPORT-sections.md`, presets with a region and a section ("Thorax in section", the fixture's "Springs in section"), the liver e2e.
- `npm run check` passes; goldens unchanged.

## Things the next session must know
- ADDING-A-SYSTEM findings so far (for M19): a preset may now set another system's layers as context, and may carry `region` and `section` (DG notes); the hole report needs nothing from a new system beyond its manifest's `cleanup` rows.
- `presetOf(modes, view)` takes the store's `grp`, `reg`, `section` and `sectionLock`; a bare string is still the group.
- In e2e tests, keys like `,` and `.` don't reach the canvas while a popover (Layers) has focus; use `__viewer.setSection(cut)`.
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`. The Playwright webServer rebuilds `dist/` at its start.
- QUESTIONS: 158 is new (holes left open in the organs, seen in a cut); the next is 159.
