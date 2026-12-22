# Handoff: written 2026-12-22 after M24 session ES (the new body regions), at the region checkpoint

## Waiting on the user
- **The region checkpoint blocks ET.** The user approves the two new regions, the 111 changes in `docs/batches/ES/changes.md` and the choices in QUESTIONS 205. On a yes: `npm run golden -- --write --force` (only `regions.json` may change), `npm run check`, tick the exit criterion, commit.
- A reviewer who knows the anatomy should check the 21 drawn nerves (QUESTIONS 204).
- With defaults, QUESTIONS 203, 200, 199, 198, 197, 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** Every golden change is shown to the user first.

## Next session
**ET: register the nervous system with the `nerves` layer**, once the regions are approved. Read `docs/PLAN-milestone-24.md` (the ET row, the ES, ERD and ER notes) and the spec sections the row names. Take `nervous` out of `plannedSystems`.

## State
- M23 is frozen at `bc06f3e`, `"current": 24`. No app code has changed since M23; ES changed only region data; ER added the audit and the mapping; ERD the 21 nerves we drew (`content/nerves/drawn.json`) and the build step that takes them. The nervous system isn't registered (ET).
- Main chunk 517.9 kB; `npm run check-main-chunk` still holds 519.7. ET raises it to 533 (D8).
- QUESTIONS: 1–205, the next is 206.

## Things the next session must know
- The drawn nerves were fitted to the committed models. After a change to those, run `npm run draw-nerves`, then `npm run nerve-ids`.
- ET's jobs for them (the `drawn` field, the panel note, `ATTRIBUTION.md`, a coarser high angle to stay under 3.0 M) are in the plan's ERD notes.
- `assets/audit/nervous.json` covers all of collection 7, brain included (`place`), with triangle counts at five curve settings for ET.
- **A panel change needs the e2e run, not only the goldens.** EM's new sections broke two section lists in `tests/e2e/attached.spec.ts`, and only EQ's full run found it. Search `tests/e2e/` for the headings when a panel changes.
- Cavity precedence needs `yieldsToCavity` on the region that gives way: `cranium` has it since ES, and the perineum lost it.
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
