# Skeleton Viewer: project status

Rewritten for the platform on 2026-11-29 (M15 session CI) and brought up to date for the organs phase (M16–M19) in M19 session DL and for the lymphatic and cardiovascular phase (M20–M23) on 2026-12-22 (M23 session EP); the nerves (M24–M25) were added on 2026-12-24 (M25 session FC), and the brain, spinal cord, eye and ear as built so far (M26) on 2026-12-25 (M26 session FK). It describes the build as it stands, for whoever writes the next spec or adds the next system; the milestone notes it replaces are in the plans (`docs/PLAN-milestone-16.md` to `26`). `STATUS-M10.md` stays frozen as the starting point of the platform phase (the platform spec calls it "STATUS §n").

**Specs.** `SPEC (2).md` is the bone spec (M1–M5; it calls itself `SPEC.md`). `SPEC-musculoskeletal.md` adds muscle, ligament and cartilage layers (M6–M10) and wins where they conflict. `SPEC-platform.md` (M11–M15) turns the app into a registry-driven platform and wins over both. `SPEC-organs.md` (M16–M19) adds the first non-musculoskeletal system, the **organs**, and cross-sections, and wins over all three. `SPEC-circulatory.md` (M20–M23) adds the **lymphatic** and **cardiovascular** systems and wins over all four; `SPEC-quick-hide.md` is a small add-on built in M22. `/m1/` to `/m25/` are live and frozen on GitHub Pages (`README.md` has the links); the main site, https://ajmarr04-ux.github.io/SkeletonViewer/, follows `main`. `SPEC-nervous.md` (M24–M27) adds the **nervous system and sense organs** and wins over all of them; the nerves are built (M24–M25); the brain, spinal cord, eye and ear are in the app with placeholder panels (M26), their content is M27.

**The organs phase in one paragraph.** M16 audited and mapped Z-Anatomy's collection 8, built the organs and membranes layers (with a generic curve stage in the Blender build), gave body regions an `admits` list and seven cavity regions, and placed the organs in them. M17 gave the organs their relationships (five authored edge types and `adjacent_to`, measured from geometry), tier rules, panels, tree, presets and content for all 112 IDs, and made the labels follow what is visible. M18 added cross-sections over every layer. M19 ran a device bench (every layer solid held the PC's 75 Hz, so the desktop budget rose from 1.5 M to 2.0 M; stencil capping was not built, as QUESTIONS 158 is unanswered), extended the accessibility tests to the new UI, and rewrote this file and `docs/ADDING-A-SYSTEM.md`.

**The lymphatic and cardiovascular phase in one paragraph.** M20 gave the organs natural per-structure colours, then added the lymphatic system (164 structures) with brief content entries, cavity precedence and edges that end in a body region. M21 mapped Z-Anatomy's collection 5 and built the heart, arteries and veins: curves rebuilt at a setting per LOD, centreline samples for every tube, region membership from those samples, and the first real layers chunked by body region; the desktop budget rose to 3.0 M on the user's bench. M22 gave them their written links, tiers, panels, trees and content, made thin tubes easy to pick, label and walk, and added Quick hide. M23 put "Blood supply" and "Venous drainage" on the bones', muscles', ligaments' and organs' panels, extended the accessibility tests, and checked sections through the heart and great vessels.

**The nervous phase so far.** M24 mapped the peripheral nerves of Z-Anatomy's collection 7 (311 IDs, 21 nerves a side drawn by this project because the source lacks them, 14 with no model), added the cranial cavity and vertebral canal regions, built the `nerves` layer chunked by body region, and settled its colour with a brightness rule and a ghost limit. M25 gave the nerves their relationships (`innervates` seeded from the muscles' own texts), content, tier views, panels, tree by trunk and six presets, and put "Nerve supply" on the muscles', organs' and teeth's panels; M26 added the brain, spinal cord, eye and ear as the layer `neuraxis` (345 IDs, 319 with a mesh): the source's brainstem halves joined and its meshes repaired by a new build stage, a depth control for any layer with "Peel to see" on a buried structure's panel, natural colours by tissue, measured neighbours, and the 27 nerves' origins in the brain and cord as real links; the desktop budget rose to 3.5 M. Its panels are placeholders: tier rules, content, search fields and presets are M27's.

**Contents.** 1 What the app is · 2 Systems, layers and kinds · 3 What a new system needs · 4 Descriptor reference · 5 Edge types · 6 Model source and pipeline · 7 Loading and rendering · 8 Content formats · 9 Selection, tiers, panels, search · 10 Colour · 11 Body regions · 12 Measured performance · 13 Where the build differs from the specs · 14 Known bugs and loose ends · 15 Folder layout

---

## 1. What the app is

A static browser app (Vite, React, three.js, zustand) showing a 3D atlas of the adult human body: **2,701 structures** in five systems, 2,579 of them with a mesh. The **musculoskeletal** system has 1,138 (206 bones, 32 teeth, 408 muscles, 129 muscle parts, 302 ligaments, 61 cartilages, discs and menisci), 1,072 of them with a mesh, plus 697 origin/insertion patches. The **organs** system has 112 (30 organs, 29 organ parts, 38 ducts, 10 glands, 5 membranes: the respiratory, digestive, urinary and endocrine organs and the peritoneal and pleural membranes), 103 with a mesh. The **lymphatic** system (M20) has 164 (158 lymph node groups, 19 of them inconstant, and 6 lymphoid organs: the spleen, the thymus and its two lobes, the palatine tonsils), 163 with a mesh (the thymus is drawn as its lobes); the nodes have brief entries. The **cardiovascular** system (M21–M22) has 631: the heart, drawn as its 20 parts (chambers, papillary muscles, valve leaflets), 395 arteries and 215 veins, 625 with a mesh (3 heart parts and 2 arteries aren't in the source); 437 of the vessels have brief entries. The **nervous** system has 656: 305 nerves and 6 ganglia (M24–M25), 297 with a mesh, and the brain, spinal cord, eye and ear (M26), 345 IDs (23 divisions, 243 parts of the brain, 30 of the spinal cord, 3 meninges, 32 parts of the eye, 14 of the ear), 319 with a mesh. Every structure but these 345 (M27) has a content file (front matter plus a summary, all `reviewed: false`).

You can select a structure, show its related structures in two tiers, isolate groups and body regions, walk a vessel's branching tree, turn layers On, Ghost or Off, peel the muscles or the brain by depth, hide structures, cut the body with a section plane, search, read the info panel, colour bones by region, show labels, explode joints, take screenshots and share links. Everything is in the URL. It works by keyboard and touch and passes axe-core (WCAG 2.2 A/AA) on every UI state, the organs' and sections' included (M19 DK). Every layer at once, with or without a section, runs on a PC (high, uncapped) at the display's frame rate, as does an iPhone with a body region at low (M21, §12).

The geometry is Z-Anatomy's `Startup.blend` (commit `71919ee`), built offline in Blender (`bpy` as a Python module) into compressed glTF files that are committed to `public/models/`. Nothing runs on a server: GitHub Pages serves `dist/`.

---

## 2. Systems, layers and kinds

| Term | What it is | Today | Where |
| --- | --- | --- | --- |
| **System** | A body system: a group header in the Layers panel and the sidebar, its own edge types and presets, one sidebar tree chunk | `musculoskeletal`, `organs`, `lymphatic`, `cardiovascular`, `nervous` (the fixture adds `demo`) | `src/systems/<system>/system.ts`, `edges.ts`, `content.ts` |
| **Layer** | One toggle (On / Ghost / Off), one set of model files, one content folder, one search index | musculoskeletal: `bones` (eager), `cartilage`, `ligaments`, `muscles`; organs: `organs`, `membranes`; lymphatic: `lymph_nodes`; cardiovascular: `heart`, `arteries`, `veins`; nervous: `nerves`, `neuraxis` (the last four chunked by body region). Twelve layers, all lazy but the bones | `src/systems/<system>/<layer>/{layer,content}.ts`, `build.json` |
| **Kind** | A type of structure inside a layer: its tier rules, panel, search fields, nouns | bones: `bone`, `tooth`; muscles: `muscle`, `muscle_part`; ligaments: `ligament`; cartilage: `cartilage`, `disc`, `meniscus`; organs: `organ`, `organ_part`, `duct`, `gland`; membranes: `membrane`; lymph nodes: `lymph_node`, `lymphoid_organ`; heart: `heart`, `heart_part`; arteries: `artery`; veins: `vein`; nerves: `nerve`, `ganglion`; neuraxis: `brain_division`, `brain_part`, `spinal_cord_part`, `meninx`, `eye_part`, `ear_part` (placeholders until M27) | `KindDescriptor` in the layer's `layer.ts`, `KindContent` in its `content.ts` |
| **Overlay** | Extra geometry drawn for a layer's structures, not selectable | `attachments` (the muscles' patches) | `LayerDescriptor.overlays`, an extra file in the layer's `build.json` |
| **Body regions** | A platform feature, not a system: 44 fine regions (10 coarse) with `located_in` membership; a fine region's `admits` says which systems it takes | 9 cavity regions (M24 ES added the cranial cavity and the vertebral canal); every region admits the cardiovascular and nervous systems; a cavity wins over a wall or limb (cavity precedence, M20 DR) | `src/systems/regions.ts`, `content/regions/`, §11 |
| **Section** | A platform feature: one clipping plane through every layer, with caps | transverse, sagittal, coronal or Match view | `src/state/section.ts`, `src/scene/sectionClip.ts`, §7, §9 |

Every descriptor has **two halves**, so zod and the schemas stay out of the main chunk:

- **Runtime half** (`layer.ts`, `system.ts`, `edges.ts`; main chunk, data and small pure functions only): listed in `src/systems/registered.ts` (`SYSTEMS`, `REGISTRY`, `REGIONS`). Every lookup the app makes goes through `src/systems/registry.ts` (`LayerId`, `LAZY_LAYERS`, `EAGER_LAYER`, `layerByCode`, `DEFAULT_MODES`, `PRESETS`, `EDGE_TYPES`, `kindDescriptor`, `tierWording`, …).
- **Authoring half** (`content.ts` per layer and per system, `build.json`): listed in `src/systems/registry.content.ts` (`CONTENT_REGISTRY`, `SYSTEM_CONTENT`). Read only by validation, the content compilers, the Vite plugins and the build scripts.

**Registry isolation.** `tests/registryIsolation.test.ts` fails on a layer or kind ID (a quoted literal, a literal type, or a layer ID used as a property name) anywhere in `src/` or `scripts/` outside `src/systems/**`. Its allowlist, `tests/registry-allowlist.json`, has **no file entries** since M15 CF, and the organs added none. Four `otherVocabulary` entries stay, because those words aren't layer or kind names: the colour mode `"bone"`, the three.js material name `"bone"`, the migration record's `bones` field and the `section-muscles` test ID. (`organs` is both a system and a layer ID, so a script's option can't use it as a value: M19 DI's bench list is `DEVICE=m19`.)

**The fixture** (`tests/fixtures/systems/`) proves the registry is enough: a system `demo` with one layer `widgets` (code `w`, 12 generated boxes, three edge types of its own (one ends in a body region), tier rules, brief entries, per-structure colours, a panel, a `byKind` tree, a preset that isolates a group, "Springs in section" (a preset with a region and a section), a transitive tier 2, a search index, region chunking, a generator `build.json`). `vite build --mode fixture` swaps `registered.ts` for `tests/fixtures/systems/registry.ts` and builds `dist-fixture/`; Playwright's `fixture` project serves it on port 4175. The fixture registry carries the real systems too, so a new real system changes the fixture's tests as well. No file outside the fixture folder names it.

**Goldens** (`tests/golden/`: `tiers`, `panels`, `urls`, `search`, `tree`, `regions`, for all 2,701 IDs) pin the behaviour. `npm run golden` compares them; they are never rewritten without the user's approval (the organs' entries were approved in M16 and M17, the lymphatic system's in M20, the cardiovascular system's in M21–M22, the nervous system's in M24–M26; the planned changes to older entries were the supply sections of M23 EM and M25 FB and the 27 nerves' origins of M26 FI, approved one list at a time). When a function moves, the harness's import changes, never the snapshot.

---

## 3. What a new system needs

A checklist. `docs/ADDING-A-SYSTEM.md` gives the same steps in order, each with the fixture file that does it for `demo` (and the organs file to copy where the fixture shows too little). The organs phase (M16–M18) and the lymphatic and cardiovascular phase (M20–M23) found most of what is listed below beyond M15's list.

**Source and IDs**
- [ ] An audit of the source collections, written by one script (counts, bounds, holes, modifiers, negative scale, curves rebuilt at the chosen sides, whole-versus-part overlaps), with its report in `assets/audit/`. Never fan out a measuring job.
- [ ] A mapping script in `src/systems/<system>/mapping/`: source objects → stable IDs, kinds, parents, merges, whole/part policies and exclusions. It writes the ID table (`IdRow`s: `id`, `name`, `latin`, `kind`, `layer`, `side`, `group`, `meshAvailable`, optional `parent`, `partType`, `parts`) and the mapping file (`map`: ID → source objects, `curves`). IDs are snake_case, and a sided ID **ends** in `_left` or `_right` (the side toggle, mirroring and the content check rely on it). Judgement calls are tables in the script plus `content/QUESTIONS.md` entries.

