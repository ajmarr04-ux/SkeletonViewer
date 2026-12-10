# Handoff: written 2026-12-10 at the end of M21 DW

## Next session
DX (design): the vessel mapping script `src/systems/cardiovascular/mapping/generate_vessel_ids.py` (plan `docs/PLAN-milestone-21.md`, spec §3, §4.2, §6.2, HANDOVER-M19 §6):
- classes and sides (three mappings);
- rule B and `content/vessels/keep.json` (empty by default);
- the defect table, with QUESTIONS from 169;
- `major.json`, `vessel-parents.json`;
- tests like `tests/lymph-ids.test.ts`.

It needs an audit of collection 5 first (one Blender script run, as `audit_lymph.py` did for collection 6); the M19 survey script wasn't committed.
Done when: every curve is mapped or excluded with a reason; the tests pass.

## State
- DW done (see the plan's DW notes):
  - `curves` per LOD (`high`/`low`, each LOD rebuilt from the source, curve-built structures never decimated, a LOD's own `boundsTol`);
  - `centrelineStep`, written to `centrelines-<layer>.json` beside the manifest.
- The organs set `centrelineStep: 0.005` (39 ducts). Their models are unchanged (parity `same`); the manifest gained `centrelines`.
- `npm run check` passes; `npm run test:blender` 16 passed.
- QUESTIONS: 1–168, the next is 169.

## Waiting on the user
- Plan decisions 1–6 (3 is now settled: a sibling file, see DW notes).
- QUESTIONS 160, 162–168 have defaults; nothing is blocked on them.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- `rebuild_curves(names, cfg, memo)`: pass the same `memo` dict when rebuilding one open file twice.
- Gates later in M21: the heart report-back (DY), the duct membership goldens (EB), the user bench (EC).
