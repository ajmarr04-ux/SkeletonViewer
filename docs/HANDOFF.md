# Handoff: written 2026-12-24 after M26 session FG

## Waiting on the user
- **The goldens of FG** (`docs/batches/FG/goldens.md`): 345 new structures; no existing entry changes but for the new layer beside it. After the approval: `npm run golden -- --write --force`, and 2356 → 2701 in `tests/graphTiers.test.ts`. Until then `golden.test.ts` and that one count fail.
- QUESTIONS 227 (region places fixed by hand) and 228 (floating specks) have defaults. QUESTIONS 224 (geometry inside the dura and cord taken away), 225 and 226 have defaults; report `docs/batches/FE/report.md`.
- QUESTIONS 223: whether the best known structures the source lacks get no-mesh IDs in M27.
- QUESTIONS 214: other vessels partly in a limb's box (gluteal, suprascapular and others) are left as they were.
- A reviewer who knows the anatomy should check the 21 drawn nerves (QUESTIONS 204) and the five renamed meshes (216–219).
- With defaults, QUESTIONS 213, 212, 211, 210, 209, 208, 207, 203, 200, 199, 198, 197, 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** Every golden change is shown to the user first. FG's is waiting (above).

## Next session
**FH** (design, no subagents, ends at a real stop): the depth file, "Peel to see", the sweep over every buried part, the natural colours, and the checkpoint's pictures (D4, D2). Read the FE, FF and FG notes in the plan first (`hidden` ≥ 0.98 for the sweep, `depth` and its file go in together, `parentOf.childKind` takes one kind only). No brain content before the user approves the visibility rule.

## State
- `m25` is frozen at `0fb0223`, `"current": 26`. The nervous system has two layers: `neuraxis` (code `e`: geometry and placeholder panels, M26) and `nerves` (code `n`): geometry, content (all `reviewed: false`), relationships, tier rules, panels, search, tree and presets.
- 311 IDs; edit the left and midline files, then `npm run content:mirror`; the vagus and recurrent laryngeal nerves are written by hand on both sides.
- Everything at high is 3,323,380 triangles, over the 3.0 M desktop budget (the governor draws the muscles at low there until D7, FJ); the head at low is 422 k of the phone's 450 k. Main chunk 524.3 kB of 533.
- QUESTIONS: 1–228, the next is 229.

## Things the next session must know
- The depth peel is per layer since FF: `depth` in `layer.ts` plus `depthFile` in `content.ts`; store `depths`, setter `setLayerDepth`.
- A layer's ghosts may stop below the slider (`colour.ghostMax`; the nerves at 0.25). A new light layer needs the same check: `ghostSweep` in `tests/colourVision.test.ts` fails with the range.
- The drawn nerves were fitted to the committed models. After a change to those, run `npm run draw-nerves`, then `npm run nerve-ids`.
- The full Playwright run takes 16 min with `--workers 3`. To check a fresh clone faster, run Vitest beside the other steps of `npm run check`.
- **A panel change needs the e2e run, not only the goldens.** EM's new sections broke two section lists in `tests/e2e/attached.spec.ts`, and only EQ's full run found it. Search `tests/e2e/` for the headings when a panel changes.
- Cavity precedence needs `yieldsToCavity` on the region that gives way: `cranium` has it since ES, and the perineum lost it.
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- **A limb region gives way to a cavity,** so a structure that leaves the pelvis or passes the axilla drops out of the limb's view: check `located-in.json` before a preset relies on a region.
- Another preset means more Tab stops: the two caps in `tests/e2e/keyboard.spec.ts` (30) are the ones that fail.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
