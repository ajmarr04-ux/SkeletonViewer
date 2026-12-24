# Handoff: written 2026-12-24 after M25 session FB (Nerve supply on the muscles' panels)

## Waiting on the user
- **The goldens of FB (D9's gate):** `panels` 424 entries (each only gains "Nerve supply": `docs/batches/FB/panels-change.md`) and `regions` 39 (24 armpit and thigh vessels, 15 regions' lists). Until approved and written, `npm run check` fails on those two snapshots.
- **QUESTIONS 215:** "Nerve supply" on the organs' and teeth's panels too (58 more)? Recommended.
- QUESTIONS 214: other vessels partly in a limb's box (gluteal, suprascapular and others) are left as they were.
- A reviewer who knows the anatomy should check the 21 drawn nerves (QUESTIONS 204).
- With defaults, QUESTIONS 213, 212, 211, 210, 209, 208, 207, 203, 200, 199, 198, 197, 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** Every golden change is shown to the user first.

## Next session
**FC** (routine, no subagents): wrap-up of M25 (plan, FC row and exit criteria): nerves e2e for the tiers, a plexus at tier 2 under 20 draw calls, main chunk, `STATUS.md`, `npm run check` in a fresh clone, the full Playwright run (about 27 min, in the background), then the PR when the user asks. Write approved goldens first. To look at: the limb presets don't zoom to the limb (the vessels' ones don't either).

## State
- `m24` is frozen at `52211f6`, `"current": 25`. The nervous system has one layer, `nerves` (code `n`): geometry, content (all `reviewed: false`), relationships, tier rules, panels, search, tree and presets.
- 311 IDs; edit the left and midline files, then `npm run content:mirror`; the vagus and recurrent laryngeal nerves are written by hand on both sides.
- Everything at high is 2,993,578 triangles, 6 k under the 3.0 M desktop budget. Main chunk 521.3 kB of 533.
- QUESTIONS: 1–215, the next is 216.

## Things the next session must know
- A layer's ghosts may stop below the slider (`colour.ghostMax`; the nerves at 0.25). A new light layer needs the same check: `ghostSweep` in `tests/colourVision.test.ts` fails with the range.
- The drawn nerves were fitted to the committed models. After a change to those, run `npm run draw-nerves`, then `npm run nerve-ids`.
- **A panel change needs the e2e run, not only the goldens.** EM's new sections broke two section lists in `tests/e2e/attached.spec.ts`, and only EQ's full run found it. Search `tests/e2e/` for the headings when a panel changes.
- Cavity precedence needs `yieldsToCavity` on the region that gives way: `cranium` has it since ES, and the perineum lost it.
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- **A limb region gives way to a cavity,** so a structure that leaves the pelvis or passes the axilla drops out of the limb's view: check `located-in.json` before a preset relies on a region.
- Another preset means more Tab stops: the two caps in `tests/e2e/keyboard.spec.ts` (30) are the ones that fail.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
