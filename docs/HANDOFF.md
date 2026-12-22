# Handoff: written 2026-12-22 after the M24 planning

## Waiting on the user
- Nothing blocks session ER. The spec's checkpoints come as the sessions reach them: the mapping report with the missing nerves (ER), the regions and their golden list (ES), the nerves' colour and ghost option (EU).
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** The cardiovascular one (2026-12-18) ended with M23. Every golden change is shown to the user first.

## Next session
**ER (design): the nerve mapping.** Read `docs/PLAN-milestone-24.md` (with its table of differences between the spec and the build), `SPEC-nervous.md` §3 and §4.1, and `docs/HANDOVER-M23.md` §6. Copy the vessels: `src/systems/cardiovascular/mapping/generate_vessel_ids.py` and `tests/vessel-ids.test.ts`. End with the report-back: counts, the defect table, the missing list (D3).

## State
- M23 is frozen at `bc06f3e`, `"current": 24`. No app code has changed since M23.
- Main chunk 517.8 kB; `npm run check-main-chunk` still holds 519.7. ET raises it to 533 (D8).
- QUESTIONS: 1–196, the next is 197.

## Things the next session must know
- **A panel change needs the e2e run, not only the goldens.** EM's new sections broke two section lists in `tests/e2e/attached.spec.ts`, and only EQ's full run found it. Search `tests/e2e/` for the headings when a panel changes.
- Cavity precedence needs `yieldsToCavity` on the region that gives way; `cranium` doesn't have it yet (ES).
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
