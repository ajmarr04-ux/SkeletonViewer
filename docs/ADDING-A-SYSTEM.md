# Adding a system

What to write for a new body system (vessels, nerves, organs…), in order. Each step names the **fixture** file that does the same for the test system `demo` (one layer, `widgets`: 12 generated boxes). The fixture is the proof that these steps are enough: it reaches the Layers panel, the URL, the loader, picking, the graph, tiers, the panel, the tree, search and region chunking without a line of app code naming it. When a step needs more than the fixture shows, it also names the musculoskeletal file to copy.

`STATUS.md` §3 is the same list as a checklist and §4 is the reference for every descriptor field. Placeholders: `<system>`, `<layer>`, `<id>`. Repo paths in backticks (those with a slash) are checked by `tests/docsPaths.test.ts`.

## Source and IDs

1. **Audit the source.** One script over the source collections (counts, bounds, holes, modifiers, negative scale), its JSON and report in `assets/audit/`. Never fan out a measuring job.
   - Fixture: none (its geometry is generated, `tests/fixtures/systems/demo/widgets/generate.ts`).
   - Copy: `scripts/blender/audit_soft_tissue.py` → `assets/audit/soft-tissue.json`, classified by `src/systems/musculoskeletal/mapping/classify_soft_tissue.py` into `assets/audit/REPORT-soft-tissue.md`.

2. **Map source objects to stable IDs.** A script in `src/systems/<system>/mapping/` writes the ID table (`IdRow`s: snake_case IDs with `_left`/`_right` or no side, `kind`, `layer`, `group`, `meshAvailable`, optional `parent`/`parts`) and the mapping file (`map`: ID → source objects, plus `missing`, `excluded`). Judgement calls are tables in the script and entries in `content/QUESTIONS.md`.
   - Fixture: `tests/fixtures/systems/demo/widgets/ids.json`, written by `generate.ts`.
   - Copy: `src/systems/musculoskeletal/mapping/generate_soft_ids.py` → `content/soft-ids.json`, `assets/mapping/soft-to-id.json`.

## Descriptors

3. **Edge types** (`src/systems/<system>/edges.ts`): `id`, `label`, `inverse`, `symmetric`, `derived`. IDs are new; never reuse another system's.
   - Fixture: `tests/fixtures/systems/demo/edges.ts` (one symmetric type, one directed with an inverse label).

4. **The system** (`src/systems/<system>/system.ts`): `id`, `label`, `edgeTypes`, `presets`.
   - Fixture: `tests/fixtures/systems/demo/system.ts`.

5. **Each layer's runtime half** (`src/systems/<system>/<layer>/layer.ts`): `id`, `system`, a new one-letter `code` (never reused), `label`, `ghostOrder`, `colour`, `models` (`file`, `eager: false`, `chunking`), `contentChunk`, `defaultSetting: "off"`, `tree`, and `kinds`, each with `noun`, `labelPriority`, `searchFields`, `tiers` (tier rules over the edge types), `panel` (sections) and `chrome`. Data and small pure functions only: this file is in the main chunk.
   - Fixture: `tests/fixtures/systems/demo/widgets/layer.ts`.

6. **Each layer's authoring half** (`src/systems/<system>/<layer>/content.ts`): `folder`, `build`, `searchChunk`, `idsFile`, and per kind a zod `schema`, `bodyWords` and an `edges` extractor (front matter → edges); `rules`, `validate`, `derivedLists`, `patches` only if needed.
   - Fixture: `tests/fixtures/systems/demo/widgets/content.ts`.

7. **The system's authoring half** (`src/systems/<system>/content.ts`): edge sources that aren't one structure's front matter, nodes that aren't structures, rules across layers. Usually just the `id`.
   - Fixture: `tests/fixtures/systems/demo/content.ts` (just the `id`).
   - Copy, if you need more: `src/systems/musculoskeletal/content.ts` (the joints).

