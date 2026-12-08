# Skeleton Viewer: project status

Rewritten for the platform on 2026-11-29 (M15 session CI). It describes the build as it stands at the end of the platform phase (M11–M15), for whoever writes the next spec or adds the next system. Earlier versions grew milestone by milestone; this one is a single description. `STATUS-M10.md` stays frozen as the starting point of the platform phase (the platform spec calls it "STATUS §n").

**Specs.** `SPEC (2).md` is the bone spec (M1–M5; it calls itself `SPEC.md`). `SPEC-musculoskeletal.md` adds muscle, ligament and cartilage layers (M6–M10) and wins where they conflict. `SPEC-platform.md` (M11–M15) turns the app into a registry-driven platform and wins over both. `/m1/` to `/m16/` are live and frozen on GitHub Pages (`README.md` has the links); the main site, https://ajmarr04-ux.github.io/SkeletonViewer/, follows `main`. M15 (pipeline and curve spike, plan `docs/PLAN-milestone-15.md`) ended the platform phase.

**M18 note (2026-12-08, session DH; the full rewrite for the organs and sections is M19's).** M18 (plan `docs/PLAN-milestone-18.md`) added cross-sections (`SPEC-organs.md` §8), generic over every layer. One plane: transverse, sagittal, coronal or Match view, its position 0–1 through the focused region's volume while locked to it (else the whole body's), Flip, `cut=` and `cutlock=0` in the URL (replaced, never pushed), keys `C`, `Shift+C`, `,` and `.`, and the toolbar's Section dialog (DD, DF). Every batch material shares one clipping-plane array, empty while Off, so with the section Off the app draws exactly what M17 drew (`src/scene/sectionClip.ts`); solid batches turn double-sided while on and draw their back faces as flat, darker caps (`CAP_SHADE` 0.4) with the role patterns continued across them (DE). Picking, hover and the labels' anchor test only see the kept side; a click on a cap picks its structure (DF). The legend and screenshot key name the section. Presets may carry a body region and a section, applied with their modes as one announced action: "Thorax in section" (DG). `npm run sections:report` lists the structures whose meshes are open, so a cut can show a gap (`assets/build/REPORT-sections.md`; QUESTIONS 158). No golden, draw-call count or load time changed with the section Off.

**M17 note (2026-12-05, session DC; the full rewrite for the organs is M19's).** M17 (plan `docs/PLAN-milestone-17.md`) gave the organs system its relationships, descriptors and content. Six edge types (`part_of_organ`, `branches_from`, `drains_into`, `continuous_with`, `covers`, and `adjacent_to` measured from geometry by the generic `npm run adjacency`, 820 edges, shipped in the organs' chunks only); real tier rules for every organs kind ("Show connections" / "Show neighbours"), panels with a "Lies against" section grouped by layer, the tree by organ system (`byField` on `group`), five presets, nested parts (`parentOf` on the organ); content for all 112 organs-system IDs (CY–DA, `reviewed: false`; asymmetric twins written by hand, `handWrittenTwins`), the synonyms and synonym sets per layer (`organs.sets.*`); region inheritance that settles chains (`inheritAll`). Labels are now for the topmost visible structure, anchored on the structure itself (DB, DC; below). The goldens cover 1,250 IDs; every change was on an organs-system ID and approved at DA. With the organ layers Off: no regression (perf-load, bench, main chunk 499.4 kB gzipped).

**M16 note (2026-12-03, session CT; the full rewrite for the organs is M19's).** `SPEC-organs.md` (M16–M19) adds the first non-musculoskeletal system and wins over the three earlier specs. M16 (plan `docs/PLAN-milestone-16.md`) registered the **organs** system minimally (plan decision 1: two layers, `organs` and `membranes`, IDs and meshes but no content until M17): collection 8 audited (`assets/audit/organs.json`, `REPORT-organs.md`) and mapped (`content/organ-ids.json`: 112 IDs, 103 with a mesh; whole/part policies for the liver segments and the stomach mucosa), a generic curve stage in `build_layer.py` (`build.json` `curves`, 8 sides, `npm run test:blender`), both layers built and committed, region `admits` (which systems a fine region takes) and 7 cavity regions admitting the organs only (mediastinum, pleural cavities, upper and lower abdominal cavity, retroperitoneum, pelvic cavity; the perineum admits the musculoskeletal system only, by the user's choice), the organs' `located_in`, and the region picker's Surface / Inside switch. The goldens now cover 1,250 IDs. The sections below still describe the build as at M15 except where they name M16.

**Contents.** 1 What the app is · 2 Systems, layers and kinds · 3 What a new system needs · 4 Descriptor reference · 5 Edge types · 6 Model source and pipeline · 7 Loading and rendering · 8 Content formats · 9 Selection, tiers, panels, search · 10 Colour · 11 Body regions · 12 Measured performance · 13 Where the build differs from the specs · 14 Known bugs and loose ends · 15 Folder layout

---

## 1. What the app is

A static browser app (Vite, React, three.js, zustand) showing a 3D atlas of the adult human musculoskeletal system: **1,138 structures** (206 bones, 32 teeth, 408 muscles, 129 muscle parts, 302 ligaments, 61 cartilages, discs and menisci), of which 1,072 have a mesh, plus 697 origin/insertion patches. Every structure has a content file (front matter plus a 40–80-word summary, all `reviewed: false`).

You can select a structure, show its related structures in two tiers, isolate groups and body regions, turn layers On, Ghost or Off, peel muscles by depth, hide structures, search, read the info panel, colour bones by region, show labels, explode joints, take screenshots and share links. Everything is in the URL. It works by keyboard and touch, passes axe-core (WCAG 2.2 A/AA) on every UI state, and runs on a PC and an iPhone at the display's frame rate.

The geometry is Z-Anatomy's `Startup.blend` (commit `71919ee`), built offline in Blender (`bpy` as a Python module) into compressed glTF files that are committed to `public/models/`. Nothing runs on a server: GitHub Pages serves `dist/`.

---

## 2. Systems, layers and kinds

| Term | What it is | Today | Where |
| --- | --- | --- | --- |
| **System** | A body system: a group header in the Layers panel and the sidebar, its own edge types and presets, one sidebar tree chunk | `musculoskeletal` (the fixture adds `demo`) | `src/systems/<system>/system.ts`, `edges.ts`, `content.ts` |
| **Layer** | One toggle (On / Ghost / Off), one set of model files, one content folder, one search index | `bones` (eager), `cartilage`, `ligaments`, `muscles` (lazy) | `src/systems/<system>/<layer>/{layer,content}.ts`, `build.json` |
| **Kind** | A type of structure inside a layer: its tier rules, panel, search fields, nouns | bones: `bone`, `tooth`; muscles: `muscle`, `muscle_part`; ligaments: `ligament`; cartilage: `cartilage`, `disc`, `meniscus` | `KindDescriptor` in the layer's `layer.ts`, `KindContent` in its `content.ts` |
| **Overlay** | Extra geometry drawn for a layer's structures, not selectable | `attachments` (the muscles' patches) | `LayerDescriptor.overlays`, an extra file in the layer's `build.json` |
| **Body regions** | A platform feature, not a system: 35 fine regions (10 coarse) with `located_in` membership | | `src/systems/regions.ts`, §11 |

Every descriptor has **two halves**, so zod and the schemas stay out of the main chunk:

- **Runtime half** (`layer.ts`, `system.ts`, `edges.ts`; main chunk, data and small pure functions only): listed in `src/systems/registered.ts` (`SYSTEMS`, `REGISTRY`, `REGIONS`). Every lookup the app makes goes through `src/systems/registry.ts` (`LayerId`, `LAZY_LAYERS`, `EAGER_LAYER`, `layerByCode`, `DEFAULT_MODES`, `PRESETS`, `EDGE_TYPES`, `kindDescriptor`, `tierWording`, …).
- **Authoring half** (`content.ts` per layer and per system, `build.json`): listed in `src/systems/registry.content.ts` (`CONTENT_REGISTRY`, `SYSTEM_CONTENT`). Read only by validation, the content compilers, the Vite plugins and the build scripts.

**Registry isolation.** `tests/registryIsolation.test.ts` fails on a layer or kind ID (a quoted literal, a literal type, or a layer ID used as a property name) anywhere in `src/` or `scripts/` outside `src/systems/**`. Its allowlist, `tests/registry-allowlist.json`, has **no file entries** since M15 CF. Four `otherVocabulary` entries stay, because those words aren't layer or kind names: the colour mode `"bone"`, the three.js material name `"bone"`, the migration record's `bones` field and the `section-muscles` test ID.

**The fixture** (`tests/fixtures/systems/`) proves the registry is enough: a system `demo` with one layer `widgets` (code `w`, 12 generated boxes, two edge types of its own, tier rules, a panel, a `byKind` tree, a preset that isolates a group, a transitive tier 2, a search index, region chunking, a generator `build.json`). `vite build --mode fixture` swaps `registered.ts` for `tests/fixtures/systems/registry.ts` and builds `dist-fixture/`; Playwright's `fixture` project serves it on port 4175. No file outside the fixture folder names it.

**Goldens** (`tests/golden/`: `tiers`, `panels`, `urls`, `search`, `tree`, `regions`, for all 1,138 IDs) pin the behaviour. `npm run golden` compares them; they are never rewritten without the user's approval. When a function moves, the harness's import changes, never the snapshot.

---

## 3. What a new system needs

A checklist. `docs/ADDING-A-SYSTEM.md` (M15 CJ) gives the same steps in order, each with the fixture file that does it for `demo`.

**Source and IDs**
- [ ] An audit of the source collections, written by one script (counts, bounds, holes, modifiers, negative scale), with its report in `assets/audit/`. Never fan out a measuring job.
- [ ] A mapping script in `src/systems/<system>/mapping/`: source objects → stable IDs (snake_case, `_left`/`_right`/none), kinds, parents, merges and exclusions. It writes the ID table (`IdRow`s: `id`, `name`, `latin`, `kind`, `layer`, `side`, `group`, `meshAvailable`, optional `parent`, `partType`, `parts`) and the mapping file (`map`: ID → source objects). Judgement calls are tables in the script plus `content/QUESTIONS.md` entries.

**Descriptors**
- [ ] `system.ts`: `id`, `label`, `edgeTypes` (in `edges.ts`), `presets`.
- [ ] Per layer, `layer.ts`: `id`, a new one-letter `code` (never reused), `label`, `ghostOrder`, `colour`, `models` (`file`, `eager: false`, `chunking`), `contentChunk`, `defaultSetting: "off"`, `tree`, and `kinds` with `noun`, `labelPriority`, `searchFields`, `tiers`, `panel`, `chrome`.
- [ ] Per layer, `content.ts`: `folder`, `build`, `searchChunk`, `idsFile`, and per kind a zod `schema`, `bodyWords` and an `edges` extractor; `rules`, `validate`, `derivedLists`, `patches` if needed.
- [ ] The system's `content.ts` if edges come from files that aren't one structure's front matter, or if it has nodes that aren't structures (the joints).
- [ ] One line each in `src/systems/registered.ts` (`SYSTEMS`, `REGISTRY`) and `src/systems/registry.content.ts` (`CONTENT_REGISTRY`, `SYSTEM_CONTENT`).

**Content**
- [ ] `content/<folder>/<id>.md` for every ID: left and midline by hand (or by `content-writer` batches for 100+ files), right side by `npm run content:mirror`. `npm run validate-content` must pass.
- [ ] Synonyms (`content/synonyms.json`) and depth (if the layer has a `depth` control).

**Geometry**
- [ ] `build.json` beside `layer.ts` (§4): source, files with LOD targets and size caps, decimation weights, cleanup, AO, compression. The drawn total must stay under 1.5 M triangles on desktop and 450 k on a phone (the governor caps or prompts above that, §11), so a new layer's budget is a decision for the spec.
- [ ] `npm run build-models -- --layer <id>` (into `.cache/` by default), `npm run check-models`, then `--write-manifests` and commit the `.glb` files and manifests.
- [ ] `npm run regions` to add the new structures' `located_in` edges (check the volumes first: QUESTIONS 140, the shoulder box reaches over the lung).

**Checks**
- [ ] Colours: the new layer's `colour` must pass `tests/colourVision.test.ts`, which builds every pair from the registry (ΔE2000 ≥ 8 under normal vision, deuteranopia and protanopia). The proposed vessel, nerve and organ colours are in `tests/fixtures/future-colours.json` (§10).
- [ ] The isolation test (no layer or kind ID outside `src/systems/**`).
- [ ] The goldens cover every ID, so they grow: check the old IDs' entries are unchanged, then write the new ones with the user's approval.
- [ ] `npm run docs:tables` to regenerate the edge type table (§5); `npm run check` fails until you do.
- [ ] `npm run check`, the Playwright suite (both projects), `npm run perf-load` and the main-chunk size.

---

## 4. Descriptor reference

Types: `src/systems/types.ts` (runtime), `src/systems/contentTypes.ts` (authoring), `src/systems/buildSchema.ts` (`build.json`), `src/graph/types.ts` (edge types and tier rules). "Read by" names the main code that uses a field; most reads go through a lookup in `src/systems/registry.ts`.

### `SystemDescriptor` (`system.ts`)

| Field | What | Read by |
| --- | --- | --- |
| `id` | Stable system ID; tree chunk `virtual:skeleton-tree-<id>` | `TREE_SYSTEMS`, `treeChunk`, `scripts/lib/soft-tree-data.ts` |
| `label` | Layers panel group header, sidebar system row | `src/ui/LayersPanel.tsx`, `src/ui/Sidebar.tsx` (`sidebarRows`) |
| `edgeTypes` | The system's `EdgeTypeDescriptor`s (below) | `EDGE_TYPES` → `src/graph/compile.ts`, `graph.ts`, `query.ts`, `scripts/docs/tables.ts` |
| `presets` | `{ id, label, summary, modes, depth?, group?, region?, section? }`: layer modes in one click (any registered layer: M18 DG lets a preset ghost another system's layers as context); with `group` (M17 CU) the preset then isolates that tree group, with `region` (M18 DG) focuses that body region and with `section` (`{ mode: t/s/c, at, flip? }`) sets that cut locked to the region; pressed only while all of them hold (`PresetView`), and announced as one message | `PRESETS`, `presetModes`, `presetOf` → `LayersPanel.tsx`, `src/content/announce.ts` |

### `EdgeTypeDescriptor` (`edges.ts`)

| Field | What | Read by |
| --- | --- | --- |
| `id` | Stable; tier rules and panel sections name it | `edgeTypeIndex` (`src/graph/edgeTypes.ts`) |
| `label`, `inverse` | Forward and backward names; a tier step or panel section may follow the inverse label backwards (`null`: never, or symmetric) | `byLabel`, in the tier engine and `src/panel/model.ts` |
| `symmetric` | Stored once as `from < to`, read from either end | `compileGraph`, `createGraph`, `shipEdges` |
| `derived` | Computed by a rule; a file that writes it is an error | `compileGraph` |
| `shipsWithOwnSystem` | M17 CW: ships only in its own system's lazy chunks, never another system's or the main chunk (an organ lying against a bone; decision 7) | `edgeTypeShipLayers` (registry), `shipEdges` |

### `LayerDescriptor` (`layer.ts`)

| Field | What | Read by |
| --- | --- | --- |
| `id`, `system` | Layer ID (store keys, URL), its system | `LayerId`, `layersOfSystem`, `systemMode` |
| `code` | One URL letter, stable forever (`layers=b:on,…`) | `layerByCode` → `src/state/url.ts`; `DEBUG_CODES` |
| `label` | Shown in the Layers panel, legend, announcements | `layerLabel` |
| `ghostOrder` | Draw order among the ghost batches (0 first) | `src/layers/LayerScenes.tsx` |
| `colour.material` | The layer's sRGB colour | `layerColour` → the batches' materials, `src/ui/Legend.tsx` |
| `colour.keyLabel`, `colour.debug` | Legend entry name if not the label; M6's debug-view colour | `Legend.tsx`; `debugFacts` → `src/scene/DebugLayers.tsx` |
| `colour.shades` | Named shades a part type can use (the muscles' `tendon`) | `partTypeShade`, `shadeOf` (`src/layers/softIds.ts`) |
| `colour.dim` | Context dimming amount when related to another layer's focus (muscles 0.35) | `src/scene/dimming.ts` |
| `colour.neverWith` | Layers it is never drawn with (their pairs are skipped) | `tests/lib/colourTable.ts` |
| `models.file` | `public/models/<file>-<lod>.glb` | `src/layers/urls.ts`, `scripts/lib/model-checks.ts`, `build-plan.ts` |
| `models.eager` | Loaded with the main chunk (one layer: bones), else the first time it isn't Off | `EAGER_LAYER`, `LAZY_LAYERS` → `Viewer.tsx`, `LayerScenes.tsx` |
| `models.chunking` | `"single"` or `"region"` (one file per coarse region per LOD) | `scripts/lib/index-plugin.ts` (`virtual:skeleton-chunks`), `src/regions/chunks.ts`, `scripts/models/split-regions.ts` |
| `models.debugManifest` | The build manifest, a chunk fetched only by `?debug` | `debugFacts` → the bounds check |
| `contentChunk` | The layer's content module (`virtual:skeleton-soft-content-<layer>`) | `scripts/lib/content-plugin.ts`, `src/content/softContentLoader.ts` |
| `defaultSetting` | On / Ghost / Off on a first visit | `DEFAULT_MODES` → `src/state/store.ts` |
| `depth` | `{ stops, legacy? }`: the peel control (muscles) | `DEPTH_LAYER`, `depthStops` → `LayersPanel.tsx`, `url.ts`, `src/content/softRegistry.ts` |
| `overlays` | `OverlaySpec[]`: `id`, `debugCode`, `file`, `colour.debug`, `when: "selected-tier"`, `debugManifest` | `OVERLAYS` → `LayerScenes.tsx` (`PatchScene`), `check-models`, the build plan |
| `tree` | A `TreeSpec`: `hierarchy` (the eager layer), `regionCompartment`, `byJoint`, `byKind` or `byField` (M17 CU: an ID table field's values → structure → parts, a structure listed under each of its values), with `root { label, name, order }` | `src/tree/build.ts`, `TREE_ROOTS`, `EAGER_TREE`, `src/content/searchDocuments.ts` |
| `searchStopWords` | Generic words beyond the first kind's noun (none today) | `src/content/search.ts` |
| `kinds` | `KindDescriptor[]` | below |

### `KindDescriptor` (inside `kinds`)

| Field | What | Read by |
| --- | --- | --- |
| `id`, `label` | Kind ID; the panel's type badge | `kindDescriptor`, `layerOfKind`; `src/panel/model.ts` |
| `sideInName` | `false` where the name says the side (teeth) | `src/content/names.ts`, `placeholder.ts`, `panel/model.ts` |
| `noun` | `{ one, many }` for counts; the first kind's noun is a search generic word | `kindNoun`, `countKind`, `announce.ts`, `search.ts`, `src/content/validate.ts` |
| `labelPriority` | Lower first: the labels' focus layer, the announcements' count order | `COUNT_ORDER`, `LABEL_ORDER`, `src/scene/labels.ts` |
| `searchFields` | Which of `name`, `common`, `synonyms`, `latin`, `fdi` its search documents fill | `src/content/searchDocuments.ts` |
| `parentOf` | `{ childKind, selection: "nested", maxParts, via }`: a click selects the parent, then the part | `resolveClick`, `src/scene/isolation.ts`, `labels.ts`, `src/tree/build.ts`, `Tooltip.tsx`, `maxPartsOf` |
| `tiers` | `t1`, `t2`, `ant`: tier rules (§9) with their `wording` | `tierEngine` (`src/graph/query.ts`) via `tiers()` in `src/content/appGraph.ts`; `tierWording`, `hasTier`, `tierCountKind` |
| `partTypes` | `{ id, label, shade? }` subtypes (head, belly, tendon, …) | `PART_TYPES`, `partTypeShade`, the panel badge |
| `roles` | `RolesSpec`: origin/insertion tints from the graph and the patches | `rolesSpecOf` → `rolesOf` (`appGraph.ts`) → `src/scene/tints.ts` |
| `panel` | `PanelSection[]` in render order: `text`, `list` (M17 CX: `labels` for its values), `links` (M17 CX: `groupBy: "layer"`, one heading per layer), `grouped-links`, `actions-table`, `custom` | `src/panel/model.ts` → `Sections` in `src/ui/InfoPanel.tsx`; `panelEdgeTypes` |
| `chrome` | `PanelChrome`: type line, badges, draft rule, breadcrumb `trail`, `noModelNote` (not for a parent drawn as its parts), `partOf`, `common`, `unwritten` | `src/panel/model.ts`, `src/ui/Breadcrumb.tsx` |

### `RegionsDescriptor` (`src/systems/regions.ts`)

| Field | What | Read by |
| --- | --- | --- |
| `edgeType` | `located_in` (inverse `contains`), last in `EDGE_TYPES` | `LOCATED_IN`, `appGraph.ts` (chunk `regions`) |
| `node` | The graph node kind of a region (`"region"`) | `scripts/docs/tables.ts` |
| `membershipFile` | `assets/build/located-in.json` (written by `npm run regions`) | `scripts/regions/membership.ts`, `index-plugin.ts`, `validate-content` |
| `volumesFile` | `assets/build/region-volumes.json` (written by `npm run regions:volumes`) | `scripts/regions/volumes.ts`, `index-plugin.ts`, `validate-content` |

### `LayerContent` (`content.ts`, authoring half)

| Field | What | Read by |
| --- | --- | --- |
| `folder` | `content/<folder>/<id>.md` | `contentFolder`, `src/content/softCompile.ts`, `scripts/lib/content-files.ts` |
| `build` | The layer's `build.json` | `scripts/lib/build-config.ts`, `build-plan.ts` |
| `searchChunk` | `virtual:skeleton-search-<layer>` | `content-plugin.ts`, `src/content/searchLoader.ts`, `scripts/build-search-index.ts` |
| `kinds` | `KindContent` per kind ID (below) | `schemaForKind`, `bodyWordsOf`, `entryCheckOf`, `compileContentGraph` |
| `idsFile` | The lazy layer's ID table (rows of other layers in the same file are left to them) | `scripts/lib/index-plugin.ts`, `searchDocuments.ts` |
| `depthFile` | The depth table (`content/muscle-depth.json`) | `DEPTH_FILE`, `index-plugin.ts` |
| `rules` | Derived-edge rules, `(edges, ctx) → edges`, run after every extracted edge | `compileContentGraph` |
| `derivedLists` | The content chunk's derived lists (synergists, antagonists) | `softCompile.ts` |
| `validate` | Checks across the layer's entries, as error lines | `src/content/softValidate.ts` |
| `listedKeys` | Side-free keys the layer's rules name; each must exist | `softValidate.ts` |
| `handWrittenTwins` | M17 CY: side-free keys of left/right twins whose anatomy differs (the lungs, the main bronchi…); both sides are written by hand, `content:mirror` and the mirror check skip them, and each key must be a left/right pair in the ID tables. A right-side ID with no left twin (the right middle lobe) is also written by hand | `scripts/content/mirror.ts`, `softValidate.ts` |
| `patches` | The overlay's patches, shipped in the content chunk for the tints | `softCompile.ts`, `readLayerPatches` |

`KindContent`: `schema` (zod, strict), `bodyWords` (`{ min, max }`), `edges` (front matter → edges), `validate` (one entry's cross-file checks, given an `EntryCheck`). `SystemContent`: `id`, `sources` (edges from JSON files, each with its `where`), `nodes` (non-structure graph nodes: the 404 joints), `rules` (run after every layer's rules), `adjacency` (M17 CV: what `npm run adjacency` measures for the system: source layers, files, thresholds, the report's sanity checks). The organs' system rule `adjacentTo` turns the measured file into `adjacent_to` edges (M17 CW). Its `sources` give each organ part's `part_of_organ` from `content/organ-ids.json` (M17 CX), so the tiers and nested selection know an organ's parts before its file is written.

### `build.json` (beside `layer.ts`; schema `src/systems/buildSchema.ts`)

Two shapes, chosen by `source`. Every key the Blender build reads is required (no defaults in Python); `buildConfigErrors` adds the rules zod can't state. Read by `scripts/blender/build_layer.py` through the plan from `scripts/lib/build-plan.ts`, and by `scripts/lib/build-config.ts` (`check-models`, `perf-load`, the e2e budgets). `tests/buildConfig.test.ts` checks that every file agrees with its descriptor.

| Field | What |
| --- | --- |
| `source` | Blender: `blend: "z-anatomy"`, `collections` (documentation), `mapping`, `ids`, `audit`, `filter` (`{ layer }` for a shared ID file, or null). Generator: `generator` (a script that writes the files; the fixture) |
| `files[]` | The layer's own file first (`overlay: null`), then its overlays'. Each: `stem`, `overlay`, `lods.{high,low}.{targetTris, maxMiB, alpha}`; Blender only: `mapKey` (key of the mapping file), `minTris` (per-object floor), `weights` (the first match of `kind`, `groupHas` or `idPrefix` wins, else 1), `aoMinSpread` |
| `chunking` | Must equal `models.chunking` |
| `compress.vp` | gltfpack position bits (14 everywhere) |
| `cleanup` | `mergeDist` (1e-6 m), `holeMaxEdges` (100), `bboxTol` (1e-4 m, the bounds assertion), `orient` (`"volume"` or `"volume+ao"`) |
| `ao` | `method` (`cycles`, falling back to `raycast`), `scope` (`object` or `layer`), `samples`, `distance`, `flipBelow` (set exactly with `volume+ao`) |
| `material` | The material the AO bake assigns (files are exported without materials) |
| `curves` | Optional, Blender only (M16 CO; `buildConfigErrors` rejects it on a generator): the curve stage. `sides` (round bevel), `maxAngle` (degrees of turn per length segment), `cap` (triangles per object: coarser angles, then fewer sides), `fillCaps`, `boundsTol` (m, added to `bboxTol` for a curve's bounds: the bevel change). Curve objects are rebuilt in memory by the M15 spike's rules (`pipeline_lib.py`) before extraction; an object (profile) bevel keeps its profile. Absent: a curve object in the mapping fails the build. Tested on synthetic curves by `npm run test:blender` (`scripts/blender/test_curve_stage.py`) |

Per-object budget: t = k · w · n^alpha, with k solved so the file meets `targetTris`, capped at the source total; no object goes below `minTris` (or its source count).

---

## 5. Edge types

Every relationship is a typed edge, compiled at build time from the authoring files (`compileContentGraph` in `src/systems/registry.content.ts`, over the generic `src/graph/compile.ts`). The table below is **generated** from the registry's `EDGE_TYPES` and the compiled edges by `scripts/docs/tables.ts`. `npm run docs:tables -- --check` runs in `npm run check`, so the table can't drift. "From → to kinds" counts the stored edges by their ends' kinds (`joint` and `region` are non-structure nodes); "where" is the file or rule that wrote them.

<!-- generated:edge-types (npm run docs:tables; do not edit by hand) -->
| Edge type | Label (inverse) | Symmetric | Derived or authored | Edges | From → to kinds | Where the edges come from |
| --- | --- | --- | --- | ---: | --- | --- |
| `articulates_with` | articulates with | yes | authored | 357 | bone ↔ bone 325; bone ↔ tooth 32 | `content/articulations.json` 357 |
| `member_of_joint` | member of joint (has structure) | no | authored | 596 | ligament → joint 273; joint → joint 268; disc → joint 25; cartilage → joint 18; meniscus → joint 12 | `content/ligaments/` front matter 273; `content/joints.json` 268; `content/cartilage/` front matter 55 |
| `part_of` | part of (has part) | no | authored | 146 | muscle_part → muscle 146 | `content/muscles/` front matter 146 |
| `originates_on` | originates on (origin of) | no | authored | 1,171 | muscle → bone 866; muscle_part → bone 185; muscle → ligament 58; muscle → cartilage 18; muscle_part → cartilage 14; muscle_part → ligament 12; muscle → muscle_part 8; muscle → muscle 4; muscle_part → muscle_part 4; muscle → meniscus 2 | `content/muscles/` front matter 1,163; rule `inheritAttachments` (muscles) 8 |
| `inserts_on` | inserts on (insertion of) | no | authored | 987 | muscle → bone 756; muscle_part → bone 164; muscle → muscle_part 18; muscle → cartilage 16; muscle_part → muscle_part 14; muscle → ligament 12; muscle → muscle 2; muscle_part → ligament 2; muscle_part → meniscus 2; muscle_part → disc 1 | `content/muscles/` front matter 871; rule `inheritAttachments` (muscles) 116 |
| `connects` | connects (connected by) | no | authored | 1,083 | ligament → bone 1,061; ligament → meniscus 18; ligament → ligament 2; ligament → muscle 2 | `content/ligaments/` front matter 1,083 |
| `attached_to` | attached to (has attached) | no | authored | 118 | disc → bone 50; cartilage → bone 38; meniscus → bone 20; cartilage → cartilage 6; meniscus → cartilage 2; meniscus → ligament 2 | `content/cartilage/` front matter 118 |
| `acts_on` | acts on (acted on by) | no | authored | 726 | muscle → joint 688; muscle_part → joint 38 | `content/muscles/` front matter 726 |
| `region_neighbour` | region neighbour | no | authored | 4,611 | bone → bone 2,335; tooth → tooth 932; bone → tooth 672; tooth → bone 672 | `content/regions.json` 4,611 |
| `synergist_of` | synergist of | no | derived | 3,508 | muscle → muscle 2,800; muscle_part → muscle 572; muscle → muscle_part 86; muscle_part → muscle_part 50 | rule `synergistsAndAntagonists` (muscles) 3,508 |
| `antagonist_of` | antagonist of | no | derived | 2,768 | muscle → muscle 1,960; muscle_part → muscle 640; muscle → muscle_part 104; muscle_part → muscle_part 64 | rule `synergistsAndAntagonists` (muscles) 2,768 |
| `adjacent_tooth` | adjacent tooth | no | derived | 60 | tooth → tooth 60 | rule `adjacentToothEdges` (bones) 60 |
| `shares_joint_with` | shares a joint with | yes | derived | 1,509 | ligament ↔ ligament 963; disc ↔ disc 253; disc ↔ ligament 165; ligament ↔ meniscus 102; cartilage ↔ ligament 22; meniscus ↔ meniscus 4 | rule `sharesJointEdges` (musculoskeletal) 1,509 |
| `part_of_organ` | part of organ (has organ part) | no | authored | 29 | organ_part → organ 29 | `content/organ-ids.json` 29 |
| `branches_from` | branches from (gives off) | no | authored | 36 | duct → duct 26; duct → organ 10 | `content/organs/` front matter 36 |
| `drains_into` | drains into (receives) | no | authored | 7 | duct → organ 5; organ → duct 2 | `content/organs/` front matter 7 |
| `continuous_with` | continuous with | yes | authored | 20 | organ_part ↔ organ_part 7; organ ↔ organ 5; organ ↔ organ_part 4; duct ↔ duct 2; duct ↔ organ_part 2 | `content/organs/` front matter 20 |
| `covers` | covers (covered by) | no | authored | 9 | membrane → organ 6; membrane → organ_part 3 | `content/membranes/` front matter 9 |
| `adjacent_to` | lies against | yes | derived | 820 | muscle ↔ organ_part 111; muscle ↔ organ 69; duct ↔ organ_part 68; duct ↔ muscle 56; duct ↔ duct 48; organ_part ↔ organ_part 47; gland ↔ muscle 38; bone ↔ organ 35; organ ↔ organ_part 35; bone ↔ organ_part 33; duct ↔ membrane 31; duct ↔ organ 29; organ ↔ tooth 24; organ ↔ organ 23; bone ↔ duct 21; muscle_part ↔ organ 21; membrane ↔ organ_part 20; membrane ↔ muscle 16; muscle_part ↔ organ_part 12; duct ↔ muscle_part 10; ligament ↔ organ 9; membrane ↔ organ 9; bone ↔ gland 8; ligament ↔ organ_part 7; disc ↔ gland 5; gland ↔ gland 5; gland ↔ organ 5; duct ↔ ligament 4; duct ↔ gland 3; gland ↔ ligament 3; gland ↔ organ_part 3; membrane ↔ muscle_part 3; organ_part ↔ tooth 3; duct ↔ tooth 2; gland ↔ muscle_part 2; disc ↔ organ_part 1; membrane ↔ membrane 1 | rule `adjacentTo` (organs) 820 |
| `located_in` | located in (contains) | no | authored | 2,607 | muscle → region 1,096; ligament → region 478; bone → region 339; muscle_part → region 303; tooth → region 72; organ → region 64; disc → region 60; duct → region 54; organ_part → region 49; cartilage → region 44; meniscus → region 22; gland → region 17; membrane → region 9 | `assets/build/located-in.json` 2,607 |
| **20 types** | | | | **21,168** | | |
<!-- /generated:edge-types -->

Notes:
- `synergist_of`, `antagonist_of` and `adjacent_tooth` are **directed**, though the platform spec's table calls the first two symmetric: the M8 synergist rule isn't symmetric (508 and 572 one-way pairs), and the panel keeps a tooth's mesial neighbour first. `region_neighbour` is stored as `content/regions.json` writes it, one direction per entry.
- `adjacent_tooth` and `shares_joint_with` aren't in the platform spec's table: two of the old rules aren't paths over the listed edges (M12 decision 2).
- `originates_on` and `inserts_on` are authored types, but a part's inherited attachments are added by a rule (`inheritAttachments`), with meta `inherited` so the panel can leave them out.
- **Shipping.** The eager layer's edges ride with the always-loaded ID index (`virtual:skeleton-graph`); each lazy layer's content chunk carries the edges from and to its structures (`src/graph/ship.ts`, an ID table plus run-length rows in `codec.ts`). `located_in` ships **eagerly** with the index (the region view, the governor and the chunk choice need it before a layer loads) and is never compiled into the content graph. The runtime graph (`createGraph`, `appGraph`) adds chunks idempotently and is filtered by the layers that are On or Ghost.

---

## 6. Model source and pipeline

- **Source:** Z-Anatomy `Startup.blend` (https://github.com/Z-Anatomy/Models-of-human-anatomy, commit `71919ee`), fetched into `.cache/z-anatomy/` by `scripts/setup-blender.sh`, with `bpy==5.3.0` (Python 3.13). Bones come from `1: Skeletal system`; soft tissue from `3: Joints`, `4: Muscular system`, the cartilage meshes in `1`, and the patches in `2: Muscular insertions`. Collections 5–9 are audited, not used (`STATUS-M10.md` §9, `assets/audit/REPORT-body-systems.md`).
- **Licence:** Z-Anatomy is CC BY-SA 4.0 (Gauthier Kervyn and Marcin Zielinski); its meshes come from BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japan (the bone spec said CC BY 4.0; the app credits it as Z-Anatomy does). Share-alike applies to everything built from the meshes. `public/ATTRIBUTION.md` names the collections and files.
- **Source facts:** metres, Z up, facing −Y; the exporter's Y-up conversion gives the spec's Y up, facing +Z. Vertebrae, ribs and sternum have object scale 10; 119 left bones (and 739 soft objects) are linked duplicates with negative scale, so every object's mesh is made single-user, the world transform applied, and the winding flipped where the determinant is negative.
- **Audits:** `scripts/blender/audit_source.py` → `assets/audit/z-anatomy.json`, `REPORT.md` (bones); `audit_soft_tissue.py` → `soft-tissue.json`, then `src/systems/musculoskeletal/mapping/classify_soft_tissue.py` → `REPORT-soft-tissue.md` (`npm run audit-soft`). The source has **no articular cartilage** (the user went on without it). Organs (M16 CL): `src/systems/organs/mapping/audit_organs.py` → `assets/audit/organs.json`, `REPORT-organs.md` (`npm run audit-organs`; `--report-only` rewrites the report without Blender).
- **Mapping** (`src/systems/musculoskeletal/mapping/`, since M15 CF): `generate_ids.py` (`npm run ids` → `content/ids.json`, `assets/mapping/source-to-id.json`: 238 IDs, 234 meshes, the 4 wisdom teeth missing, the sternum joined from three objects) and `generate_soft_ids.py` (`npm run soft-ids` → `content/soft-ids.json`, `assets/mapping/soft-to-id.json`: 900 IDs, 838 mapped, 23 discs merged with their nucleus pulposus, 4 IDs without a mesh, 15 structures missing with no ID, 269 source objects excluded; parts only where the source splits a muscle, meshes never cut). Judgement calls: tables in the scripts, QUESTIONS 37–62.
- **Build** (M15 CE): `npm run build-models [-- --layer <id>] [-- --ao raycast] [-- --write-manifests]` (`scripts/build-models.sh`) loops over the registry: the plan (`scripts/models/build-plan.ts`), one `build_layer.py` run for every Blender layer (its steps in `pipeline_lib.py`, which holds no constants), `compress-models.sh` per layer (`gltfpack -cc -kn -kv -vp <compress.vp>`, with `split-regions.ts` first for a chunked layer), then `check-models`. Per file: evaluated mesh × world matrix, winding fixed, merge by distance, loose and duplicate geometry deleted, holes up to 100 edges filled, orientation by signed volume (and by AO for the soft layers), origin to the bounds centre (origin only), **world bounds asserted against the audit within 1e-4 m**, AO baked into `COLOR_0` (Cycles, per object), decimation per object to the LOD budgets, `.glb` export with one node per ID. Output goes to `.cache/build/` unless `BUILD`, `OUT` or `MANIFESTS` say otherwise; all four layers take about 8 minutes.
- **Parity** (M15 CC): `npm run models:parity -- <dir>` compares a rebuild with the committed files (names, order, triangles, bounds ≤ 0.01 mm, manifests, `check-models` output). A full rebuild from `build.json` matches the committed files; six files are byte-identical and the rest differ only in Cycles AO noise on three nodes. **The committed models and manifests haven't changed since M7** (the bones' since M1).
- **Adjacency** (M17 CV, `SPEC-organs.md` §6.3): `npm run adjacency` (`scripts/adjacency/compute.ts`, lib `scripts/lib/adjacency.ts`) reads every layer's committed high-LOD model (no Blender) and, for each system whose content half has `adjacency`, measures every structure in its source layers against every structure in every layer: a neighbour when its surface lies within 4 mm of at least 5 % of up to 4,000 strided vertices (three-mesh-bvh closest point; a pair of two sources both ways, kept if either passes; a structure and its own part not measured). Hand overrides with reasons; the report has the spec's sanity table, with the nearest miss for a missing pair. The organs: `assets/build/adjacency-organs.json` (818 pairs), `REPORT-adjacency.md`, about 5 s; `-- --check` is in `npm run check`. CW feeds the pairs into the graph as `adjacent_to`.
- **Curve spike** (M15 CG–CH, nothing shipped): `scripts/blender/rebuild_curves.py` re-tessellates the vessels and nerves (collections 5 and 7: 903 bevelled curves, 4.8 M triangles at the source's 12 sides) with adaptive length (≤ 10° per segment), a 10k-triangle cap per object and closed ends. Whole body, measured: 0.93 M / 1.19 M / 1.67 M triangles at 6 / 8 / 12 sides; projected packed size 4.2 / 5.1 / 6.5 MB (from the left upper limb, exported and packed: 136 objects, 0.61 MB at 8 sides). **The user chose 8 sides.** Report and screenshot pairs: `assets/audit/REPORT-curve-spike.md`, `assets/audit/curve-spike/`.

---

## 7. Loading and rendering

### Files (`public/models/`: gltfpack with Meshopt, `KHR_mesh_quantization`, 14-bit positions)

| File | Nodes | High triangles | Low triangles | High file | Low file | Max bounds drift |
| --- | --- | --- | --- | --- | --- | --- |
| skeleton | 234 | 499,981 | 149,913 | 2.59 MB | 0.91 MB | 0.014 mm |
| muscles | 477 | 799,750 | 229,800 | 4.62 MB | 1.61 MB | 0.285 mm (low) |
| ligaments | 300 | 119,938 | 39,934 | 0.85 MB | 0.44 MB | 0.019 mm |
| cartilage | 61 | 79,965 | 29,976 | 0.44 MB | 0.20 MB | 0.004 mm |
| **four layers** | 1,072 | **1,499,634** (budget 1.5 M) | **449,623** (budget 450 k) | 8.50 MB | 3.16 MB | |
| attachments (patches) | 697 | 149,676 | 49,772 | 1.29 MB | 0.79 MB | 0.010 mm |

Each node is named by its ID, with one unnamed child holding the quantised mesh. `npm run check-models` checks every file (real and fixture): names exactly the `meshAvailable` IDs (and the patch keys), size and triangle budgets from `build.json` (±15 %), and every node's world bounds against its manifest within 1 mm. Patches load only while a muscle is at tier 1 or 2.

### Load order (`src/scene/Viewer.tsx`, `loadSkeleton.ts`, `lod.ts`)
1. `index.html` preloads `skeleton-low.glb`. The low model is shown, then the high one (`prefetchModel` starts it as soon as the low one is parsed) swaps in.
2. `chooseLod` stops at low on small screens, low memory or weak GPUs; `?lod=low|high|both` and Settings override it; the budget governor may cap layers to low (§11).
3. A lazy layer fetches nothing until it is first On or Ghost. Then the lazy `LayerScenes` chunk mounts its scene, with content-hashed URLs (`virtual:skeleton-model-versions`) and byte progress (`layerLoad` in the store; progress and Retry in the Layers panel). A chunked layer fetches only the region files the view needs. Scenes stay mounted when turned Off.
4. The always-loaded **ID index** (`virtual:skeleton-index`, main chunk, about 9.5 kB gzip) knows every ID's layer, kind, name, side, parent and depth, the joint nodes, the region membership and triangle totals, so names, links, URLs and the governor work before any layer loads.

### Rendering
- **`THREE.BatchedMesh`** per layer: one solid and one ghost batch (translucent, sorted, no depth writes), plus one for the patches (`src/scene/batchSkeleton.ts`, `batchLayer`). The instance matrix is the glTF mesh's world matrix; vertices are never moved. The batches live in a main-chunk store (`src/scene/layerRegistry.ts`) driven by `Isolation.tsx`.
- **The view** (`sceneView`, `applyLayerView` in `src/scene/isolation.ts`): per layer, which structures are solid, ghosted, hidden or the focus, from the layer modes, the isolation, the body region, the depth peel and Hide. Depth peel, Hide and regions **hide** (so what's under them can be clicked); Ghost mode and isolation ghost.
- **Picking:** one ray against every layer's solid batch (three-mesh-bvh), nearest hit wins; ghosts and hidden structures aren't pickable; tiny structures (radius < 2 cm) get screen-space hit areas (22 px touch, 6 px mouse; `src/scene/pick.ts`).
- **Outlines:** inverted hulls sharing the batch's buffers (`src/scene/outline.ts`): 3 px selection, 1.5 px hover; a selected muscle outlines each part.
- **Lighting:** one key light, `RoomEnvironment`, baked AO remapped by `AO_FLOOR` (`src/scene/material.ts`). No shadows.
- **Draw calls:** 2 for the skeleton, 4 with every layer solid, 9–10 at a muscle's tier 2 with antagonists. Budget < 20.
- **Missing meshes:** the 4 wisdom teeth and the patellar ligament and articularis genus (each side) show a "No 3D model" note; the 58 muscles with parts are drawn as their parts.
- **Debug:** `?debug` (bounds check, layer timings, `data-*` attributes, `window.__viewer`), `?debug&layers=all` (M6's flat-colour view), `?debug&regions[=key]`, `?debug&budget=<n>`, `?debug&labelmax=<n>`, `?bench`.

---

## 8. Content formats

Schemas are each kind's `KindContent.schema` (zod, strict; shared pieces in `src/content/schema.ts` and `softSchema.ts`, the bones' own in `src/systems/musculoskeletal/bones/schema.ts`). `npm run validate-content` enforces them, the cross-file rules (`validate` on the kinds and layers) and the graph checks, and prints the edge counts. Left and midline files are written by hand; `npm run content:mirror` writes the right side; validation fails if they drift.

| Kind(s) | Folder | Front matter (beyond `id`, `name`, `latin`, `commonName`, `side`, `kind`, `clinicalNote`, `reviewed`) | Body |
| --- | --- | --- | --- |
| bone, tooth | `content/bones/` (238) | `region` (hierarchy keys), `type`, `toothType`, `ta2` (null everywhere), `functions`, `landmarks` (`position` null everywhere) | 40–80 words |
| muscle | `content/muscles/` (408) | `region`, `compartment`, `parts`, `origin`/`insertion` (`{ structure, landmark? }` or `{ soft }`), `actions` (`{ joint, movement, role }`), `functions?`, `innervation`, `synergistOverrides?` | 40–80 |
| muscle_part | `content/muscles/` (129) | `partType`, `parent`, `alsoServes`, `origin`/`insertion` (or `"inherit"`), `actions`, `innervation?` | 20–60 |
| ligament | `content/ligaments/` (302) | `joint` (null for an allow-listed set), `connects`, `functions` | 40–80 |
| cartilage, disc, meniscus | `content/cartilage/` (61) | `joint`, `attachedTo`, `functions` | 40–80 |

Real example, `content/ligaments/anterior_cruciate_ligament_left.md` (abridged):

```yaml
id: anterior_cruciate_ligament_left
kind: ligament
commonName: ACL
joint: knee_joint_left
connects: [femur_left, tibia_left]
functions:
  - Limits anterior translation of the tibia on the femur
  - Resists hyperextension and rotation of the knee
```

**Synergists and antagonists are never written**: they are derived (`synergistsAndAntagonists`, `src/systems/musculoskeletal/muscles/derive.ts`) from shared joint and movement (prime or assist) and `movements.json`'s antagonist pairs, with `synergistOverrides` for exceptions. A bone's muscle list is derived from the muscle files.

Other authoring files in `content/`:

| File | Shape | Becomes |
| --- | --- | --- |
| `ids.json`, `soft-ids.json` | Generated ID tables (`IdRow`) | the ID index; the graph's structures |
| `articulations.json` (357) | `{ a, b, joint, name }`, one per bone pair | `articulates_with` (meta `joint`), joint nodes |
| `joints.json` (47) | a functional joint: `{ id, name, side, articulations }` | `member_of_joint`, joint nodes |
| `regions.json` | bone ID → tier-2 additions (the bones' "region", not the body regions) | `region_neighbour` |
| `movements.json` | 24 movements, 10 antagonist pairs | the synergist/antagonist rule |
| `hierarchy.json`, `muscle-hierarchy.json` | `{ key, label, children }` trees | the bones' and muscles' sidebar trees |
| `muscle-depth.json` | side-free key → 1/2/3 (parts inherit) | the depth peel |
| `synonyms.json` | ID → extra search terms; `groups` of named search sets | search documents, `<layer>.sets.*` groups (any layer whose tree spec says `sets`; the muscles and, since M17 DA, the organs) |
| `attachment-migration.json` | the frozen record of M8's attachment migration | `content:migrate-attachments -- --check` |
| `regions/` | the body regions' list, fits and overrides (§11) | volumes, `located_in` |
| `QUESTIONS.md` | 140 open choices for a reviewer; the next is 141 | |

Compiled forms: the bones' content is the lazy `virtual:skeleton-content` (42 kB gzip); each lazy layer's `virtual:skeleton-soft-content-<layer>` (muscles 127, ligaments 42, cartilage 8.5 kB) carries its entries, edges, derived lists and patches.

---

## 9. Selection, tiers, panels and search

| Concern | Where |
| --- | --- |
| State: `sel`, `tier`, `grp`, `reg`, `ghostMode`, `hovered`, `keyCursor`, `joint`, `explode`, `layers`, `muscleDepth`, `layerLoad`, `hidden`, `antagonists`, `collapsedSystems` | `src/state/store.ts` |
| The spec's state machine as a pure reducer (nested selection, regions) | `src/state/isolation.ts` (`isolationStep`, `resolveClick`) |
| Applying it: store, URL, history (`push` / `pop` / `replace`, with an `skvDepth` marker) | `src/state/selection.ts` |
| URL | `src/state/url.ts`: `sel`, `tier`, `grp`, `reg`, `ghost`, `color`, `cam=px,py,pz,tx,ty,tz[,ox,oy]`, `lod`, `layers=b:on,c:off,l:off,m:ghost[:depth]`, `hid=`, `ant=1` |
| Tier sets | `tiers()` in `src/content/appGraph.ts` = the tier engine (`src/graph/query.ts`) over each kind's `tiers` |
| Panel | `panelModel` (`src/panel/model.ts`) over each kind's `panel` and `chrome`, rendered by `InfoPanel.tsx` |
| Sidebar tree | the `src/tree/` builders from each layer's `tree`; one lazy chunk per system |
| Search | one prebuilt minisearch index per layer (`virtual:skeleton-search-<layer>`), ranked by match bands (`src/content/searchRank.ts`) |
| Announcements | `src/content/announce.ts` (wording from the tier rules), `src/ui/Announcer.tsx` |

**Tier rules** are data: steps `self`, `follow` (edge names, `from` self / self+parts / previous / result, an `order`, `exclude`, `transitive` (M17 CU: round after round until nothing new)), `tier` (another tier, in full) and `filter` (kinds, layers); plus a rule's `order`, `parts` (`with` or `instead`), `requires` and `wording`. Off layers add nothing.

| Kind | Tier 1 | Tier 2 |
| --- | --- | --- |
| Bone, tooth | articulation partners (teeth: neighbours), then the soft structures attached to it | + the bone's region set (`regions.json`) and what attaches there |
| Muscle, part | its parts and every structure in its origins and insertions ("Show attachments") | + synergists and their attachments ("Show functional group"); antagonists optional (`ant=1`) |
| Ligament | its `connects` | everything at the same joint (`shares_joint_with`); "Not part of a joint" for `joint: null` |
| Cartilage, disc, meniscus | its `attachedTo` | everything at the same joint |

How it behaves:
- **History.** Back steps out one level: tier 2 → 1 → 0 → the full view; a group (`grp`) sits at tier 0's depth; a body region (`reg`) is left last.
- **Nested selection.** Clicking a part selects its muscle first (all parts focused), then the part; a part chosen elsewhere goes `via` its muscle. Breadcrumb `Muscles › region › muscle › part`.
- **Selecting moves the pivot, not the view** (fixed-pivot camera, CAD style); `F` frames. Ghosts can't be picked: a click on one, on empty space or `Esc` steps back.
- **Groups.** Every inner tree node isolates as a group (`grp=`), turning its layer On; "Show attached muscles" is `grp=attached:<bone>`.
- **Tints.** At a muscle's tiers, origins, insertions and antagonists are tinted and patterned (§10). A patch is drawn only where the content names its bone in that role, else the whole structure is tinted (512 of 697 patches can be drawn).
- **Panels.** Kind-specific sections (Parts, Origin, Insertion, Actions, Synergists, Antagonists, Innervation, Joint, Connects, Attached to, Functions, Clinical note); every structure named is a link; bones show derived Origins/Insertions with row hover.
- **Search.** Bands: 0 the query is the name (or the FDI number), 1 a common name or synonym holds every word, 2 anything else; ties by body region, visible layer, exact and prefix words, shorter names, groups before members, then file order. A layer's first noun ("muscle") narrows to that layer and alone returns nothing. Filter chips appear only with two or more systems (the fixture build). The eager layer's index loads with the sidebar, a lazy layer's while it isn't Off, all of them on the first keystroke.
- **Labels** (`src/scene/labels.ts`): greedy no-overlap layout by priority (`relatedAt`); one label per muscle, at the union of its parts; thinned to 60 candidates in a region or with a second layer drawn. Since M17 DB only the topmost visible structure is labelled: at rest, once every drawn batch has its raycasting tree, a ray from the camera to each candidate's anchor (its bounding-sphere centre) must meet the structure's own solid surface first, or nothing solid (ghosted, hidden and out-of-region structures don't count; `seenAtAnchor`, `visibleCandidates`); tested once per rest pose in label order up to the thinning cap, 4 ms a frame (the labels on screen stay until it answers); while the camera moves the last answers are reused, and before the trees exist M10's layer rule applies (`__viewer.labelsAnchored()`). Since M17 DC an anchor must lie on the structure: the centre counts only when the first solid surface towards it is the structure's own, else up to 3 of its extreme vertices (26 directions, nearest the camera first, `extremeVertices`, `surfaceTries`) are tried and the label sits on the first one seen, so a rib around the lungs is labelled on the rib. The focus is always labelled.
- **Announcements:** one message per user action, composed from the store's before and after state; counts by kind; nothing on page load. Examples: "Triceps brachii, left: attachments shown, 2 bones and 3 parts."; "Muscles on, loading." then "Muscles loaded."; "Body region: forearm (left). 2 bones shown."
- **Keyboard:** M5's keys plus `R`/`E` (tiers), `X`/`Shift+X` (hide, show all), `[`/`]` (jump layers), `/` (search). The Tab cursor walks layers in panel order (the focus layer first in a region), a muscle being one stop until it is selected. axe-core runs on every UI state (`tests/e2e/a11y.spec.ts`); a scripted keyboard-only session runs in `keyboard.spec.ts`.

---

## 10. Colour

Each cue has one job: **hue** says which layer, a **pattern** says which relation role, **dimming** keeps the focus layer readable.

| Piece | Where |
| --- | --- |
| Colours: bone ivory, muscles `#b44d43`, tendon `#c18274` (`shades.tendon`), ligaments `#cccccc`, cartilage `#c5dfee`; focus accent `#a7caf2`, hover outline `#f1f3f4`; origin yellow, insertion blue, antagonist purple; 7 Okabe–Ito region colours (lightened 20 %; teeth stay ivory) | the descriptors' `colour`; `src/scene/tints.ts`, `regionColours.ts` |
| Colour-vision test: every pair that can meet, built from the registry; ΔE2000 ≥ 8 (normal, deuteranopia, protanopia), ≥ 20 for the tints against each other and the accent | `tests/lib/colourTable.ts`, `tests/colourVision.test.ts` |
| Role patterns: origin stripes, insertion dots, antagonist cross-hatch, marks 25 % darker; surface-locked (triplanar, 22 mm period, coarsened below 14 CSS px); the pattern index rides in the colour texture's alpha | `src/scene/patterns.ts` (the GLSL and its JS twin), `paint` in `src/scene/isolation.ts` |
| The legend and the screenshot share one key (`keyItems`), with pattern swatches rasterised from the shader's rule | `src/ui/Legend.tsx`, `src/scene/screenshot.ts` |
| Context dimming: at tier 1 or 2, solid related structures on another layer with `colour.dim` are desaturated at the same brightness (only the muscles, 35 %) | `src/scene/dimming.ts` |
| Colour-by-region **pauses** while any tint or patch is drawn | `drawnColourMode` |
| Proposed colours for future systems (not shipped): arteries `#734164`, veins `#1450af`, nerves `#dc9600`, lymph nodes `#afb4c8`, organs `#bea5a5`. They pass only if colour-by-region pauses while another system's layer is on, so the next spec must adopt that rule to keep them | `tests/fixtures/future-colours.json`, `tests/futureColours.test.ts` |

---

## 11. Body regions

"Region" already meant the bones' tier 2 (`content/regions.json`, "Expand region") and colour-by-region; neither changed. The **body regions** (M13) live in `content/regions/`, `src/regions/` and `scripts/regions/`; the UI always says "body region".

| Piece | Where |
| --- | --- |
| The list: 10 coarse, 35 fine regions (limbs per side) | `content/regions/regions.json` (approved by the user) |
| Volumes: oriented boxes fitted round named anchor bones (`fit` with spans, axes, pads), never typed coordinates | `npm run regions:volumes` → `assets/build/region-volumes.json` (checked in `npm run check`) |
| Membership: every fine region holding ≥ 15 % of a structure's vertices, else its best one; no-mesh structures inherit; 63 bone-only overrides, each with a reason | `npm run regions` → `assets/build/located-in.json` (2,414 edges), `REPORT-regions.md`; `content/regions/overrides.json` |
| Focus: `reg=`; everything outside is hidden on every layer; isolations are cut to the region | `src/state/isolation.ts`, `memberSet` in `src/scene/isolation.ts` |
| The picker: toolbar "Body region" → a modal with "Whole body", an ARIA tree with counts, front and back maps | `src/ui/RegionPicker.tsx` (lazy; imports only React and its map data), `RegionPickerHost.tsx` |
| Chunking: a layer may ship one file per coarse region per LOD; only the fixture's widgets do | `scripts/models/split-regions.ts`, `src/regions/chunks.ts` |
| Budget governor: drawn triangles against 1.5 M desktop / 450 k phone; caps the heaviest layers to low, then offers the picker; a phone opening over budget holds layers until the picker closes. **Nothing triggers on today's content** | `src/scene/budget.ts`, `src/state/budget.ts`, `src/ui/BudgetPrompt.tsx` |

---

## 12. Measured performance

**Frame rate** (`?bench`: a 360° orbit over 10 s, run by the user on the live site):

| When | Device | Median FPS | 5th pct | Draw calls | Notes |
| --- | --- | --- | --- | --- | --- |
| M2, skeleton, high LOD | PC (Chrome) / iPhone (Safari) | 75.2 / 58.8 | 73.5 / 58.8 | | vsync-limited (75 / 60 Hz) |
| M4, `sel=femur_left&tier=2` | PC / iPhone | 75.2 / 58.8 | 73.5 / 58.8 | 3 | |
| M7, all layers solid | PC (high) / iPhone (low) | 75.2 / 58.8 | 74.1 / 58.8 | 4 | 449,623 triangles on the iPhone |
| M7, muscles ghosted over bones | PC / iPhone | 75.2 / 58.8 | 74.1 / 58.8 | 2 | no ghost fallback needed |
| M14, all layers solid | PC / iPhone | 75.2 / 30.3 | 74.6 / 29.4 | 4 | iPhone in Low Power Mode (Safari capped at 30 fps): a floor |
| M14, all layers in `reg=forearm_left` | PC / iPhone | 75.2 / 30.3 | 74.6 / 29.4 | 3 | |
| M14, `sel=flexor_carpi_radialis_left&tier=2&ant=1`, all layers | PC / iPhone | 75.2 / 30.3 | 74.1 / 29.4 | 10 / 9 | before the surface-locked patterns |

**Click → highlight** (bones, M3): PC 10 ms, iPhone 55 ms (budgets 50 / 100 ms). Soft structures: *unmeasured*.

**Load time** (container only, `npm run perf-load`: Fast 4G, 4× CPU, cold cache, gzip as on Pages, medians of 3). M5: first skeleton 1.90 s and full detail 5.96 s on desktop (budgets 3 / 8 s), 1.91 / 6.08 s on the phone profile (5 / 12 s). Later containers are slower, so figures are compared only within one session: M10 against M9 gave desktop 4.47 / 7.80 s, muscles on 9.01 s. M15 against M14 (CK): desktop 2.05 / 6.34 s and muscles 9.34 s against 2.08 / 6.46 / 9.41 s, the same within spread. M16 against M15 (CT): desktop 2.21 / 5.49 / 3.75 s against 2.37 / 5.81 / 4.12 s, the same within spread. Single skeleton runs are bimodal (1.9 s or about 4.5 s), depending on SwiftShader's shader compilation. The muscles layer misses its 3 s budget **in the container** (7–12.6 s for a 1.6 MB file), because the software GPU blocks the main thread; the real-device figure is *unmeasured*. The user's `?debug` skeleton load on `/m7/`: 360 ms (low) and 483 ms (high) on the PC, 176 ms on the iPhone.

**Main chunk** (`gzip -9` CLI over `index` plus its modulepreloads):

| Build | M5 | M6 | M9 | M10 | M13 | M14 | M15 | M16 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| kB | 451.0 | 458.4 | 468.1 | 470.1 | 490.9 | 494.6 | 494.5 | 497.0 |

The musculoskeletal programme added +19.1 kB over M5, against the spec's +150 kB; the platform phase about +24 kB more (registry, ID index, graph, regions). Lazy chunks (gzip): bone content 42.1 kB, muscles 127.1, ligaments 41.8, cartilage 8.5; search bones 9.1, muscles 22.0, ligaments 12.6, cartilage 2.7; the musculoskeletal tree 12.2.

**Container bench, M16 against M15 (CT):** bones only 7.5 against 6.8 median FPS; the four musculoskeletal layers 2.5 against 2.4 (1.50 M triangles). Every layer on, organs included (`EVERY=1 npm run bench-container`): 2.9 FPS, 1.24 M triangles, because the budget governor caps layers to low. This is the first content that triggers it.

**Label layout** (container): bones only, median 2.4 ms; every layer on, median 7.6 ms, max 27.8 ms.

**Not measured:** Firefox, Edge, Safari on the Mac and Chrome on Android (`docs/PLAN-milestone-5.md` step 12); the iPhone without Low Power Mode since M7; layer load and soft click → highlight on a real device; the surface-locked pattern shader on devices (15–25 % slower in the container with no pattern drawn).

---

## 13. Where the build differs from the specs

### The bone spec (`SPEC (2).md`)

| Spec says | What was built | Why |
| --- | --- | --- |
| 238 objects, 32 teeth, every file has a mesh | **234 meshes**; the four third molars have IDs and content, no mesh | Z-Anatomy has no wisdom teeth (user decision) |
| BodyParts3D is CC BY 4.0 | Credited as CC BY-SA 2.1 JP | That is how Z-Anatomy credits it |
| Fix non-manifold geometry | 7 bone objects (8 meshes) are still non-manifold: T8, mandible, occipital, ethmoid, sternum, sacrum, both humeri | Their edges meet at non-manifold vertices a simple fill can't close; no visible artefacts |
| Bake AO | Per structure, everything else hidden | Whole-skeleton AO turned enclosed bones black (ossicles, ethmoid) |
| (silent on the sternum) | Manubrium, body and xiphoid joined as `sternum` | Matches the 206 count |
| Articular cartilage out of scope unless joints are unreadable | Excluded from the bones layer; costal cartilage, discs and menisci came back as the cartilage layer | User decision |
| `postprocessing` OutlineEffect | Inverted-hull outlines | Cheaper, keeps MSAA; the spec allows an equivalent |
| Orbit about a focus that re-centring moves | **Fixed pivot, CAD style**; `cam=` gains `ox,oy` | User request after `/m2/` (spec amended) |
| Tier 0: click another bone to switch focus | Ghosts can't be picked, so the click steps back; switch through the tree, search or the side toggle | M3 decision |
| Double-click a related bone for a new focus | A single click does it; a double-click also centres | One rule everywhere (M4) |
| Joint hover highlights the `surfaces` landmarks | Highlights both whole bones | No landmark has a position and no articulation has `surfaces` |
| Explode along each joint's axis | Along the line between box centres, by up to 0.5 × the bounding radius | No joint-axis data |
| Landmark labels | The toggle is disabled ("no positions yet") | Every `position` is null; coordinates are never invented |
| `ta2` from a reference | null in all files | No reference in the container |
| `region: [appendicular, lower_limb, thigh]` | Hierarchy keys only | No sub-limb segments in the hierarchy |
| Tooth-type isolation | Group isolation for every inner tree node (`grp=`), cross-quadrant tooth types, legend swatches | A generalisation (M5) |
| Colour-by-region | 7 Okabe–Ito colours, teeth ivory; pauses while tints show | Only 7 usable colours |
| Labels never overlap | Greedy layout; with nothing isolated, only objects ≥ 32 px in radius | Readability |
| A collapsible left sidebar | Starts closed; Search or `/` opens it | The first view stays as before |
| Toolbar | Overflow into "More" (always on phones) | Too many tools |
| URL `ghost=1` | `ghost` holds the mode; `grp`, `reg`, `color`, `lod`, `layers`, `hid`, `ant` added | The features need them |
| Supported browsers | Chromium automated; PC Chrome and iPhone Safari by hand | The container has only Chromium |
| Validation in CI | CI runs `npm run check`; **Playwright doesn't run in CI** (45+ minutes under software WebGL) | Run by hand each milestone |
| Commit per phase | Milestones, each with a frozen `/m<N>/` | User requirement |
| A reviewer | All 1,138 files `reviewed: false`, with the draft badge | Still open |

### The musculoskeletal spec (`SPEC-musculoskeletal.md`)

| Spec says | What was built | Why |
| --- | --- | --- |
| The cartilage layer includes articular cartilage | 24 cartilages, 25 discs, 12 menisci; no articular cartilage | Not in the source (user decision) |
| Parts follow anatomy | Parts only where the source splits the mesh (58 muscles); meshes never cut | M6 decision 3 |
| A tendon has one parent | Calcaneal tendon: parent gastrocnemius, `alsoServes: [soleus]` | QUESTIONS 37 |
| Everything the anatomy has | 19 structures missing from the source (4 with IDs, 15 without) | `soft-to-id.json` `missing`, `missingNoId` |
| One ID per source structure | The nucleus pulposus merged into its disc (23) | Never visible on its own |
| An action's `joint` is an articulation | It may be a functional joint (`content/joints.json`) | No "elbow" pair exists (M8) |
| A ligament's `joint` is required | `joint: null` for an allow-listed set; tier 2 blocked | They cross no joint (M8) |
| "Isolation overrides layer toggles" | Off layers add nothing to related sets | User (M9 decision 3) |
| Origins and insertions drawn with patches | A patch only where the content names its bone in that role; 185 patches never drawn, 1,373 attachments tinted whole | Patch names disagree with the content (QUESTIONS 132–134) |
| A synergist that is also an antagonist gets a QUESTIONS entry | Shown as synergist; the 846 pairs listed in `REPORT-patches.md` | Too many to file |
| Hide in the URL, capped | `hid=` keeps the first 100, with a toast | URL length |
| A 4-stop depth control | 3 stops | The fourth equalled the third (user, M7) |
| The depth file in M8 | Written in M7 | Needed for `/m7/` |
| Muted layer colours | Four colours moved in M10 AL by the smallest step that passes every pair | They failed real pairs (QUESTIONS 139) |
| Tints pass ΔE ≥ 8 with the region colours | Colour-by-region pauses while tints show | No recolouring separates all ten under CVD |
| Tritanopia | Not checked | The spec asks for deuteranopia and protanopia only |
| Labels | One per muscle; parts at the part level | Labelling every head was unreadable (M10 AK) |
| A layer's low LOD visible in ≤ 3 s / 5 s | *Unmeasured* on devices; 7–12.6 s in the container; the prefetch fallback not built | The software GPU; AO's gate was skipped |

### The platform spec (`SPEC-platform.md`)

| Spec says | What was built | Why |
| --- | --- | --- |
| One descriptor per layer, with `schema` and `bodyWords` | Two halves per layer: runtime `layer.ts` (main chunk) and authoring `content.ts` | Keeps zod and the schemas out of the main chunk (M11 decision 2) |
| The edge type table (§4.2) | Two extra derived types, `adjacent_tooth` and `shares_joint_with`; `synergist_of` and `antagonist_of` directed | Today's rules and panel order (M12 decision 2; §5) |
| Edges ship with their layer's chunk | `located_in` ships eagerly with the ID index | The region view and the governor need it before a layer loads (M13 decision 5) |
| Each system's tree loads lazily | The bones' tree stays eager | Breadcrumbs, announcements and `grp=` links need it on the first frame (M14) |
| Region words | "Expand region" and "Colour by region" kept; the new control is "Body region" | Renaming would change the goldens (M13 decision 3) |
| A noun alone doesn't score | It returns nothing | The spec's wording read literally (M14) |
| `build_layer.py --config <build.json>` | `--plan <plan.json>`, built from the registry | The Python needs each file's manifest name, which only the registry knows (M15 CE) |
| Drop the material name from `otherVocabulary` if CE moves it | `build.json` `material` drives the bake; the viewer's `"bone"` material name stays allow-listed | It would put a descriptor read in the main chunk for a name nobody sees (M15 CE) |
| `docs/WORKFLOW.md` | `docs/WORKFLOW_NEW.md` | Renamed |

---

## 14. Known bugs and loose ends

**Content**
- Nothing is reviewed: all text was drafted from standard references (Gray's, TA Latin) and not checked line by line.
- `content/QUESTIONS.md` has 140 entries; the next is 141. Number 140 is open: the body-region volumes, fitted round bones, take in 22 thoracic vessels, so refit them before vessels or organs get membership.
- 185 patches disagree with the content and are never drawn; 1,373 attachments are tinted whole; the 846 synergist/antagonist overlaps are unreviewed. 12 source patches exist on one side only.
- No landmark positions, TA2 IDs or articulation `surfaces`.

**Geometry**
- 7 bone objects are still non-manifold; the palmar aponeurosis is an open sheet, and about 45 soft objects have a few non-manifold edges (`assets/build/REPORT-soft-tissue.md`). No visible artefacts.
- Per-structure AO leaves the mandible's alveoli and the molars' pulp chambers dark (`AO_FLOOR` softens it).
- The Cycles AO bake isn't bit-reproducible on three nodes, and the cleanup log's hole lists aren't ordered (M15 CC and CE; not gated).

**Behaviour**
- "Show attached muscles" before the muscles' content loads says "loading" and isn't re-announced when the counts arrive.
- Joint and row highlights write the live region directly, so a pointer resting on a panel row can replace the last message.
- The Tab cursor outlines only a muscle's first part, as hover does.
- `R` and `E` don't work while focus is in the panel (its buttons do the same).

**Build and tooling**
- Vite warns about chunks over 500 kB raw; "configLoader: native" warnings; the `THREE.Clock` deprecation; `KHR_parallel_shader_compile` unsupported (SwiftShader).
- `?lod=high` skips the preloaded low file (a browser warning); `?debug` reads pixels ("GPU stall due to ReadPixels").
- `scripts/bench-container.ts` joins its directory argument onto the working directory, so an absolute path fails ("index.html is missing"); to bench another build, run it from inside that build's folder (M15 CK).

**Testing gaps**
- Playwright isn't in CI; Firefox, Edge and WebKit aren't automated; the per-browser bench table is empty.
- No screen-reader pass. The hand checks from M3–M4 (orbit feel, the handover from two fingers to one, the sheet on devices, Explode on a phone) were never formally closed.
- Tests that load the muscles need generous timeouts in the container; kill stale `vite preview` servers before Playwright.

**Accepted shortcuts**
- Ghosts can't be picked; depth peel, Hide and regions hide rather than ghost.
- Explode moves bones only, along box centres.
- Search covers names, Latin, common names, synonyms and FDI numbers, not the summaries; bone words also match muscles ("femur" finds the femoris muscles).
- The site deploys only from `main` through `.github/workflows/deploy.yml`; a second Pages workflow would overwrite it. `deploy/pages.json` freezes `m1`–`m15`, with `"current": null`.

---

## 15. Folder layout (tracked files, two levels)

```
/
├─ SPEC (2).md, SPEC-musculoskeletal.md, SPEC-platform.md   the three specs (the later wins)
├─ STATUS.md, STATUS-M10.md     this file; the frozen starting point of the platform phase
├─ CLAUDE.md, README.md         session notes and key files; milestone links
├─ index.html, package.json, tsconfig.json, vite.config.ts, playwright.config.ts
├─ .claude/                     agents (content-writer, two retired ones), settings.json (SessionStart hook)
├─ .github/workflows/deploy.yml npm run check, build-pages.sh, GitHub Pages
├─ assets/
│  ├─ audit/                    source audits and reports (bones, soft tissue, body systems, curve spike)
│  ├─ build/                    manifests, build reports, region volumes and membership, search and patch reports
│  └─ mapping/                  source-to-id.json, soft-to-id.json
├─ content/                     bones/ (238), muscles/ (537), ligaments/ (302), cartilage/ (61), regions/,
│                               the ID tables and relationship JSON (§8), QUESTIONS.md
├─ deploy/pages.json            frozen milestone commits
├─ docs/                        PLAN-milestone-1…15.md, WORKFLOW_NEW.md, HANDOFF.md, BACKLOG.md, batches/, screenshots/
├─ public/                      models/ (10 .glb), ATTRIBUTION.md, fallback.png
├─ scripts/
│  ├─ blender/                  audit_source.py, audit_soft_tissue.py, build_layer.py, pipeline_lib.py, rebuild_curves.py
│  ├─ models/                   build-plan.ts, parity.ts, split-regions.ts
│  ├─ content/                  mirror, hierarchy, attachment migration and checks, patch check
│  ├─ regions/                  volumes.ts, membership.ts
│  ├─ docs/                     tables.ts (this file's generated table)
│  ├─ curve-spike/              shots.ts, page.tsx, views.ts
│  ├─ lib/                      Vite plugins, content files, model checks, build config and plan, parity, doc tables
│  └─ build-models.sh, compress-models.sh, check-models.ts, validate-content.ts, perf-load.ts,
│     bench-container.ts, golden.ts, build-pages.sh, setup-blender.sh, …
├─ src/
│  ├─ systems/                  the registry: types, registered.ts, registry.ts, registry.content.ts, buildSchema.ts,
│  │                            regions.ts, musculoskeletal/ (system, edges, layers, mapping scripts)
│  ├─ graph/                    edge compiler, runtime graph, tier engine, shipping codec
│  ├─ panel/, tree/             the panel model; the tree builders
│  ├─ regions/                  volumes, membership, chunks, body map, codec
│  ├─ content/                  ID index, compilers, search, groups, names, announcements, loaders
│  ├─ scene/, layers/           viewer, batches, isolation view, tints, patterns, labels, budget; lazy layer scenes
│  ├─ camera/, state/           camera rig and maths; store, URL, reducer, selection
│  └─ ui/                       panels, sidebar, toolbar, legend, pickers, announcer
└─ tests/                       61 Vitest files, 26 Playwright specs (two projects), goldens, fixtures/systems/
```

Not tracked: `.cache/` (the Blender venv, the pinned source, rebuilds, the curve spike's files), `dist/`, `dist-fixture/`.
