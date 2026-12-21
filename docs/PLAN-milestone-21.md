# Milestone 21 Plan: Cardiovascular geometry (SPEC-circulatory M21)

Source of truth: `SPEC-circulatory.md` (M20–M23), §11 M21, with §3, §4.2–4.5, §5.2–5.3, §10 and §12. The groundwork measurements are `docs/HANDOVER-M19.md` §6 ("HANDOVER §6"). The steps follow `docs/ADDING-A-SYSTEM.md`; note every gap it has (M23 fixes the doc).

`SPEC-circulatory.md` wins over the earlier specs where they conflict. `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **169**.

Subagents: none planned. The mapping is done by a script with judgement tables in the main session (about 650 curves, decided by rules, not per-item prose). Content is M22's.

## Goal

The cardiovascular system's geometry, built and placed, with no content yet:

- **Mapping (§4.2–4.3):**
  - `src/systems/cardiovascular/mapping/generate_vessel_ids.py` → `content/vessel-ids.json`, `assets/mapping/vessel-to-id.json`, with `map`, `missing`, `excluded` and `policies`;
  - vessels are classed by the spike's name rules, sided three ways, selected by rule B, and cleaned up through the defect table (each entry with a QUESTIONS number);
  - `content/vessels/keep.json` (empty by default), `content/vessels/major.json`, `assets/mapping/vessel-parents.json`;
  - the heart's 17 meshes become one no-mesh `heart` with its parts, plus no-mesh IDs for the 3 missing parts.
- **Heart report-back (§4.3), a gate:** screenshots (front, left, a coronal section, the leaflets by valve), the open-edge loops per chamber, the missing parts. **The user decides** whether the open shells stay as they are (default) or whether non-orifice gaps are capped.
- **Generic pipeline pieces, each tested before use:**
  - curve settings per LOD (`curves.high` / `curves.low`); the old single block stays valid and the organs' models don't change (parity);
  - centreline samples (every 5 mm, plus the ends) written for every curve-built structure;
  - region chunking for real layers: one batch per layer with the chunks merged into it; picking, outlines, sections and the governor work across chunks.
- **Builds:** the heart (high 60k, low 20k; the leaflets protected), the arteries and veins (8 sides / 10° high, 6 / 20° low to start; low ≤ about 40 % of high), both vessel layers region-chunked.
- **Centreline membership (§5.2, generic):** curve-built structures are placed by their centreline samples. That includes the organs' 39 ducts: every change is listed for the user's approval (a golden change). The shoulder is refitted only if §5.3's re-measure calls for it.
- **The bench gate (§10), with the user:** four bench links. The PC's result decides the desktop budget (3.0M or stay at 2.0M).

**Nothing else changes:**
- existing goldens stay identical, apart from the approved duct memberships;
- no regression with the new layers Off;
- the main chunk stays ≤ 519.7 kB (§2.4, the M20 ceiling). It is 508.5 kB at M20; the new IDs grow the index, so measure it after the mapping is registered.

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m20` at the #44 merge (`2b98cd5`), `current` 21, this plan | none | the user (`/m20/` live) | `m20` frozen, plan written | **Done** (2026-12-10) |
| DW | design | Generic curve settings per LOD and centreline samples in the curve stage (schema, `pipeline_lib.py`, manifests, parity tool), proven on the organs and the synthetic curve tests | none | §4.4, §5.2 | organs' models identical (`models:parity`); `npm run test:blender` passes; samples written | **Done** (2026-12-10). See DW notes |
| DX | design | Vessel mapping script: classes, sides, rule B, defect table, keep-list, `major.json`, `vessel-parents.json` (QUESTIONS from 169) | none | §3, §4.2, §6.2, HANDOVER §6 | every curve mapped or excluded with a reason; tests like `tests/lymph-ids.test.ts` | **Done** (2026-12-10). See DX notes |
| DY | design | (Heart mapping done in DX.) Register the cardiovascular system minimally (three layers, placeholder kinds), build the heart, the report-back screenshots and loop table | none | §3, §4.3 | report written; **gate: the user's decision on the open shells** | **Done** (2026-12-11); the user approved the goldens and chose to leave the shells open. See DY notes |
| DZ | design | Region chunking for real layers (one batch per layer, chunks merged; picking, outlines, sections, governor), tested on the fixture | none | §4.5, STATUS §11 | fixture tests and new unit tests pass; draw calls unchanged | **Done** (2026-12-12). See DZ notes |
| EA | routine | Build the arteries and veins (per-LOD curves, region-chunked), tune `maxAngle`, the measured totals in the report, the arteries e2e (region view bytes, then whole body) | none | DW, DX, DZ | `check-models` passes; budgets recorded; e2e passes | **Done** (2026-12-12); the user approved the goldens and chose red arteries and blue veins (QUESTIONS 183). See EA notes |
| EB | design | Centreline membership (generic), the organs' duct changes listed, §5.3 shoulder re-measure (refit only if needed) | none | DW, EA, §5 | changes listed; **gate: the user approves the duct goldens** | **Done** (2026-12-13): 70 changes listed (3 organs, 38 arteries, 29 veins); the user chose the mediastinum refit (QUESTIONS 185 (a)), 29 more; 100 against the regions before EB, approved by the user and the regions golden written. See EB notes |
| EC | routine | The four bench links and `?debug` load timings, the user bench gate and the budget decision, then the wrap-up (fresh-clone check, Playwright, main chunk, STATUS notes, `/m21/`) | none | everything above | **gate: the user's bench figures**; exit criteria ticked | **Done** (2026-12-15): the user's figures, every link at the display's rate; the desktop budget is 3.0 M; wrap-up checks pass, `/m21/` live. See EC notes |

