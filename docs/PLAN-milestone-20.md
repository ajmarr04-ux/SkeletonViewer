# Milestone 20 Plan: Natural organ colours (first sessions), then the lymphatic system (SPEC-circulatory M20)

Sources of truth:
- **The colour sessions (DN–DP, done):** the user's request of 2026-12-08, quoted in the goal below.
- **The lymphatic sessions (DQ onward):** `SPEC-circulatory.md` (M20–M23), §11 M20, with §3, §4.1, §5.1, §6.1–6.2, §7.1–7.2 and §9.

`SPEC-circulatory.md` wins over the earlier specs where they conflict. `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **160**.

Subagents: none in the colour sessions. In the lymphatic sessions, only the `content-writer` batches for the lymph nodes (spec §2.6, §6.2): pilot one batch first, run at most 3 at once, and record the tokens.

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

## Goal (the lymphatic sessions, spec §11 M20)

The third system, lymphatic, small on purpose: it proves the platform takes a third system and gives the stomach its spleen neighbour (QUESTIONS 155). It is built on three generic pieces, each tested on an existing layer or the fixture before it is used:

- **Brief entries (§6.1):** a kind may allow `bodyWords: { full, brief }`, and each file declares `entry: brief | full`. The old `{ min, max }` form stays valid. The panel drops the Functions list for a brief entry unless one is given. Validation checks the matching range.
- **Cavity precedence (§5.1):** `cavity: true` on the 7 cavity regions. When a structure passes the share test in a cavity and in a wall or limb that both admit its system, the cavity wins. Every region except `perineum` admits `lymphatic` and `cardiovascular`. `golden/regions.json` stays identical for every existing ID.
- **Region-target edges (§7.1):** `drains_lymph_from` may point at a body region key. A test shows that such an edge compiles and shows as a link that focuses the region.

**The lymphatic system:**
- one layer, `lymph_nodes` ("Lymphatic"), with a new code, Off by default, chunked as a single file, coloured `#afb4c8`;
- kinds `lymph_node` (one ID per node group, sided; inconstant ones get a badge) and `lymphoid_organ` (the spleen, the thymus as a no-mesh parent of its two lobes, the palatine tonsils);
- the mapping (`src/systems/lymphatic/mapping/generate_lymph_ids.py`), the build (high 70k, low 25k; the spleen not decimated), descriptors, edges (`part_of_lymphoid_organ`, `drains_lymph_from`, `lymph_adjacent_to`), adjacency (stomach ↔ spleen must be found), tier rules, panels, tree, search;
- content: about 6 full entries written in the main session, and about 55 brief lymph-node entries by `content-writer` (2 batches, pilot first).

