# Handoff — written 2026-12-08 at the end of M18 session DH

## Next session
M18 is done except hosting. When the user asks: open the PR for `claude/keen-clarke-32a10a` (M18, sessions DD to DH). After the merge, the **M19 handover** (CLAUDE.md "Milestone handover"): freeze `m18` in `deploy/pages.json` at the merge commit, set `current` to 19, confirm `/m18/` is live with the user and tick it in the plan and README, then write `docs/PLAN-milestone-19.md` from `SPEC-organs.md` §11 M19 (polish and measurement: the user bench gate, stencil capping only if justified, axe and keyboard on the new UI, announcements, the STATUS and ADDING-A-SYSTEM rewrites).

## State
- M18 exit criteria all ticked except "Hosted copy is live". `npm run check` passes in a fresh clone; Playwright 221/222 with the one race fixed (4/4 after); main chunk 504.7 kB; perf-load and bench match M17 with the section Off; 11 draw calls with every layer on, a muscle at tier 2 and a section on.

## Things the next session must know
- The ADDING-A-SYSTEM findings for M19 are in the plan's DH notes (and M16 CT, M17 DC).
- A section roughly halves the frame rate under SwiftShader (double-sided solids, clip test per fragment); the M19 bench gate on real devices decides whether that matters.
- QUESTIONS 158 (holes left open in the organs, seen in a cut) feeds the M19 stencil-capping decision; the next question is 159.
- `npm run bench-container` takes `SECTION=1` (and `EVERY=1`).
