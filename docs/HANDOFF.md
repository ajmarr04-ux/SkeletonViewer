# Handoff — written 2026-12-07 at the end of M18 session DF

## Next session
**M18 session DG** (routine): `REPORT-sections.md` (decision 13: `npm run sections:report`, a generic script listing every structure on every registered layer whose manifest row has `nonManifoldEdges > 0`, by layer, with the count and high-LOD triangles; `-- --check` in `npm run check`), the "Thorax in section" preset (decision 11: `PresetDescriptor` gains optional `region` and `section`; organs On, bones and muscles Ghost, membranes Off, Thorax focused, coronal at 0.5, locked; applied as one announced action; proven on the fixture), and the e2e of decision 12 (organs On, transverse through the abdomen at the liver, click the cut liver: first the liver, then a segment). Plan `docs/PLAN-milestone-18.md`, step 4. Trigger: "begin session dg".

## State
- DD: section state, URL, keys, announcements. DE: clipping and caps. DF: the toolbar Section control, picking/hover/labels on the kept side, the legend and screenshot rows.
- `npm run check` passes; goldens unchanged.

## Things the next session must know
- Rays that must ignore the removed side go through `clipRayToSection(raycaster)` after setting the ray and `far`; points go through `keptBySection(p)` (`src/scene/sectionClip.ts`). A click on a cap picks the structure it belongs to.
- For the liver e2e (decision 12): `?debug` hooks `setSection(cut)`, `cutPoint(id)`, `pick(x, y)`, `box(id)`, `project(p)`; `tests/e2e/section.spec.ts` has `transverseAt(page, y)` (the `t` position for a height) and `tests/e2e/sectionCheck.ts` has `cutThrough`.
- A cap pixel check must look at a structure with nothing behind its hollow (focus a region where it is alone).
- From Off, `C` (and choosing a mode) opens a new section at 0.5; the position and flip carry over only between modes.
- Label e2e tests that check which labels show must wait for `window.__viewer.labelsAnchored()` (needs `?debug`).
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`. The Playwright webServer rebuilds `dist/` at its start.
- QUESTIONS: the next is 158.
