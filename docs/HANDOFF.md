# Handoff: written 2026-12-22 after M24 session EV (the milestone's end)

## Waiting on the user
- **The merge.** Milestone 24 is ready; open the pull request and merge only when the user says so.
- After the deploy, the user confirms that https://ajmarr04-ux.github.io/SkeletonViewer/m24/ is live.
- A reviewer who knows the anatomy should check the 21 drawn nerves (QUESTIONS 204).
- With defaults, QUESTIONS 207, 203, 200, 199, 198, 197, 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** Every golden change is shown to the user first.

## Next session
**Milestone 25** (the nerves' relationships, content and "Nerve supply" on the muscles' panels), only after the merge and the user's confirmation. Its first session does the handover in `CLAUDE.md`: freeze `m24` at the merge commit, `"current": 25`, tick M24's last exit criterion, update `README.md`, and write `docs/PLAN-milestone-25.md` from `SPEC-nervous.md` §5, §7 and §11. `docs/HANDOVER-M23.md` has the innervation match figures.

## State
- `"current": 24`; `m23` is frozen at `bc06f3e`. The nervous system has one layer, `nerves` (code `n`), geometry only.
- `npm run check` passes in a fresh clone (1,295 tests); the full Playwright run passes (283).
- Everything at high is 2,993,578 triangles, 6 k under the 3.0 M desktop budget. Main chunk 520.2 kB of 533.
- QUESTIONS: 1–207, the next is 208.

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
