# Adding a system

What to write for a new body system (vessels, nerves, lymphoid…), in order. Each step names the **fixture** file that does the same for the test system `demo` (one layer, `widgets`: 12 generated boxes). The fixture is the proof that these steps are enough: it reaches the Layers panel, the URL, the loader, picking, the graph, tiers, the panel, the tree, search, region chunking, presets with a region and a section, and cross-sections without a line of app code naming it. Where a step needs more than the fixture shows, it names the file to copy: the **organs** system (M16–M18) is the first real system added this way, and most of what this page says beyond M15's first version is what the organs found missing.

`STATUS.md` §3 is the same list as a checklist and §4 is the reference for every descriptor field. Placeholders: `<system>`, `<layer>`, `<id>`. Repo paths in backticks (those with a slash) are checked by `tests/docsPaths.test.ts`.

## Source and IDs

1. **Audit the source.** One script over the source collections (counts, bounds, holes, modifiers, negative scale; curve objects rebuilt at the chosen number of sides, so their triangle counts are real; whole-versus-part overlaps), its JSON and report in `assets/audit/`. Never fan out a measuring job. A table in the script that says where each source object belongs makes a new object fail the run instead of slipping in.
   - Fixture: none (its geometry is generated, `tests/fixtures/systems/demo/widgets/generate.ts`).
   - Copy: `src/systems/organs/mapping/audit_organs.py` → `assets/audit/organs.json`, `assets/audit/REPORT-organs.md` (its `PLACE` table; the curves rebuilt with the build's own rules from `scripts/blender/pipeline_lib.py`).

2. **Map source objects to stable IDs.** A script in `src/systems/<system>/mapping/` writes the ID table (`IdRow`s: `id`, `name`, `latin`, `kind`, `layer`, `side`, `group`, `meshAvailable`, optional `parent`/`parts`/`partType`) and the mapping file (`map`: ID → source objects, plus `missing`, `missingNoId`, `excluded`, and `curves` for the curve objects). IDs are snake_case, and a sided ID **ends** in `_left` or `_right`: the side toggle, `content:mirror` and the content checks rely on it. Where the source has a whole and its parts (the liver and its segments), choose one with a whole/part policy in the script. Judgement calls are tables in the script and entries in `content/QUESTIONS.md`.
   - Fixture: `tests/fixtures/systems/demo/widgets/ids.json`, written by `generate.ts`.
   - Copy: `src/systems/organs/mapping/generate_organ_ids.py` → `content/organ-ids.json`, `assets/mapping/organ-to-id.json` (no Blender; `WHOLE_PART`).

## Descriptors

3. **Edge types** (`src/systems/<system>/edges.ts`): `id`, `label`, `inverse`, `symmetric`, `derived`. IDs are new; never reuse another system's. A computed type that reaches other systems' structures (an organ lying against a bone) sets `shipsWithOwnSystem`, so it ships only in the new system's lazy chunks and never grows the main chunk or the other systems' chunks. A type whose target may be a body region (a lymph node draining the upper limb) sets `toRegion`: the region key is checked against the volumes, its panel link focuses the region, and tier views leave it out; the kind's `validate` checks the target with `ctx.isRegion`.
   - Fixture: `tests/fixtures/systems/demo/edges.ts` (one symmetric type, one directed with an inverse label, one `toRegion`: the levers' `sits_in`).
   - Copy: `src/systems/organs/edges.ts` (five authored types and `adjacent_to`).

4. **The system** (`src/systems/<system>/system.ts`): `id`, `label`, `edgeTypes`, `presets`. A preset sets layer modes; it may name another system's layers as context (Ghost), isolate a tree `group`, focus a body `region` and set a `section` (locked to the region). It is announced as one message and pressed only while all of it holds. A preset with none of these leaves the isolation as it is (QUESTIONS 159).
   - Fixture: `tests/fixtures/systems/demo/system.ts` (a group preset and "Springs in section").
   - Copy: `src/systems/organs/system.ts` (the organ systems' presets, "Thorax in section").

5. **Each layer's runtime half** (`src/systems/<system>/<layer>/layer.ts`): `id`, `system`, a new one-letter `code` (never reused), `label`, `ghostOrder`, `colour`, `models` (`file`, `eager: false`, `chunking`; a system's layers may share one ID file (the cardiovascular `content/vessel-ids.json`): every reader takes a layer's rows by `layer`, so a layer can be registered before its siblings (M21 DY: the heart first; a registered layer must have its model built); a file stem can't contain `_`, so a layer ID like `lymph_nodes` takes a shorter stem, `lymph`, and every tool reads it through `fileStem`), `contentChunk`, `defaultSetting: "off"`, `tree`, and `kinds`, each with `noun`, `labelPriority`, `searchFields`, `tiers` (tier rules over the edge types), `panel` (sections) and `chrome`. Data and small pure functions only: this file is in the main chunk.
   - **Nouns** count structures in announcements, and kinds with the same noun are counted together; make each new noun distinct ("organ part" beside "muscle part": M19 DK).
   - **Parts:** a kind drawn as its parts gets `parentOf` (`childKind`, `maxParts`) for nested selection; its `chrome.noModelNote` is left out for such a parent. `partTypes` are one list across every system today (`PART_TYPES` in `src/systems/registry.ts`), so a new part type's ID must not repeat another's.
   - **Badges from front matter:** `chrome.badges` sees `ctx.record`, the written entry, so a flag the index doesn't carry (the lymph nodes' Inconstant) comes from the front matter, which `validate` holds equal to the ID table.
   - **Tiers:** a forward `follow` step names the edge type's ID, a backward one its inverse label. A result that includes an organ brings its drawn parts. `follow` steps may be `transitive` (a duct's branching line up and its tree down) and may start `from` self, self+parts or the previous step.
   - **Panel:** `links` sections may be `groupBy: "layer"` (one heading per layer: "Lies against"); `list` sections may carry `labels` for their values.
   - **Tree:** `byField` builds the tree from an ID table field (the organ systems from `group`), with `sets` for named synonym sets (`<layer>.sets.<name>`).
   - Fixture: `tests/fixtures/systems/demo/widgets/layer.ts`.
   - Copy: `src/systems/organs/organs/layer.ts`, `src/systems/organs/tiers.ts`, `src/systems/organs/panel.ts`.

