# Handoff — written 2026-12-02 at the end of M16 session CQ (paused at its checkpoint)

## Next step
**CQ's checkpoint:** the user approves the new IDs' golden entries (and the changes to existing entries listed below). On approval, in a session with permission to write goldens: `npm run golden -- --write --force`, then `npm run check` must pass in full, commit, push, tick CQ in the plan. Then CR.

## State
- Last commit: M16 CQ (organs system registered, both layers built, provisional membership); goldens not written.
- `npm run check`: **fails only on the goldens** (`tests/golden.test.ts` 6, and `tests/graphTiers.test.ts` "covers every ID the golden holds", which reads `tiers.json`). Everything else passes: tsc, 953 Vitest tests, both `check-models` runs (six real files), `regions:volumes`/`regions:membership -- --check`, `validate-content` (2 warnings: organ content pending M17), attachments, docs tables.
- Playwright not run this session (`tests/e2e/layers-debug.spec.ts` was updated for the two new files and is untested).

## Waiting on the user
1. The golden entries (summary in the plan's CQ notes): 112 new IDs in panels, tiers, tree and regions (provisional regions); existing entries changed only by: urls' `state.layers` gaining `organs`/`membranes` "off" (every address and serialised URL identical); search `pelvis` gaining the two renal pelves after the hip bones; tree level-1 `size` 6 → 8 and the two roots appended to `rows:initial`/`rows:order`; ten region entries gaining organ members.
2. The membranes colour `#8faae0` (light blue) instead of the spec's cream `#e3d6b4`, which fails against the bone ivory.
3. The colour-by-region pause and the `layers=` format rule, both pulled forward because registration needed them.

## Things the next session must know
- Candidate goldens were computed into the scratchpad by a throwaway Vitest file importing `tests/golden/harness.ts` builders and `formatGolden`; nothing under `tests/golden/` was touched.
- Organs' provisional membership: lungs, trachea, oesophagus and pleura in `anterior_neck`, colon and jejunum in `pelvis`; 54 not admitted, 5 not placed (liver, ileum, caecum, rectum, anal canal). CR's cavity regions fix this; CS re-runs `npm run regions` and asks again.
- `contentPending: "M17"` on both organ content halves: M17 removes it once the files exist.
- QUESTIONS: the next is 154 (none added in CQ).
