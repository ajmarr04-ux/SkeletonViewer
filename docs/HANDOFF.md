# Handoff — written 2026-12-03 in M16 session CS (paused at its checkpoint)

## Next step
**CS's checkpoint:** the user approves the new region entries in `tests/golden/regions.json` (summary in the plan's CS notes). On approval: `npm run golden -- --write --force`, `npm run check` must pass in full, commit, push, tick CS. Then **CT** ("begin session ct"): the wrap-up (fresh-clone check, Playwright both projects, perf-load, bench-container, STATUS note, `/m16/`).

## State
- Membership written (`located-in.json`, `REPORT-regions.md`), perineum limited to the musculoskeletal system, docs tables and the fixture regenerated.
- `npm run check`: fails only on the regions golden. Everything else passes (tsc, 961 Vitest tests, check-models, volumes and membership checks, validate-content, attachments, docs tables).
- Playwright: `regions.spec.ts` and `layers-debug.spec.ts` were run in CS: 20 passed. The other specs run in CT.

## Things the next session must know
- The Vite **dev** server fails on `virtual:skeleton-graph` ("Failed to resolve import …/content/cartilage"); use `npx vite build` + `npx vite preview`.
- 4 organ structures have no region until M17 (ileum, caecum, rectum, anal canal).
- QUESTIONS: the next is 154.
