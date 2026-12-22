# Handoff: written 2026-12-22 after M24 session ER

## Waiting on the user
- **D3 (QUESTIONS 201, 202): do the missing nerves get entries with no model?** The mapping has the spec's 18 and 10 more, left and right (56 IDs). If the user wants fewer, edit `MISSING` in `generate_nerve_ids.py` (and `content/nerves/major.json` if it names one), run `npm run nerve-ids`, and fix the counts in `tests/nerve-ids.test.ts`. `GROUP_PARENT` uses the mandibular nerve and the two cords.
- **QUESTIONS 204: draw the missing nerves ourselves?** The user asked for it; three were tried (`src/systems/nervous/mapping/pilot/`, pictures in `docs/batches/ER/`). If yes, plan a session before ES (the regions place nerves by their centrelines) with a way for the build to take our curves, the "drawn for this app" note and the attribution line.
- With defaults, QUESTIONS 203, 200, 199, 198, 197, 194, 193, 192, 191, 189, 187, 186.

**No standing golden approval.** Every golden change is shown to the user first.

## Next session
**ES: the cranial cavity and vertebral canal regions** (D5, D6), once D3 is answered. Read `docs/PLAN-milestone-24.md` (the difference table, the ES row, the ER notes) and the spec sections the row names. It ends with a golden list for the user.

## State
- M23 is frozen at `bc06f3e`, `"current": 24`. No app code has changed since M23; ER added the audit, the mapping, its test and docs. The nervous system isn't registered (ET).
- Main chunk 517.8 kB; `npm run check-main-chunk` still holds 519.7. ET raises it to 533 (D8).
- QUESTIONS: 1–204, the next is 205.

## Things the next session must know
- `assets/audit/nervous.json` covers all of collection 7, brain included (`place`), with triangle counts at five curve settings for ET.
- **A panel change needs the e2e run, not only the goldens.** EM's new sections broke two section lists in `tests/e2e/attached.spec.ts`, and only EQ's full run found it. Search `tests/e2e/` for the headings when a panel changes.
- Cavity precedence needs `yieldsToCavity` on the region that gives way; `cranium` doesn't have it yet (ES).
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