**Descriptors**
- [ ] `system.ts`: `id`, `label`, `edgeTypes` (in `edges.ts`; a computed or written type that reaches another system's structures sets `shipsWithOwnSystem`; one that may end in a body region sets `toRegion`), `presets` (a preset may set another system's layers as context, isolate a tree `group`, focus a `region` and set a `section`).
- [ ] Per layer, `layer.ts`: `id`, a new one-letter `code` (never reused, nor an overlay's `debugCode`), `label`, `ghostOrder`, `colour`, `models` (`file`, `eager: false`, `chunking`), `contentChunk`, `defaultSetting: "off"`, `tree` (`byField` on an ID table field, with `sets` for group synonyms, is the organs'), and `kinds` with `noun` (distinct from every other kind's: "organ part", "muscle part"), `labelPriority`, `searchFields`, `tiers` (`transitive` follows walk a tree of ducts), `panel` (`links` with `groupBy: "layer"`), `chrome`, and `parentOf` for a kind drawn as its parts; for thin tubes `labelAnchor: "centreline"` and `treeWalk`.
- [ ] Per layer, `content.ts`: `folder`, `build`, `searchChunk`, `idsFile`, and per kind a zod `schema`, `bodyWords` and an `edges` extractor; `rules`, `validate`, `derivedLists`, `patches`, `handWrittenTwins` (left/right twins whose anatomy differs) if needed; `bodyWords: { full, brief }` for a kind with brief entries; `colours` for a per-structure layer.
- [ ] The system's `content.ts`: `sources` for edges that come from a file, not one structure's front matter (a parent's parts from the ID table, so tiers and nested selection know them before the content is written); `rules` (a derived type fed from a file, such as `adjacent_to`); `adjacency` if neighbours come from geometry; `nodes` for non-structures (the joints).
- [ ] One line each in `src/systems/registered.ts` (`SYSTEMS`, `REGISTRY`) and `src/systems/registry.content.ts` (`CONTENT_REGISTRY`, `SYSTEM_CONTENT`). From that moment, tests that enumerate layers or systems change (about 25 unit tests and 4 e2e at M16), the URL's `layers=` gains the new codes, and `npm run check` fails on the goldens until the user approves the new IDs' entries.

**Content**
- [ ] `content/<folder>/<id>.md` for every ID: left and midline by hand (or by `content-writer` batches for 100+ files), right side by `npm run content:mirror` (twins in `handWrittenTwins` by hand on both sides). `npm run validate-content` must pass.
- [ ] Synonyms (`content/synonyms.json`, with `groups` for named sets if the tree has `sets`) and a depth file (`depthFile`, if the layer has a `depth` control).

**Geometry**
- [ ] `build.json` beside `layer.ts` (§4): source, files with LOD targets and size caps, decimation weights, cleanup (`holeMaxEdges` low enough to keep open ends that the anatomy needs: the organs and lymph nodes 16, the vessels 48, the heart 0), AO, compression, and `curves` if the mapping holds curve objects, per LOD and with `centrelineStep` for tubes (`npm run test:blender` tests the stage). The drawn total should stay under the budgets (3.5 M triangles desktop, 450 k phone; the governor caps or prompts above that, §11); everything at high is already 3.32 M, so a new layer's budget is a decision for the spec.
- [ ] `npm run build-models -- --layer <id>` (into `.cache/` by default), `npm run check-models`, then `--write-manifests` and commit the `.glb` files and manifests.
- [ ] Body regions: add the system to the `admits` of every fine region it belongs in (a cavity that admits only it keeps its structures out of the walls; the picker then shows Inside views for it with no extra work), then `npm run regions` for the `located_in` edges. Structures without a mesh inherit (`inheritAll`).
- [ ] `npm run adjacency` if the system has `adjacency`: commit the edge file and an overrides file (it may be empty), and put every missing sanity pair in `content/QUESTIONS.md`.
- [ ] Sections on other systems' panels, if the new edges belong there too ("Blood supply" on a muscle): they change those kinds' goldens, so list every changed entry for the user first.

**Checks**
- [ ] Colours: the new layer's `colour` must pass `tests/colourVision.test.ts`, which builds every pair from the registry (ΔE2000 ≥ 8 under normal vision, deuteranopia and protanopia), the legend and label contrast there, and the section-cap rules (`tests/sectionClip.test.ts`), and leave room for the future systems' proposals (`tests/fixtures/future-colours.json`, §10).
- [ ] The isolation test (no layer or kind ID outside `src/systems/**`; a system named like one of its layers is caught too).
- [ ] Nothing per system for labels, picking, sections or the hole report: a layer drawn by the shared batches is clipped, capped and picked through the section (a new batch material must call `clipWithSection`), and the hole report reads the manifest's `cleanup` rows.
- [ ] The goldens cover every ID, so they grow: check the old IDs' entries are unchanged, then write the new ones with the user's approval.
- [ ] `npm run docs:tables` to regenerate the edge type table (§5); `npm run check` fails until you do.
- [ ] `npm run check`, the Playwright suite (**both projects, in the session that registers the system**), `npm run perf-load`, `npm run bench-container` (`EVERY=1`), the worst-case draw calls (`tests/e2e/worstcase.spec.ts`) and the main-chunk size (every script in `dist/index.html`, §12).

---

## 4. Descriptor reference

Types: `src/systems/types.ts` (runtime), `src/systems/contentTypes.ts` (authoring), `src/systems/buildSchema.ts` (`build.json`), `src/graph/types.ts` (edge types and tier rules). "Read by" names the main code that uses a field; most reads go through a lookup in `src/systems/registry.ts`.

### `SystemDescriptor` (`system.ts`)

| Field | What | Read by |
| --- | --- | --- |
| `id` | Stable system ID; tree chunk `virtual:skeleton-tree-<id>` | `TREE_SYSTEMS`, `treeChunk`, `scripts/lib/soft-tree-data.ts` |
| `label` | Layers panel group header, sidebar system row | `src/ui/LayersPanel.tsx`, `src/ui/Sidebar.tsx` (`sidebarRows`) |
| `edgeTypes` | The system's `EdgeTypeDescriptor`s (below) | `EDGE_TYPES` → `src/graph/compile.ts`, `graph.ts`, `query.ts`, `scripts/docs/tables.ts` |
| `presets` | `{ id, label, summary, modes, depths?, group?, region?, section? }`: layer modes in one click (any registered layer: M18 DG lets a preset ghost another system's layers as context); with `group` (M17 CU) the preset then isolates that tree group, with `region` (M18 DG) focuses that body region and with `section` (`{ mode: t/s/c, at, flip? }`) sets that cut locked to the region; pressed only while all of them hold (`PresetView`), and announced as one message | `PRESETS`, `presetModes`, `presetOf` → `LayersPanel.tsx`, `src/content/announce.ts` |

### `EdgeTypeDescriptor` (`edges.ts`)

| Field | What | Read by |
| --- | --- | --- |
| `id` | Stable; tier rules and panel sections name it | `edgeTypeIndex` (`src/graph/edgeTypes.ts`) |
| `label`, `inverse` | Forward and backward names; a tier step or panel section may follow the inverse label backwards (`null`: never, or symmetric) | `byLabel`, in the tier engine and `src/panel/model.ts` |
| `symmetric` | Stored once as `from < to`, read from either end | `compileGraph`, `createGraph`, `shipEdges` |
| `derived` | Computed by a rule; a file that writes it is an error | `compileGraph` |
| `toRegion` | M20 DT: the target may be a body region key (fine or coarse); `compileGraph` takes the region keys (`regions`), a panel link to one focuses the region (`selectLink` → `chooseRegion`), and tier views leave it out (a region is in no layer). A region is never a source | `compileGraph`, `compileContentGraph` (`regionKeysOf`), `panelModel` (`PanelLink.region`), `EntryCheck.isRegion` |
| `shipsWithOwnSystem` | M17 CW: ships only in its own system's lazy chunks, never another system's or the main chunk (an organ lying against a bone; decision 7). Since M23 EM also a lazy layer of another system whose panels read the type (`panelEdgeTypes`), so its panels fill with the new system's layers Off; the eager layer gets such edges in its content chunk | `edgeTypeShipLayers` (registry), `shipEdges` |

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
| `colour.dim` | Context dimming amount when related to another layer's focus (muscles 0.35, organs 0.4; none on the heart, arteries and veins: no red passes with one) | `src/scene/dimming.ts` |
| `colour.lightness` | Layers it must differ from in brightness, and by how much (`{ with, min }`, L*; M24 EU: the nerves against the arteries, veins and muscles, 12) | `tests/lib/colourTable.ts` |
| `colour.ghostMax` | The most opaque its ghosts are drawn, whatever the slider says (M24 EU: the nerves 0.25) | `ghostOpacityFor` → `LayerScenes.tsx`, `Isolation.tsx` |
| `colour.neverWith` | Layers it is never drawn with (their pairs are skipped) | `tests/lib/colourTable.ts` |
| `models.file` | `public/models/<file>-<lod>.glb` (a file stem has no `_`, so it may differ from the layer ID: the lymph nodes' is `lymph`; their manifest is still `manifest-<layer>.json`) | `src/layers/urls.ts`, `scripts/lib/model-checks.ts`, `build-plan.ts` |
| `models.eager` | Loaded with the main chunk (one layer: bones), else the first time it isn't Off | `EAGER_LAYER`, `LAZY_LAYERS` → `Viewer.tsx`, `LayerScenes.tsx` |
| `models.chunking` | `"single"` or `"region"` (one file per coarse region per LOD) | `scripts/lib/index-plugin.ts` (`virtual:skeleton-chunks`), `src/regions/chunks.ts`, `scripts/models/split-regions.ts` |
| `models.debugManifest` | The build manifest, a chunk fetched only by `?debug` | `debugFacts` → the bounds check |
| `contentChunk` | The layer's content module (`virtual:skeleton-soft-content-<layer>`) | `scripts/lib/content-plugin.ts`, `src/content/softContentLoader.ts` |
| `defaultSetting` | On / Ghost / Off on a first visit | `DEFAULT_MODES` → `src/state/store.ts` |
| `depth` | `{ stops, hides, legacy? }`: the layer's own peel control (any layer since M26 FF; the muscles and the neuraxis): stop labels from "All", what each later stop is announced as, old URL values | `DEPTH_LAYERS`, `depthSpec` → `LayersPanel.tsx`, `url.ts`, `src/content/announce.ts`, `src/content/softRegistry.ts` |
| `overlays` | `OverlaySpec[]`: `id`, `debugCode`, `file`, `colour.debug`, `when: "selected-tier"`, `debugManifest` | `OVERLAYS` → `LayerScenes.tsx` (`PatchScene`), `check-models`, the build plan |
| `tree` | A `TreeSpec`: `hierarchy` (the eager layer), `regionCompartment`, `byJoint`, `byKind`, `byRegion` (M22 EJ: home coarse region from the membership file, then the trunk found up the written links, then its branches: the arteries and veins) or `byField` (M17 CU: an ID table field's values → structure → parts, a structure listed under each of its values), with `root { label, name, order }`; `byField` takes `values` (tree order, labels), `other` (where a structure with no value goes) `trunks` with a value's `first` and `network` (M25 FA, the nerves: within a value by trunk up the written links, some structures first, a plexus's own parts in one row a side) and `sets` (the root holds the group synonyms' sets, `<layer>.sets.<name>`, M17 DA) | `src/tree/build.ts`, `TREE_ROOTS`, `EAGER_TREE`, `src/content/searchDocuments.ts` |
| `searchStopWords` | Generic words beyond the first kind's noun (none today) | `src/content/search.ts` |
| `kinds` | `KindDescriptor[]` | below |

### `KindDescriptor` (inside `kinds`)

| Field | What | Read by |
| --- | --- | --- |
| `id`, `label` | Kind ID; the panel's type badge | `kindDescriptor`, `layerOfKind`; `src/panel/model.ts` |
| `sideInName` | `false` where the name says the side (teeth) | `src/content/names.ts`, `placeholder.ts`, `panel/model.ts` |
| `noun` | `{ one, many }` for counts; the first kind's noun is a search generic word. Kinds with the same noun are counted together (a tooth is a bone), so a new kind's noun must not collide: M19 DK renamed the muscle part's "part" to "muscle part" beside the organs' "organ part" | `kindNoun`, `countKind`, `announce.ts`, `search.ts`, `src/content/validate.ts` |
| `labelPriority` | Lower first: the labels' focus layer, the announcements' count order | `COUNT_ORDER`, `LABEL_ORDER`, `src/scene/labels.ts` |
| `searchFields` | Which of `name`, `common`, `synonyms`, `latin`, `fdi` its search documents fill | `src/content/searchDocuments.ts` |
| `labelAnchor` | `"centreline"` (M22 EK, `SPEC-circulatory.md` §8.3): a label on the seen centreline sample nearest the middle of the seen run (up to 12 samples tested per spline, longest spline first), not the box centre; the usual anchor without a centreline. Arteries, veins, ducts | `src/ui/Labels.tsx` (`centrelineAnchor`; `spreadIndices`, `midRun` in `src/scene/labels.ts`) |
| `treeWalk` | `{ up }` (M22 EK, §8.4): step names one step up the branching tree (an edge type ID forward or an inverse label backward), in order; down is each flipped. Arteries `continuation of`, `branch_of`, `arises_from`; veins `continues_as`, `tributary_of`, `opens_into`; ducts `branches_from`, `drains_into` | `treeWalkSteps` (registry), `src/state/treeWalk.ts`, `CameraRig.tsx` |
| `parentOf` | `{ childKind, selection: "nested", maxParts, via }`: a click selects the parent, then the part | `resolveClick`, `src/scene/isolation.ts`, `labels.ts`, `src/tree/build.ts`, `Tooltip.tsx`, `maxPartsOf` |
| `tiers` | `t1`, `t2`, `ant`: tier rules (§9) with their `wording` | `tierEngine` (`src/graph/query.ts`) via `tiers()` in `src/content/appGraph.ts`; `tierWording`, `hasTier`, `tierCountKind` |
| `partTypes` | `{ id, label, shade? }` subtypes (head, belly, tendon, …) | `PART_TYPES`, `partTypeShade`, the panel badge |
| `roles` | `RolesSpec`: origin/insertion tints from the graph and the patches | `rolesSpecOf` → `rolesOf` (`appGraph.ts`) → `src/scene/tints.ts` |
| `panel` | `PanelSection[]` in render order: `text`, `list` (M17 CX: `labels` for its values; M20 DQ: `fullOnly` on a `text` or `list` drops it from a brief entry's panel unless its field is given), `links` (M17 CX: `groupBy: "layer"`, one heading per layer), `grouped-links`, `actions-table`, `custom` | `src/panel/model.ts` → `Sections` in `src/ui/InfoPanel.tsx`; `panelEdgeTypes` |
| `chrome` | `PanelChrome`: type line, badges, draft rule, breadcrumb `trail`, `noModelNote` (not for a parent drawn as its parts), `partOf`, `common`, `unwritten` | `src/panel/model.ts`, `src/ui/Breadcrumb.tsx` |

### `RegionsDescriptor` (`src/systems/regions.ts`)

| Field | What | Read by |
| --- | --- | --- |
| `edgeType` | `located_in` (inverse `contains`), last in `EDGE_TYPES` | `LOCATED_IN`, `appGraph.ts` (chunk `regions`) |
| `node` | The graph node kind of a region (`"region"`) | `scripts/docs/tables.ts` |
| `membershipFile` | `assets/build/located-in.json` (written by `npm run regions`) | `scripts/regions/membership.ts`, `index-plugin.ts`, `validate-content` |
| `volumesFile` | `assets/build/region-volumes.json` (written by `npm run regions:volumes`) | `scripts/regions/volumes.ts`, `index-plugin.ts`, `validate-content` |

A fine region's `admits` (M16 CP, `SPEC-organs.md` §5.2) is authored in `content/regions/regions.json`, not in a descriptor: the system IDs whose structures membership may place in it (left out: every system). Read only by `src/regions/membership.ts`, and by the picker's Inside views (`notAdmitting` in `src/regions/bodyMap.ts`: a region the eager system isn't admitted to lies inside). A section locked to a region uses that region's box from the index (`regionBounds`), so a new region needs nothing for sections. Cavity precedence (M20 DR, `SPEC-circulatory.md` §5.1): a region marked `cavity: true` wins over those marked `yieldsToCavity: true` (the cranium, walls, back and limbs) for a structure over the threshold in both whose system both admit (`cavityPrecedence`); `plannedSystems` lets `admits` name a system before it is registered.

### `LayerContent` (`content.ts`, authoring half)

| Field | What | Read by |
| --- | --- | --- |
| `folder` | `content/<folder>/<id>.md` | `contentFolder`, `src/content/softCompile.ts`, `scripts/lib/content-files.ts` |
| `build` | The layer's `build.json` | `scripts/lib/build-config.ts`, `build-plan.ts` |
| `searchChunk` | `virtual:skeleton-search-<layer>` | `content-plugin.ts`, `src/content/searchLoader.ts`, `scripts/build-search-index.ts` |
| `kinds` | `KindContent` per kind ID (below) | `schemaForKind`, `bodyWordsOf`, `entryCheckOf`, `compileContentGraph` |
| `idsFile` | The lazy layer's ID table (rows of other layers in the same file are left to them) | `scripts/lib/index-plugin.ts`, `searchDocuments.ts` |
| `depthFile` | The layer's depth table (`content/muscle-depth.json`, `content/neuraxis/depth.json`): side-free ID → 1 to the number of stops; needed with the descriptor's `depth` | `index-plugin.ts`, `validateDepthFiles` (`src/content/layerDepthRules.ts`) |
| `rules` | Derived-edge rules, `(edges, ctx) → edges`, run after every extracted edge | `compileContentGraph` |
| `derivedLists` | The content chunk's derived lists (synergists, antagonists) | `softCompile.ts` |
| `validate` | Checks across the layer's entries, as error lines (`loopErrors` in `src/content/loops.ts`: written links never loop) | `src/content/softValidate.ts` |
| `warn` | The same, printed as warnings: work that waits for a later milestone (unused since M26 FI, when the nerves' origins in the brain became links) | `src/content/softValidate.ts` |
| `listedKeys` | Side-free keys the layer's rules name; each must exist | `softValidate.ts` |
| `handWrittenTwins` | M17 CY: side-free keys of left/right twins whose anatomy differs (the lungs, the main bronchi…); both sides are written by hand, `content:mirror` and the mirror check skip them, and each key must be a left/right pair in the ID tables. A right-side ID with no left twin (the right middle lobe) is also written by hand | `scripts/content/mirror.ts`, `softValidate.ts` |
| `patches` | The overlay's patches, shipped in the content chunk for the tints | `softCompile.ts`, `readLayerPatches` |

`KindContent`: `schema` (zod, strict), `bodyWords` (`{ min, max }`, or since M20 DQ a pair `{ full, brief }` for kinds with brief entries: each file then declares `entry: full | brief`, its schema taking `entryField` from `src/content/schema.ts`, and is held to that range by `summaryLengthErrors`, `src/content/entryLength.ts`; a one-range kind's file may not be brief), `edges` (front matter → edges), `validate` (one entry's cross-file checks, given an `EntryCheck`). `SystemContent`: `id`, `sources` (edges from JSON files, each with its `where`), `nodes` (non-structure graph nodes: the 404 joints), `rules` (run after every layer's rules), `adjacency` (M17 CV, an `AdjacencySpec`: `sources` (the layers measured), `targets` (M20 DS: the layers measured against, default every layer; the organs name the six they had in M17, so a newly registered layer doesn't change their edges), `out`, `report`, `overrides` (repository paths), `distance` (default 4 mm), `share` (5 %), `samples` (4,000), and `checks`, the report's sanity pairs, each with `absent` for a structure that isn't built or the `question` that records a miss). The organs' system rule `adjacentTo` turns the measured file into `adjacent_to` edges (M17 CW). Its `sources` give each organ part's `part_of_organ` from `content/organ-ids.json` (M17 CX), so the tiers and nested selection know an organ's parts before its file is written.

### `build.json` (beside `layer.ts`; schema `src/systems/buildSchema.ts`)

Two shapes, chosen by `source`. Every key the Blender build reads is required (no defaults in Python); `buildConfigErrors` adds the rules zod can't state. Read by `scripts/blender/build_layer.py` through the plan from `scripts/lib/build-plan.ts`, and by `scripts/lib/build-config.ts` (`check-models`, `perf-load`, the e2e budgets). `tests/buildConfig.test.ts` checks that every file agrees with its descriptor.

| Field | What |
| --- | --- |
| `source` | Blender: `blend: "z-anatomy"`, `collections` (documentation), `mapping`, `ids`, `audit`, `filter` (`{ layer }` for a shared ID file, or null). Generator: `generator` (a script that writes the files; the fixture) |
| `files[]` | The layer's own file first (`overlay: null`), then its overlays'. Each: `stem`, `overlay`, `lods.{high,low}.{targetTris, maxMiB, alpha}`; Blender only: `mapKey` (key of the mapping file), `minTris` (per-object floor), `weights` (the first match of `kind`, `groupHas` or `idPrefix` wins, else 1), `aoMinSpread` |
| `chunking` | Must equal `models.chunking` |
| `compress.vp` | gltfpack position bits (14 everywhere) |
| `cleanup` | `mergeDist` (1e-6 m), `holeMaxEdges` (100 for the musculoskeletal layers; 16 for the organs, membranes and lymph nodes, so tube ends and orifices stay open; 48 for the arteries and veins, which closes the three vessels the source models as open meshes, QUESTIONS 196; 0 for the heart, whose shells stay open, QUESTIONS 182), `bboxTol` (1e-4 m, the bounds assertion), `orient` (`"volume"` or `"volume+ao"`) |
| `ao` | `method` (`cycles`, falling back to `raycast`), `scope` (`object` or `layer`), `samples`, `distance`, `flipBelow` (set exactly with `volume+ao`) |
| `material` | The material the AO bake assigns (files are exported without materials) |
| `curves` | Optional, Blender only (M16 CO; `buildConfigErrors` rejects it on a generator): the curve stage. `sides` (round bevel), `maxAngle` (degrees of turn per length segment), `cap` (triangles per object: coarser angles, then fewer sides), `fillCaps`, `boundsTol` (m, added to `bboxTol` for a curve's bounds: the bevel change). Curve objects are rebuilt in memory by the M15 spike's rules (`pipeline_lib.py`) before extraction; an object (profile) bevel keeps its profile. Absent: a curve object in the mapping fails the build. **Per LOD** (M21 DW, exactly one form): `high` and `low` in place of `sides` and `maxAngle`, each `{ sides, maxAngle, boundsTol? }` (a LOD's own `boundsTol` wins: fewer sides move a tube's bounds further). Each LOD is rebuilt from the source at its setting (the source's resolution ceiling both times), a curve-built structure is never decimated (the LOD's target is shared by the file's other structures; the manifest's `lods.<lod>.curveBuiltTris`), the low rebuild keeps the high one's origin and takes its AO from the nearest high vertex (`transfer_ao`); the single form is M16's (one rebuild, both LODs decimated). `centrelineStep` (m, optional): each curve-built structure's path (the splines' control points, bevel ignored) sampled every step plus its ends, in glTF coordinates, written to `centrelines-<layer>.json` beside the manifest (`centrelineFile`; one line per structure, one list per spline) and noted in the manifest's `centrelines`; the organs set 0.005 (39 ducts, 1,838 samples, `tests/centrelines.test.ts`). Tested on synthetic curves by `npm run test:blender` (`scripts/blender/test_curve_stage.py`, with an end-to-end per-LOD build of a saved synthetic file) |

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
| `adjacent_to` | lies against | yes | derived | 834 | muscle ↔ organ_part 103; muscle ↔ organ 92; duct ↔ organ_part 47; bone ↔ organ_part 44; organ ↔ tooth 41; duct ↔ duct 40; organ_part ↔ organ_part 40; bone ↔ organ 37; duct ↔ muscle 32; gland ↔ muscle 29; organ ↔ organ_part 28; duct ↔ membrane 27; bone ↔ membrane 26; duct ↔ organ 24; muscle_part ↔ organ 21; organ ↔ organ 21; ligament ↔ organ_part 19; membrane ↔ muscle 17; membrane ↔ organ_part 17; cartilage ↔ membrane 12; cartilage ↔ organ_part 12; organ_part ↔ tooth 12; ligament ↔ membrane 11; ligament ↔ organ 11; muscle_part ↔ organ_part 10; membrane ↔ organ 8; disc ↔ organ 6; duct ↔ muscle_part 6; bone ↔ duct 5; disc ↔ membrane 5; disc ↔ organ_part 5; gland ↔ gland 5; gland ↔ organ 5; bone ↔ gland 4; gland ↔ ligament 3; gland ↔ muscle_part 2; gland ↔ organ_part 2; disc ↔ gland 1; duct ↔ gland 1; duct ↔ ligament 1; membrane ↔ membrane 1; membrane ↔ meniscus 1 | rule `adjacentTo` (organs) 834 |
| `part_of_lymphoid_organ` | lobe of (has lobe) | no | authored | 2 | lymphoid_organ → lymphoid_organ 2 | `content/lymph-ids.json` 2 |
| `drains_lymph_from` | drains lymph from (lymph drained by) | no | authored | 356 | lymph_node → region 131; lymph_node → lymph_node 103; lymph_node → organ 62; lymph_node → organ_part 17; lymph_node → gland 12; lymph_node → duct 11; lymph_node → ? 6; lymph_node → muscle 6; lymph_node → lymphoid_organ 5; lymph_node → membrane 3 | `content/lymph/` front matter 356 |
| `lymph_adjacent_to` | lies against (lymphoid) | yes | derived | 589 | lymph_node ↔ muscle 176; bone ↔ lymph_node 99; lymph_node ↔ organ_part 63; lymph_node ↔ organ 53; lymph_node ↔ muscle_part 44; duct ↔ lymph_node 34; ligament ↔ lymph_node 25; lymph_node ↔ membrane 23; lymph_node ↔ lymph_node 19; cartilage ↔ lymph_node 14; disc ↔ lymph_node 9; lymph_node ↔ tooth 6; gland ↔ lymph_node 4; lymphoid_organ ↔ membrane 4; lymphoid_organ ↔ muscle 4; bone ↔ lymphoid_organ 2; lymphoid_organ ↔ muscle_part 2; lymphoid_organ ↔ organ 2; lymphoid_organ ↔ organ_part 2; gland ↔ lymphoid_organ 1; lymph_node ↔ lymphoid_organ 1; lymph_node ↔ meniscus 1; lymphoid_organ ↔ lymphoid_organ 1 | rule `lymphAdjacentTo` (lymphatic) 589 |
| `part_of_heart` | part of heart (has heart part) | no | authored | 20 | heart_part → heart 20 | `content/vessel-ids.json` 20 |
| `branch_of` | branch of (has branch) | no | authored | 363 | artery → artery 363 | `content/arteries/` front matter 363 |
| `tributary_of` | tributary of (has tributary) | no | authored | 132 | vein → vein 132 | `content/veins/` front matter 132 |
| `continues_as` | continues as (continuation of) | no | authored | 89 | vein → vein 63; artery → artery 26 | `content/veins/` front matter 63; `content/arteries/` front matter 26 |
| `arises_from` | arises from (gives rise to) | no | authored | 2 | artery → heart_part 2 | `content/arteries/` front matter 2 |
| `opens_into` | opens into (receives blood from) | no | authored | 7 | vein → heart_part 7 | `content/veins/` front matter 7 |
| `supplies` | supplies (supplied by) | no | authored | 289 | artery → muscle 182; artery → organ 33; artery → organ_part 28; artery → bone 13; artery → muscle_part 10; artery → gland 8; artery → heart_part 6; artery → ligament 4; artery → tooth 4; artery → lymphoid_organ 1 | `content/arteries/` front matter 289 |
| `drains_blood_from` | drains (drained by) | no | authored | 106 | vein → muscle 54; vein → organ_part 25; vein → organ 13; vein → gland 4; vein → heart_part 4; vein → lymphoid_organ 2; vein → membrane 2; vein → muscle_part 2 | `content/veins/` front matter 106 |
| `heart_adjacent_to` | lies against (heart) | yes | derived | 140 | heart_part ↔ heart_part 42; artery ↔ heart_part 32; heart_part ↔ vein 28; heart_part ↔ organ_part 12; heart_part ↔ lymphoid_organ 6; heart_part ↔ membrane 6; heart_part ↔ lymph_node 5; duct ↔ heart_part 4; heart_part ↔ muscle 4; heart_part ↔ organ 1 | rule `heartAdjacentTo` (cardiovascular) 140 |
| `nerve_branch_of` | branch of nerve (gives off nerve branch) | no | authored | 230 | nerve → nerve 230 | `content/nerves/` front matter 230 |
| `nerve_continues_as` | continues as nerve (nerve continuation of) | no | authored | 6 | nerve → nerve 6 | `content/nerves/` front matter 6 |
| `emerges_from` | emerges from (gives rise to nerve) | no | authored | 129 | nerve → nerve 96; nerve → brain_division 25; nerve → ganglion 6; nerve → eye_part 2 | `content/nerves/` front matter 129 |
| `innervates` | innervates (innervated by) | no | authored | 752 | nerve → muscle 460; nerve → region 146; nerve → organ 69; nerve → tooth 28; nerve → muscle_part 26; nerve → organ_part 9; nerve → heart 4; nerve → membrane 4; nerve → duct 2; nerve → gland 2; nerve → lymphoid_organ 2 | `content/nerves/` front matter 752 |
| `ganglion_of` | ganglion of (has ganglion) | no | authored | 8 | ganglion → nerve 8 | `content/nerves/` front matter 8 |
| `part_of_division` | part of division (has part (nervous)) | no | authored | 280 | brain_part → brain_division 204; eye_part → brain_division 32; spinal_cord_part → brain_division 30; ear_part → brain_division 14 | `content/neuraxis-ids.json` 280 |
| `neuraxis_adjacent_to` | lies against (nervous) | yes | derived | 893 | brain_part ↔ brain_part 536; spinal_cord_part ↔ spinal_cord_part 162; eye_part ↔ eye_part 54; brain_division ↔ brain_part 30; bone ↔ brain_part 20; brain_part ↔ meninx 18; bone ↔ ear_part 16; bone ↔ eye_part 16; eye_part ↔ muscle 16; meninx ↔ spinal_cord_part 12; brain_division ↔ brain_division 2; brain_division ↔ ganglion 2; brain_part ↔ ear_part 2; brain_part ↔ ganglion 2; eye_part ↔ muscle_part 2; ganglion ↔ meninx 2; meninx ↔ meninx 1 | rule `neuraxisAdjacentTo` (nervous) 893 |
| `located_in` | located in (contains) | no | authored | 5,252 | muscle → region 1,096; artery → region 714; nerve → region 696; ligament → region 478; vein → region 444; bone → region 339; lymph_node → region 308; muscle_part → region 303; brain_part → region 243; tooth → region 72; eye_part → region 64; organ → region 64; spinal_cord_part → region 62; disc → region 60; duct → region 55; organ_part → region 49; cartilage → region 44; heart_part → region 34; brain_division → region 30; meniscus → region 22; gland → region 17; ear_part → region 16; ganglion → region 16; lymphoid_organ → region 10; membrane → region 9; meninx → region 4; heart → region 3 | `assets/build/located-in.json` 5,252 |
| **39 types** | | | | **28,220** | | |
<!-- /generated:edge-types -->

Notes:
- `synergist_of`, `antagonist_of` and `adjacent_tooth` are **directed**, though the platform spec's table calls the first two symmetric: the M8 synergist rule isn't symmetric (508 and 572 one-way pairs), and the panel keeps a tooth's mesial neighbour first. `region_neighbour` is stored as `content/regions.json` writes it, one direction per entry.
- `adjacent_tooth` and `shares_joint_with` aren't in the platform spec's table: two of the old rules aren't paths over the listed edges (M12 decision 2).
- `originates_on` and `inserts_on` are authored types, but a part's inherited attachments are added by a rule (`inheritAttachments`), with meta `inherited` so the panel can leave them out.
- **Shipping.** The eager layer's edges ride with the always-loaded ID index (`virtual:skeleton-graph`); each lazy layer's content chunk carries the edges from and to its structures (`src/graph/ship.ts`, an ID table plus run-length rows in `codec.ts`). `located_in` ships **eagerly** with the index (the region view, the governor and the chunk choice need it before a layer loads) and is never compiled into the content graph. The runtime graph (`createGraph`, `appGraph`) adds chunks idempotently and is filtered by the layers that are On or Ghost.

---

## 6. Model source and pipeline

- **Source:** Z-Anatomy `Startup.blend` (https://github.com/Z-Anatomy/Models-of-human-anatomy, commit `71919ee`), fetched into `.cache/z-anatomy/` by `scripts/setup-blender.sh`, with `bpy==5.3.0` (Python 3.13). Bones come from `1: Skeletal system`; soft tissue from `3: Joints`, `4: Muscular system`, the cartilage meshes in `1`, and the patches in `2: Muscular insertions`; the organs and membranes from `8: Visceral systems` (M16); the lymphatic system from `6` (M20) and the cardiovascular system from `5: Cardiovascular system` (M21). Collections 7 (nerves, brain) and 9 are audited, not used (`STATUS-M10.md` §9, `assets/audit/REPORT-body-systems.md`); 7's nerves were in the curve spike.
- **Licence:** Z-Anatomy is CC BY-SA 4.0 (Gauthier Kervyn and Marcin Zielinski); its meshes come from BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japan (the bone spec said CC BY 4.0; the app credits it as Z-Anatomy does). Share-alike applies to everything built from the meshes. `public/ATTRIBUTION.md` names the collections and files.
- **Source facts:** metres, Z up, facing −Y; the exporter's Y-up conversion gives the spec's Y up, facing +Z. Vertebrae, ribs and sternum have object scale 10; 119 left bones (and 739 soft objects) are linked duplicates with negative scale, so every object's mesh is made single-user, the world transform applied, and the winding flipped where the determinant is negative.
- **Audits:** `scripts/blender/audit_source.py` → `assets/audit/z-anatomy.json`, `REPORT.md` (bones); `audit_soft_tissue.py` → `soft-tissue.json`, then `src/systems/musculoskeletal/mapping/classify_soft_tissue.py` → `REPORT-soft-tissue.md` (`npm run audit-soft`). The source has **no articular cartilage** (the user went on without it). Organs (M16 CL): `src/systems/organs/mapping/audit_organs.py` → `assets/audit/organs.json`, `REPORT-organs.md` (`npm run audit-organs`; `--report-only` rewrites the report without Blender). Lymphatic (M20 DS): `src/systems/lymphatic/mapping/audit_lymph.py` → `lymph.json`, `REPORT-lymph.md`. Vessels (M21 DX): `src/systems/cardiovascular/mapping/audit_vessels.py` (`npm run audit-vessels`) → `vessels.json`, `REPORT-vessels.md`; the heart's report-back, with pictures, is `REPORT-heart.md`. `src/systems/nervous/mapping/audit_nervous.py` → `nervous.json`, `REPORT-nervous.md` (`npm run audit-nervous`; all of collection 7).
- **Mapping** (`src/systems/musculoskeletal/mapping/`, since M15 CF): `generate_ids.py` (`npm run ids` → `content/ids.json`, `assets/mapping/source-to-id.json`: 238 IDs, 234 meshes, the 4 wisdom teeth missing, the sternum joined from three objects) and `generate_soft_ids.py` (`npm run soft-ids` → `content/soft-ids.json`, `assets/mapping/soft-to-id.json`: 900 IDs, 838 mapped, 23 discs merged with their nucleus pulposus, 4 IDs without a mesh, 15 structures missing with no ID, 269 source objects excluded; parts only where the source splits a muscle, meshes never cut). Judgement calls: tables in the scripts, QUESTIONS 37–62. The organs (`src/systems/organs/mapping/generate_organ_ids.py`, `npm run organ-ids`, no Blender) → `content/organ-ids.json`, `assets/mapping/organ-to-id.json`: 112 IDs, 103 mapped, 39 of them curve objects (the bronchial tree and the ducts), 4 IDs without a mesh (the ileum, caecum, rectum and anal canal: not in the source) and 1 structure missing with no ID (the larynx), 18 source objects excluded (the male genital organs and the urethra: the system models a neutral body, spec §3; the whole liver; lettering and anchors); two whole/part policies (`WHOLE_PART`: the liver drawn as its 8 segments, the stomach and its mucosa both kept). The spleen is lymphoid: the lymphatic system's since M20 DS (QUESTIONS 155 closed in DT). Judgement calls: QUESTIONS 141–153. The lymphatic system (`generate_lymph_ids.py` → `content/lymph-ids.json`, `assets/mapping/lymph-to-id.json`): 164 IDs, 163 meshes. The cardiovascular system (`generate_vessel_ids.py`, `npm run vessel-ids` → `content/vessel-ids.json`, `assets/mapping/vessel-to-id.json`, `vessel-parents.json`): 631 IDs, 625 with a mesh, from the 603 curves that rule B keeps by name plus the vessel and heart meshes; the male-genital vessels, the garbled names and the fine set are excluded with reasons. Judgement calls: QUESTIONS 169–179, 190. `src/systems/nervous/mapping/generate_nerve_ids.py` (`npm run nerve-ids`, M24 ER) → `content/nerve-ids.json`, `nerve-to-id.json`, `nerve-parents.json`: 311 IDs, 56 of them nerves the source lacks (42 drawn by this project, 14 with no model; QUESTIONS 204). `generate_neuraxis_ids.py` beside it (`npm run neuraxis-ids`, M26 FD) → `content/neuraxis-ids.json`, `neuraxis-to-id.json`: 345 IDs from 329 source objects, 4 of them left out, with the names, lobe and parts tables; five meshes are named for what they show, not as the source has them. Judgement calls: QUESTIONS 216–223.
- **Build** (M15 CE): `npm run build-models [-- --layer <id>] [-- --ao raycast] [-- --write-manifests]` (`scripts/build-models.sh`) loops over the registry: the plan (`scripts/models/build-plan.ts`), one `build_layer.py` run for every Blender layer (its steps in `pipeline_lib.py`, which holds no constants), `compress-models.sh` per layer (`gltfpack -cc -kn -kv -vp <compress.vp>`, with `split-regions.ts` first for a chunked layer), then `check-models`. Per file: evaluated mesh × world matrix, winding fixed, merge by distance, loose and duplicate geometry deleted, holes up to 100 edges filled, orientation by signed volume (and by AO for the soft layers), origin to the bounds centre (origin only), **world bounds asserted against the audit within 1e-4 m**, AO baked into `COLOR_0` (Cycles, per object), decimation per object to the LOD budgets, `.glb` export with one node per ID. Output goes to `.cache/build/` unless `BUILD`, `OUT` or `MANIFESTS` say otherwise; all four musculoskeletal layers take about 8 minutes. **The curve stage** (M16 CO): with a `curves` block in `build.json`, every curve object in the mapping is rebuilt in memory before extraction by the curve spike's rules (`pipeline_lib.py`: round bevel at `sides` 8, at most `maxAngle` of turn per length segment, a per-object triangle `cap`, filled end caps), and its bounds are checked with `boundsTol` added; without one, a curve in the mapping fails the build. `npm run test:blender` runs the stage on synthetic curves. The organs (39 curves) and membranes were built this way in M16; the arteries and veins (603 curves) in M21, each LOD rebuilt from the source at its own setting and never decimated.
- **Repairs** (M26 FG, `scripts/blender/repair_lib.py`, a build's optional `repairs` block): between extraction and clean-up, halves joined at the midline (the mapping's `joins`; `mirror:<object>` is an object's mirror image), sheets inside a surface and floating specks taken off, sleeves cut back to their tube, every gap closed but the openings `keepOpen` names, and the winding judged on the closed surface. Used by the neuraxis layer only. Its report, with pictures: `docs/batches/FG/report.md`.
- **Parity** (M15 CC): `npm run models:parity -- <dir>` compares a rebuild with the committed files (names, order, triangles, bounds ≤ 0.01 mm, manifests, `check-models` output). A full rebuild from `build.json` matches the committed files; six files are byte-identical and the rest differ only in Cycles AO noise on three nodes. **The committed musculoskeletal models and manifests haven't changed since M7** (the bones' since M1); the organs' and membranes' were added in M16 and haven't changed since (their manifests gained centreline samples in M21); the lymph nodes' were added in M20, the heart's, arteries' and veins' in M21. M23 EO replaced two chunks per LOD (`arteries-thorax`, `veins-head`) to close four open-ended vessel meshes.
- **Adjacency** (M17 CV, `SPEC-organs.md` §6.3): `npm run adjacency` (`scripts/adjacency/compute.ts`, lib `scripts/lib/adjacency.ts`) reads every layer's committed high-LOD model (no Blender) and, for each system whose content half has `adjacency`, measures every structure in its source layers against every structure in its `targets` layers (default every layer): a neighbour when its surface lies within 4 mm of at least 5 % of up to 4,000 strided vertices (three-mesh-bvh closest point; a pair of two sources both ways, kept if either passes; a structure and its own part not measured). Hand overrides with reasons; the report has the spec's sanity table, with the nearest miss for a missing pair. The organs: `assets/build/adjacency-organs.json` (834 pairs), `REPORT-adjacency.md`; the lymphatic system (M20 DT, source layer `lymph_nodes`, every layer as target): `adjacency-lymph.json` (589 pairs), `REPORT-adjacency-lymph.md`, fed in as `lymph_adjacent_to`; the heart (M22 ED, source layer `heart`): `adjacency-heart.json` (140 pairs), `REPORT-adjacency-heart.md`, fed in as `heart_adjacent_to`; the neuraxis (M26 FI, against itself, the bones, the ganglia and the eye muscles, at 1 mm and 10 %): `adjacency-nervous.json` (893 pairs), `REPORT-adjacency-nervous.md`, fed in as `neuraxis_adjacent_to`; the arteries and veins aren't measured (written links instead, the user's decision). Until M22 EDA a library quirk let pairs beyond 4 mm through (QUESTIONS 188; the changes in `REPORT-adjacency-fix.md`); about 5 s in all; `-- --check` is in `npm run check`. CW feeds the pairs into the graph as `adjacent_to`.
- **Curve spike** (M15 CG–CH, nothing shipped): `scripts/blender/rebuild_curves.py` re-tessellates the vessels and nerves (collections 5 and 7: 903 bevelled curves, 4.8 M triangles at the source's 12 sides) with adaptive length (≤ 10° per segment), a 10k-triangle cap per object and closed ends. Whole body, measured: 0.93 M / 1.19 M / 1.67 M triangles at 6 / 8 / 12 sides; projected packed size 4.2 / 5.1 / 6.5 MB (from the left upper limb, exported and packed: 136 objects, 0.61 MB at 8 sides). **The user chose 8 sides**, which the curve stage uses. Report and screenshot pairs: `assets/audit/REPORT-curve-spike.md`, `assets/audit/curve-spike/`.

---

## 7. Loading and rendering

### Files (`public/models/`: gltfpack with Meshopt, `KHR_mesh_quantization`, 14-bit positions)

| File | Nodes | High triangles | Low triangles | High file | Low file | Max bounds drift |
| --- | --- | --- | --- | --- | --- | --- |
| skeleton | 234 | 499,981 | 149,913 | 2.59 MB | 0.91 MB | 0.014 mm |
| muscles | 477 | 799,750 | 229,800 | 4.62 MB | 1.61 MB | 0.285 mm (low) |
| ligaments | 300 | 119,938 | 39,934 | 0.85 MB | 0.44 MB | 0.019 mm |
| cartilage | 61 | 79,965 | 29,976 | 0.44 MB | 0.20 MB | 0.004 mm |
| **four musculoskeletal layers** | 1,072 | **1,499,634** (desktop budget 3.5 M) | **449,623** (budget 450 k) | 8.50 MB | 3.16 MB | |
| organs | 98 | 249,974 | 75,230 | 1.28 MB | 0.46 MB | 0.009 mm |
| membranes | 5 | 60,000 | 17,996 | 0.28 MB | 0.09 MB | 0.009 mm |
| lymph (the lymph nodes) | 163 | 69,902 | 24,920 | 0.45 MB | 0.25 MB | 0.009 mm |
| heart | 17 | 59,990 | 19,991 | 0.33 MB | 0.13 MB | 0.003 mm |
| arteries (10 region chunks per LOD) | 393 | 510,086 | 180,974 | 3.05 MB | 1.31 MB | 0.011 mm |
| veins (9 region chunks per LOD) | 215 | 270,000 | 89,998 | 1.55 MB | 0.66 MB | 0.025 mm |
| nerves (10 region chunks per LOD; M24 ET) | 297 | 273,992 | 108,994 | 1.66 MB | 0.84 MB | 0.024 mm |
| neuraxis (the brain, spinal cord, eye and ear; 3 region chunks per LOD; M26 FG) | 319 | 329,802 | 149,909 | 1.95 MB | 1.04 MB | 0.016 mm |
| **every layer** | 2,579 | **3,323,380** (desktop budget 3.5 M) | **1,117,635** (over 450 k: a phone holds layers until a region is chosen) | 19.1 MB | 7.9 MB | |
| attachments (patches) | 697 | 149,676 | 49,772 | 1.29 MB | 0.79 MB | 0.010 mm |

Each node is named by its ID, with one unnamed child holding the quantised mesh. `npm run check-models` checks every file (real and fixture): names exactly the `meshAvailable` IDs (and the patch keys), size and triangle budgets from `build.json` (±15 %), and every node's world bounds against its manifest within 1 mm. Patches load only while a muscle is at tier 1 or 2.

### Load order (`src/scene/Viewer.tsx`, `loadSkeleton.ts`, `lod.ts`)
1. `index.html` preloads `skeleton-low.glb`. The low model is shown, then the high one (`prefetchModel` starts it as soon as the low one is parsed) swaps in.
2. `chooseLod` stops at low on small screens, low memory or weak GPUs; `?lod=low|high|both` and Settings override it; the budget governor may cap layers to low (§11).
3. A lazy layer fetches nothing until it is first On or Ghost. Then the lazy `LayerScenes` chunk mounts its scene, with content-hashed URLs (`virtual:skeleton-model-versions`) and byte progress (`layerLoad` in the store; progress and Retry in the Layers panel). A chunked layer (the arteries, the veins) fetches only the region files the view needs, and merges them into its one batch. Scenes stay mounted when turned Off.
4. The always-loaded **ID index** (`virtual:skeleton-index`, main chunk, about 26 kB gzip with the region membership and the bones' edges; column-packed since M23 EPA, `src/content/indexCodec.ts`) knows every ID's layer, kind, name, side, parent and depth, the joint nodes, the region membership and triangle totals, so names, links, URLs and the governor work before any layer loads.

### Rendering
- **`THREE.BatchedMesh`** per layer: one solid and one ghost batch (translucent, sorted, no depth writes), plus one for the patches (`src/scene/batchSkeleton.ts`, `batchLayer`). The instance matrix is the glTF mesh's world matrix; vertices are never moved. The batches live in a main-chunk store (`src/scene/layerRegistry.ts`) driven by `Isolation.tsx`.
- **The view** (`sceneView`, `applyLayerView` in `src/scene/isolation.ts`): per layer, which structures are solid, ghosted, hidden or the focus, from the layer modes, the isolation, the body region, the depth peel and Hide. Depth peel, Hide and regions **hide** (so what's under them can be clicked); Ghost mode and isolation ghost.
- **Picking:** one ray against every layer's solid batch (three-mesh-bvh), nearest hit wins; ghosts and hidden structures aren't pickable; tiny structures (radius < 2 cm) get screen-space hit areas (22 px touch, 6 px mouse; `src/scene/pick.ts`), and curve-built tubes a tolerance along their centreline (§9, Thin structures).
- **Outlines:** inverted hulls sharing the batch's buffers (`src/scene/outline.ts`): 3 px selection, 1.5 px hover; a selected whole (a muscle, organ or the heart) outlines each part, its first part's hull plus one multi-outline for the rest in one draw call (M22 EL: `createMultiOutline`, each vertex finds its part's instance matrix by `gl_VertexID`). The hull is displaced on screen but keeps its depth, so while a section is on it is pushed back by its own width (`outlineSectionOffset`, `setHullWidth` in `src/scene/sectionClip.ts`, M23 EO); pushed back less, it showed in patches on a cut face.
- **Lighting:** one key light, `RoomEnvironment`, baked AO remapped by `AO_FLOOR` (`src/scene/material.ts`). No shadows.
- **Draw calls:** 2 for the skeleton, 4 with the musculoskeletal layers solid, 10 with every layer, 15 with every layer, a section and a muscle at tier 2 with antagonists (the worst case measured, `tests/e2e/worstcase.spec.ts`, §12). Budget < 20. A section adds none, and neither does a chunk.
- **Cross-sections** (M18, `src/scene/sectionClip.ts`, `Section.tsx`): one plane, shared by every batch material through one clipping-plane array (`SECTION_PLANES`, empty while Off, so with the section Off the shaders are exactly M17's). Each material is registered with `clipWithSection(material, role)`: `cap` (the solid batches: double-sided only while a section is on), `clip` (ghosts, patches, the fixture, debug) or `outline` (the hulls, with a depth push of their own width while on). Back faces seen through the cut are the **caps**: moved onto the plane along the view ray (so the role patterns continue across them), lit with the plane's normal, no AO, the structure's colour × 0.4 (`CAP_SHADE`). No stencil: where a mesh is open (50 structures, `assets/build/REPORT-sections.md`, the heart's chambers among them), a cut shows what lies beyond through the hole (QUESTIONS 158; stencil capping was not built, M19 DJ). The great vessels cap in every mode (`tests/e2e/heart-section.spec.ts`). The plane comes from `sectionPlaneOf` (`src/state/selection.ts`): the mode's direction from its 0 end across the focused region's box while locked to it, else the whole body's.
- **Missing meshes:** the 4 wisdom teeth and the patellar ligament and articularis genus (each side) show a "No 3D model" note, as do the ileum, caecum, rectum and anal canal, three heart parts and two arteries; the 58 muscles with parts are drawn as their parts.
- **Debug:** `?debug` (bounds check, layer timings, `data-*` attributes, `window.__viewer` with the section hooks `section()`, `setSection(cut)`, `pixel(x, y)`, `cutPoint(id)`, `cutInside(id, n)` (points in the cut material of a hollow section), `box(id)`), `?debug&layers=all` (M6's flat-colour view), `?debug&regions[=key]`, `?debug&budget=<n>` (also `?bench&budget=<n>` since M19 DI, for the device bench), `?debug&labelmax=<n>`, `?bench`.

---

## 8. Content formats

Schemas are each kind's `KindContent.schema` (zod, strict; shared pieces in `src/content/schema.ts` and `softSchema.ts`, the bones' own in `src/systems/musculoskeletal/bones/schema.ts`). `npm run validate-content` enforces them, the cross-file rules (`validate` on the kinds and layers) and the graph checks, and prints the edge counts. Left and midline files are written by hand; `npm run content:mirror` writes the right side; validation fails if they drift. Twins whose anatomy differs (the lungs, the superior lobes, the main, inferior lobar, anterior and medial basal bronchi) are a layer's `handWrittenTwins`, written by hand on both sides (the arteries': the common carotid, subclavian, renal and pulmonary arteries and two lobar ones; the nerves': the vagus and recurrent laryngeal nerves).

**Brief entries** (M20 DQ): a kind whose `bodyWords` is `{ full, brief }` has files that say `entry: full` or `entry: brief`, each held to its own length; a brief panel leaves out the `fullOnly` sections that aren't given. Brief today: all 158 lymph nodes, 284 of the 395 arteries, 153 of the 215 veins and 222 of the 311 nerves and ganglia.

| Kind(s) | Folder | Front matter (beyond `id`, `name`, `latin`, `commonName`, `side`, `kind`, `clinicalNote`, `reviewed`) | Body |
| --- | --- | --- | --- |
| bone, tooth | `content/bones/` (238) | `region` (hierarchy keys), `type`, `toothType`, `ta2` (null everywhere), `functions`, `landmarks` (`position` null everywhere) | 40–80 words |
| muscle | `content/muscles/` (408) | `region`, `compartment`, `parts`, `origin`/`insertion` (`{ structure, landmark? }` or `{ soft }`), `actions` (`{ joint, movement, role }`), `functions?`, `innervation`, `synergistOverrides?` | 40–80 |
| muscle_part | `content/muscles/` (129) | `partType`, `parent`, `alsoServes`, `origin`/`insertion` (or `"inherit"`), `actions`, `innervation?` | 20–60 |
| ligament | `content/ligaments/` (302) | `joint` (null for an allow-listed set), `connects`, `functions` | 40–80 |
| cartilage, disc, meniscus | `content/cartilage/` (61) | `joint`, `attachedTo`, `functions` | 40–80 |
| organ | `content/organs/` (30) | `organSystem` (the ID table's `group` list), `parts`, `continuousWith`, `drainsInto`, `functions` | 40–80 |
| organ_part | `content/organs/` (29) | `partType` (lobe, segment, layer, portion, band), `parent`, `continuousWith?`, `functions` | 20–60 |
| duct | `content/organs/` (38) | `organSystem`, `branchesFrom`, `drainsInto?`, `continuousWith?`, `functions` | 20–60 |
| gland | `content/organs/` (10) | `organSystem` (`[endocrine]`), `hormones`, `functions` | 40–80 |
| membrane | `content/membranes/` (5) | `covers`, `functions` | 40–80 |
| lymph_node | `content/lymph/` (158) | `entry`, `group` (the ID table's), `drainsFrom` (structures or body region keys), `inconstant` | 12–35 (brief) |
| lymphoid_organ | `content/lymph/` (6) | `group`, `parts` or `parent` and `partType`, `functions` | 40–80 |
| heart, heart_part | `content/heart/` (21) | `partType`, `valve?`, `functions` | 40–80 |
| artery | `content/arteries/` (395) | `entry`, `branchOf`, `continuesAs?`, `arisesFrom?` (a chamber), `supplies`, `functions?` | 40–80, brief 12–35 |
| vein | `content/veins/` (215) | `entry`, `tributaryOf`, `continuesAs?`, `opensInto?` (a chamber), `drains`, `functions?` | 40–80, brief 12–35 |
| nerve | `content/nerves/` (305) | `entry`, `branchOf?` (a list, the main parent first), `continuesAs?`, `emergesFrom?` (a plexus, the spinal roots, a ganglion, or a part of the brain, spinal cord or eye), `innervates` (structures or body region keys), `fibreTypes?`, `functions?` | 40–80, brief 12–35 |
| ganglion | `content/nerves/` (6) | `entry`, `ganglionOf`, `functions?` | 40–80, brief 12–35 |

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
| `ids.json`, `soft-ids.json`, `organ-ids.json`, `lymph-ids.json`, `vessel-ids.json`, `nerve-ids.json` | Generated ID tables (`IdRow`) | the ID index; the graph's structures; `part_of_organ`, `part_of_lymphoid_organ`, `part_of_heart` (system sources) |
| `vessels/keep.json`, `vessels/major.json` | additions to rule B's kept list and to the major vessels, each with a reason | `vessel-ids.json` |
| `nerves/major.json` | the major nerves besides the twelve cranial ones, each with a reason | `nerve-ids.json` |
| `nerves/aliases.json` | the wordings of the muscles' `innervation` texts → nerve IDs | the link seeds and `supplyAgrees` (`validate-content`) |
| `nerves/drawn.json` | the routes of the 21 nerves this project drew (generated) | the nerves' build |
| `articulations.json` (357) | `{ a, b, joint, name }`, one per bone pair | `articulates_with` (meta `joint`), joint nodes |
| `joints.json` (47) | a functional joint: `{ id, name, side, articulations }` | `member_of_joint`, joint nodes |
| `regions.json` | bone ID → tier-2 additions (the bones' "region", not the body regions) | `region_neighbour` |
| `movements.json` | 24 movements, 10 antagonist pairs | the synergist/antagonist rule |
| `hierarchy.json`, `muscle-hierarchy.json` | `{ key, label, children }` trees | the bones' and muscles' sidebar trees |
| `muscle-depth.json`, `neuraxis/depth.json` | side-free key → 1 to the number of stops (parts inherit) | the depth peel |
| `neuraxis/colours.json` | swatches by tissue, by ID (M26 FH) | the natural colours |
| `synonyms.json` | ID → extra search terms; `groups` of named search sets | search documents, `<layer>.sets.*` groups (any layer whose tree spec says `sets`; the muscles and, since M17 DA, the organs) |
| `attachment-migration.json` | the frozen record of M8's attachment migration | `content:migrate-attachments -- --check` |
| `regions/` | the body regions' list, fits and overrides (§11) | volumes, `located_in` |
| `organs/`, `lymph/`, `heart/`, `neuraxis/` `adjacency-overrides.json` | hand additions and removals to the measured neighbours, each with a reason | `adjacent_to`, `lymph_adjacent_to`, `heart_adjacent_to`, `neuraxis_adjacent_to` (through `assets/build/adjacency-*.json`) |
| `organs/colours.json`, `membranes/colours.json` | natural colours: swatches with reasons, then IDs, part types and kinds | the layer's content chunk (`colours`, §10) |
| `QUESTIONS.md` | 235 choices for a reviewer, many answered; the next is 236 | |

Compiled forms: the bones' content is the lazy `virtual:skeleton-content` (40 kB gzip); each lazy layer's `virtual:skeleton-soft-content-<layer>` (muscles 115, ligaments 40, arteries 37, organs 21, veins 19, lymph nodes 16, cartilage 9, heart 5, membranes 2.5 kB) carries its entries, edges, derived lists and patches; the organs' chunks also carry `adjacent_to` (`shipsWithOwnSystem`: never in the musculoskeletal chunks). The muscles', ligaments', organs' and bones' chunks carry the `supplies` and `drains_blood_from` edges that reach them, because their panels read them (M23 EM).

---

## 9. Selection, tiers, panels and search

| Concern | Where |
| --- | --- |
| State: `sel`, `tier`, `grp`, `reg`, `ghostMode`, `hovered`, `keyCursor`, `joint`, `explode`, `layers`, `depths`, `layerLoad`, `hidden`, `antagonists`, `collapsedSystems`, `section`, `sectionLock`, `budget` | `src/state/store.ts` |
| The spec's state machine as a pure reducer (nested selection, regions) | `src/state/isolation.ts` (`isolationStep`, `resolveClick`) |
| Applying it: store, URL, history (`push` / `pop` / `replace`, with an `skvDepth` marker) | `src/state/selection.ts` |
| URL | `src/state/url.ts`: `sel`, `tier`, `grp`, `reg`, `ghost`, `color`, `cam=px,py,pz,tx,ty,tz[,ox,oy]`, `lod`, `layers=b:on,c:off,l:off,m:ghost[:depth],o:…,p:…` (another system's codes only when one of its layers isn't at its default or is peeled, so registering a system changes no old URL), `hid=`, `ant=1`, `cut=<t|s|c|v>:<at>[:f][:dir]`, `cutlock=0` |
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
| Organ, organ part | "Show connections": every written relationship both ways (parts, continuous with, drains into, branches, covered by), an organ with its parts' | "Show neighbours": + what it lies against (`adjacent_to`) on every layer that is On, and the membranes covering it |
| Duct | its relationships | + its branching line up to the organ and its tree down (two `transitive` walks), and its neighbours |
| Gland | its relationships | + its neighbours |
| Membrane | the organs it covers | + those organs' neighbours |
| Lymph node | "Show what it drains": the structures it drains (a body region is a panel link only) | + what lies against it (`lymph_adjacent_to`) |
| Lymphoid organ | "Show close neighbours": its lobes and the lymphatic structures and organs it lies against | "Show all neighbours": what it lies against on every layer, and the vessels that supply or drain it (M23 EPA) |
| Heart | "Show great vessels": the vessels that arise from or open into its chambers | + its coronary vessels and what lies against it |
| Heart part | the rest of its valve or chamber group, and the vessels connected to it | + what lies against it |
| Artery | "Show branches": what it branches or arises from, its branches, its continuation both ways | "Show territory": + its whole downstream tree and everything that tree supplies |
| Vein | "Show tributaries": what it drains into, its tributaries, its continuation both ways | "Show drainage area": + its whole upstream tree and everything that tree drains |
| Nerve | "Show branches": what it branches or emerges from, its branches, its continuation both ways, and the nerves that emerge from a plexus | "Show territory": + its whole downstream tree and everything that tree innervates (skin is a panel link only) |
| Ganglion | "Show nerves": the nerves it belongs to and those that arise there | "Show territory": + those nerves' trees and everything they innervate |
| The neuraxis kinds | none until M27 | none until M27 |

How it behaves:
- **History.** Back steps out one level: tier 2 → 1 → 0 → the full view; a group (`grp`) sits at tier 0's depth; a body region (`reg`) is left last. The section is not history: `cut=` is replaced, never pushed, and Back keeps it.
- **Nested selection.** Clicking a part selects its parent first (all parts focused), then the part; a part chosen elsewhere goes `via` its parent. Muscles and their parts, organs and theirs (a lobe → the lung → the lobe; the colon has 9 parts), the thymus and its lobes, the heart and its 20 parts. Breadcrumbs `Muscles › region › muscle › part`, `Organs › organ › part`.
- **Selecting moves the pivot, not the view** (fixed-pivot camera, CAD style); `F` frames. Ghosts can't be picked: a click on one, on empty space or `Esc` steps back.
- **Groups.** Every inner tree node isolates as a group (`grp=`), turning its layer On; "Show attached muscles" is `grp=attached:<bone>`.
- **Tints.** At a muscle's tiers, origins, insertions and antagonists are tinted and patterned (§10). A patch is drawn only where the content names its bone in that role, else the whole structure is tinted (512 of 697 patches can be drawn).
- **Panels.** Kind-specific sections (Parts, Origin, Insertion, Actions, Synergists, Antagonists, Innervation, Joint, Connects, Attached to, Functions, Clinical note; for the organs Organ system, Parts, Continuous with, Drains into / Receives, Branches from / Gives off, Covers / Covered by, Hormones and "Lies against", one heading per layer); every structure named is a link; bones show derived Origins/Insertions with row hover. An organ with no mesh says so (the ileum, caecum, rectum, anal canal); a parent drawn as its parts doesn't. An artery shows Arises from, Branch of, Continuation of, Continues as, Branches and Supplies, a vein the same with Opens into, Tributary of, Tributaries and Drains; the heart Parts, Supplied by, Drained by and Lies against; a lymph node what it drains, with an Inconstant badge where the source brackets its name. A nerve shows Branch of, Emerges from, Continuation of, Continues as, Branches, Gives rise to, Ganglia, Innervates (one heading per layer, the areas of skin last under "Skin and lining"), Fibre types and Shown in body regions; a ganglion Ganglion of and Gives rise to (M25 FA). A link to a body region focuses it. An empty section shows while its entry is unwritten, except those marked `omitEmpty`.
- **"Nerve supply"** (M25 FB, `src/systems/nervous/supply.ts`): the nerves that list a muscle or part, as links under its written Innervation (which keeps the spinal segments); 424 panels; and the organs, organ parts, ducts, glands and teeth, 58 panels (QUESTIONS 215). `src/systems/nervous/supplyRule.ts`, run by `validate-content`, fails when the text and the links contradict each other.
- **Sections from another system** (M23 EM, `src/systems/cardiovascular/supply.ts`): "Blood supply" (`supplied by`) and "Venous drainage" (`drained by`), left out while empty, on the bones and teeth, muscles and parts, ligaments, organs, organ parts, ducts and glands; not on membranes, cartilage or lymph structures (QUESTIONS 195). 210 panels show one. A part doesn't repeat its whole's vessels. Panels only: no tier rule of those kinds follows them. A link selects the vessel and turns its layer On.
- **Sidebar rows** (M23 EN): each row's identity is `rowIdent` (`src/content/tree.ts`): `s:<id>` for a structure, `g:<key>` for anything else, because a group key can equal a structure's ID (the heart layer's root and the heart). It gives the DOM id, the React key and the roving focus; a new builder may therefore use any key.
- **Search.** Bands: 0 the query is the name (or the FDI number), 1 a common name or synonym holds every word, 2 anything else; ties by body region, visible layer, exact and prefix words, shorter names, groups before members, then file order. A layer's first noun ("muscle") narrows to that layer and alone returns nothing. Filter chips (All, then one per system) appear with two or more systems. The eager layer's index loads with the sidebar, a lazy layer's while it isn't Off, all of them on the first keystroke.
- **Labels** (`src/scene/labels.ts`): greedy no-overlap layout by priority (`relatedAt`); one label per muscle, at the union of its parts; thinned to 60 candidates in a region or with a second layer drawn. Since M17 DB only the topmost visible structure is labelled: at rest, once every drawn batch has its raycasting tree, a ray from the camera to each candidate's anchor (its bounding-sphere centre) must meet the structure's own solid surface first, or nothing solid (ghosted, hidden and out-of-region structures don't count; `seenAtAnchor`, `visibleCandidates`); tested once per rest pose in label order up to the thinning cap, 4 ms a frame (the labels on screen stay until it answers); while the camera moves the last answers are reused, and before the trees exist M10's layer rule applies (`__viewer.labelsAnchored()`). Since M17 DC an anchor must lie on the structure: the centre counts only when the first solid surface towards it is the structure's own, else up to 3 of its extreme vertices (26 directions, nearest the camera first, `extremeVertices`, `surfaceTries`) are tried and the label sits on the first one seen, so a rib around the lungs is labelled on the rib. The focus is always labelled.
- **Announcements:** one message per user action, composed from the store's before and after state; counts by kind; nothing on page load. Examples: "Triceps brachii, left: attachments shown, 2 bones and 3 muscle parts."; "Liver: connections shown, 8 organ parts and 1 duct."; "Muscles on, loading." then "Muscles loaded."; "Body region: forearm (left). 2 bones shown."; "Section: transverse, 50 % from the top.", "Section flipped: …", "Section through the whole body: …" (unlocked), "Section off."; a preset as one message, "Thorax in section: organs on, bones and muscles ghosted, the thorax cut coronally." (`tests/e2e/announce.spec.ts`).
- **Quick hide** (`SPEC-quick-hide.md`, M22 QH-1): Shift + a left click (not a drag) hides what a click would select (`resolveClick`: a part's whole muscle or organ, the part once its parent is selected; `pressIntent` in `src/camera/input.ts`), as `X` does; on empty space it does nothing. Shift + drag still pans. The messages are "Hidden: Femur, left. 3 hidden.", "Undo: Femur, left shown again.", "Redo: Femur, left hidden.". Undo and redo change `hid=` in place (no history entry) and don't bring back a selection that a hide cleared. Tests: `tests/hideUndo.test.ts`, `tests/e2e/quickhide.spec.ts`.
- **The structure menu** (QH-2, `src/ui/StructureMenu.tsx`, the items in `src/state/structureMenu.ts`): opened by a right click or Ctrl + click (a click by the existing rule, so a right drag still pans), a touch long press (500 ms within 10 px; the drag it began is cancelled and the view put back), or `Shift+F10` / the Menu key (on the Tab cursor's structure, else the selection, else the view). It opens on what a click there would select. On a structure: Select, Hide, Show only this (selected with Ghosts set to hide; Back leaves it), the kind's tier-1 button ("Show related", "Show attachments"; disabled with the selection rules' reason), Turn off the <layer> layer, Show all hidden (N). On empty space: Show all hidden (N), Undo hide, Reset view. It uses `role="menu"` with arrows, Home/End, Enter, and Esc or Tab to close (focus goes back). It closes on a press elsewhere, the wheel or an orbit. Tests: `tests/structureMenu.test.ts`, `tests/e2e/structuremenu.spec.ts`.
- **Thin structures** (M22 EK, `SPEC-circulatory.md` §8; generic, for every curve-built structure: the arteries, veins and the organs' 39 curve-built ducts, oesophagus and jejunum included). Each layer's centreline samples (`centrelines-<layer>.json`, M21 DW) ship as their own lazy chunk (`virtual:skeleton-centrelines-<layer>`, `scripts/lib/centreline-plugin.ts`; packed by `src/scene/centrelineCodec.ts` at 0.1 mm, int8 steps, about 2.8 bytes a sample: arteries 41 kB, veins 28 kB, organs 6 kB gzipped), fetched once the layer's batch is built (`src/scene/centrelines.ts`). **Picking** (`nearestTube`, `preferTube` in `src/scene/pick.ts`): after a tiny structure's hit or proxy, the tube whose centreline passes nearest the pointer within 8 px (mouse) or 20 px (touch) wins if nothing solid is nearer in depth (no hit, its own surface, or the centreline in front of the surface hit); splines are culled by their bounding spheres, samples cut away by a section skipped. **Hover** also brightens a tube: its instance colour × 1.6 (`HOVER_GAIN`; the material carries the layer colour and the colours texture is float, so a dark red brightens too), restored on the next apply, no draw call (debug `data-hover-lift`). **Labels** anchor on the centreline (`labelAnchor`). **`{` / `}`** walk the branching tree (`treeWalk`): from the Tab cursor the cursor moves among the shown structures ("Up: External iliac artery, left. 12 of 300.", or "… isn't shown."); with no cursor the selection moves ("Down: Femoral artery, left. Selected."); "Nothing above it.", "No branches.", "<name> has no branching tree.". **Sections:** the tubes' end caps make cut faces cap; checked on the abdominal and thoracic aorta and both venae cavae. Debug hooks `__viewer.centreline(id)`, `labelAnchor(id)`. Tests: `tests/centrelineCodec.test.ts`, `tubePick.test.ts`, `centrelineLabels.test.ts`, `treeWalk.test.ts`, `tests/e2e/thin.spec.ts`.
- **The hidden list** (QH-3, `src/ui/HiddenList.tsx`, rows in `src/state/hiddenList.ts`): the "N hidden" chip opens a dialog with Show all, then the hidden structures newest first, grouped by layer (groups in the order of their newest row; a whole muscle or organ with every part hidden is one row). Each row's Show brings back that one structure (`showHiddenOne`: one `replace`, one undo step, "Shown again: Femur, left. 2 hidden.", the "Shown again: … · Undo" toast), and focus moves to the row that takes its place. The row under the pointer or keyboard focus draws the hover outline on its hidden structure (store `listHover`; the hull drawn from the batch's buffers though the instance is hidden, so it shows as a light silhouette where the structure is; a whole muscle's first part only). On phones the list sits in "More". Tests: `tests/hiddenList.test.ts`, `tests/e2e/hiddenlist.spec.ts`.
- **Keyboard:** M5's keys plus `R`/`E` (tiers), `X`/`Shift+X` (hide, show all), `Shift+F10`/Menu key (the structure menu), `Ctrl`/`Cmd+Z` and `Ctrl`/`Cmd+Shift+Z` or `Ctrl+Y` (undo and redo a hide action: Shift + click, `X`, Hide, Show all; 50 steps in the store, not the URL, with a 5 s "Hidden: … · Undo" toast; Quick hide QH-1, `src/state/hideUndo.ts`), `[`/`]` (jump layers), `{`/`}` (up and down a vessel's or duct's branching tree, M22 EK), `/` (search), and from the canvas `C` (cycle the section: Off → transverse → sagittal → coronal → Match view → Off), `Shift+C` (flip), `,`/`.` (move it 2 %; with Shift, `<`/`>`, 10 %). The Tab cursor walks layers in panel order (the focus layer first in a region), a muscle or an organ drawn as parts being one stop until it is selected. axe-core runs on every UI state, the organs' panels, tree, presets, the Inside view and the Section dialog included (`tests/e2e/a11y.spec.ts`); scripted keyboard-only sessions, the section and the organs included, run in `keyboard.spec.ts`.
- **Sections** (M18; `SPEC-organs.md` §8): the toolbar's Section dialog (in "More" on phones): modes as a radio group, a Position slider (`aria-valuetext`), Flip, Lock to the region (on by default with a region focused; `cutlock=0` unlocks). Picking, hover and the labels' anchor test only see the kept side (`clipRayToSection`); a click on a cap picks its structure; tiny-structure proxies and label anchors only on the kept side. The legend and the screenshot's key end with "Section: <mode>" in the cap colour. A preset's region, like a panel's region link, is framed at once by the region's own bounds, before its layers have loaded (M25 FC, `chooseRegion`). A preset may carry a region and a section ("Thorax in section"), applied with its modes as one action and pressed only while all of them hold.

---

## 10. Colour

Each cue has one job: **hue** says which layer (on a per-structure layer, which structure), a **pattern** says which relation role, **dimming** keeps the focus layer readable.

| Piece | Where |
| --- | --- |
| Colours: bone ivory, muscles `#b44d43`, tendon `#c18274` (`shades.tendon`), ligaments `#cccccc`, cartilage `#c5dfee`, organs `#bea5a5` (Uniform; Natural gives each its own, below; ducts the same: no shade passed without crowding the future colours, M17 CX), membranes `#8faae0` (the omenta yellow in Natural), lymph nodes `#afb4c8`, heart `#d2603c`, arteries `#b40404`, veins `#2a66fc` (these three the user's choices, with no dim; QUESTIONS 180, 183; a legend swatch under 3:1 gets a light ring, `src/ui/swatchRing.ts`); section caps the structure's colour × 0.4; focus accent `#a7caf2`, hover outline `#f1f3f4`; origin yellow, insertion blue, antagonist purple; 7 Okabe–Ito region colours (lightened 20 %; teeth stay ivory) | the descriptors' `colour`; `src/scene/tints.ts`, `regionColours.ts` |
| **Per-structure colours** (M20): a layer with `colour.mode: "per-structure"` draws each structure in its own colour from a table in its content half (`LayerContent.colours`): swatches with a reason each, assigned by ID, then partType, then parent, then kind; a no-mesh structure takes its first meshed part's. Resolved at build time (`resolveColours`), shipped in the layer's lazy content chunk (`colours`), drawn through the instance colours (ghosts too), so draw calls don't change; caps, dimming and patterns work from each structure's colour. Settings "<settingLabel>: Natural / Uniform" (localStorage `skeleton-viewer:uniform-colours`, not the URL); the legend reads "<layer>: natural colours" with a strip of up to four of its colours (`keyStrip`). The organs (32 swatches, `content/organs/colours.json`) and the membranes (the omenta fatty yellow `#e8cf8a`, the rest the layer blue, `content/membranes/colours.json`); the fixture's widgets prove it generic | `src/content/structureColours.ts`, `src/layers/LayerScenes.tsx` (`ownColour`), `src/ui/Settings.tsx`, `src/ui/Legend.tsx` |
| Touching structures on per-structure layers: every touching pair of one system (the adjacency file) at ΔE2000 ≥ 8 **and** ΔL* ≥ 6, unless they share a swatch (one tissue: the seam is the boundary) or the colour table allows the pair (`allowed`: ΔL* only); deuteranopia and protanopia reported, not failed; the closest pairs against other systems reported. Nudges (lightness first, then saturation; one hue step, the kidney) are recorded in each swatch's `atlas` and reason, and in `docs/PLAN-milestone-20.md` | `npm run colours:report` → `assets/build/REPORT-colours.md` (`-- --check` in `npm run check`), `scripts/lib/colour-pairs.ts`, the touching test in `tests/colourVision.test.ts` |
| Colour-vision test: every pair that can meet, built from the registry; ΔE2000 ≥ 8 (normal, deuteranopia, protanopia), ≥ 20 for the tints against each other and the accent. A per-structure layer's swatches are exempt from "hue identifies the layer" but held to the accent, the hover outline, the tints and patterns, and their ghost and dimmed forms; every swatch's cap (× 0.4) is ≥ 8 from its own surface and from the background (`tests/sectionClip.test.ts`) | `tests/lib/colourTable.ts`, `tests/colourVision.test.ts` |
| Role patterns: origin stripes, insertion dots, antagonist cross-hatch, marks 25 % darker; surface-locked (triplanar, 22 mm period, coarsened below 14 CSS px); the pattern index rides in the colour texture's alpha | `src/scene/patterns.ts` (the GLSL and its JS twin), `paint` in `src/scene/isolation.ts` |
| The legend and the screenshot share one key (`keyItems`), with pattern swatches rasterised from the shader's rule | `src/ui/Legend.tsx`, `src/scene/screenshot.ts` |
| Context dimming: at tier 1 or 2, solid related structures on another layer with `colour.dim` are desaturated at the same brightness (the muscles 35 %, the organs 40 %) | `src/scene/dimming.ts` |
| Colour-by-region **pauses** while any tint or patch is drawn, and while a layer of another system than the bones' is drawn (M16 CQ: the rule the future colours needed) | `drawnColourMode`, `pausesRegionColours` |
| Proposed colours for future systems: none left. The nerves are `#e8d27a`, the user's choice (M24 EU, D1), with their ghosts held to 25 % (`colour.ghostMax`), above which a fading yellow looks like solid muscle to a colour-blind eye. They differ from the arteries, veins and muscles by ΔL* ≥ 12 (`colour.lightness`), and the test sweeps the Ghost opacity slider at every 1 % (QUESTIONS 206, 207). The proposals only met the pair rule: the lymph nodes' passed the rest, the arteries' and veins' failed the legend and cap rules and were replaced | `tests/fixtures/future-colours.json`, `tests/futureColours.test.ts` |

---

## 11. Body regions

"Region" already meant the bones' tier 2 (`content/regions.json`, "Expand region") and colour-by-region; neither changed. The **body regions** (M13, extended in M16, M20 and M21) live in `content/regions/`, `src/regions/` and `scripts/regions/`; the UI always says "body region".

| Piece | Where |
| --- | --- |
| The list: 10 coarse regions (8 authored, the limbs per side) and 44 fine ones, among them 9 **cavities** (M16 CP: the mediastinum, both pleural cavities, the upper and lower abdominal cavity, the retroperitoneum, the pelvic cavity; M24 ES: the cranial cavity and the vertebral canal) | `content/regions/regions.json` (approved by the user) |
| `admits` (M16 CP; M20 DR; M24 ES): the systems a fine region takes. The trunk's cavities and the cranial cavity admit the organs; the thoracic, abdominal and posterior abdominal walls, the back and every limb region the musculoskeletal system; all of them also the cardiovascular and nervous systems, and the lymphatic system except in the perineum, the cranial cavity and the vertebral canal; the organs stay out of the perineum (the user's choice, M16 CS); the head, neck and pelvis everything | `regions.json`, read by `src/regions/membership.ts` |
| `cavity`, `yieldsToCavity` (M20 DR): cavity precedence; the nine cavities win over the cranium, walls, back and limbs (not the perineum, since M24 ES) for a structure over the threshold in both whose system both admit | `regions.json`, read by `src/regions/membership.ts` |
| Volumes: oriented boxes fitted round named anchor structures of any layer (`fit` with spans, axes, pads; since M16 the cavities are fitted round organs), never typed coordinates | `npm run regions:volumes` → `assets/build/region-volumes.json` (checked in `npm run check`) |
| Membership: among the fine regions that admit the structure's system, every one holding ≥ 15 % of its vertices (a curve-built structure's centreline samples instead, M21 EB: 642 tubes, 23,864 samples), else its best one; a structure only in regions that don't admit it gets none and is reported ("Not admitted"); no-mesh structures inherit (parts: their parent's union; others: the regions most tier-1 neighbours share, repeated until stable, `inheritAll`); 502 overrides, each with a reason (bones; lymph structures, QUESTIONS 161; nerves and vessels, 214; the neuraxis, 227) | `npm run regions` → `assets/build/located-in.json` (5,252 edges), `REPORT-regions.md`; `content/regions/overrides.json` |
| Focus: `reg=`; everything outside is hidden on every layer; isolations are cut to the region; a section locked to it cuts across the region's box | `src/state/isolation.ts`, `memberSet` in `src/scene/isolation.ts`, `regionBounds` |
| The picker: toolbar "Body region" → a modal with "Whole body", an ARIA tree with counts, front and back maps; with a region the eager system isn't admitted to, a Surface / Inside switch: the cavities on their own front and back views over a dashed outline of their walls (M16 CR) | `src/ui/RegionPicker.tsx` (lazy; imports only React and its map data), `RegionPickerHost.tsx`, `src/regions/bodyMap.ts` (`notAdmitting`) |
| Chunking: a layer may ship one file per coarse region per LOD, merged at run time into the layer's one batch (picking, outlines, sections and the governor work across chunks, M21 DZ); the scripts read it as the union of its chunks (`scripts/lib/layer-models.ts`); the arteries and veins since M21 EA, the nerves and the neuraxis since M24 and M26 (and the fixture's widgets): the left upper limb with both layers fetches only its own chunks | `scripts/models/split-regions.ts`, `scripts/models/chunk-homes.ts` (a new layer's first build), `src/regions/chunks.ts`, `tests/e2e/vessels.spec.ts` |
| Budget governor: drawn triangles (the index's totals for the view) against 3.5 M desktop (1.5 M until M19 DJ, 2.0 M until M21 EC, 3.0 M until M26 FJ) / 450 k phone; caps the heaviest layers to low on Auto, then offers the picker; a phone opening over budget holds layers until the picker closes. **With every layer On it triggers on a phone only** (every layer at high, 3.32 M since M26, fits the desktop budget); the Thorax with every layer at low is 172,167 (M19 DI), the left upper limb 72,047 and the Thorax with the heart and great vessels 91,580 (M21 EC). `?debug&budget=<n>` and `?bench&budget=<n>` override the budget. The desktop budget rose to 2.0 M in M19 DJ, 3.0 M in M21 EC and 3.5 M in M26 FJ, each from the device bench (§12) | `src/scene/budget.ts`, `src/state/budget.ts`, `src/ui/BudgetPrompt.tsx` |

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
| M19, every layer solid, high, uncapped | PC | 75.2 | 74.6 | 6 | 1,809,608 triangles; frame time median 13.3 ms, p95 13.4 (`docs/PLAN-milestone-19.md`, DJ notes) |
| M19, the same with a section | PC | 75.2 | 74.1 | 6 | |
| M19, `flexor_carpi_radialis_left` at tier 2, antagonists, a section | PC | 75.2 | 74.6 | 11 | 1,713,714 triangles |
| M19, every layer in the Thorax, low (with and without a section) | iPhone | 58.8 | 58.8 | 6 | 172,167 triangles; the display's 60 Hz |
| M19, "Thorax in section" | iPhone | 58.8 | 58.8 | 3 | 132,239 triangles |
| M21, every layer solid, high, uncapped (with and without a section) | PC | 75.2 | 74.1 | 10 | 2,719,542 triangles (2,719,586 since M23 EO closed four vessels' ends); frame time median 13.3 ms, p95 13.5 (`docs/PLAN-milestone-21.md`, EC notes); the desktop budget rose to 3.0 M |
| M21, the left upper limb with every layer, low | iPhone | 58.8 | 58.8 | 7 | 72,047 triangles |
| M21, the Thorax with the heart and great vessels, low | iPhone | 58.8 | 58.8 | 4 | 91,580 triangles |
| M26, every layer solid, high, uncapped | PC | 75.2 | 74.1 | 12 | 3,323,380 triangles; p95 13.5 ms; the desktop budget rose to 3.5 M |
| M26, the same with a transverse section | PC | 75.2 | 73.5 | 12 | 3,323,380 triangles; p95 13.6 ms |
| M26, the brain in section in the head, bones ghosted, low | iPhone | 58.8 | 58.8 | 2 | 191,822 triangles |
| M26, the head with every layer, low | iPhone | 58.8 | 58.8 | 10 | 421,717 triangles |
| M26, vessels and nerves in the left upper limb, low | iPhone | 58.8 | 58.8 | 4 | 62,163 triangles |

**Lazy layer load** (`?debug`, the user's devices, M21 EC): the arteries and veins in the left upper limb (their limb chunks), low shown 0.41 s and high 0.56 s after the page opens on the PC, low 1.31 s on the iPhone; every layer on the whole body, low 0.44 s and high 0.54 s on the PC, low 1.28 s on the iPhone (budgets 3 s and 5 s). M26 FJ: the brain layer in the head, low 0.40 s and high 0.53 s on the PC, 0.72 s on the iPhone; every layer, low 0.34 s and high 0.48 s on the PC, 0.69 s on the iPhone.

**Click → highlight** (bones, M3): PC 10 ms, iPhone 55 ms (budgets 50 / 100 ms). Soft structures: *unmeasured*.

**Load time** (container only, `npm run perf-load`: Fast 4G, 4× CPU, cold cache, gzip as on Pages, medians of 3). M5: first skeleton 1.90 s and full detail 5.96 s on desktop (budgets 3 / 8 s), 1.91 / 6.08 s on the phone profile (5 / 12 s). Later containers are slower, so figures are compared only within one session: M10 against M9 gave desktop 4.47 / 7.80 s, muscles on 9.01 s. M15 against M14 (CK): desktop 2.05 / 6.34 s and muscles 9.34 s against 2.08 / 6.46 / 9.41 s, the same within spread. M16 against M15 (CT): desktop 2.21 / 5.49 / 3.75 s against 2.37 / 5.81 / 4.12 s, the same within spread. M19 against M18 (DM): desktop 2.22 / 5.23 / 3.61 s against 2.23 / 5.33 / 3.51 s, phone 2.00 / 5.05 / 4.20 s against 2.13 / 5.30 / 4.00 s, the same within spread. Single skeleton runs are bimodal (1.9 s or about 4.5 s), depending on SwiftShader's shader compilation. The muscles layer misses its 3 s budget **in the container** (7–12.6 s for a 1.6 MB file), because the software GPU blocks the main thread; the real-device figure is *unmeasured*. The user's `?debug` skeleton load on `/m7/`: 360 ms (low) and 483 ms (high) on the PC, 176 ms on the iPhone.

**Main chunk** (`gzip -9` CLI over `index` plus its modulepreloads; that is, every script `dist/index.html` names). **524.6 kB, under the ceiling of 533 kB** (`SPEC-nervous.md` D8, since M24 ET; 519.7 before M24). It was over from M22 to M23 EP; M23 EPA compacted the ID index's wire format (16.6 to 10.9 kB on its own) and added `npm run check-main-chunk` (in `npm run check`), which builds the app, measures it this way and fails over the ceiling. The figures noted in M22 EK to M23 EO (514.2 to 515.9 kB) were Vite's printed size of `index` alone and left out the `registry` chunk (14.7 kB); found and corrected in M23 EP by rebuilding M19, M21 and M22 and measuring them this way.

| Build | M5 | M6 | M9 | M10 | M13 | M14 | M15 | M16 | M17 | M18 | M19 | M20 | M21 | M22 | M23 EP | M23 EPA | M24 EV | M25 FC | M26 FK |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| kB | 451.0 | 458.4 | 468.1 | 470.1 | 490.9 | 494.6 | 494.5 | 497.0 | 499.4 | 504.7 | 504.7 | 508.5 | 515.1 | **522.0** | **523.2** | 517.8 | 520.2 | 521.3 | 524.6 |

The musculoskeletal programme added +19.1 kB over M5, against the spec's +150 kB; the platform phase about +24 kB more (registry, ID index, graph, regions); the organs phase +10.2 kB so far (M16 +2.5 and M17 +2.4: the organs' descriptors, tiers and the label anchor test; M18 +5.3: sections; M19 +0.0), and the lymphatic and cardiovascular phase +13.1 kB (+18.5 before the index was compacted: the ID index's 795 new structures and their regions, the descriptors, the thin-structure code and Quick hide). Lazy chunks (`gzip -9`, M23 EP): content bones 39.8 kB, muscles 115.2, ligaments 40.1, arteries 36.5, organs 21.1, veins 19.0, lymph nodes 16.2, cartilage 8.8, heart 4.8, membranes 2.5; search muscles 22.0, arteries 16.5, ligaments 12.5, bones 9.0, veins 8.8, lymph nodes 7.4, organs 5.2, cartilage 2.7, heart 1.3, membranes 0.5; trees musculoskeletal 12.1, cardiovascular 8.0, lymphatic 2.2, organs 1.6; centrelines arteries 40.9, veins 27.9, organs 6.2.

**Container bench** (`npm run bench-container`, SwiftShader; figures compare only within one session):
- M16 against M15 (CT): bones only 7.5 against 6.8 median FPS; the four musculoskeletal layers 2.5 against 2.4 (1.50 M triangles). Every layer on (`EVERY=1`): 2.9 FPS, 1.24 M triangles, because the governor caps layers to low, the first content that triggers it.
- M17 (DC): bones only 9.8, the four layers 3.1, every layer 3.8 FPS (6 draw calls).
- M18 against M17 (DH), section Off: bones only 7.3 / 7.3, the four layers 2.3 / 2.4, every layer 2.9 (6 draw calls). Section on (`SECTION=1`, `cut=t:0.5`): bones only 4.5, the four layers 1.1, every layer with a muscle at tier 2 1.3 (11 draw calls). Under SwiftShader a section roughly halves the frame rate (double-sided solids, the clip test on every fragment).
- M19 against M18 (DM), `EVERY=1 SECTION=1`: bones only 8.0 / 9.1 (a second pair, in reverse order: 8.3 / 8.6; single runs 7.6–9.2), the four layers 2.6 / 2.9, every layer 3.4 / 3.2 (6 draw calls); section on: bones 4.9 / 5.4, the four layers 1.2 / 1.3, every layer with a muscle at tier 2 1.4 / 1.5 (11 draw calls). The same within spread; M19 changes nothing drawn.
- M19 (DI, `DEVICE=m19`, the six device links): PC links, every layer solid at the 2.0 M candidate budget (uncapped, 1,809,608 triangles) 1.9 FPS, with a section 0.8, with a muscle at tier 2 and a section 0.9 (11 draw calls); iPhone links, every layer in the Thorax at low (172,167 triangles) 4.7, with a section 1.2, "Thorax in section" 2.2 (3 draw calls).

- M21 against M20 (EC): bones only 10.2 / 10.3, the four musculoskeletal layers 3.2 / 3.2 (1 and 4 draw calls): no regression with the new layers Off. `perf-load`: desktop skeleton 1.94 / 1.95 s, full detail 4.93 / 4.95 s, muscles on 3.32 / 3.43 s; phone 1.93 / 1.92, 4.92 / 4.93, 3.64 / 3.54 s (the same within spread).
- M21 (EC, `DEVICE=m21`, the gate's links): PC, every layer solid at high under the 3.0 M candidate budget (uncapped, 2,719,542 triangles) 2.1 FPS, with a section 1.0 (10 draw calls); phone, the left upper limb with every layer at low (72,047 triangles) 20.8, the Thorax with the heart and great vessels at low (91,580) 13.6. `?debug` load, unthrottled: the arteries and veins in the left upper limb show 1.8 s after the page opens; every layer on the whole body, each layer's low shown 2.0–2.6 s.

- M22 (EL, `tests/e2e/worstcase.spec.ts`): every layer On at low with `cut=t:0.5`: 10 draw calls; a muscle at tier 2 with antagonists 15; the thoracic aorta at tier 2 17; the heart selected 12 (27 before the multi-outline). M23 EP: 10, 15, 15 and 12. M24 EV, with the nerves On too: 11, 16, 16 and 13; a nerve selected 12.
- M25 (FC, the same test and view): every layer On 11 draw calls, a muscle at tier 2 with antagonists 16, the thoracic aorta at tier 2 16 to 18, the heart 13; the roots of the brachial plexus at tier 2 14, the sciatic nerve at tier 2 14 (12 selected alone), all the anterior roots of the spinal nerves at tier 2 (the widest territory) 16. The aorta's view is the nearest to the limit of 20.
- M26 (FG, the same test and view, the brain and cord On too): every layer On 12, a muscle at tier 2 with antagonists 17, the thoracic aorta at tier 2 17, the heart 14, the cord's dura selected 14, all the anterior roots at tier 2 17. FJ, with the brain ghosted: 12, a muscle at tier 2 with antagonists 17, the facial nerve at tier 2 17, the sciatic 15.
- M26 (FJ, `DEVICE=m26`, the gate's links, one run each): PC, every layer solid at high under the 3.5 M candidate budget (uncapped, 3,323,380 triangles) 1.4 FPS, with a section 0.6 (12 draw calls); phone at low, the brain in section in the head (191,822) 3.4, the head with every layer (421,717) 4.6, the vessels and nerves of the left upper limb (62,163) 11.5. The device figures are in the table above.
- M24 against M23 (EV, `perf-load`, same session, the nerves Off): desktop skeleton 2.19 / 2.22 s, full detail 5.68 / 5.39 s, muscles on 3.78 / 3.90 s; phone 2.13 / 2.15, 5.26 / 5.38, 3.95 / 4.34 s. Within run-to-run spread. The muscles' 3 s desktop budget is missed by both builds here, under the software renderer.
- M25 against M24 (FC, `perf-load`, the same session, the nerves Off): desktop skeleton 2.14 / 2.04 s, full detail 5.25 / 5.08 s, muscles on 3.87 / 3.83 s; phone 2.19 / 2.16, 5.63 / 5.24, 4.42 / 4.17 s; a second pair in reverse order: desktop 2.11 / 2.09, 5.18 / 5.20, 3.82 / 3.78 s; phone 2.17 / 2.17, 5.38 / 5.26, 4.05 / 4.09 s. Within run-to-run spread. The muscles' 3 s desktop budget is missed by both builds here, under the software renderer.
- M26 against M25 (FK, the same, the brain Off): the clean pair desktop skeleton 2.02 / 2.02 s, full detail 5.02 / 4.99 s, muscles on 3.52 / 3.51 s; phone 2.02 / 2.02, 5.01 / 5.04, 3.75 / 3.70 s. An earlier pair, with other commands running during M26's desktop runs, gave 2.36 / 1.98 s for the desktop skeleton and the same phone figures within spread.

**Label layout** (container): bones only, median 2.4 ms; every layer on, median 7.6 ms, max 27.8 ms.

**Not measured:** Firefox, Edge, Safari on the Mac and Chrome on Android (`docs/PLAN-milestone-5.md` step 12); soft click → highlight on a real device; the surface-locked pattern shader on devices (15–25 % slower in the container with no pattern drawn).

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
| A reviewer | All 2,045 files `reviewed: false`, with the draft badge | Still open |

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

### The organs spec (`SPEC-organs.md`)

| Spec says | What was built | Why |
| --- | --- | --- |
| The organs as the source has them | The liver drawn as its 8 segments (the whole liver excluded); the stomach and its mucosa both kept | Whole/part policies (QUESTIONS 141–153, user answers at M16 CN) |
| Every organ of the four systems | The ileum, caecum, rectum and anal canal have IDs and content but no mesh; the larynx is missing with no ID; the spleen and thymus are the lymphatic system's (M20 DS) | Not in the source (`organ-to-id.json` `missing`, `missingNoId`) |
| A neutral body | Male genital organs and the (male) urethra excluded | Spec §3, §12 |
| Ducts in a shade of the organ colour | Ducts drawn in the organ colour | No shade passed the colour-vision rule without crowding the future systems' colours (M17 CX) |
| Neighbours (`adjacent_to`) from geometry | 4 mm, 5 % of samples; the kidney ↔ quadratus lumborum pairs added by hand | QUESTIONS 154 (user: add, with a reason) |
| "Thorax in section": organs, bones and muscles Ghost, a coronal cut | Organs On (solid, so the cut shows caps), bones and muscles Ghost, membranes Off, the Thorax focused, coronal at 0.5, locked | A ghosted organ has no cap to show (M18 decision 11) |
| Caps on a cut | Back faces drawn flat and darker on the plane; no stencil | Not built in M19 DJ: QUESTIONS 158 is unanswered (default (a)), though the device bench showed room |
| The perineum | Admits the musculoskeletal, cardiovascular and nervous systems (M24 ES), not the organs; the anal canal sits in the pelvis | The user's choice (M16 CS); QUESTIONS 157 |

### The lymphatic and cardiovascular spec (`SPEC-circulatory.md`)

| Spec says | What was built | Why |
| --- | --- | --- |
| M20 is the lymphatic system | M20 opened with natural colours for the organs and membranes, then the lymphatic system | The user's request (`docs/PLAN-milestone-20.md`) |
| About 100 node groups, 55 files to write | 158 lymph node IDs | What the source holds |
| 10 valve leaflets in the source, 599 curves kept by rule B | 9 leaflets; 603 curves | The spec's counts don't reproduce; rule B is read as whole words (QUESTIONS 174, 175) |
| `major.json` marks vessels naming an organ, and more | 132 by the rules at mapping; 173 with `major.json`'s additions and both sides | QUESTIONS 179 |
| Supply seeds from `scripts/vessels/seed-links.ts` | `src/systems/cardiovascular/mapping/seed-links.ts` (`npm run vessel-seeds`) | Everything system-specific lives in the system's folder |
| Low curve LOD at 6 sides / 20° | 6 sides / 30° | Low ≤ 40 % of high (35 % and 33 %, M21 EA) |
| Centreline samples in the layer's manifest | In a file beside it (`centrelines-<layer>.json`), named by the manifest | They would bloat the manifests (M21 DW) |
| Refit `shoulder_{side}` only if needed | Not refitted | No lung or heart vessel is in a shoulder region (cavity precedence, M21 EB); a test holds it |
| (Silent on the mediastinum's volume) | Refitted with a box inside the heart's surface and a capsule round each great vessel | It didn't reach the front of the chest, so the superior vena cava fell in the thoracic wall (QUESTIONS 181, 185, the user's choice) |
| Arteries `#734164`, veins `#1450af`, a dark red heart | Arteries `#b40404`, veins `#2a66fc`, heart `#d2603c`, none with a dim | The proposals failed the legend and cap rules; the user chose (QUESTIONS 180, 183) |
| Open heart shells accepted; every tube's end capped | The heart's shells stay open; the pulmonary trunk, basilar plexus and cavernous sinuses, open meshes in the source, are closed with flat ends | The user's answers (QUESTIONS 182, 196) |
| Edge labels "gives off" and "receives" for branches and tributaries | "has branch", "has tributary" | The organs' ducts already use the spec's labels, and labels must not collide (§7.1) |
| `heart_part` siblings "in the same valve or chamber group" | A leaflet with its valve's; a papillary muscle with its atrioventricular valve; a chamber with the chambers | The spec's words read literally (QUESTIONS 186) |
| "Blood supply" and "Venous drainage" on organ, muscle and bone panels | Those layers' kinds and the ligaments | The user added the cruciate ligaments (QUESTIONS 195) |

### The nervous spec (`SPEC-nervous.md`)

| Spec says | What was built | Why |
| --- | --- | --- |
| The missing nerves are text entries with no model (D3) | 21 of them, on each side, are drawn by this project and say so in their panel; 14 IDs stay without a model | The user's decision (QUESTIONS 204) |
| Curves at 8 sides / 10° and 6 / 20° | 8 / 18° and 6 / 45° | The desktop budget with the drawn nerves in, and low ≤ 40 % of high (M24 ET) |
| Ghosted nerves keep the standard opacity (D1) | Never above 25 % | Above it a fading yellow looks like solid muscle to a colour-blind eye, and no yellow avoids it (QUESTIONS 206, the user's choice) |
| The cranial cavity admits the nervous and cardiovascular systems | And the organs | The pituitary and pineal glands sit there (QUESTIONS 205) |
| The depth stops hide the meninges, then the cortex and shells, then the white matter (§7.1) | The midbrain, pons and medulla go with the white matter; the cord's surface mesh at stop 2, its tracts at stop 3 | The spec named no stop for them, so the nuclei inside would never have shown (QUESTIONS 231) |
| "Parts inherit unless listed" (§7.1) | Every buried part is listed | A nucleus is a part of the pons, which stop 3 hides |
| Ventricles, lens, vitreous body and cornea translucent (§9) | Pale and opaque | A layer's solids are drawn opaque (QUESTIONS 232) |
| Neighbours within 4 mm over 5 %, with a stricter share if any passes 20 (§7.3) | Within 1 mm over 10 %; also against the eye muscles | The cord is about 10 mm wide, so at 4 mm everything in it is near everything else (M26 FI) |
| Everything in the source kept | The left zonular fibres and the right retina are the other side's mirror image | One is broken in the source, the other too large (QUESTIONS 220, 229; the user's decisions) |
| The waiting `emerges_from` links are validated in M27 (§11) | In M26 FI | `validate-content` fails as soon as the waiting ID exists |

---

## 14. Known bugs and loose ends

**Content**
- Nothing is reviewed: all text was drafted from standard references (Gray's, TA Latin) and not checked line by line.
- `content/QUESTIONS.md` has 235 entries; the next is 236. Number 140 (the volumes take in 22 thoracic vessels) is settled by cavity precedence and centreline membership. Open defaults the user may revisit: 156 (two left basal bronchi), 157 (the anal canal's region), 158 (holes seen in a cut), 159 (a preset that changes nothing says nothing), 186 (a heart part's group), 187 and 189 (textbook neighbours the measurement doesn't find), 191 (the heart parts' Latin), 192–194 (the vessel writers' choices), 223 (no-mesh IDs for what the brain lacks), 224–228 (its repairs and regions), 233–235 (its neighbours).
- A lymphoid organ's panel doesn't list the vessels that supply or drain it (QUESTIONS 195); its tier 2 shows them. The written links reach the spleen and the thymus; none reaches the tonsils or a single lobe of the thymus.
- 185 patches disagree with the content and are never drawn; 1,373 attachments are tinted whole; the 846 synergist/antagonist overlaps are unreviewed. 12 source patches exist on one side only.
- No landmark positions, TA2 IDs or articulation `surfaces`.

**Geometry**
- Everything at high is 177 k triangles under the 3.5 M desktop budget (M26 FJ): a larger layer needs a new device bench.
- The 21 drawn nerves' courses are approximate and unreviewed (QUESTIONS 204).
- The brain layer lacks what the source lacks (QUESTIONS 223): the insula's gyri, the front of the cingulate gyrus, the substantia nigra, the subthalamic nucleus, two of the three cerebellar peduncles a side, the pia and arachnoid, and most of the cranial dura.
- **A section through the brain or eye shows patches** where two surfaces nearly coincide, because a cut face is drawn at the depth of the surface behind it (QUESTIONS 225, 230). Drawing caps at the plane's depth smeared them (M26 FE).
- 7 bone objects are still non-manifold; the palmar aponeurosis is an open sheet, and 132 structures in all have some non-manifold edges (`assets/build/REPORT-sections.md`). No visible artefacts without a section; **with one**, the 85 with open edges can show what lies beyond through a hole in the cap (QUESTIONS 158): 8 bones, 1 cartilage, 4 ligaments, 24 muscles, 8 organs (among them the stomach and its mucosa, the trachea and the duodenum), 5 heart parts (the four chambers are open shells, QUESTIONS 182) and 35 structures of the neuraxis (nine with real openings, the rest seams: single edges or slivers of no area; `docs/batches/FE/report.md`). The arteries, veins, nerves, lymph nodes and membranes have none.
- The liver's segments show thin seams along their boundaries (QUESTIONS 153: kept); the stomach has a see-through window in its anterior wall, as in the source (QUESTIONS 152: kept).
- Per-structure AO leaves the mandible's alveoli and the molars' pulp chambers dark (`AO_FLOOR` softens it).
- The Cycles AO bake isn't bit-reproducible on three nodes, and the cleanup log's hole lists aren't ordered (M15 CC and CE; not gated).

**Behaviour**
- "Show attached muscles" before the muscles' content loads says "loading" and isn't re-announced when the counts arrive.
- Joint and row highlights write the live region directly, so a pointer resting on a panel row can replace the last message.
- The Tab cursor outlines only a muscle's first part, as hover does, and so does a hidden-list row.
- `hid=` still keeps only the first 100 hidden IDs (Quick hide's optional compact `hz=` was skipped in QH-3: ranks in the ID index aren't stable, since a new system or a renamed structure shifts them, so an old `hz=` link would silently hide the wrong structures; a stable encoding would need a frozen rank table in the main chunk, well over the 1 kB the spec allows).
- `R` and `E` don't work while focus is in the panel (its buttons do the same); the section keys (`C`, `,`, `.`) act only with the canvas focused.
- A preset without a group pressed after one with a group and the same modes ("Organs" after "Respiratory") changes nothing and says nothing (QUESTIONS 159).

**Build and tooling**
- The main chunk has 8.4 kB left under its ceiling (§12), which has to last through M27. What is left to pack: the region membership and triangle totals (4.9 kB), the bones' edges with their own ID table (about 3.4 kB), the joint nodes (2.5 kB) and `content/ids.json` (2.4 kB, shipped as it is).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh keeping each geometry's vertices together (three 0.187): check it when three is upgraded.
- Vite warns about chunks over 500 kB raw; "configLoader: native" warnings; the `THREE.Clock` deprecation; `KHR_parallel_shader_compile` unsupported (SwiftShader).
- `?lod=high` skips the preloaded low file (a browser warning); `?debug` reads pixels ("GPU stall due to ReadPixels").
- `scripts/bench-container.ts` joins its directory argument onto the working directory, so an absolute path fails ("index.html is missing"); to bench another build, run it from inside that build's folder (M15 CK).

**Testing gaps**
- Playwright isn't in CI; Firefox, Edge and WebKit aren't automated; the per-browser bench table is empty.
- No screen-reader pass (the announcements are tested as text, M10 and M19 DK). The hand checks from M3–M4 (orbit feel, the handover from two fingers to one, the sheet on devices, Explode on a phone) were never formally closed.
- Tests that load the muscles need generous timeouts in the container; kill stale `vite preview` servers before Playwright.

**Accepted shortcuts**
- **Peel to see** (M26 FH): a buried structure's panel names what it lies in and sets the depth stop that uncovers it (`LayerContent.peel`, `src/content/peel.ts`; measured by `npm run neuraxis-peel`). A layer with `siblings: "ghost"` ghosts a selected part's siblings; elsewhere they stay solid.
- Ghosts can't be picked; depth peel, Hide and regions hide rather than ghost.
- Explode moves bones only, along box centres.
- Search covers names, Latin, common names, synonyms and FDI numbers, not the summaries; bone words also match muscles ("femur" finds the femoris muscles).
- The site deploys only from `main` through `.github/workflows/deploy.yml`; a second Pages workflow would overwrite it. `deploy/pages.json` freezes `m1`–`m25`, with `"current": 26`.

---

## 15. Folder layout (tracked files, two levels)

```
/
├─ SPEC (2).md, SPEC-musculoskeletal.md, SPEC-platform.md, SPEC-organs.md, SPEC-circulatory.md, SPEC-nervous.md   the six specs (the later wins); SPEC-quick-hide.md
├─ STATUS.md, STATUS-M10.md     this file; the frozen starting point of the platform phase
├─ CLAUDE.md, README.md         session notes and key files; milestone links
├─ index.html, package.json, tsconfig.json, vite.config.ts, playwright.config.ts
├─ .claude/                     agents (content-writer, two retired ones), settings.json (SessionStart hook)
├─ .github/workflows/deploy.yml npm run check, build-pages.sh, GitHub Pages
├─ assets/
│  ├─ audit/                    source audits and reports (bones, soft tissue, body systems, curve spike, organs, lymph, vessels, heart, nerves and brain)
│  ├─ build/                    manifests, build reports, region volumes and membership, adjacency, centrelines, vessel and nerve link seeds, the neuraxis nesting and peel, sections, colour, search and patch reports
│  └─ mapping/                  source-, soft-, organ-, lymph-, vessel-, nerve- and neuraxis-to-id.json, vessel- and nerve-parents.json
├─ content/                     bones/ (238), muscles/ (537), ligaments/ (302), cartilage/ (61), organs/ (107 and the
│                               adjacency overrides), membranes/ (5), lymph/ (164), heart/ (21), arteries/ (395), veins/ (215), vessels/, nerves/ (311), neuraxis/ (tables only until M27), regions/,
│                               the ID tables and relationship JSON (§8), QUESTIONS.md
├─ deploy/pages.json            frozen milestone commits
├─ docs/                        PLAN-milestone-1…26.md, ADDING-A-SYSTEM.md, WORKFLOW_NEW.md, HANDOFF.md, BACKLOG.md, batches/, screenshots/
├─ public/                      models/ (82 .glb, 64 of them region chunks), ATTRIBUTION.md, fallback.png
├─ scripts/
│  ├─ blender/                  audit_source.py, audit_soft_tissue.py, build_layer.py, pipeline_lib.py, repair_lib.py, rebuild_curves.py
│  ├─ models/                   build-plan.ts, parity.ts, split-regions.ts, chunk-homes.ts
│  ├─ content/                  mirror, hierarchy, attachment migration and checks, patch check
│  ├─ regions/                  volumes.ts, membership.ts
│  ├─ adjacency/, sections/     compute.ts (neighbours from geometry); report.ts (the hole report)
│  ├─ colours/                  report.ts (touching structures), shots.ts
│  ├─ docs/                     tables.ts (this file's generated table)
│  ├─ curve-spike/              shots.ts, page.tsx, views.ts
│  ├─ lib/                      Vite plugins, content files, model checks, build config and plan, parity, doc tables
│  └─ build-models.sh, compress-models.sh, check-models.ts, validate-content.ts, perf-load.ts,
│     bench-container.ts, golden.ts, build-pages.sh, setup-blender.sh, …
├─ src/
│  ├─ systems/                  the registry: types, registered.ts, registry.ts, registry.content.ts, buildSchema.ts,
│  │                            regions.ts, musculoskeletal/, organs/, lymphatic/, cardiovascular/, nervous/ (system, edges, layers, mapping scripts)
│  ├─ graph/                    edge compiler, runtime graph, tier engine, shipping codec
│  ├─ panel/, tree/             the panel model; the tree builders
│  ├─ regions/                  volumes, membership, chunks, body map, codec
│  ├─ content/                  ID index, compilers, search, groups, names, announcements, loaders
│  ├─ scene/, layers/           viewer, batches, isolation view, tints, patterns, labels, budget, section clipping; lazy layer scenes
│  ├─ camera/, state/           camera rig and maths; store, URL, reducer, selection, section
│  └─ ui/                       panels, sidebar, toolbar, legend, pickers, announcer
└─ tests/                       96 Vitest files, 38 Playwright specs (two projects), goldens, fixtures/systems/
```

Not tracked: `.cache/` (the Blender venv, the pinned source, rebuilds, the curve spike's files), `dist/`, `dist-fixture/`.
