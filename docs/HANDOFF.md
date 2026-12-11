# Handoff: written 2026-12-11 at the end of M21 DX

## Next session
DY (design): register the cardiovascular system minimally and build the heart, then the report-back (plan `docs/PLAN-milestone-21.md`, spec §3, §4.3, `docs/ADDING-A-SYSTEM.md`):
- three layers `heart`, `arteries`, `veins` (new codes not in `b c l m o p y w`), placeholder kinds `heart`, `heart_part`, `artery`, `vein` (`contentPending: "M22"`), `content/vessel-ids.json` as the ID file;
- the new part types `chamber`, `papillary_muscle`, `leaflet` in `PART_TYPES`; the ID table's extra fields `valve` and `major`;
- the heart's `build.json` (high 60k, low 20k, leaflets protected, `chunking: "single"`) and its build;
- the report-back: screenshots (front, left, a coronal section, the leaflets by valve), the open-edge loops per chamber, the 3 missing parts.

The heart's mapping is already done (DX). Done when: the report is written. **Gate: the user decides on the open shells.**

## State
- DX done (see the plan's DX notes):
  - `npm run audit-vessels` (Blender, about 60 s) → `assets/audit/vessels.json`, `REPORT-vessels.md`;
  - `npm run vessel-ids` → `content/vessel-ids.json` (632 IDs, 625 with a mesh, 173 major), `assets/mapping/vessel-to-id.json`, `assets/mapping/vessel-parents.json`;
  - `content/vessels/keep.json` (empty), `content/vessels/major.json` (24 trunks);
  - `tests/vessel-ids.test.ts`.
- Rule B as whole words: 603 curves kept, 746,492 triangles at 8 sides, 343,752 at 6 (HANDOVER's 41/114,320 isn't reproducible: QUESTIONS 175).
- `npm run check` passes (1,129 tests).
- QUESTIONS: 1–179, the next is 180.

## Waiting on the user
- Plan decisions 1–6 (3 is settled).
- QUESTIONS 160, 162–179 have defaults; nothing is blocked on them.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- The vessel IDs aren't registered yet, so nothing in the app reads them; the collision check in `generate_vessel_ids.py` and the test cover the other ID files.
- `rebuild_curves(names, cfg, memo)`: pass the same `memo` dict when rebuilding one open file twice.
- Gates later in M21: the heart report-back (DY), the duct membership goldens (EB), the user bench (EC).
