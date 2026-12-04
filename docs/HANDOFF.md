# Handoff — written 2026-12-04 at the end of M17 session CU

## Next session
**Session CV** ("begin session cv", plan step 2, design): the generic `npm run adjacency` (decision 6, "best judgement, no mistakes"):
- the script, its lib, the report with the spec's sanity checks, and the overrides file;
- `-- --check` in `npm run check`, and a fixture test;
- run for the organs: `assets/build/adjacency-organs.json` and `REPORT-adjacency.md` committed;
- every missing expected neighbour in QUESTIONS (from 154).
The goldens stay unchanged.

## State
- CU done:
  - the transitive tier step;
  - the `byField` tree builder;
  - presets with a `group`;
  - all proven on the fixture.
- The plan now holds your answers: one golden checkpoint at DA (decision 2), adjacency by best judgement (6), labels for the topmost visible structure in a new session **DB** (10). The wrap-up is **DC**.
- `npm run check` passes (973 Vitest tests; goldens unchanged). Playwright: the fixture project, `layers.spec.ts` and `announce.spec.ts` pass.

## Things the next session must know
- CX, CY and CZ end green except for golden differences, which must all be on organ IDs (decision 2); DA approves them all.
- Adjacency reads the committed high-LOD models (no Blender). The source layers are named by the system's content half, so the script names no layer.
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- The fixture registry carries the real systems; the demo now has a preset (`gears`), so fixture preset lists have three entries.
- QUESTIONS: the next is 154.
