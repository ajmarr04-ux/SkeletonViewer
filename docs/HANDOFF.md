# Handoff: written 2026-12-23 after M25 session EX (the nerves' seeds, brief and examples)

## Waiting on the user
- **The goldens of EX:** `tiers` 9, `panels` 7 and `regions` 6 entries, all from the nerves' new files (plan, EX notes). Until approved and written, `npm run check` fails on those three snapshots and the 4 graph tests that read `tiers.json`.
- Then nothing blocks EY. The plan's differences 3 and 4 and its five decisions are defaults the user may change.
- A reviewer who knows the anatomy should check the 21 drawn nerves (QUESTIONS 204).
- With defaults, QUESTIONS 207, 203, 200, 199, 198, 197, 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** Every golden change is shown to the user first.

## Next session
**EY** (routine, 1 `content-writer`): the pilot, batch P (31 nerves) of `docs/batches/EX/items.json` with `docs/batches/EX/BRIEF.md`. Check every file, fix the brief, record the tokens. Its files change the nerves' goldens again: list them for the user.

## State
- `m24` is frozen at `52211f6`, `"current": 25`. The nervous system has one layer, `nerves` (code `n`): geometry, placeholder panels, edge types, schemas and tier rules; 7 content files (3 ganglia, 4 example nerves).
- 311 IDs; 156 left and midline files to write (45 major).
- Everything at high is 2,993,578 triangles, 6 k under the 3.0 M desktop budget. Main chunk 520.2 kB of 533.
- QUESTIONS: 1–208, the next is 209.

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
