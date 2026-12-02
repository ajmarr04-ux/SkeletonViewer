# Handoff — written 2026-12-02 at the end of M16 session CN

## Next session
**Gate:** CQ waits for the user's reply on the CN report (`assets/audit/REPORT-organs.md`, "Report back"). Record the answer in the plan's CN notes, and apply it: `WHOLE_PART` in `generate_organ_ids.py` for the liver and stomach mucosa (re-run `npm run organ-ids`, update `tests/organ-ids.test.ts`), and any change to decision 6 (QUESTIONS 141–151) or the stomach window (152).
CO (design, the curve stage) and CP (`admits`) need nothing from the gate and can run while it waits; CO first.

## State
- Last commit: M16 CN (report back, screenshots, QUESTIONS 152–153)
- `npm run check`: passes (63 test files, 930 tests)
- Open fan-out work: none

## Waiting on the user
- The CN report: liver (segments, seams visible) or whole; stomach mucosa kept or excluded; the stomach window (QUESTIONS 152: hole / double-sided / close it); decision 6's list (QUESTIONS 141–151).
- Plan decisions 1–10 in `docs/PLAN-milestone-16.md` (still built as written unless told otherwise).

## Things the next session must know
- **Stomach window:** the source's stomach and mucosa have a 78-edge opening in the anterior wall. The musculoskeletal `cleanup.holeMaxEdges` is 100, which would cap it and the cardia (26) and pylorus (36) rims: CQ's organs `build.json` must set it lower (and check the fill log for the ducts' and tubes' open ends).
- Screenshots are re-made with `export_overlaps.py` then `shots.ts` (`src/systems/organs/mapping/shots/`; Blender setup first).
- QUESTIONS: the next is 154.
