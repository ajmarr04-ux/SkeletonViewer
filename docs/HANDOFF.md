# Handoff — written 2026-12-01 at the end of M16 session CL

## Next session
CM (design): `src/systems/organs/mapping/generate_organ_ids.py` (`npm run organ-ids`) → `content/organ-ids.json` and `assets/mapping/organ-to-id.json`, with the whole/part policies and decision 6's defaults as tables; `tests/organ-ids.test.ts`; QUESTIONS from 141 (plan step 2).
Done when: `npm run organ-ids` writes both files; `tests/organ-ids.test.ts` passes; `npm run check` passes.

## State
- Last commit: M16 CL (organ audit: `audit_organs.py`, `organs.json`, `REPORT-organs.md`; agent files deleted)
- `npm run check`: passes (62 test files, 916 tests)
- Open fan-out work: none

## Waiting on the user
- Plan decisions 1–10 in `docs/PLAN-milestone-16.md` (still built as written unless told otherwise).

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first only if CM needs Blender (it shouldn't: read `assets/audit/organs.json`).
- `organs.json` rows carry `place` (`system`/`unnamed`/`excluded`/`mark`) and `placeNote` (organ system or reason) from the script's `PLACE` table: CM's "every geometry object mapped or excluded exactly once" check can read them. 104 kept objects, 15 excluded, 2 marks.
- Liver and stomach numbers support the spec's defaults (segments as parts of a no-mesh `liver`, whole `Liver` excluded; mucosa kept as `partType: layer`); CN still shows pictures.
- "Left"/"right" in liver segment names are the liver's halves, not body sides (segment IV's centroid is right of the midline): liver segment IDs carry no side.
- The oesophagus is an object-bevel curve with Solidify (CO's problem, noted in the plan).
- QUESTIONS: the next is 141.
