# Handoff: written 2026-12-24 after M25 session EZ (every nerve written)

## Waiting on the user
- **The goldens of EZ:** `tiers` 275, `panels` 273 and `regions` 18 entries, nerves only (plan, EZ notes). Until approved and written, `npm run check` fails on those three snapshots and the 4 graph tests that read `tiers.json`.
- Then nothing blocks FA. The plan's differences 3 and 4 and its five decisions are defaults the user may change.
- A reviewer who knows the anatomy should check the 21 drawn nerves (QUESTIONS 204).
- With defaults, QUESTIONS 213, 212, 211, 210, 209, 208, 207, 203, 200, 199, 198, 197, 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** Every golden change is shown to the user first.

## Next session
**FA** (design, no subagents): the nerves' real panels, search fields, the tree by trunk (following `branchOf`'s first entry) and the six presets (plan, exit criteria; `SPEC-nervous.md` §5.5). The cardiovascular system's `panel.ts`, `search.ts` and `system.ts` are the model. Write approved goldens first. Its own golden changes go to the user; update the e2e section and system lists.

## State
- `m24` is frozen at `52211f6`, `"current": 25`. The nervous system has one layer, `nerves` (code `n`): geometry, placeholder panels, edge types, schemas and tier rules; all 311 content files, `reviewed: false`.
- 311 IDs; edit the left and midline files, then `npm run content:mirror`; the vagus and recurrent laryngeal nerves are written by hand on both sides.
- Everything at high is 2,993,578 triangles, 6 k under the 3.0 M desktop budget. Main chunk 520.2 kB of 533.
- QUESTIONS: 1–213, the next is 214.

## Things the next session must know
- A layer's ghosts may stop below the slider (`colour.ghostMax`; the nerves at 0.25). A new light layer needs the same check: `ghostSweep` in `tests/colourVision.test.ts` fails with the range.
- The drawn nerves were fitted to the committed models. After a change to those, run `npm run draw-nerves`, then `npm run nerve-ids`.
- **A panel change needs the e2e run, not only the goldens.** EM's new sections broke two section lists in `tests/e2e/attached.spec.ts`, and only EQ's full run found it. Search `tests/e2e/` for the headings when a panel changes.
- Cavity precedence needs `yieldsToCavity` on the region that gives way: `cranium` has it since ES, and the perineum lost it.
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
