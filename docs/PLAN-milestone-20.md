# Milestone 20 Plan: Natural organ colours (first sessions), then the lymphatic system

Source of truth for the colour sessions: the user's request of 2026-12-08 (quoted in the goal below). The lymphatic sessions follow from a spec that doesn't exist yet (`docs/HANDOVER-M19.md` is its input). `SPEC-organs.md`, the earlier specs, `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **160**. **No subagents.**

## Goal (the colour sessions)

Organs and organ parts get realistic colours, one per structure, instead of the uniform `#bea5a5`. Touching organs must be easy to tell apart. Every existing cue must still read on every new colour: focus, hover, role tints and patterns, dimming, ghosts, section caps.

- **Generic support (DN):**
  - a layer's `colour.mode: "per-structure"` reads a table in its content half (ID → hex, defaults per kind and per partType; a no-mesh parent takes its parts' colour);
  - the colours are written through the per-instance base colours (draw calls unchanged);
  - caps, dimming and ghosts work from each structure's own colour;
  - a Settings choice "<label>: Natural / Uniform" (localStorage, not the URL);
  - the legend shows "<layer>: natural colours" with a swatch strip;
  - proven generic on the fixture's widgets.
- **The palette (DO):**
  - a realistic colour for every organ, part, duct and gland, with a reason each;
  - touching pairs (`assets/build/adjacency-organs.json`) at ΔE2000 ≥ 8 and ΔL* ≥ 6, nudged lightness first, then saturation, by the smallest step, each nudge recorded;
  - deuteranopia and protanopia reported, not failed;
  - the closest pairs against other systems reported.
- **The colour-vision test (DO):**
  - per-structure layers are exempt from "hue identifies the layer";
  - they are not exempt from the focus accent, the hover outline, the role tints and patterns, or the ghost and dimmed forms;
  - the touching-pair rule is a test;
  - no threshold weakened.
- **Report back (DP)** with screenshots, then **wait for the user's approval** before shipping.

