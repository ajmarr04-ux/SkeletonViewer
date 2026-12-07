# Handoff — written 2026-12-07 at the end of M18 session DE

## Next session
**M18 session DF** (design): interaction. The toolbar Section control and slider (modes, position, flip, lock to region), picking on the kept side (the BVH raycast keeps the first hit with `keptBy(sectionPlaneNow(), p)`; tiny-object proxies only if their centre is kept; hover and the labels' anchor raycast use the same filter), labels whose anchors are removed hidden (a section change marks the label view dirty), the screenshot drawing the cut, and a "Section" row in the legend and the screenshot's key. Plan `docs/PLAN-milestone-18.md`, step 3, decisions 9–10. Trigger: "begin session df".

## State
- DD: the section state (`src/state/section.ts`, store, `cut=`/`cutlock=`, keys, announcements, `regionBounds`).
- DE: the section is drawn. `src/scene/sectionClip.ts` (one shared plane, roles cap/clip/outline), `src/scene/Section.tsx`, the cap branch in `src/scene/material.ts`, the `?debug` hooks `section()`, `pixel()`, `setSection()`, `cutPoint()`; e2e `tests/e2e/section.spec.ts` and the fixture's section test.
- Off is pixel-identical to DD; draw calls 13 on the everything-on view with or without a cut.
- `npm run check` passes; goldens unchanged.

## Things the next session must know
- Picking does **not** respect the plane yet: a click on the removed side still selects (that is DF).
- A cap pixel check must look at a structure with nothing behind its hollow (focus a region where it is alone): otherwise a capless build passes too (DE notes).
- The cap colour is the drawn colour × `CAP_SHADE` (0.4, linear). Caps of bones/ligaments and cartilage/ligaments are ΔE 7.2 apart, accepted with the rule ≥ 7 for caps (`tests/sectionClip.test.ts`).
- The section keys are handled in `CameraRig`'s `onKeyDown`, not `runKey`.
- Label e2e tests that check which labels show must wait for `window.__viewer.labelsAnchored()` (needs `?debug`).
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`. The Playwright webServer rebuilds `dist/` at its start.
- QUESTIONS: the next is 158.
