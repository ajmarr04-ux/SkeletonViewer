# Handoff — written 2026-12-03 at the end of M16 session CQ

## Next step
**Session CR** (`docs/PLAN-milestone-16.md` step 7): the 7 new fine regions, fitted round anchor organs, and the body map. Ends at the checkpoint: the user approves the region list and a `?debug&regions` screenshot. Trigger: "begin session cr".

## State
- CQ is done: the organs system is registered (layers `organs` `o`, `membranes` `p`, Off by default, placeholder panels, no tier rules), both layers built and committed, provisional membership committed, goldens approved and written.
- `npm run check` passes in full (960 Vitest tests; `validate-content` has 2 expected warnings: organ content pending M17).
- Playwright not run in CQ (`tests/e2e/layers-debug.spec.ts` was updated for the two new files and is untested): run it in CR.

## Things the next session must know
- Organs' provisional membership: lungs, trachea, oesophagus and pleura in `anterior_neck`, colon and jejunum in `pelvis`; 54 not admitted, 5 not placed (liver, ileum, caecum, rectum, anal canal). CR's cavity regions fix this; CS re-runs `npm run regions` and asks the user to approve the new `regions.json` golden entries (the 10 region entries that gained organ members in CQ will change again).
- `regions:volumes` reads `fit` anchors through the index since CP, so CR's regions can be fitted round organ IDs.
- Membranes colour is `#8faae0` (approved); the colour-by-region pause (`pausesRegionColours`) and the `layers=` default-system rule (`formatLayers`) are in from CQ.
- `contentPending: "M17"` on both organ content halves: M17 removes it once the files exist.
- QUESTIONS: the next is 154 (none added in CQ).