6. **Each layer's authoring half** (`src/systems/<system>/<layer>/content.ts`): `folder`, `build`, `searchChunk`, `idsFile`, and per kind a zod `schema`, `bodyWords` and an `edges` extractor (front matter → edges); a kind with short entries for minor structures gives `bodyWords: { full, brief }`, adds `entry: entryField` to its schema, and marks the panel sections a brief entry may skip `fullOnly` (the fixture's levers: `tests/fixtures/systems/demo/widgets/content.ts`, `layer.ts`); `rules`, `validate`, `derivedLists`, `patches` only if needed. `handWrittenTwins` lists the left/right twins whose anatomy differs (the lungs, the main bronchi): both sides are written by hand and the mirror skips them. `contentPending` registers a layer for its geometry before any content exists (missing files are then a warning); remove it once the files are written.
   - Fixture: `tests/fixtures/systems/demo/widgets/content.ts`.
   - Copy: `src/systems/organs/organs/content.ts`.

7. **The system's authoring half** (`src/systems/<system>/content.ts`): `sources` (edges from a file rather than one structure's front matter: a parent's parts from the ID table, so tiers and nested selection know them before the content is written), `rules` (run after every layer's rules: a derived type fed from a generated file is a system rule that reads it), `adjacency` (step 14), `nodes` (graph nodes that aren't structures: the joints). Tests that compile the graph from stub JSON must stub every file a system rule reads.
   - Fixture: `tests/fixtures/systems/demo/content.ts` (just the `id`).
   - Copy: `src/systems/organs/content.ts` (a source, the `adjacentTo` rule, `adjacency`); `src/systems/musculoskeletal/content.ts` (the joints).

8. **Register it.** One entry each in `SYSTEMS`, `REGISTRY` (`src/systems/registered.ts`) and `CONTENT_REGISTRY`, `SYSTEM_CONTENT` (`src/systems/registry.content.ts`).
   - Fixture: `tests/fixtures/systems/registry.ts`, `tests/fixtures/systems/registry.content.ts`.
   - A real system needs nothing else: the content plugin, the index plugin and the scripts loop over the registry. The fixture's `tests/fixtures/systems/vite.ts`, `tests/fixtures/systems/option.ts` and `tests/fixtures/systems/demo/widgets/compile.ts` exist only because it is swapped in for tests; don't copy them.
   - **What registering changes at once:** every test that lists layers, systems, load orders or chunks (about 25 unit tests and 4 end-to-end tests at M16: Layers panel headers, search chips, sidebar rows, `End` in the tree); the fixture's tests too, because the fixture registry carries the real systems; and the goldens, which then fail on the new IDs until the user approves their entries (step 18). The URL's `layers=` writes a system's codes only when one of its layers isn't at its default, so no old link changes.

## Content

9. **One Markdown file per ID** in `content/<folder>/`: left and midline by hand (or by `content-writer` batches for 100+ files, `docs/WORKFLOW_NEW.md` §4), then `npm run content:mirror` writes the right side (not the `handWrittenTwins`). `npm run validate-content` must pass.
   - Fixture: `tests/fixtures/systems/demo/widgets/content/` (no sides, so no mirroring).
   - Copy: `content/organs/` (a per-kind schema in `src/systems/organs/schema.ts`).

10. **Synonyms** in `content/synonyms.json` (with `groups` for named sets, if the tree has `sets`), and a depth file if the layer has a depth control (`content/muscle-depth.json` is the only one).
    - Fixture: none.

## Geometry

11. **`build.json`** beside `layer.ts` (schema `src/systems/buildSchema.ts`): source, files with LOD targets and size caps, decimation weights, cleanup, AO, compression. Set `cleanup.holeMaxEdges` low enough to keep the openings the anatomy needs (tube ends, orifices: the organs use 16, the bones 100) and check the build's fill log. If the mapping holds **curve objects** (bevelled curves: vessels, nerves, ducts), add the `curves` block (the user chose 8 sides); without it a curve in the mapping fails the build. `npm run test:blender` (`scripts/blender/test_curve_stage.py`) tests the stage on synthetic curves. The drawn total should stay under the budgets (2.0 M triangles desktop, 450 k phone with everything on; the governor caps or prompts above that), so a new layer's budget is a decision for the spec. A big layer should use `"chunking": "region"`. Its first build needs no extra step: `build-models.sh` finds its structures without a home (`scripts/models/chunk-homes.ts`), places them from the raw build (`regions:volumes` and `regions:membership` with `--from-build <build dir>`, through `scripts/lib/layer-models.ts`), splits and packs, then places them again from the packed chunks.
    - Fixture: `tests/fixtures/systems/demo/widgets/build.json` (a `generator` source, chunked by region).
    - Copy, for a Blender source with curves: `src/systems/organs/organs/build.json`.

12. **Build the models.** `npm run build-models -- --layer <layer>` builds into the git-ignored .cache folder and runs `check-models`; when it passes, rerun with `--write-manifests` and commit the `.glb` files and manifests (no LFS). The manifests' `cleanup` rows feed the section hole report (`npm run sections:report`), which needs nothing else.
    - Fixture: `SKV_REGISTRY=fixture npm run build-models -- --layer widgets` runs `generate.ts` and writes `tests/fixtures/systems/demo/widgets/models/` (a generator writes no cleanup rows: the hole report says "not recorded").

13. **Body regions.** Add the new system's ID to the `admits` list of every fine region it belongs in (`content/regions/regions.json`; left out, a region admits every system). The walls, back, perineum and limbs admit only the musculoskeletal system today, so a vessels or nerves system must be added to the limbs and walls it runs through. A region that admits only the new system (the organs' seven cavities) keeps its structures out of the walls around it, and the region picker then shows Inside views for it with no extra work. A system admitted to both a cavity and the walls or limbs around it (vessels, lymph) is held to cavity precedence: a structure over the threshold in a `cavity: true` region is dropped from the `yieldsToCavity: true` regions (M20 DR). A system not yet registered may be named in `admits` while it is in the file's `plannedSystems`; take it out of that list when you register it (the lymphatic system left it in M20 DS). An existing system's `adjacency` measures against every layer unless its `targets` say otherwise: the organs list theirs, so registering a layer doesn't change their `adjacent_to` edges until a session decides it should. New regions are fitted round anchor structures of any layer. Then `npm run regions:volumes` and `npm run regions` add the new structures' `located_in` edges to `assets/build/located-in.json` and its report. Structures without a mesh inherit (a part from its parent, others from their tier-1 neighbours, repeated until stable); one whose only regions don't admit it gets none and is reported. A section locked to a region uses the region's box from the index, so new regions need nothing for sections.
    - Fixture: `tests/fixtures/systems/demo/widgets/membership.ts` computes its membership with the same functions (adding `demo` to the places it admits) and writes `tests/fixtures/systems/demo/widgets/located-in.json`.

