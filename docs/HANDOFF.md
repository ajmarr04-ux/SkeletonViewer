# Handoff — written 2026-11-29 at the end of M15 CE

## Next session
CF (routine): the mapping scripts (`generate_ids.py`, `classify_soft_tissue.py`, `generate_soft_ids.py`) move to `src/systems/musculoskeletal/mapping/`, paths and npm scripts (`ids`, `audit-soft`, `soft-ids`) fixed, `BUDGET_HIGH` read from the layers' `build.json` (plan step 4, decision 4).
Done when: the three scripts' outputs (`content/ids.json`, `assets/mapping/*.json`, `content/soft-ids.json`, `assets/audit/REPORT-soft-tissue.md`) come out byte-identical (`git diff` empty); `tests/registry-allowlist.json` has no `files` entries; `CLAUDE.md` rows updated; `npm run check` passes.

## State
- Last commit: M15 CE (one generic Blender build, build-models loops over the registry)
- `npm run check`: pass (904 tests)
- Open fan-out work: none

## Waiting on the user
none

## Things the next session must know
- The build is now `scripts/blender/build_layer.py --plan` (plan from `scripts/models/build-plan.ts`) and `npm run build-models` (`BUILD`/`OUT`/`MANIFESTS` env, `--layer`, `--write-manifests`). CE's parity run passed against the committed files; recipe in CE's notes. CF needs no Blender rebuild.
- `classify_soft_tissue.py` line ~596 mentions `build_skeleton.py` in report text: changing it changes `REPORT-soft-tissue.md`, so either leave the text (byte-identical acceptance) or record the one-line change as deliberate.
- `BUDGET_HIGH` must give the same numbers as the `build.json` files' `lods.high.targetTris` (check before switching, so the report stays identical). Python reads `build.json` with plain `json`.
- Material name decision (plan decision 8) taken in CE: the viewer's `"bone"` stays in `otherVocabulary`.
- QUESTIONS: the next is 140. Kill stale `vite preview` servers before Playwright.
