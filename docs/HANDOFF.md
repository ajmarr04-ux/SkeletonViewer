# Handoff — written 2026-11-29 at the end of M15 CF

## Next session
CG (design): `scripts/blender/rebuild_curves.py` and the curve measurements: triangles for every curve in collections 5 and 7 at 6, 8 and 12 sides (adaptive length, cap, end caps), the left upper limb's files exported and packed into `.cache/curve-spike/` (plan step 5, decision 5).
Done when: a numbers table is in CG's session notes; the region files are in `.cache/curve-spike/`; nothing in `public/` changes; `npm run check` passes.

## State
- Last commit: M15 CF (mapping scripts moved to `src/systems/musculoskeletal/mapping/`)
- `npm run check`: pass (904 tests)
- Open fan-out work: none

## Waiting on the user
none

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first: CG needs Blender.
- The registry allowlist's `files` is now empty; any new script outside `src/systems/**` must not name a layer or kind ID. `rebuild_curves.py` names collections (source facts), not registry IDs.
- The region test (≥ 15 % of vertices inside `upper_limb_left`) uses the volumes in `assets/build/region-volumes.json`, the same rule as membership (`src/regions/membership.ts`).
- The mapping scripts now live in `src/systems/musculoskeletal/mapping/`; `REPORT-soft-tissue.md` changed in two path lines on purpose (CF notes).
- QUESTIONS: the next is 140. Kill stale `vite preview` servers before Playwright.
