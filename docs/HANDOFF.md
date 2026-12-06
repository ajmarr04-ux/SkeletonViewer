# Handoff — written 2026-12-06 at the end of M18 session DD

## Next session
**M18 session DE** (design): rendering. Three.js local clipping on every batch material (solid, ghost, outline, patch, the fixture's, the debug layer view) with one shared `Plane` from `sectionPlaneOf(useViewer.getState())`; `DoubleSide` on the solid materials only while a section is on; the back-face cap branch in `src/scene/material.ts` (the layer colour darkened, lit flat with the plane's normal, the pattern computed on the plane); a `?debug` pixel probe and an e2e that cuts a closed bone; draw calls unchanged. Plan `docs/PLAN-milestone-18.md`, step 2, decisions 6–8. Trigger: "begin session de".

## State
- DD done: `src/state/section.ts`, the store slice, `cut=`/`cutlock=` in the URL, the keys, the announcements, region boxes in the index (`regionBounds`). Nothing is drawn yet: a section is state only.
- `npm run check` passes; goldens unchanged; main chunk 501.1 kB (budget 509.5).

## Things the next session must know
- Plan decision 3 changed in DD: the whole-body bounds are the union of the fine region volumes (the DD notes say why).
- With the section Off, nothing may change: keep `clippingPlanes` empty and the solid materials `FrontSide` then (three.js compiles a separate programme only while planes are set).
- The section keys are handled in `CameraRig`'s `onKeyDown`, not `runKey`.
- Label e2e tests that check which labels show must wait for `window.__viewer.labelsAnchored()` (needs `?debug`).
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- QUESTIONS: the next is 158.
