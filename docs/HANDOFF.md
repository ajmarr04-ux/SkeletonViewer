# Handoff — written 2026-12-01 at the end of M16 session CM

## Next session
CN (routine): the report back (plan step 3): a short section at the top of `assets/audit/REPORT-organs.md` (counts per layer and kind, the liver and stomach numbers and screenshots in `assets/audit/organs/`, decision 6's list = QUESTIONS 141–151, the exclusions, the expected high/low totals per layer), then a message to the user.
Done when: the report and screenshots are committed and the user has been asked. **Gate: nothing is built until the user replies.**

## State
- Last commit: M16 CM (organ IDs: `generate_organ_ids.py`, `organ-ids.json`, `organ-to-id.json`, `tests/organ-ids.test.ts`, QUESTIONS 141–151)
- `npm run check`: passes (63 test files, 930 tests)
- Open fan-out work: none

## Waiting on the user
- Plan decisions 1–10 in `docs/PLAN-milestone-16.md` (still built as written unless told otherwise).

## Things the next session must know
- Counts for the report: 112 IDs (103 with a mesh); organs layer 107 (organ 30, organ_part 29, duct 38, gland 10), membranes 5; 18 objects excluded. Per-kind breakdown: CM notes in the plan.
- The liver and stomach choices are `WHOLE_PART` in the script; if the user picks the alternative, change the word and re-run `npm run organ-ids` (the test pins the defaults: update it too).
- CN's pictures need Blender (`bash scripts/setup-blender.sh` first) to export the liver, segments, stomach and mucosa, then the CH shot page (`scripts/curve-spike/shots.ts`, `views.ts`) with the app's `<Lighting />`.
- Bronchus IDs end in the side (`…_bronchus_right`), not spec §4.3's `…_right_lung` (QUESTIONS 149): say so in the report.
- QUESTIONS: the next is 152.