**Nothing else changes:**
- every golden stays identical;
- draw calls unchanged;
- the colour table rides in the organs' lazy content chunk, not the main chunk.

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m19` at the #42 merge (`f269971`), `current` 20, this plan | none | `docs/HANDOVER-M19.md` | `m19` frozen, plan written | **Done** (2026-12-09) |
| DN | design | Generic per-structure colours: descriptor option, content table and resolver, lazy-chunk shipping, instance and ghost colours, Settings, legend strip, screenshot key, fixture proof | none | the request, part 1 | unit tests, the colours e2e and the fixture test pass; goldens identical | **Done** (2026-12-09). See DN notes |
| DO | design | The organ palette, the touching-pair rule and report (`npm run colours:report`), the nudges, the colour-vision test changes | none | the request, parts 2–4 | 0 failing pairs; `tests/colourVision.test.ts` passes with no threshold changed | **Done** (2026-12-09), waiting for approval. See DO notes |
| DP | routine | Report back with screenshots (`assets/audit/organ-colours/`); after approval, the omenta, STATUS §10 and `docs/ADDING-A-SYSTEM.md`, then ship | none | DN, DO | the user approves; docs updated; `/m20/` live | **Done** (2026-12-09): approved (palette, kidney), omenta added; see DP notes |
| (lymphatic) | — | From a new spec | — | `docs/HANDOVER-M19.md` | — | Not started |

## Exit criteria (the colour sessions)

- [x] Per-structure colours are generic: no organ or layer name outside `src/systems/**`; the fixture's widgets get theirs in `tests/fixture.test.ts`.
- [x] Draw calls unchanged; the table is in the organs' lazy chunk.
- [x] Every touching organ↔organ and organ↔membrane pair passes ΔE2000 ≥ 8 and ΔL* ≥ 6, as a test (`tests/colourVision.test.ts`) and in `npm run check` (`colours:report -- --check`).
- [x] Every swatch is held to the focus accent, hover outline, role tints and patterns, and the ghost and dimmed forms; no threshold weakened.
- [x] All goldens unchanged (none changed).
- [x] The user approves the palette and the screenshots (2026-12-09).
- [x] STATUS §10 and `docs/ADDING-A-SYSTEM.md` describe the option (step 15).
- [ ] **Hosted copy is live and linked below**: `/m20/`.

## Decisions made in this plan (say if any should change)

1. **Order of a structure's colour:**
   - its own ID's swatch;
   - else its partType's;
   - else its parent's ID swatch;
   - else its kind's.

   A no-mesh structure with no swatch of its own takes its first meshed part's. Every row must resolve, and every hex is lowercase `#rrggbb`, or the build fails (`resolveColours`, `src/content/structureColours.ts`).
2. **One tissue, one colour.** Structures that share a swatch are exempt from the touching rule, and the seam is their boundary:
   - the liver's eight segments;
   - one lung's lobes;
   - the airway tree;
   - the colon's portions;
   - the pharynx's three parts;
   - the salivary glands with each other.
3. **Membranes** (the user approved the proposal, 2026-12-09): the greater and lesser omenta are fatty yellow (`#e8cf8a`), because in the abdomen the omentum is what you see first and it is yellow in life. The pleura, mesocolon and meso-appendix keep the layer blue (`#8faae0`): they are thin, glistening and nearly colourless, so the uniform layer colour says "membrane" better than any natural colour would. The membranes layer is per-structure too (`content/membranes/colours.json`), so Settings has "Membrane colours: Natural / Uniform" and Uniform draws all five blue. Every omentum pair passes with no nudge.
4. **Settings, not URL:** `skeleton-viewer:uniform-colours` is a comma list of layers set to Uniform. A shared link shows the reader's own choice. Screenshots use the current choice, and the legend says which.
5. **Ghosts carry the structure's colour** (ghost batches gained instance colours). A ghosted organ is still recognisable, and draw calls don't change.
6. **Against other systems** the pairs are reported, not gated (474 measured, the closest 10 in the report). None is unreadable:
   - the closest are the thin salivary ducts and the colon's mesocolic taenia against bone (ΔE 3.5 to 4.7). Those contacts lie through tissue or on the far side of a wall, and the bones are usually ghosted when the organs are on;
   - liver against the diaphragm: ΔE 12.8, ΔL* 14.4;
   - kidney against the psoas and diaphragm: held to the full rule (ΔE ≥ 8, ΔL* ≥ 6) by a hue step (below);
   - tongue against the muscle colour: ΔE 8.3, nudged so.

## The palette (32 swatches)

Material colours (sRGB, before lighting and AO). "Atlas" is the colour chosen from life before any nudge.

| Swatch | Drawn | Atlas (before nudges) | Assigned to | Why |
| --- | --- | --- | --- | --- |
| lung | `#cb8882` | `#d9958f` | `lung_left`, `lung_right` | Fresh lung is pink (air-filled alveoli over a capillary bed); every lobe of one lung shares it, the fissures show as seams. |
| airway | `#e4cfc7` | `#e8d3cb` | `kind duct` | Trachea and bronchi: cartilage rings under a thin mucosa read pale pinkish-white. |
| epiglottis | `#e6c3b6` | same | `epiglottis` | Elastic cartilage under mucosa: pale pink, a little warmer than the airway. |
| nasal_mucosa | `#ad5c55` | `#c8746c` | `nasal_cavity_mucosa` | Respiratory mucosa over the conchae is very vascular: red-pink. |
| pharynx | `#ee9d95` | `#c4807a` | `pharynx` | Pharyngeal mucosa: muted pink-red; its three portions share it. |
| tongue | `#ca625d` | `#b5504c` | `tongue` | Muscle under a thin mucosa: red-pink. |
| gingiva | `#c98785` | `#d88e8c` | `gingiva` | Healthy gum: coral pink, paler than the tongue. |
| soft_palate | `#cb6d66` | `#c77871` | `soft_palate` | Palatal mucosa over muscle: pink-red, between the pharynx and the tongue; the uvula shares it. |
| salivary | `#e0bda2` | `#d9b69b` | `accessory_parotid_gland_left`, `accessory_parotid_gland_right`, `parotid_gland_left`, `parotid_gland_right`, `sublingual_gland_left`, `sublingual_gland_right`, `submandibular_gland_left`, `submandibular_gland_right` | Parotid, submandibular and sublingual glands: lobulated, pale tan-pink. |
| salivary_duct | `#e6d9c7` | `#ecdfcd` | `parotid_duct_left`, `parotid_duct_right`, `submandibular_duct_left`, `submandibular_duct_right` | Salivary ducts: thin-walled, pale cream-white. |
| oesophagus | `#b27365` | `#c98879` | `oesophagus` | Oesophagus (adventitia over muscle): dull pink-salmon. |
| stomach | `#d68473` | `#d18676` | `stomach` | Stomach serosa: salmon pink. |
| stomach_mucosa | `#b95356` | `#b9585a` | `stomach_mucosa` | Gastric mucosa with its rugae: redder and darker than the serosa. |
| duodenum | `#d8a27a` | same | `duodenum` | Duodenum: pale salmon-tan (retroperitoneal, fat around it). |
| jejunum | `#d1867a` | `#d58a7e` | `ileum`, `jejunum` | Jejunum: pink, thick-walled and vascular. |
| colon | `#9e856f` | `#bfa48e` | `anal_canal`, `colon`, `rectum` | Colon: greyer tan-pink than the small bowel; every portion and the appendix share it. |
| taenia | `#ead9c3` | `#e3cfb3` | `partType band` | Taeniae coli: pale longitudinal muscle bands, lighter than the colon wall. |
| liver | `#813126` | `#7d3429` | `liver` | Liver: dark red-brown; its eight segments share it, the seams show the boundaries. |
| gallbladder | `#4f7a40` | same | `gallbladder` | Gallbladder: green from the bile seen through its wall. |
| bile_duct | `#93a058` | `#8c9a4e` | `bile_duct` | Bile duct: yellow-green, lighter than the gallbladder. |
| pancreas | `#dcc08c` | same | `pancreas` | Pancreas: pale yellow-tan, lobulated. |
| pancreatic_duct | `#fdedc2` | `#ecdcb2` | `accessory_pancreatic_duct`, `pancreatic_duct` | Pancreatic ducts: paler cream than the pancreas they run in. |
| kidney | `#8e4c36` | `#8e3d31` | `kidney_left`, `kidney_right` | Kidney: red-brown. |
| renal_pelvis | `#d2b47a` | `#e8c98e` | `renal_pelvis_left`, `renal_pelvis_right` | Renal pelvis: pale, set in the yellow fat of the renal sinus. |
| ureter | `#dcc5be` | `#e6cfc8` | `ureter_left`, `ureter_right` | Ureter: pale pinkish-white muscular tube. |
| bladder | `#dcaea3` | `#dfb1a6` | `urinary_bladder` | Urinary bladder: pale pink. |
| thyroid | `#9b3d35` | same | `thyroid_gland` | Thyroid: red-brown (very vascular). |
| parathyroid | `#b98a4c` | same | `inferior_parathyroid_gland_left`, `inferior_parathyroid_gland_right`, `superior_parathyroid_gland_left`, `superior_parathyroid_gland_right` | Parathyroid glands: yellow-brown, caramel. |
| suprarenal | `#d69a3c` | same | `suprarenal_gland_left`, `suprarenal_gland_right` | Suprarenal glands: yellow-orange cortex. |
| adenohypophysis | `#b07a6c` | same | `adenohypophysis` | Anterior pituitary: reddish grey-pink. |
| neurohypophysis | `#cdb7a6` | same | `neurohypophysis` | Posterior pituitary: paler grey-white (neural tissue). |
| pineal | `#b8968c` | same | `pineal_gland` | Pineal gland: grey-pink. |

### Membranes (2 swatches, `content/membranes/colours.json`)

| Swatch | Drawn | Assigned to | Why |
| --- | --- | --- | --- |
| serosa | `#8faae0` | `kind membrane` (pleura, mesocolon, meso-appendix) | Thin, glistening, nearly colourless in life: they keep the membranes layer's blue (M16 plan decision 4). |
| omentum | `#e8cf8a` | `greater_omentum`, `lesser_omentum` | Fat-laden folds of peritoneum, yellow in life. |

## The nudges (lightness first, then saturation, the smallest step that clears every touching pair)

| Swatch | Atlas → drawn | Step, and the pairs it fixes |
| --- | --- | --- |
| lung | `#d9958f` → `#cb8882` | L* -5, to read against the membranes |
| airway | `#e8d3cb` → `#e4cfc7` | L* -1.5, to read against the hover outline (near-white) |
| nasal_mucosa | `#c8746c` → `#ad5c55` | L* -9.5, to read against gingiva, soft palate |
| pharynx | `#c4807a` → `#ee9d95` | L* +12, chroma ×1.15, to read against gingiva, oesophagus, soft palate |
| tongue | `#b5504c` → `#ca625d` | L* +7, to read against the muscles around it (muscle layer colour) |
| gingiva | `#d88e8c` → `#c98785` | L* -3.5, chroma ×0.9, to read against pharynx |
| soft_palate | `#c77871` → `#cb6d66` | L* -2, chroma ×1.2, to read against gingiva |
| salivary | `#d9b69b` → `#e0bda2` | L* +2.5, to read against pharynx |
| salivary_duct | `#ecdfcd` → `#e6d9c7` | L* -2, to read against the hover outline (near-white) |
| oesophagus | `#c98879` → `#b27365` | L* -8, to read against lung, parathyroid, stomach |
| stomach | `#d18676` → `#d68473` | chroma ×1.1, to read against oesophagus |
| stomach_mucosa | `#b9585a` → `#b95356` | L* -1, chroma ×1.05, to read against oesophagus |
| jejunum | `#d58a7e` → `#d1867a` | L* -1.5, to read against duodenum, the membranes |
| colon | `#bfa48e` → `#9e856f` | L* -12, to read against the membranes, jejunum, renal pelvis, bile duct, bladder, duodenum, stomach |
| taenia | `#e3cfb3` → `#ead9c3` | L* +3.5, chroma ×0.8, to read against pancreas, ureter |
| liver | `#7d3429` → `#813126` | chroma ×1.1, to read against its neighbours; kept at its life lightness so its section cap (×0.4) still reads against the background |
| bile_duct | `#8c9a4e` → `#93a058` | L* +2.5, chroma ×0.95, to read against colon |
| pancreatic_duct | `#ecdcb2` → `#fdedc2` | L* +6, to read against taenia, pancreas |
| kidney | `#8e3d31` → `#8e4c36` | L* +5 and the hue turned a little toward brown (b* +6), to read against the liver and against the psoas and diaphragm it lies on (no lightness-and-saturation step alone separates liver, kidney and muscle) |
| renal_pelvis | `#e8c98e` → `#d2b47a` | L* -7.5, to read against taenia, ureter |
| ureter | `#e6cfc8` → `#dcc5be` | L* -3.5, to read against taenia, the hover outline (near-white) |
| bladder | `#dfb1a6` → `#dcaea3` | L* -1, to read against ureter |

**Found while nudging:**
- A greedy pass left pairs failing, so the steps were chosen by a small search, with the hover outline (`#f1f3f4`, full and dimmed) and the muscle colour as extra constraints.
- Four atlas colours were redesigned rather than pushed far: renal pelvis (yellow sinus fat), ureter (pinkish-white), duodenum (salmon-tan), colon (greyer tan).

**Found by the section e2e (DO):**
- The liver nudged dark (`#71291f`, L* 27) lost its section cap: × 0.4 left it 7.5 ΔE from its own surface and too close to the background for `expectCap`. Nothing held the swatches to M18's cap rule, so `tests/sectionClip.test.ts` now does: every per-structure swatch's cap must be ≥ 8 from its surface and from the background, under all three visions.
- The liver went back to its life lightness. The kidney could then not sit between the liver and the muscle red by lightness and saturation alone, so it took a small hue step toward brown (`#8e4c36`). That is the one nudge outside "lightness, then saturation".
- The fixture's ID swatch "brass" (`#9c7a1c`) became "copper" (`#b3541e`): a yellow cap turned green, not blue, under the selection accent (the fixture's section e2e).

**Under colour-vision deficiency:** 30 held pairs fall below ΔE 8 under deuteranopia or protanopia, but their ΔL* still holds. The worst:
- jejunum against colon: 3.5 under protanopia;
- oropharynx against submandibular gland: 3.7 under deuteranopia.

All are listed in `assets/build/REPORT-colours.md`.

## DN notes

- **Descriptor and content:**
  - `ColourSpec.mode` and `settingLabel` (runtime half);
  - `LayerContent.colours` (authoring half, the table's path);
  - the table is resolved at build time (`readLayerColours`, `scripts/lib/content-files.ts`) and shipped as `colours` in the layer's lazy content chunk (`withShipped`, `softCompile.ts`).
- **Drawing:**
  - `ownColour` (`src/layers/LayerScenes.tsx`) feeds the base and dim tints;
  - a per-structure layer waits for its content chunk before batching;
  - the ghost batch has instance colours (`LayerBatches.ghostColours`, `Isolation.tsx`);
  - caps are already `CAP_SHADE` × each fragment's colour, so each cap is its own structure's colour, darker.
- **UI:**
  - `uniformColours` in the store (localStorage);
  - Settings fieldset per per-structure layer;
  - legend "<name>: natural colours" with `keyStrip` (four colours with L* ≥ 50, by lightness), the same strip in the screenshot key;
  - debug `__viewer.drawnColour(id, ghost?)`.
- **Fixture:**
  - `tests/fixtures/systems/demo/widgets/colours.json` (four swatches, an ID over a kind);
  - the widgets' `compile.ts` ships it;
  - `tests/fixture.test.ts` checks the chunk and the colour-table rows.
- **Tests:**
  - `tests/e2e/colours.spec.ts` (drawn colours, the legend, Settings → Uniform, the URL unchanged, reload, ghosts);
  - `tests/colourVision.test.ts`.

## DP notes

- **Approval** (2026-12-09): the user approved the palette and the screenshots, and the kidney's hue step, and asked for the omenta yellow (decision 3).
- **Membranes:** `colour.mode: "per-structure"` with `settingLabel` "Membrane colours"; table `content/membranes/colours.json` (kind default blue, the two omenta by ID). The colour report now covers both layers of the organs system (34 swatches, 250 held pairs, 0 failing); the omenta's closest touching pair is the lesser omentum against the bile duct (ΔE 18.6). `tests/e2e/colours.spec.ts` checks the omenta, the pleura and Uniform.
- **Docs:** STATUS §10 (per-structure colours, the touching rule, the cap rule); `docs/ADDING-A-SYSTEM.md` step 15 (natural colours, with the fixture's table).

## DO notes

- **Report:** `npm run colours:report` writes `assets/build/REPORT-colours.md`. It contains:
  - the swatches;
  - the 249 held pairs;
  - the CVD-low pairs;
  - the 77 one-tissue pairs;
  - the closest cross-system pairs.

  `-- --check` (in `npm run check`) fails on a stale report or a failing pair, and `-- --nudge` lists failing pairs.
- **Test rows:** `tests/lib/colourTable.ts` gains structure rows (`<layer>:@<swatch>`, their ghosts and dimmed forms) and the three exemptions above.
- **Screenshots:** `npx vite build && npx tsx scripts/colours/shots.ts` writes `assets/audit/organ-colours/`:
  - thorax and abdomen, Natural and Uniform;
  - both Natural views under simulated deuteranopia (Machado 2009, the app's matrices);
  - a transverse cut 1 cm above the pancreas, seen from above.