The order follows the dependencies: the pipeline first (DW), so the vessel build (EA) uses it; the heart report-back (DY) early, since it waits on the user; chunking (DZ) before the vessel build.

## Exit criteria (spec §11 M21)

- [x] The M20 freeze and handover (`m20` at `2b98cd5`).
- [x] The vessel and heart mapping, with the defect table and QUESTIONS entries; `vessel-parents.json`; `keep.json`; `major.json`.
- [x] **Heart report-back** (§4.3), with the user's decision on the open shells (left open, QUESTIONS 182).
- [x] Curve LODs per LOD (generic); centreline samples in the manifests; organs' parity (DW; EA's sampler fix changes only the organs' samples, not their models).
- [x] Arteries and veins built and region-chunked; heart built (DY, EA).
- [x] Centreline membership (generic); the organs' duct changes approved; the shoulder re-measured and refitted only if needed (§5.3) (EB; the mediastinum refitted too, QUESTIONS 185).
- [x] **User bench gate** (§10) and the budget decision (EC: every link at the display's rate; the desktop budget rises to 3.0 M).
- [x] Main chunk ≤ 519.7 kB; no regression with the new layers Off; registry isolation allowlist empty (EC: 515.1 kB; bench and `perf-load` match M20; `files` is empty).
- [x] **Hosted copy is live and linked below**: `/m21/`: https://ajmarr04-ux.github.io/SkeletonViewer/m21/ (frozen at `a06759f`, the #46 merge, M21's last; the Deploy runs for #45 and #46 succeeded on 2026-12-15).

## Decisions made in this plan (say if any should change)

1. **Three layers in one system, registered in DY with placeholder kinds,** as M16 CQ and M20 DS did. `build-models`, `check-models`, `regions` and `adjacency` all enumerate the registry, so the layers must exist before they are built. The real kinds, tiers and panels are M22's (`contentPending: "M22"`).
2. **Layer codes:** new letters, chosen in DY so they don't clash with the codes in use: `b c l m o p y` and the fixture's `w`. The spec leaves the letters open.
3. **Centreline samples go into the layer's manifest, as the spec says,** as a new optional field per structure. The parity tool (`scripts/lib/parity.ts`) compares names, order, triangles and bounds, so a new field doesn't break the organs' parity. If the samples would bloat a committed manifest (the organs' 39 ducts are small; the vessels' 600 are not), DW measures the size and may move them to a sibling file (`centrelines-<layer>.json`). That is a recorded decision, not a silent change.
4. **The heart stays a single file** (`chunking: "single"`, spec §3). Only the arteries and veins are region-chunked.
5. **No content in M21.** The vessels, the heart and its parts get placeholder panels (Summary, name search) until M22, as the lymph nodes did in DS.
6. **The bench links come from the registry,** not from hand-typed layer lists: `bench-container`'s `EVERY=1` already builds the every-layer link generically (M16 CT). The user's device links are written into this plan in EC.

## Session notes

(Each session adds its notes here, newest first.)
### EC notes

- **The bench links** (`DEVICE=m21 npm run bench-container`; `DEVICE=m21 DEVICE_BASE=<url> npx tsx scripts/bench-container.ts` prints them and runs nothing). Every `layers=` is written from the registry: "every layer" is `LAYER_IDS`; the heart-and-great-vessels link turns On every layer of the system that holds the superior vena cava and ghosts the eager layer (no layer or system named). The PC links pass `budget=3000000`, the candidate, so the governor caps nothing (`?bench&budget=` since M19 DI).
- **Container figures** (SwiftShader; compare only within a session): PC 1 every layer solid at high, uncapped, 2,719,542 triangles: 2.1 / 1.5 fps (median / 5th pct), 10 draw calls; PC 2 with a section 1.0 / 0.8; phone 3, the left upper limb with every layer at low: 72,047 triangles, 20.8 / 15.1, 7 draw calls; phone 4, the Thorax with the heart and great vessels at low: 91,580, 13.6 / 10.6, 4 draw calls. **Links 3 and 4 fit the 450k phone budget** at low (16 % and 20 % of it), so the curve LOD isn't reduced (§10).
- **Load (`?debug`, unthrottled, the container):** the arteries and veins in the left upper limb on screen 1.8 s after the page opens (their limb chunks only); every layer on the whole body, each layer's low LOD shown 2.0–2.6 s after it was turned on. The real-device figures come from the load links below.
- **No regression with the new layers Off** (against the frozen `m20` build, same session): `bench-container` bones only 10.2 / 10.3 fps, the four musculoskeletal layers 3.2 / 3.2; `perf-load` desktop 1.94 / 1.95 s to the skeleton, 4.93 / 4.95 s full detail, muscles on 3.32 / 3.43 s (the container's muscles figure misses 3 s for both, as since M10: software GPU); phone 1.93 / 1.92, 4.92 / 4.93, 3.64 / 3.54 s.
- **Checks:** `npm run check` in a fresh clone (`node_modules` symlinked): passes, 1,172 tests. Playwright, both projects: 235 passed (16 min).
- **Main chunk:** 515.1 kB (`gzip -9` over `index` and its modulepreloads), under 519.7. Registry isolation: the allowlist's `files` is empty.
- **Hosting.** `/m21/` and the live site are built from `main`. The user merged #45 (`af6a0c5`) and the Deploy run succeeded, so the links below open M21.

- **The user's figures (2026-12-15, `/m21/` at `af6a0c5`):**
  - PC 1, every layer solid at high, uncapped: 75.2 / 74.1 fps (median / 5th pct), frame time median 13.3 ms, p95 13.5, 10 draw calls, 2,719,542 triangles. PC 2, the same with a section: 75.2 / 74.1, p95 13.5 ms. The display's 75 Hz on both.
  - iPhone 3, the left upper limb with every layer at low: 58.8 / 58.8, 7 draw calls, 72,047 triangles. iPhone 4, the Thorax with the heart and great vessels at low: 58.8 / 58.8, 4 draw calls, 91,580. The display's 60 Hz.
  - Load: L1 (the vessels in the left upper limb) PC low 0.41 s, high 0.56 s; iPhone low 1.31 s. L2 (every layer) PC low 0.44 s, high 0.54 s; iPhone low 1.28 s. Within 3 s and 5 s.
- **The decision:** the PC holds the display's rate on 1 and 2, so `DESKTOP_BUDGET` is **3.0 M** (`src/scene/budget.ts`). With every layer On at high (2.72 M) the governor caps nothing. Tests: `tests/budget.test.ts` (3.0 M; at 2.0 M the muscles and arteries would cap), `tests/e2e/budget.spec.ts` (the budget attribute). The phone budget stays 450k; links 3 and 4 fit it at low, so the curve LOD stays as built.

#### Instructions for the user (the bench gate)

On each device, open each link, wait for the orbit to finish (about 10 s after the models load), and copy the bench panel's figures: **median FPS, 5th percentile FPS, draw calls, triangles, LOD** (a screenshot is fine). Run each once; again if the first looks noisy. Labels off.

PC:
1. Every layer solid at high, uncapped: https://ajmarr04-ux.github.io/SkeletonViewer/m21/?bench&budget=3000000&layers=b:on,c:on,l:on,m:on,o:on,p:on,y:on,h:on,r:on,v:on
2. The same with a transverse section: https://ajmarr04-ux.github.io/SkeletonViewer/m21/?bench&budget=3000000&layers=b:on,c:on,l:on,m:on,o:on,p:on,y:on,h:on,r:on,v:on&cut=t:0.5

iPhone:
3. The left upper limb with every layer, low: https://ajmarr04-ux.github.io/SkeletonViewer/m21/?bench&layers=b:on,c:on,l:on,m:on,o:on,p:on,y:on,h:on,r:on,v:on&reg=upper_limb_left&lod=low
4. The Thorax with the heart and great vessels, low: https://ajmarr04-ux.github.io/SkeletonViewer/m21/?bench&layers=b:ghost,c:off,l:off,m:off,o:off,p:off,y:off,h:on,r:on,v:on&reg=thorax&lod=low

Load timings, on both devices (no orbit; read the overlay's line for each layer, "low shown … s after turned on"):
- L1. The vessels in the left upper limb: https://ajmarr04-ux.github.io/SkeletonViewer/m21/?debug&layers=b:on,c:off,l:off,m:off,o:off,p:off,y:off,h:off,r:on,v:on&reg=upper_limb_left
- L2. Every layer, whole body: https://ajmarr04-ux.github.io/SkeletonViewer/m21/?debug&budget=3000000&layers=b:on,c:on,l:on,m:on,o:on,p:on,y:on,h:on,r:on,v:on

What the figures decide (§10): if the PC holds the display's rate on 1 and 2 (median at the rate, the 5th percentile ≥ 90 % of it, as M19 DJ judged), `DESKTOP_BUDGET` rises to 3.0 M and the governor's tests and `tests/e2e/budget.spec.ts` follow; otherwise it stays 2.0 M and the governor caps. Links 3 and 4 already fit at low. Load: each layer within 3 s on the PC and 5 s on the iPhone.

### EB notes

- **Centreline membership (generic, §5.2).** Membership places a curve-built structure by its centreline samples instead of its mesh vertices. The samples come from the file beside its layer's manifest (`layerCentrelinePoints`, `scripts/lib/layer-models.ts`), and every layer that sets `curves.centrelineStep` takes part without naming it. Its shares and home are the samples': they are evenly spaced, so a share is a share of the length. `located-in.json` marks these structures `by: "centreline"`: 642 of them (39 organ ducts and tubes, 391 arteries, 212 veins).
  - A new chunked layer's first build passes the build's manifests: `membership.ts --from-build "$BUILD" --manifests "$MANIFESTS"` (`scripts/build-models.sh`).
  - The report (`REPORT-regions.md`) says how many structures were placed this way.
- **The changes (the gate):** 70 structures change regions: 3 organs, 38 arteries and 29 veins. Every row is in `assets/build/REPORT-centreline-membership.md`.
  - The organs' three: the jejunum gains `pelvic_cavity` (13 → 16 %), the oesophagus loses `abdominal_cavity_upper` (18 → 10 %), and the left ureter gains `abdominal_cavity_lower` (12 → 16 %).
  - Most vessel changes are small vessels crossing the 15 % line by a few points.
  - Better: the aortic arch and the thoracic aorta are in the mediastinum alone (before: also the left pleural cavity, and the arch the neck).
  - Worse: the superior vena cava is in `thoracic_wall` alone, and the brachiocephalic trunk loses the mediastinum. The mediastinum's box doesn't reach the front of the chest (QUESTIONS 185, recommendation: refit it with the heart and great vessels as anchors, which would also settle 181).
  - The golden: only `tests/golden/regions.json` differed. The user approved the 100 changes (with the refit below), and it was written; `npm run check` passes.
- **Homes:** 5 change. The 4 small pudendal vessels move from the pelvis chunk to the lower-limb chunks (the ureter's home is recorded only). The vessels' pelvis and lower-limb chunks were re-split and repacked from EA's raw build (`compress-models.sh .cache/build arteries veins`, no Blender run). Every other chunk file is byte-identical, and `check-models` passes.
- **§5.3, the shoulder re-measure: no refit.** No lung or heart vessel is `located_in` a shoulder region. The shoulders hold the brachial, circumflex humeral, cephalic and circumflex scapular vessels only.
  - Geometrically the boxes still reach over the lungs: 25 left and 13 right lung or heart vessels have 15 % or more of their samples inside them. Cavity precedence (M20) keeps them in the pleural cavities.
  - Held by a test, so a change that puts one back fails.
- **The mediastinum refit (QUESTIONS 185 (a), the user's choice).** The mediastinum gains a box round the heart's four chambers, trimmed 2 cm inside their surface, and a capsule round each of the superior vena cava, ascending aorta, pulmonary trunk and brachiocephalic trunk (`content/regions/regions.json`).
  - Tried first: one world box round the heart and great vessels put every lung lobe, the pleura and two liver segments in the mediastinum (97 changes); an untrimmed principal-axis box still took the lobes at 18–36 %. The lungs wrap the heart, so the box has to stop inside its surface.
  - 29 structures gain `mediastinum` (16 heart parts and the heart, 7 arteries, 6 veins), and the eight in the thoracic wall alone leave it by cavity precedence: the superior vena cava, ascending aorta and brachiocephalic trunk among them. No organ, membrane, lymph node, bone or home changes. Settles QUESTIONS 181 too.
  - Four lymph overrides (the thymus's lobes, the lateral pericardial nodes) changed nothing any more and are gone; their regions are the same.
  - Against the regions before EB, centreline membership and the refit together change 100 structures. The list is `assets/build/REPORT-centreline-membership.md` (its last section is the refit). The fixture's membership was regenerated (`generate.ts`; its models are byte-identical).
- **Budgets:** the phone's Thorax with every layer at low is 245,302 (was 239,918): the thorax's member arteries at low rise from 22,198 to 23,902 (centreline membership), the veins from 16,704 to 20,384 (the refit puts the middle cardiac vein in the thorax). Still under the 450k phone budget (`tests/budget.test.ts`).
- **Tests:** `tests/layerModels.test.ts` (flattening, every sampled layer read, `--manifests`) and `tests/regionMembership.test.ts` (every sampled structure is `by: "centreline"` and only those; the stored shares and home are the samples'; the shoulder re-measure).
- **For ADDING-A-SYSTEM (M23):** a curve layer with `centrelineStep` is placed by its samples with no further step.

### EA notes

- **Registered with their builds:** `src/systems/cardiovascular/{arteries,veins}/` (`layer.ts`, `content.ts`, `build.json`).
  - Codes `r` and `v`. `a` is the attachments overlay's debug code, which `tests/registry.test.ts` caught.
  - ghostOrder 8 and 9, tree roots 7 and 8 (`byField` on the circuit), placeholder kinds `artery` and `vein` (labelPriority 16 and 17).
  - `chunking: "region"` in both halves; `contentPending: "M22"`.
  - The fixture's widgets moved after them: ghostOrder 10, root 9, labelPriority 20–22.
- **Build** (`assets/build/REPORT-vessels.md`): curves per LOD at 8 / 10° and **6 / 30°**.
  - 6 / 20° gave 47 % and 44 % of high; 30° gives 35 % and 33 %, the smallest step under the spec's 40 %.
  - Arteries 510,044 / 180,932 triangles (3.05 / 1.31 MB packed); veins 269,998 / 89,998 (1.55 / 0.66 MB). Ten and nine region chunks; the head holds half of the arteries' bytes.
  - `boundsTol` 1.5 mm high, 3.5 mm low, from the aorta's radius (DW's rule).
  - `check-models` passes. The targets needed room for the caps cleanup closes: the arteries' curve triangles grow by 3,292 at high, so the first build stopped (a target is a ceiling).
- **DZ's bootstrap worked on its first real layer.** `chunk-homes.ts` exited 3, the regions were placed from the raw build, then the files were packed and `npm run regions` ran again. Nothing existing moved in `located-in.json`: 611 new structures, 4,075 `located_in` edges.
- **Budgets:** everything at high is 2,719,542. The governor now caps the muscles and arteries at the 2.0M desktop budget; the spec's 3.0M would hold it uncapped (EC's bench decides). The phone's Thorax with every layer at low: 239,918, under 450k. Main chunk: **514.9 kB** (509.1 at DY), under 519.7.
- **The e2e** (`tests/e2e/vessels.spec.ts`): the left upper limb at low fetches only its own chunk, 62.3 kB of 1,314.8 kB, the bytes equal to the file. The whole body then fetches the other nine chunks once, into the same batch.
- **The Playwright run:** 230 passed and 5 failed on the first full run, and all 5 are fixed:
  - the M6 debug layer view didn't load chunked layers (3 tests; `DebugLayers.tsx` now loads every chunk);
  - the keyboard and soft-sidebar specs expected the heart's root last (now the veins').
  The rerun of those specs and `vessels.spec.ts` gave 20 passed.
- **The colours** (QUESTIONS 183, a user decision with a default): the spec's `#734164` and `#1450af` fail the legend's 3:1 and the arteries' cap.
  - The nearest that pass every rule, with no dim, are `#967ec6` (lavender-purple) and `#2a66fc` (brighter blue). With a dim, no vein passes.
  - `tests/fixtures/future-colours.json` moves them to `registered` (with `proposed`); the nerves stay proposed. The curve spike's page keeps the proposed colours, which its committed shots used.
- **After EA, the user's answers:**
  - The goldens were approved and written.
  - Colours (QUESTIONS 183): the arteries red, `#b40404`, the nearest to the user's `#ba0707` that passes the pairs and caps (against the muscles ΔE 11.7), and the veins blue, `#2a66fc` (first set the other way round, then swapped to the atlas convention at the user's request).
    - Too dark for the legend's 3:1, so a swatch under 3:1 now gets a light ring (`src/ui/swatchRing.ts`, legend and screenshot key; `tests/colourVision.test.ts` holds the ring at 3:1).
    - The fixture's widgets moved to `#967ec6`.
    - The proposed nerves now fail one pair (the red arteries against their ghost under deuteranopia, ΔE 2.1); it is recorded as a `conflict` and held exactly by the test (QUESTIONS 184).
- **A sampler fix (generic):** `pipeline_lib.centreline` skips one-point splines.
  - They draw nothing, and some lie 5–15 cm from their vessel. `tests/centrelines.test.ts` found them: 6 vessels had samples outside their bounds.
  - The three centreline files were rewritten from the source; the only change is the dropped one-sample lists, including 2 in the organs' accessory pancreatic duct. `npm run test:blender`: 17.
- **The goldens (not written; they wait on the user's approval):** tiers, panels and regions gain the 611 vessel IDs (and nothing else changes); the tree gains their rows and two roots, so each root row's `size` goes from 10 to 12; urls gain `arteries: "off", veins: "off"`; search: "patella" and "scapula" gain vessel hits after the existing ones (patellar anastomosis; circumflex scapular artery and vein). Until they are written, `npm run check` fails on the six golden tests and `graphTiers`' "covers every ID the golden holds".
- **Tests changed:** about 20 for the two layers (layer lists, totals, tree roots, codes, the ID index's row counts, chunk-aware model hashes and sizes, `organContent` reading a chunked layer through `layerNodeNames`). `tests/regionChunks.test.ts`'s "no real layer is chunked" is now "the arteries and veins are". The registry-isolation allowlist gains `artery`/`vein`/`arteries`/`veins` as the curve spike's own vocabulary (`otherVocabulary`, not `files`).
- **For ADDING-A-SYSTEM (M23):** two notes added in place (the colour rules beyond the pair rule; a code mustn't be an overlay's debug code). Also: a curve layer's LOD target is a ceiling, so leave room for the caps cleanup adds.

### DZ notes

- **The runtime already merged chunks** (M13 BO): `TissueLayerScene` keeps each fetched chunk's parts and rebuilds the layer's one solid and one ghost batch from all of them, and `Isolation.tsx` re-applies the view and the outlines when the batches change. DZ found no runtime bug. It adds the proof and removes the scripts' single-file assumption.
- **The e2e** (`tests/e2e/fixture.spec.ts`, "a chunked layer's later chunks merge into one batch…"):
  - starts in the thorax with a spring selected (one chunk), then leaves the region (three chunks merged);
  - the outline follows the rebuilt batch;
  - a gear and a lever from the later chunks are picked, and a click outlines the lever;
  - a coronal section through the gear shows its cap, which picks it (a gear because the cap check wants a warm colour, and the levers are purple);
  - the draw calls and the governor's drawn count equal a whole-body load in the same state and camera.
  - With a selection the other widgets aren't pickable (context), in both loads, so the picks come after `Escape`.
- **Scripts read a chunked layer as the union of its chunks:** `scripts/lib/layer-models.ts` (`modelFilesOf`, pure: the chunk files by exact coarse key, from `content/regions/regions.json`; `mergeNodeMaps`: a node in two files fails). `regions:volumes`, `regions:membership`, `adjacency` and `validate-content` read through it. Before DZ each read `public/models/<stem>-high.glb` only, so EA's arteries would have failed all four.
- **The first build of a new chunked layer** (the bootstrap: splitting needs homes, homes need the model): `scripts/models/chunk-homes.ts <stem>` exits 3 when a layer's structures have no home. `build-models.sh` then runs the region scripts with `--from-build "$BUILD"` (the raw single file stands in) before packing, and `npm run regions` again after packing when `OUT` is `public/models`. Not yet run on a real layer: EA is its first use.
- Tests: `tests/layerModels.test.ts` (12: the file list, a stem with a hyphen, the raw-build fallback, the error, merging, the fixture's three chunks read as one layer). `npm run check` 1,148 tests; the fixture project 15 e2e.

### DY notes

- **Decision 1 changed: only the heart layer is registered.** `src/systems/cardiovascular/` has `system.ts`, `content.ts`, `edges.ts` (none yet), and the placeholder `placeholder.ts`/`schema.ts` (the lymph pattern from M20 DS). It has one layer, `heart/`: code `h`, ghostOrder 7, tree root 6, kinds `heart` and `heart_part` with `contentPending: "M22"`, and the ID file `content/vessel-ids.json`. The index and every ID reader take a layer's rows by `layer`, so the shared file works. The arteries and veins join in EA, with their builds: a registered layer with no model fails `check-models`, `regions` and `adjacency`. The codes for them stay open (not `b c h l m o p w y`).
- **The heart's build** (`heart/build.json`): 59,990 / 19,991 triangles, 330 / 127 KB, chunking `single`.
  - Two generic additions: a `weights` rule on `partType` (`buildSchema.ts`, `build_layer.py`'s matchers), and `holeMaxEdges: 0` (fills nothing).
  - Leaflet and papillary weights of 1.5 each: at 3 and 2 the chambers starved.
  - The source's ventricles were inward-wound; the build turned them outward.
- **Colour** (QUESTIONS 180): `#d2603c`, no dim.
  - The user's pick `#803020` failed the legend's 3:1. `#d2604e` then failed the section caps' ≥ 7 against the muscles (the cap rule in `tests/sectionClip.test.ts` was missed in the first search).
  - The final search applied every colour rule. The fixture's widgets' Uniform colour moved to `#f86808`. The nerves' recorded nearest neighbour (protanopia) is now the heart.
- **Registering it changed:**
  - about 25 unit tests (layer lists, totals, tree rows, the sidebar's fourth system row, URLs);
  - `content/regions/regions.json` (no `plannedSystems` left);
  - the lymphatic system's adjacency targets, now named explicitly so the lymph edges don't change;
  - the regions files: 1,435 structures, 2,948 `located_in` edges;
  - the hole report (78 structures);
  - the edge table (23 types).
- **The goldens (approved by the user and written at the end of DY):** tiers, panels, regions and tree gain the 21 heart IDs; the tree gains a root, so each root row's `size` goes from 9 to 10; urls gain `heart: "off"`. Nothing else changes.
- **The report-back:**
  - `assets/audit/REPORT-heart.md` and its pictures in `assets/audit/heart/`, made by `src/systems/cardiovascular/mapping/shots/` (`shots.ts`, `page.tsx`, `views.ts`, after the organs' CN shots; it renders the shipped `heart-high.glb`);
  - the loop table, from `loops.ts`.
  - Each chamber is a shell with one open rim and its valve orifices, plus 2 pinholes. The 3 missing parts and the 9-of-11 leaflets are in the report.
  - Regions: QUESTIONS 181 (the heart isn't in the mediastinum by the share rule).
- **Main chunk** (`gzip -9` over `index` plus its modulepreloads): 509.1 kB with the heart registered (508.5 at M20), under 519.7 kB.

### DX notes

- **The audit first.** `src/systems/cardiovascular/mapping/audit_vessels.py` (`npm run audit-vessels`, Blender, about 60 s) writes `assets/audit/vessels.json` and `REPORT-vessels.md`: collection 5's 676 geometry objects (654 curves, the heart's 17 meshes under `Heart.g`, 5 vessel meshes), each with its class, sides by name (suffix, prefix, "of left/right lung|kidney") and by x, the source mesh's stats, and for a curve its splines, bevel, radius in the world (bevel depth × the mean point radius × scale: 0.34 mm at the 10th percentile, 0.85 median, 14.7 the ascending aorta), path length (121.3 m in all), the ends of its longest spline, and its rebuilt triangles at 8/10 and 6/20 (the pipeline's own rules). Its totals match HANDOVER §6 exactly: every curve 887,676 at 8 sides, rule A 640 and 851,208.
- **The mapping.** `generate_vessel_ids.py` (`npm run vessel-ids`, no Blender) → `content/vessel-ids.json` (632 IDs: the no-mesh `heart`, 20 parts, 396 arteries, 215 veins; 625 with a mesh), `assets/mapping/vessel-to-id.json` (`map`, `missing`, `missingNoId`, `excluded`, `fine`, `policies`, `major`, `sourceGroups`, `notes`), `assets/mapping/vessel-parents.json`. One ID file for the system's three layers, as `organ-ids.json` holds two. Fields as the lymph IDs', plus `partType`/`valve` on the heart's parts and `major: true`. `group` is the circuit (arteries: pulmonary, coronary, systemic; veins: pulmonary, cardiac, portal, systemic; the heart). Every geometry object is mapped once or excluded with a reason; the script fails on anything its tables don't cover.
- **The heart is mapped here, not in DY.** It is 17 table rows, and the "every object accounted for" check needs it. The heart is a no-mesh parent of 20 parts (4 chambers, 5 papillary muscles, 11 leaflets with `valve`), 3 of them no-mesh (QUESTIONS 174). The source has 9 leaflets, not the spec's 10. DY registers and builds it.
- **Rule B can't reproduce HANDOVER's 41 / 114,320** (QUESTIONS 175): every 41-curve reading gives 106,684 or 117,396 triangles. Whole words: **37 fine curves (104,716); 603 kept, 746,492 triangles at 8 sides, 343,752 at 6** (0.46 of 8). `fine` keeps the list for a later option. `content/vessels/keep.json` is empty.
- **Sides:** suffix, then a prefix unless it names the vessel (colic, coronary, gastric, gastro-omental: QUESTIONS 177), then "of left/right lung|kidney", written "… of lung" (QUESTIONS 176). Every named side agrees with its centroid, or lies within 5 mm of the midline on that side (7: the anterior ethmoidal, callosomarginal and medial occipital arteries, and the left common iliac vein). 13 lung vessels are unpaired by anatomy; 3 sides the source lacks are no-mesh IDs (QUESTIONS 172–173).
- **Defects** (QUESTIONS 169–171): the 4 garbled names excluded; 3 children under the opposite side (the audit found `Cavernous sinus.l`, beyond the spec's two), marked `crossed` in `vessel-parents.json`; one spelling for the M1–M3 segments; a double dot.
- **Major** (QUESTIONS 179): 173 (111 on the left or midline): 11 from or into the heart, the branchy, the organ-named, and 24 trunks in `content/vessels/major.json`; twins match. That is M22's full-entry list.
- **For DY:** the kinds are `heart`, `heart_part`, `artery`, `vein`; `partType`s `chamber`, `papillary_muscle`, `leaflet` (new in `PART_TYPES`); the ID file carries `major` and `valve`, which the index's entry type will need to accept or drop. The heart layer's file is the 17 meshes in `map`.
- **Tests:** `tests/vessel-ids.test.ts` (13). `npm run check` passes (1,129 tests).

### DW notes

- **Per-LOD curves (generic, §4.4).** `curves` takes exactly one of two forms (`buildConfigErrors`):
  - `sides` + `maxAngle`: M16's single setting, unchanged (one rebuild, both LODs decimated from it);
  - `high` + `low`, each `{ sides, maxAngle, boundsTol? }`; `cap`, `fillCaps`, `boundsTol` and `centrelineStep` stay shared. A low setting finer than the high one is refused.

  In the per-LOD form, `build_layer.py` rebuilds the curves a second time at the low setting while the source is still open, and extracts the curve-built IDs again. The low objects are cleaned like the high ones, take the high object's origin (`set_origin_to`), are checked against the source, and take their AO from the nearest high vertex (`transfer_ao`). A curve-built structure is **never decimated** in this form: each LOD takes its own rebuild as it is, the LOD's `targetTris` is shared by the file's other structures, and the manifest records `lods.<lod>.curveBuiltTris`, `curves.lowObjects` and `curves.lowCleanup`.
- **Decision: the low rebuild follows the source's rules.** `rebuild_curves(…, memo)` keeps each curve's untouched state and source row from the first call, so the low setting's resolution ceiling is the source's, not the high rebuild's.
- **Decision: a LOD's own `boundsTol`.** The end-to-end test showed why: a 6-sided rebuild of a 5 mm tube moves its bounds 0.67 mm, beyond a tolerance sized for 8 sides. Each LOD may set its own (the shared one otherwise). EA sizes the vessels' tolerances from the aorta's radius.
- **Centreline samples (generic, §5.2).** `curves.centrelineStep` (m, optional). Each curve-built structure's path is sampled every step plus its ends (`centreline`, `resample_polyline`):
  - read from the splines' control points (Bezier sampled at `BEZIER_SAMPLES` per segment, poly splines as they are, other types fail), so they don't depend on the rebuild setting;
  - each object's own world matrix, so mirrored duplicates come out mirrored;
  - glTF coordinates, rounded to 0.01 mm.
- **Plan decision 3 settled: a sibling file, not the manifest.** The manifest is written with `indent=1`, one number per line, and the vessels will have tens of thousands of samples. So the samples go to `centrelines-<layer>.json` beside the manifest (`centrelineFile` in `scripts/lib/model-checks.ts`): one line per structure, one list per spline. The manifest's `centrelines` names the file, the step and the count.
- **The organs** set `centrelineStep: 0.005`: 39 ducts, 1,838 samples, 51 kB, every sample inside its duct's high-LOD bounds (`tests/centrelines.test.ts`, which holds every layer that sets the step to its build.json and manifest). The organs keep the single form.
- **Parity:** a rebuild of the organs layer (`BUILD=.cache/parity/dw …`) against the committed files: every file `same` (names, order, triangles, bounds; sizes equal to the byte), `check-models` output the same. One liver segment's AO differs by up to 0.035 in both LODs (Cycles noise; not a curve-built structure; AO is reported, not gated). The committed models stay. Into `assets/build/manifest-organs.json` the rebuild's `centrelines` entry was spliced and `curves.settings` updated to the build.json; `assets/build/centrelines-organs.json` is the rebuild's.
- **Tests:** `npm run test:blender` 16 passed (5 new: samples on a straight curve and an arc, mirrored and poly splines, the second setting from the source rules, origin and AO transfer, and an end-to-end per-LOD `build_file` on a saved synthetic file with two curves and a mesh). `tests/buildConfig.test.ts` (both forms, half and mixed forms, a finer low, a LOD's `boundsTol`, `centrelineStep`), `tests/centrelines.test.ts`. `npm run check` passes.
- **For ADDING-A-SYSTEM (M23):** a layer of curves should use the per-LOD form and set `centrelineStep`; size `boundsTol` per LOD from the thickest tube's radius (about r × (1 − cos(180°/sides)) from the source's 12 sides).
