# Handoff — written 2026-12-02 at the end of M16 session CN (gate answered)

## Next session
CO (design): the curve stage (plan step 4, decision 8): a `curves` block in `buildSchema.ts` (`{ sides, maxAngle, cap, fillCaps }`, rejected on a `generator` source by `buildConfigErrors`), the rules moved from `rebuild_curves.py` into `pipeline_lib.py` (the spike then reproduces its committed `curve-spike.json`), curve objects rebuilt and converted before clean/origin/bounds/AO; `scripts/blender/test_curve_stage.py` (`npm run test:blender`); parity: rebuild the four musculoskeletal layers into `.cache/` (about 8 min, background) and `npm run models:parity` must pass.
Done when: parity passes, the synthetic curve test passes, `npm run check` is green.
CP (`admits`) can follow; CQ needs CO and CP.

## State
- Last commit: M16 CN (report back, screenshots, QUESTIONS 152–153; the user's answer recorded)
- `npm run check`: passes (63 test files, 930 tests)
- Open fan-out work: none

## Waiting on the user
- Nothing from CN: **every default kept** (liver segments, stomach mucosa kept, stomach window shipped as is, QUESTIONS 141–153 as written).
- Plan decisions 1–10 in `docs/PLAN-milestone-16.md` (still built as written unless told otherwise).

## Things the next session must know
- CL's curve findings for CO (plan CL notes): the oesophagus uses a profile object plus Solidify (needs a rule for object bevels); merging caps on branched curves creates edges shared by more than two faces (pancreatic ducts, oesophagus); rebuilt bounds move up to 0.34 mm (the bounds check's allowance); two curves hit the 10k cap.
- **For CQ:** the stomach and its mucosa have a 78-edge window plus the cardia (26) and pylorus (36) rims, all to stay open (QUESTIONS 152 answered (a)). The musculoskeletal `cleanup.holeMaxEdges` is 100; the organs' must be below 26, and the fill log checked.
- QUESTIONS: the next is 154.