8. **Register it.** One entry each in `SYSTEMS`, `REGISTRY` (`src/systems/registered.ts`) and `CONTENT_REGISTRY`, `SYSTEM_CONTENT` (`src/systems/registry.content.ts`).
   - Fixture: `tests/fixtures/systems/registry.ts`, `tests/fixtures/systems/registry.content.ts`.
   - A real system needs nothing else: the content plugin, the index plugin and the scripts loop over the registry. The fixture's `tests/fixtures/systems/vite.ts`, `tests/fixtures/systems/option.ts` and `tests/fixtures/systems/demo/widgets/compile.ts` exist only because it is swapped in for tests; don't copy them.

## Content

9. **One Markdown file per ID** in `content/<folder>/`: left and midline by hand (or by `content-writer` batches for 100+ files, `docs/WORKFLOW_NEW.md` §4), then `npm run content:mirror` writes the right side. `npm run validate-content` must pass.
   - Fixture: `tests/fixtures/systems/demo/widgets/content/` (no sides, so no mirroring).

10. **Synonyms** in `content/synonyms.json`, and a depth file if the layer has a depth control (`content/muscle-depth.json` is the only one).
    - Fixture: none.

## Geometry

11. **`build.json`** beside `layer.ts` (schema `src/systems/buildSchema.ts`): source, files with LOD targets and size caps, decimation weights, cleanup, AO, compression. The drawn total must stay under 1.5 M triangles on desktop and 450 k on a phone with everything on, so the budget is a decision for the spec. A big layer should use `"chunking": "region"`.
    - Fixture: `tests/fixtures/systems/demo/widgets/build.json` (a `generator` source, chunked by region).
    - Copy, for a Blender source: `src/systems/musculoskeletal/ligaments/build.json`.

12. **Build the models.** `npm run build-models -- --layer <layer>` builds into the git-ignored .cache folder and runs `check-models`; when it passes, rerun with `--write-manifests` and commit the `.glb` files and manifests (no LFS).
    - Fixture: `SKV_REGISTRY=fixture npm run build-models -- --layer widgets` runs `generate.ts` and writes `tests/fixtures/systems/demo/widgets/models/`.

13. **Body regions.** `npm run regions` adds the new structures' `located_in` edges and rewrites `assets/build/located-in.json` and its report. Look at the volumes first (QUESTIONS 140: the shoulder box reaches over the lung).
    - Fixture: `tests/fixtures/systems/demo/widgets/membership.ts` computes its membership with the same functions and writes `tests/fixtures/systems/demo/widgets/located-in.json`.

## Checks

14. **Colours.** The layer's `colour` must pass `tests/colourVision.test.ts` (ΔE2000 ≥ 8 against every colour it can meet, under normal vision, deuteranopia and protanopia). Start from the proposed colours in `tests/fixtures/future-colours.json`.
    - Fixture: `tests/fixture.test.ts` reruns the colour-vision test with the widgets in the registry.

15. **Registry isolation.** `tests/registryIsolation.test.ts` fails on a layer or kind ID anywhere outside `src/systems/**`. Its allowlist (`tests/registry-allowlist.json`) has no file entries; keep it that way.
    - Fixture: its IDs appear only under `tests/fixtures/systems/`.

16. **Tests of the new system.** Unit and end-to-end tests that it loads, is picked, is in the URL, follows its tiers and shows its panel.
    - Fixture: `tests/fixture.test.ts` and `tests/e2e/fixture.spec.ts` are the template.

17. **Goldens.** `tests/golden/` covers every ID, so it grows. Run `npm run golden`, check that every old ID's entry is unchanged, and write the new entries only with the user's approval (`scripts/golden.ts`).
    - Fixture: not in the goldens.

18. **Docs and the full run.** `npm run docs:tables` regenerates the edge type table in `STATUS.md` (`npm run check` fails until you do). Then `npm run check`, the Playwright suite (both projects), `npm run perf-load` and the main-chunk size; record the results in `STATUS.md`.
