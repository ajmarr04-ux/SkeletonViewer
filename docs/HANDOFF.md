# Handoff: written 2026-12-22 after M24 session EU (the nerve colour, waiting on the user)

## Waiting on the user
- **D1, the nerves' ghost (QUESTIONS 206).** Recommended: `ghostMax: 0.25` on the nerves' colour (`nerves/layer.ts`). Then empty the nerves' `conflicts` and `ghostSweep` rows and refresh `nearest` in `tests/fixtures/future-colours.json`, fix the pointers in STATUS §10 and `layer.ts`, and close EU.
- A reviewer who knows the anatomy should check the 21 drawn nerves (QUESTIONS 204).
- With defaults, QUESTIONS 203, 200, 199, 198, 197, 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** Every golden change is shown to the user first.

## Next session
Finish EU with the user's answer, then **EV** (the plan's row: the milestone's end).

## State
- M23 is frozen at `bc06f3e`, `"current": 24`. The nervous system is registered with one layer, `nerves` (code `n`), geometry only.
- Everything at high is 2,993,578 triangles, 6 k under the 3.0 M desktop budget.
- Main chunk 520.0 kB of 533.
- QUESTIONS: 1–207, the next is 208.

## Things the next session must know
- The nerves' colour is provisional; its three failing pairs are the `conflicts` of its entry in `tests/fixtures/future-colours.json`, held exactly by `tests/colourVision.test.ts`. EU must empty the list (or the user accepts it).
- The drawn nerves were fitted to the committed models. After a change to those, run `npm run draw-nerves`, then `npm run nerve-ids`.
- **A panel change needs the e2e run, not only the goldens.** EM's new sections broke two section lists in `tests/e2e/attached.spec.ts`, and only EQ's full run found it. Search `tests/e2e/` for the headings when a panel changes.
- Cavity precedence needs `yieldsToCavity` on the region that gives way: `cranium` has it since ES, and the perineum lost it.
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
