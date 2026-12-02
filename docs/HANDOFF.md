# Handoff — written 2026-12-02 at the end of M16 session CO

## Next session
CP (design): generic region `admits` and `regions:volumes` anchors from any layer, proven on the fixture; `admits` on the existing regions (plan step 5, decision 9).
Done when: `admits` tests pass; `tests/golden/regions.json` and `assets/build/located-in.json` unchanged; `npm run check` green.
CQ follows CP (needs CO, CP and CN's answer, all done after CP).

## State
- Last commit: M16 CO (curve stage, rules in `pipeline_lib.py`, synthetic tests, parity)
- `npm run check`: passes (63 test files, 931 tests); `npm run test:blender`: 11 passed
- Open fan-out work: none

## Waiting on the user
- Nothing from CO. Plan decisions 1–10 in `docs/PLAN-milestone-16.md` still built as written unless told otherwise.

## Things the next session must know
- `curves` block in `build.json`: `{ sides, maxAngle, cap, fillCaps, boundsTol }` (`boundsTol` is new, CO notes); organs should use `{ 8, 10, 10000, true, 0.0005 }`.
- For CQ: the 39 curve IDs build to 44,972 triangles; the pancreatic ducts and oesophagus keep internal non-manifold edges (560/144/96), logged, not fixed.
- For CQ: the stomach's 78-edge window and cardia (26) / pylorus (36) rims stay open: organs' `cleanup.holeMaxEdges` below 26; check the fill log.
- QUESTIONS: the next is 154.