**Nothing else changes:**
- existing goldens stay identical; new IDs' entries are written only with the user's approval;
- no regression with the new layer Off;
- main chunk ≤ 519.7 kB (§2.4).

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m19` at the #42 merge (`f269971`), `current` 20, this plan | none | `docs/HANDOVER-M19.md` | `m19` frozen, plan written | **Done** (2026-12-09) |
| DN | design | Generic per-structure colours: descriptor option, content table and resolver, lazy-chunk shipping, instance and ghost colours, Settings, legend strip, screenshot key, fixture proof | none | the request, part 1 | unit tests, the colours e2e and the fixture test pass; goldens identical | **Done** (2026-12-09). See DN notes |
| DO | design | The organ palette, the touching-pair rule and report (`npm run colours:report`), the nudges, the colour-vision test changes | none | the request, parts 2–4 | 0 failing pairs; `tests/colourVision.test.ts` passes with no threshold changed | **Done** (2026-12-09), waiting for approval. See DO notes |
| DP | routine | Report back with screenshots (`assets/audit/organ-colours/`); after approval, the omenta, STATUS §10 and `docs/ADDING-A-SYSTEM.md`, then ship | none | DN, DO | the user approves; docs updated; `/m20/` live | **Done** (2026-12-09): approved (palette, kidney), omenta added; see DP notes |
| (spec) | — | `SPEC-circulatory.md` added; this plan's lymphatic sessions | none | the user's spec | spec in the repo; sessions below | **Done** (2026-12-09) |
| DQ | design | Generic brief entries (§6.1): the `bodyWords` pair, `entry` in front matter, the panel and validation, tested on the fixture | none | §6.1 | tests pass; existing kinds and goldens unchanged | **Done** (2026-12-09). See DQ notes |
| DR | design | Generic cavity precedence (§5.1) and the new `admits` (every region but `perineum`); `cavity: true` on the 7 cavities | none | §5 | `golden/regions.json` unchanged; precedence tested | **Done** (2026-12-10). See DR notes |
| DS | design | Lymphatic audit and mapping (`generate_lymph_ids.py` → `content/lymph-ids.json`, `assets/mapping/lymph-to-id.json`), `build.json`, the build (§4.1) | none | §3, §4.1, HANDOVER §6 | 164 meshes mapped, every exclusion with a reason; models under budget; `check-models` passes | **Done** (2026-12-10); goldens approved and written. See DS notes |
| DT | design | Descriptors (layer, kinds, colour, tree, search, panels with the Inconstant badge), edge types, region-target edges, tier rules, adjacency (stomach ↔ spleen) | none | §3, §7.1–7.2, §9 | colour-vision passes; adjacency finds stomach ↔ spleen (closes QUESTIONS 155); region-target edge test | Done |
| DU | routine | Content: the full entries (main session), then the `content-writer` pilot batch of lymph nodes (brief), checked in full, brief fixed | pilot (1 batch) | §6.2 | `validate-content` passes; pilot tokens recorded | **Done** (2026-12-10); lymph goldens wait for DV. See DU notes |
| DV | routine | The remaining two lymph-node batches (A: thorax and abdomen, 43; B: pelvis and lower limb, 28; changed in DU, see its notes), synonyms, new goldens (the user's approval), full checks, `/m20/` | 2 batches | DU | goldens approved; exit criteria ticked | **Done** (2026-12-10): goldens approved; `/m20/` goes live with the merge. See DV notes |

## Exit criteria (the colour sessions)

- [x] Per-structure colours are generic: no organ or layer name outside `src/systems/**`; the fixture's widgets get theirs in `tests/fixture.test.ts`.
- [x] Draw calls unchanged; the table is in the organs' lazy chunk.
- [x] Every touching organ↔organ and organ↔membrane pair passes ΔE2000 ≥ 8 and ΔL* ≥ 6, as a test (`tests/colourVision.test.ts`) and in `npm run check` (`colours:report -- --check`).
- [x] Every swatch is held to the focus accent, hover outline, role tints and patterns, and the ghost and dimmed forms; no threshold weakened.
- [x] All goldens unchanged (none changed).
- [x] The user approves the palette and the screenshots (2026-12-09).
- [x] STATUS §10 and `docs/ADDING-A-SYSTEM.md` describe the option (step 15).
- [x] **Hosted copy is live and linked below**: `/m20/` (https://ajmarr04-ux.github.io/SkeletonViewer/m20/, frozen at `2b98cd5`, the #44 merge; confirmed live by the user 2026-12-10).

## Exit criteria (the lymphatic sessions, spec §11 M20)

- [x] The M19 freeze and handover (`m19` at `f269971`). `.claude/agents/` holds only `content-writer.md`: `mesh-auditor.md` and `verifier.md` are already gone.
- [x] Generic brief entries (§6.1) with tests; existing kinds unchanged (DQ).
- [x] Generic cavity precedence (§5.1); `golden/regions.json` unchanged (DR).
- [x] The lymphatic mapping, build, descriptors, edges, adjacency (stomach ↔ spleen found), region-target edges, content (the `content-writer` pilot and batches), panels, tree, search, colour.
- [x] New goldens approved (DS, DT, DV).
- [x] Main chunk ≤ 519.7 kB; no regression with the layer Off; registry isolation allowlist empty (DV: 508.5 kB; bench bones 9.8 fps, four layers 3.1, M19 8.0–9.1 and 2.6–2.9; `files` empty).
- [x] **Hosted copy is live and linked below**: `/m20/` (https://ajmarr04-ux.github.io/SkeletonViewer/m20/, frozen at `2b98cd5`, the #44 merge; confirmed live by the user 2026-12-10).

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

## DV notes

- **Batches A and B** (`content-writer`, in parallel, the DU brief unchanged): A 43 files (61,053 subagent tokens, 6 tool uses, 94 s), B 28 files (59,385 tokens, 7 tool uses, 87 s). Both validated. Every file was read by the main session; the sub-group files (iliac, inguinal, lacunar) were checked against TA2 and read correctly. Fixes:
  - the lateral aortic nodes list the three common iliac groups, which say they send lymph there (the chain both ways);
  - the intermediate lumbar nodes no longer receive the lateral aortic and lateral caval nodes (not standard); they drain the posterior abdominal wall to the lumbar trunks.
  Thirteen questions merged into QUESTIONS 167–168; 166 is the synonyms'.
- **Mirror:** 22 right-side files; `validate-content` 0 warnings (every lymph structure written), so `contentPending` is gone from the lymph nodes' content half.
- **Synonyms:** 14 lymph IDs (`content/synonyms.json`): thymus gland, tonsil, tonsillar node, Virchow's and Troisier's node, node of Rouvière, the axillary groups' old names (pectoral, subscapular, humeral, deltopectoral), Rotter's, epitrochlear, Calot's/Lund, para-aortic, Cloquet's/Rosenmüller. The search golden is unchanged.
- **Goldens:** dumped to scratch and compared by key: 96 `tiers` and 164 `panels` entries change, all lymph IDs; `search`, `urls`, `tree` and `regions` unchanged.
- **Main chunk** (`gzip -9` over `index` plus its modulepreloads): 508.5 kB, under 519.7 kB.
- `docs:tables` re-run (the lymph edge counts).
- **Goldens approved** by the user (2026-12-10) and written: `tiers.json` 96 lines, `panels.json` 164, nothing else. `npm run check` passes.
- **Playwright** (full suite, 233 tests): 231 passed, 2 failed on the same stale expectation: `End` in the sidebar tree was expected to land on `membranes`, but since DS the lymphatic system's rows come last. Fixed in `keyboard.spec.ts` (M19 organs pass) and `soft-sidebar.spec.ts` (keyboard pass through the roots); both pass on re-run.
- **Bench** (`npm run bench-container`, medians of 3): bones only 9.8 / 7.8 fps (median / 5th pct), the four musculoskeletal layers 3.1 / 2.1, draw calls 1 and 4; M19 8.0–9.1 and 2.6–2.9. No regression with the lymph layer Off.
- **`STATUS.md`** §1 and §2 brought up to date (1,414 structures in three systems, the lymphatic layer and kinds, the goldens). The phase's full STATUS and ADDING-A-SYSTEM update is M23's (spec exit list).

## DU notes

- **Lymphoid organs (main session):** `content/lymph/spleen.md`, `thymus.md`, `lobe_of_thymus_left.md`, `palatine_tonsil_left.md`; the right lobe and tonsil mirrored. Full entries with functions.
- **Examples for the brief:** `parasternal_nodes_left.md` (a sided node) and `subpyloric_nodes.md` (midline, inconstant), written in the main session, so they are out of DV's batches.
- **Plan change: 105 node files, not about 55.** The spec's estimate counted one side only; there are 53 left and 52 midline node IDs. So: the pilot P (head, neck, upper limb: 32), then in DV batch A (thorax and abdomen: 43) and batch B (pelvis and lower limb: 28). The item list is `docs/batches/DU/items.json`, the brief `docs/batches/DU/BRIEF.md`.
- **Pilot P:** 32 files, 58,921 subagent tokens (6 tool uses, 70 s). Validation passed. All 32 were read in full. Fixes:
  - the two deep cervical sub-groups: the anterior inferior jugular nodes had been written as superficial nodes on the anterior jugular vein (they are deep, on the front of the lower internal jugular vein); the lateral superior jugular node had drainage `[neck]`, now `[head, neck]` (QUESTIONS 162);
  - the intraglandular parotid nodes given their Latin;
  - the retropharyngeal nodes also drain the back of the nasal cavity and the soft palate;
  - the submandibular nodes list the facial and submental groups that the pilot's own files say send lymph to them.
  Six questions merged into QUESTIONS 162–165 (two kept as drafting notes).
- **Brief fixed for DV:** a paragraph on TA2 sub-groups (the iliac, inguinal and lacunar ones in batches A and B), chains listed both ways, organs with no ID (the reproductive organs, the larynx) and the abdomen, pelvis and lower-limb region keys, and a margin under the 35-word limit.
- **Generic fix: the mirror swaps sided region keys.** `makeOpposite` (`scripts/lib/content-files.ts`) mapped structure and joint IDs only, so a right node kept `forearm_left`, and `validate-content` failed on the mirrored files. It now also maps a region key with a side suffix to its twin; midline keys stay. Test: `tests/softContent.test.ts`. The organs' test builders now pass the region keys to `validateSoftContent` too, as `validate-content` does.
- **Goldens:** 72 `panels` entries (the 72 written files) and 30 `tiers` entries change, all lymph IDs; nothing else. As planned, they are written in DV with the user's approval, so `npm run check` fails only on the six tests that read them (golden tiers and panels, graphShip ×3, graphTiers).

## DT notes

- **Generic: region-target edges.** `EdgeTypeDescriptor.toRegion` lets an edge end on a body region key (fine or coarse). `compileGraph` takes the region keys (`CompileInput.regions`; `compileContentGraph` reads them from the volumes, `regionKeysOf`, only when a registered type sets `toRegion`), and refuses a region as a source or on any other type. `EntryCheck.isRegion` serves the kinds' checks. In the panel a region target is a link with `region: true` and the region's name; clicking it focuses the region (`selectLink` → `chooseRegion`, which clears the selection as the picker does; Back restores it). Tier views leave regions out: they are in no layer.
  - Tested on the fixture: the levers' `sits_in` (`tests/fixture.test.ts`: a coarse key accepted, an unknown key and a non-`toRegion` type refused, a region as source refused; the panel link), and the e2e "a region-target link focuses the body region".
- **Edge types** (`src/systems/lymphatic/edges.ts`): `part_of_lymphoid_organ` ("lobe of"; the thymus's lobes, from the ID table via the system's `sources`), `drains_lymph_from` (`toRegion`), `lymph_adjacent_to` (derived, symmetric). All three `shipsWithOwnSystem`: they ship in the lymphatic chunk only, so no existing chunk or golden entry changes.
- **Adjacency:** the lymphatic content half has its own `AdjacencySpec` (source `lymph_nodes`, every layer as target, 4 mm / 5 % / 4,000 samples; overrides `content/lymph/adjacency-overrides.json`, empty). 851 pairs. Every sanity check is found: spleen ↔ stomach (44 %, closes QUESTIONS 155), ↔ left kidney, ↔ diaphragm; thymus (left lobe) ↔ sternum; each palatine tonsil ↔ its superior pharyngeal constrictor. The organs' "Stomach ↔ spleen" absent row is gone from `REPORT-adjacency.md`; `adjacency-organs.json` is unchanged, so the stomach's own tiers and panel don't show the spleen until a planned golden change.
- **Decision: the front matter's `group` is the ID table's regional group** (the eight `LYMPH_GROUP_LIST` values), checked equal to it, not a free vocabulary; the tree is `byField` on the same field.
- **Decision: the Inconstant badge comes from the written entry.** The ID index codec carries no lymph-specific field (a platform contract), so `chrome.badges` reads `ctx.record.inconstant`, which the validator holds equal to the ID table. An unwritten inconstant node shows no badge until DU writes it.
- **Schemas** (`src/systems/lymphatic/schema.ts`): a node has `entry` (brief 12–35 or full 40–80 words), `group`, `drainsFrom` (at least one: a structure or a region, on its own side, not itself, not twice), `inconstant`, Functions optional and `fullOnly`; a lymphoid organ is full only, with `functions`, and its `parts`/`parent`/`partType` must equal the ID table.
- **Tiers** (`src/systems/lymphatic/tiers.ts`): a node, tier 1 "Show what it drains", tier 2 "Show neighbours" (+ `lymph_adjacent_to`). A lymphoid organ, tier 1 "Show close neighbours" (itself, its lobes or organ, and what it or its parts lie against, filtered to the lymphatic and organs layers), tier 2 "Show all neighbours" (every layer). The engine adds an organ's drawn parts with it (the stomach brings its mucosa).
- **Panels** (`src/systems/lymphatic/panel.ts`): node: Summary, Drains lymph from, Lymph drained by (omitted when empty), Lies against (by layer), Functions (full only), Clinical note. Lymphoid organ: Summary, Lobes, Lymph drained by, Lies against, Functions, Clinical note. The thymus has `parentOf` (`maxParts` 2), so nested selection works like the organs'.
- **Found:** three fixture e2e tests had counted three systems since DS (Layers panel headers, search chips, sidebar rows); updated to four.
- **Goldens:** 163 `tiers` and 164 `panels` entries change, all for lymph IDs (the placeholders' empty tiers and Summary-only panels replaced); `search`, `urls`, `tree` and `regions` are unchanged, and no existing ID's entry changed. Approved by the user and written (`npm run golden -- --write --force`); `npm run check` passes (1,111 tests).
- **Main chunk:** 508.8 kB (DS 507.9), under 519.7 kB.

## DS notes

- **Audit:** `src/systems/lymphatic/mapping/audit_lymph.py` (`npm run audit-lymph`, Blender; `--report-only` rewrites the report from the JSON) → `assets/audit/lymph.json`, `REPORT-lymph.md`. Collection 6 has 164 geometry objects and 128,353 triangles, as HANDOVER §6 says: 158 node meshes, 5 lymphoid organs (the thymus's two lobes, the spleen, both palatine tonsils) and 1 lettering mesh. Every mesh is closed. 19 names are bracketed (inconstant). Five objects are built by geometry nodes and audited from the evaluated mesh. Expected counts are asserted, so a new object fails the run.
- **Mapping:** `generate_lymph_ids.py` (`npm run lymph-ids`, no Blender) → `content/lymph-ids.json` (164 IDs: 158 `lymph_node`, 6 `lymphoid_organ`) and `assets/mapping/lymph-to-id.json`.
  - 163 meshes are mapped. The thymus is a no-mesh parent whose parts are its two lobes.
  - The one exclusion, the lettering mesh, has a reason.
  - Sides come from the `.l`/`.r` suffix only. Bracketed names become `inconstant: true`.
  - `group` is one of eight regional groups.
  - The nested sub-groups are separate IDs (QUESTIONS 160).
  - Tests: `tests/lymph-ids.test.ts`.
- **Decision: registered now, minimally (as M16 CQ did for the organs).** `build-models`, `check-models`, `regions` and `adjacency` all enumerate the registry. So DS registers the system `lymphatic` (no edge types or presets yet) and the layer `lymph_nodes`, with `contentPending: "M20 DU"` and placeholder kinds (Summary panel, name search). DT replaces the kinds, tiers and panels.
  - The layer: code `y`, `ghostOrder` 6 (the fixture moves to 7, its tree root to 6), colour `#afb4c8` with `dim` 0.4 (`future-colours.json` moves it to `registered`). The tree is `byField` on `group`. The kinds `lymphoid_organ` and `lymph_node` have `labelPriority` 12 and 13; the fixture's widgets move to 14–16.
  - `lymphatic` left `plannedSystems` here, not in DT.
- **Build:** `src/systems/lymphatic/lymph_nodes/build.json`, built with `npm run build-models -- --layer lymph_nodes --write-manifests`.
  - Output: `public/models/lymph-{high,low}.glb`, `assets/build/manifest-lymph_nodes.json`.
  - High: 69,902 triangles, 0.45 MB. Low: 24,920 triangles, 0.25 MB. Both pass `check-models` (max bounds drift 0.009 mm).
  - The file stem is `lymph`, because a stem can't contain `_`.
  - The spleen has weight 100, so it isn't decimated (1,330 triangles at both LODs, spec §4.1). The thymus's lobes and the tonsils have weight 2.
  - `minTris` is 60: the source's smallest blob is 168 triangles, and a 168 floor put the low LOD over budget.
  - `maxMiB` is 0.5 high and 0.3 low. `aoMinSpread` is 0.03: convex blobs barely occlude themselves (the AO spread is 0.044).
- **Generic fixes found by the second registered file stem:**
  - `DebugLayers.tsx` passed the layer ID to `layerUrl`; it now passes the descriptor's file.
  - The `modelVersions` and size tests now key by `fileStem`.
- **Adjacency: `AdjacencySpec.targets`.** Registering the layer made `adjacency-organs.json` stale: the organs would gain 39 pairs with lymph structures, changing 29 existing organs' tiers and panels.
  - The spec gives the lymph nodes their own `lymph_adjacent_to` (DT). So `targets` (default every layer) now scopes what a system measures against. The organs list the six layers of M17, and their file is byte-identical.
  - The 39 pairs include stomach ↔ spleen and mesocolon, left kidney and left suprarenal ↔ spleen, which is DT's check.
- **Regions:** `npm run regions` places all 164 new IDs. Precedence drops the walls and limbs for 93 of them, and no existing structure moves.
  - The pleural cavities' and thoracic wall's boxes misplaced the thymus and several thoracic, axillary and neck node groups (QUESTIONS 161).
  - The user chose (a): overrides for lymph structures. `content/regions/overrides.json` corrects 31 of them (31 regions added, 35 removed, a reason each), and the thymus inherits `mediastinum` from its lobes. Its policy comment now names lymph structures beside bones.
  - The overrides apply after precedence. A correction that leaves a cavity also drops the walls (the retrocaecal nodes keep `abdominal_cavity_lower` and `pelvis`); one that leaves only walls restores them (the axillary nodes take `thoracic_wall` and the shoulder).
  - The phone's Thorax at low is now 181,025 triangles (lymph nodes 8,858).
- **Goldens:** every difference is additive.
  - `tiers` and `panels` gain the 164 new IDs.
  - `search`: the "diaphragm" query also finds the superior and inferior diaphragmatic nodes.
  - `urls`: every state gains `lymph_nodes: "off"`.
  - `tree`: one new root row, so each top row's `size` goes from 8 to 9, and the new rows are appended.
  - `regions`: each region gains its `lymph_nodes` members.
  - No existing ID's entry changed. The user approved them, and they were written after the QUESTIONS 161 overrides (`npm run golden -- --write --force`). `npm run check` passes (1,096 tests).
- **Main chunk:** 507.9 kB (gzip -9 over `index` and its modulepreloads; M19 504.7 kB), under 519.7 kB.

## DR notes

- **Rule:** `cavityPrecedence` and `cavityMask` (`src/regions/membership.ts`, pure). `memberIndices` takes the mask as a fourth argument and applies the rule to the regions over the threshold, after `admits`: when one is a cavity, those that yield to cavities are dropped; the single-best fallback is never changed. `scripts/regions/membership.ts` and the fixture's `widgetsMembership` pass the mask; the report states the rule.
- **Decision: "wall or limb" is marked, not inferred.** The spec names only `cavity: true`. Reading "wall or limb" as "every region that isn't a cavity" would have moved 20 organs today (the trachea and oesophagus out of `anterior_neck`; the colon, ureters, bladder and others out of `pelvis`), breaking `golden/regions.json`. So the regions that yield carry `yieldsToCavity: true`: the three walls, the three back regions, the perineum and the 20 limb regions (27). The head, neck and bony `pelvis` carry neither flag and are never dropped. Making the neck or the pelvis yield would be a golden change: they admit every system, so the organs they share with a cavity today would leave them.
- **Admits:** every region with an `admits` list gains `lymphatic` and `cardiovascular`, except `perineum` (spec §5); regions without the list already admit every system. Neither system is registered yet, so `regions.json` gains `plannedSystems: ["lymphatic", "cardiovascular"]`: `checkRegionsFile` accepts those names, and fails when one is registered (take it out then: DT for `lymphatic`, M21 for `cardiovascular`) or admitted nowhere. The unknown-system check is otherwise unchanged.
- **Checks:** `cavity`/`yieldsToCavity` on fine regions only, `true`, never both; copied through `expandRegions` and `resolveRegions` into `region-volumes.json`.
- **Unchanged:** `located-in.json` changed only its `sourceHash` (and the fixture's copy likewise, regenerated); the region volumes changed only in `admits` and the flags; every golden identical. A test recomputes all 1,175 meshed structures from their stored shares with and without precedence and gets the same regions; another shows the rule working on real data (the ascending colon's vertices, as a lymphatic structure, drop the walls and the right hip and keep `abdominal_cavity_lower` and `pelvis`).
- **Tests:** `tests/regionMembership.test.ts` (the rule, `memberIndices`, admits on both sides, vertices, the real data), `tests/regionVolumes.test.ts` (`plannedSystems`, the flags, the committed file's flags and admits).

## DQ notes

- **Generic:** `src/content/entryLength.ts` (pure, no zod): `BodyWords` = `{ min, max }` or `{ full, brief }`; `summaryLengthErrors` (a pair-form kind's file must declare `entry`; a one-range kind's file may not be `brief`; the summary held to its entry's range; the one-range error line is word for word M8's); `entryOf` for the panel. `KindContent.bodyWords` takes either form; `validate-content` (`softValidate.ts`) calls `summaryLengthErrors`. A schema that allows brief entries adds `entry: entryField` (`src/content/schema.ts`).
- **Panel:** `fullOnly?: true` on a `text` or `list` section: left out of a brief entry's panel unless its field is given (the spec's "Functions unless one is given"). The model names no field: the lymph node kind will mark its Functions `fullOnly`. An unwritten entry isn't known to be brief, so it keeps every section.
- **Fixture:** the levers take `{ full: 1–40, brief: 1–12 }`, `entry` and an optional `uses` list (a full-only "Uses" section on their panel): lever 1 full with uses, lever 3 brief with uses, levers 2 and 4 brief without. `tests/fixture.test.ts` (ranges, the four error lines, the schema, the panel) and `tests/e2e/fixture.spec.ts` (Uses shown for lever 1, absent for lever 2).
- **Unchanged:** every existing kind keeps its one range; goldens identical; the bones' validator (`bones/validate.ts`) untouched.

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
