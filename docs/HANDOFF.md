# Handoff — written 2026-11-29 at the end of M15 CG

## Next session
CH (routine): the curve spike's screenshot pairs and `assets/audit/REPORT-curve-spike.md` (plan step 6, decision 5). `scripts/curve-spike/shots.ts`: source and each setting (6, 8, 12 sides) from the same camera, three.js lighting in Chromium through Playwright, two views (the whole left upper limb; a close-up of the cubital fossa), PNGs at deviceScaleFactor 2 in `assets/audit/curve-spike/`. The report: triangles, sizes, the screenshot pairs, projected totals, the rules (from CG's notes and `assets/audit/curve-spike.json`).
Done when: the report and PNGs are committed; nothing in `public/`; `npm run check` passes; **checkpoint: the user looks at the pairs** (the session ends there).

## State
- Last commit: M15 CG (curve measurements, `rebuild_curves.py`)
- `npm run check`: pass
- Open fan-out work: none

## Waiting on the user
- QUESTIONS 140: should CH's screenshots leave out the 22 left-lung and heart vessels that the shoulder box pulls into `upper_limb_left`? (CG kept them in the numbers, as the rule says; the default for CH is to frame the limb so they're off-screen or cropped, and say so in the report.)

## Things the next session must know
- `.cache/curve-spike/` doesn't survive the container. Re-create the region files first: `bash scripts/setup-blender.sh`, then the command in CG's notes (`docs/PLAN-milestone-15.md`, about 5 min, run in the background). Files: `.cache/curve-spike/packed/upper_limb_left-{artery,vein,nerve}-{source,6,8,12}.glb` (meshopt; the screenshots load these, so the quantisation shows). Each node is a source object name, already in world space, glTF Y-up; the left limb is at +X.
- The numbers for the report are in `assets/audit/curve-spike.json` (`totals`, `files`, `meshes`, per-object `objects`) and CG's tables; don't re-derive them by hand.
- The packed files carry no COLOR_0 and no material; give them one plain material under `src/scene/Lighting.tsx`'s lights (import the lighting setup, don't copy it, if that's practical from a standalone page).
- QUESTIONS: the next is 141. Kill stale `vite preview` servers before Playwright.