14. **Neighbours from geometry** (only if the system's tiers use them). Set `adjacency` in the system's content half (source layers, output, report and overrides paths, optional thresholds and the report's sanity pairs), run `npm run adjacency`, and commit the edge file, the report and an overrides file (it may be empty: additions and removals, each with a reason). A sanity pair that isn't measured goes to `content/QUESTIONS.md`, never to an override from memory. `npm run adjacency -- --check` is in `npm run check`.
    - Fixture: none in the registry (`tests/adjacency.test.ts` measures the fixture's boxes directly).
    - Copy: the `adjacency` block in `src/systems/organs/content.ts`, `content/organs/adjacency-overrides.json`.

## What needs nothing per system

Labels (the anchor test reads the solid batches and `parentOf`), picking and hover (rays go through the section's `clipRayToSection`), cross-sections and their caps (every batch drawn with the shared materials is registered with `clipWithSection` in `src/scene/sectionClip.ts`; a new kind of batch material must call it with its role, `cap`, `clip` or `outline`), the hole report, the budget governor (it counts the index's totals) and the region picker's Inside views.

## Checks

15. **Colours.** The layer's `colour` must pass `tests/colourVision.test.ts` (ΔE2000 ≥ 8 against every colour it can meet, under normal vision, deuteranopia and protanopia) and leave room for the systems still to come (`tests/futureColours.test.ts`). Start from the proposed colours in `tests/fixtures/future-colours.json`; a shade for a kind (the organs' ducts) may not fit and can be left out. The colour must also keep 3:1 on the legend (`tests/colourVision.test.ts`), and its section cap must clear its own surface and the background (≥ 8) and every other layer's cap (≥ 7, `tests/sectionClip.test.ts`); the fixture's widgets are checked against it too, so search with every rule at once (M21 DY lost two rounds by checking them one at a time).
    - Fixture: `tests/fixture.test.ts` reruns the colour-vision test with the widgets in the registry.

    **Natural colours (optional, M20).** For a layer whose structures differ in life (the organs), set `colour.mode: "per-structure"` and a `settingLabel` in the runtime half, and `colours` (a JSON table) in the authoring half. The table holds `swatches` (`hex`, a `why` each, and `atlas` when a swatch was nudged from its life colour), then `ids`, `partTypes` and `kinds` pointing at swatch names; every structure must resolve (`resolveColours`, `src/content/structureColours.ts`). Keep `colour.material` as the Uniform colour. One tissue gets one swatch, and the seam shows the boundary. If the system has an adjacency file, `npm run colours:report` must show no failing pair (touching structures ΔE2000 ≥ 8 and ΔL* ≥ 6; `-- --nudge` lists them). Nudge lightness first, then saturation, by the smallest step, and record it. Every swatch is held to the outlines, tints, ghosts and dimmed forms (`tests/colourVision.test.ts`) and to the section cap rule (`tests/sectionClip.test.ts`).
    - Fixture: `tests/fixtures/systems/demo/widgets/colours.json` (kinds plus one ID), shipped by the widgets' `compile.ts`; checked in `tests/fixture.test.ts`.

16. **Registry isolation.** `tests/registryIsolation.test.ts` fails on a layer or kind ID anywhere outside `src/systems/**`. Its allowlist (`tests/registry-allowlist.json`) has no file entries; keep it that way. A system named like one of its layers (`organs`) is caught too, so a script option can't take it as a value (`DEVICE=m19`, not `DEVICE=organs`).
    - Fixture: its IDs appear only under `tests/fixtures/systems/`.

17. **Tests of the new system.** Unit and end-to-end tests that it loads, is picked, is in the URL, follows its tiers and shows its panel; axe-core on its panels, tree, presets and any new view (`tests/e2e/a11y.spec.ts`); the keyboard pass through them (`tests/e2e/keyboard.spec.ts`); its announcements, read off the page first (`tests/e2e/announce.spec.ts`). Wording that reads wrong is fixed in the descriptors, never in generic code by name.
    - Fixture: `tests/fixture.test.ts` and `tests/e2e/fixture.spec.ts` are the template.
    - Copy: `tests/organTiers.test.ts`, `tests/e2e/organs.spec.ts` (a part clicked through its parent, the tiers, Back).

18. **Goldens.** `tests/golden/` covers every ID, so it grows, and `npm run check` fails from the moment the system is registered until it does. Run `npm run golden`, check that every old ID's entry is unchanged, and write the new entries only with the user's approval (`scripts/golden.ts`). The golden harness loads every lazy layer.
    - Fixture: not in the goldens.

19. **Docs and the full run.** `npm run docs:tables` regenerates the edge type table in `STATUS.md` (`npm run check` fails until you do). Then `npm run check`, **the Playwright suite with both projects in the session that registers the system** (M16 found four broken expectations only that way), `npm run perf-load`, `EVERY=1 npm run bench-container` and the main-chunk size; record the results in `STATUS.md`.
