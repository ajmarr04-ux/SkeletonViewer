# Handoff — written 2026-11-29 at the end of M15 CD

## Next session
CE (design): one generic Blender build. `scripts/blender/build_layer.py <Startup.blend> <out_dir> --config <build.json> [--config …] [--ao cycles|raycast]` replacing `build_skeleton.py` and `build_soft_tissue.py` (deleted), `pipeline_lib.py` without its constants, `scripts/models/build-plan.ts`, the new `build-models.sh` looping over the registry; delete `build-soft` and `build-soft-tissue.sh`; full rebuild into `.cache/`; parity (plan step 3, decision 3).
Done when: `npm run models:parity -- <rebuild dir>` passes for all five files against the **committed** files; `check-models` output unchanged; the three build entries gone from `tests/registry-allowlist.json`; `CLAUDE.md` rows updated.

## State
- Last commit: M15 CD (`build.json` per layer, budgets off the descriptors)
- `npm run check`: pass (873 tests)
- Open fan-out work: none

## Waiting on the user
none

## Things the next session must know
- Every value the Python needs is now in the five `build.json` files (`src/systems/buildSchema.ts` documents each field). Per file: `mapKey`, `minTris`, `weights`, `aoMinSpread`, `lods.*.alpha`. Top level: `cleanup.{mergeDist,holeMaxEdges,bboxTol,orient}`, `ao.{method,scope,samples,distance,flipBelow}`, `material`, `compress.vp`. Python reads them with plain `json`, no defaults.
- `ao.scope` is `"object" | "layer"`; pipeline_lib's `"skeleton"` scope is `"layer"`. `orient: "volume+ao"` = the soft build's `fix_orientation_by_ao` (with `flipBelow` 0.3); `"volume"` = the bones' path.
- The attachments overlay: `mapKey: "attachments"`, each entry's `source` is its one source object (`idmap_for` in `build_soft_tissue.py`). A soft layer's own file: `mapping.map` filtered by `source.filter.layer` against `content/soft-ids.json`.
- Manifest `lods.*.classWeights` in the bones' manifest is a hand-written summary (`teeth/ossicles/phalanges` …); keep writing it the same, or parity on the manifests may need a look (parity gates IDs, triangles and bounds, not that field, but check).
- `scripts/lib/build-config.ts` reads the configs (`buildConfig(layer, content)`); `build-plan.ts` can use it. `model-checks.ts` must stay free of zod and the content registry (`src/scene/debugLayers.ts` bundles it).
- Rebuild recipe and timings: CC's notes in `docs/PLAN-milestone-15.md` (bones 47 s, soft 426 s; run in the background). AO noise on `ethmoid_bone` and the two `extensor_digitorum_longus_tendon_*` is expected and not gated.
- Main chunk: measure with the `gzip -9` CLI over index + modulepreloads (494,496 B at CD); Node's zlib gives ~1.7 kB more. QUESTIONS: the next is 140. Kill stale `vite preview` servers before Playwright.
