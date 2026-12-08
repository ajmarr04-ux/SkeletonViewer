# Milestone 17 Plan: Organs — descriptors, relationships and content (Organs spec, M17)

Source of truth: `SPEC-organs.md` §2 (hard rules), §3 (kinds), §6 (relationships), §7 (content and UI), §9 (budgets), §10 (validation), §11 (M17) and §13 (working rules). The earlier specs, `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. The organs go in by following `docs/ADDING-A-SYSTEM.md` steps 3–10 and 14–18; every place it is wrong or incomplete goes in the session notes (M19 fixes the doc). QUESTIONS start at **154**.

## Goal

The organs system's **meaning**: the relationships, the content, and the UI that reads them. M16 registered the system minimally (placeholder panels, no edge types, no tier rules, name-only search, a flat tree). M17 adds:
- the six edge types of spec §6.1;
- a **generic `npm run adjacency`** that measures which structures lie against each organ (spec §6.3);
- the tier rules of spec §6.2;
- the full front matter schemas and the content of all 112 IDs (88 written by hand, 24 mirrored);
- the panel sections, the tree by organ system, the presets, the search fields, the labels and the duct shade (spec §7.2–7.3).

**The musculoskeletal side doesn't change.** Every existing ID's entry in all six goldens stays identical (spec §2.3), with one exception that needs approval: a musculoskeletal search query's top 10 may now include organs, and any such change is listed for the user. Organ neighbours never appear on bone or muscle panels or tiers in this phase (spec §6.3, §12). With the organ layers Off there is no regression; the main chunk stays at or under 509.5 kB (M16: 497.0 kB).

Out of scope: cross-sections and the "Thorax in section" preset (M18); device benches, the 2.0 M budget decision, stencil caps, axe and keyboard passes on the new UI, and the `STATUS.md` and `ADDING-A-SYSTEM.md` rewrites (M19).

## What exists already (M1 to M16)

- **IDs and meshes.** `content/organ-ids.json`: 112 IDs, 103 with a mesh.
  - Organs layer, by kind: `organ` 30 (8 without a mesh: the lungs, liver, colon, pharynx parents; ileum, rectum, anal canal), `organ_part` 29 (the caecum has no mesh), `duct` 38, `gland` 10.
  - Membranes layer: `membrane` 5.
  - By side: 53 midline, 28 left, 31 right. 24 right-side IDs have a left twin and are mirrored. 7 right-side IDs have no left twin (the middle lobe, the intermediate and middle lobar bronchi and four segmental bronchi), and 4 left-side IDs have no right twin (the lingular and two combined segmental bronchi). Those 11 are written by hand.
  - `group` = organ systems, primary first: respiratory 39, digestive 52, urinary 7, endocrine 10, and 4 respiratory-and-digestive (the pharynx and its parts).
- **Descriptors (M16 CQ, decision 1).**
  - `src/systems/organs/`: `system.ts` (no presets), `edges.ts` (empty), `content.ts`, `placeholder.ts` (`placeholderKind`: a Summary section, name-only search, no tiers) and `schema.ts` (`placeholderSchema`, 40–80 words).
  - Each layer's `layer.ts`, `content.ts` and `build.json`.
  - Codes: `o` organs, `p` membranes. Colours: organs `#bea5a5` with `dim` 0.4; membranes `#8faae0`, chosen in CQ by the colour-vision test (spec §7.3's starting cream failed) and recorded in `tests/fixtures/future-colours.json`.
  - **The colour-by-region pause is already in place**: `pausesRegionColours` (registry, keyed on the system), read by `drawnColourMode` (M16 CQ).
- **Regions.** The organs' `located_in` (M16 CS): 4 structures without a mesh have no region (ileum, caecum, rectum, anal canal), because membership inherits through tier-1 neighbours and the organs have no tier rules yet.
- **Platform pieces M17 can use as they are:**
  - the tier engine (`follow`, `self`, `tier`, `filter`; `from`, `order`, `exclude`, `parts`, `requires`);
  - nested part selection (`parentOf`);
  - system content `sources` (as `located_in`);
  - `byKind` and `regionCompartment` tree builders;
  - per-layer search indexes and filter chips;
  - label priorities with the focus layer winning ties;
  - context dimming (`colour.dim`);
  - the budget governor, which already caps everything-on to low on desktop (M16 CT).
- **Platform pieces M17 needs and doesn't have** (decisions 3–5):
  - a transitive tier step;
  - a tree grouped by a field;
  - presets that isolate a group;
  - the adjacency script.
- **Goldens** cover 1,250 IDs. An extra key or any difference fails `npm run check`.

## Progress

Session kinds: **design** = strong model; **routine** = Sonnet is fine. **No subagents** (spec §2.6, WORKFLOW_NEW §3): 112 IDs, of which 88 content files are written by hand, under the 100-item threshold, and spec §7.1 says the main session writes them in sessions of about 40. Session IDs continue from M16 (CU onwards; after CZ come DA and DB).

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | design | Freeze `m16`, `current` 17, this plan (step 0) | none | `SPEC-organs.md` §6–7, §11 | `m16` frozen at `a239e9c`, plan written | **Done** (2026-12-03) |
| CU | design | The three generic platform extensions: a transitive tier step, the `byField` tree builder, presets that isolate a group; each proven on the fixture (step 1) | none | decisions 3–5 | unit tests pass; all goldens unchanged | **Done** (2026-12-04). See "CU" notes |
| CV | design | Generic `npm run adjacency`: script, lib, report with the spec's sanity checks, overrides file, `-- --check` in `npm run check`; run for the organs (step 2) | none | decision 6 | `assets/build/adjacency-organs.json` and `REPORT-adjacency.md` committed; missing expected neighbours in QUESTIONS; goldens unchanged | **Done** (2026-12-04). See "CV" notes |
| CW | design | The organs' relationships, authoring side: six edge types, full schemas and edge extractors per kind, the adjacency edges as a system source, `docs:tables` (step 3) | none | CV | `validate-content` passes with the content folders empty; goldens unchanged | **Done** (2026-12-04). See "CW" notes |
| CX | design | The organs' runtime descriptors: tier rules and wording, panel sections, tree, presets, search fields, label priorities, duct shade; `npm run regions` again (step 4) | none | CU, CW | colour test passes; goldens differ on organ IDs only (decision 2) | **Done** (2026-12-04). See "CX" notes |
| CY | routine | Content: the respiratory system, 30 files and the mirror (step 5) | none | CX | `validate-content` passes for them; goldens differ on organ IDs only | **Done** (2026-12-05). See "CY" notes |
| CZ | routine | Content: the digestive system, 42 files (step 6) | none | CX | the same | **Done** (2026-12-05). See "CZ" notes |
| DA | routine | Content: the urinary and endocrine systems and the membranes (16 files), the synonyms (step 7) | none | CX | every organ ID has a file; `validate-content` warns no more; **checkpoint: every new golden entry and any musculoskeletal search change** (decision 2) | **Done** (2026-12-05): approved. See "DA" notes |
| DB | design | Labels: the topmost visible structure wins, generically (step 8) | none | decision 10, CX | layout tests pass; label layout cost within today's; **checkpoint: before-and-after screenshots** || ✅ 2026-12-05 |
| DC | routine | Wrap-up: the organ e2e, full checks in a fresh clone, Playwright, `perf-load`, bench, main chunk, notes, `/m17/` (step 9) | none | everything above | exit criteria ticked; `/m17/` live | **Done** (2026-12-05; `/m17/` live, confirmed 2026-12-06). See "DC" notes |

Triggers: "begin session CU" to "begin session DC". Every session follows `docs/WORKFLOW_NEW.md` §7: read `docs/HANDOFF.md` and this file, do the one serial task, end with `npm run check`, commit, push to the session branch, tick the row, write `docs/HANDOFF.md`, and stop. None of them needs Blender (the adjacency reads the committed models).

**Order:** CU and CV are independent (either first). CW needs CV (its system source is CV's file). CX needs CU and CW. CY, CZ and DA need CX, and run in any order (DA last of the three: it holds the golden checkpoint). DB needs CX. DC last.

**User checkpoints**
- **Decisions 1 to 11 below.** The user answered 2 (one golden checkpoint, at DA), 6 (adjacency: best judgement) and 10 (labels: the topmost visible structure) at the start of CU.
- **DA: every new golden entry**, and separately **every changed musculoskeletal search query** (spec §2.3).
- **DB: before-and-after screenshots of the label rule.**
- **Any change to an existing musculoskeletal ID's golden entry**, other than an approved search change, stops the session that caused it.

## Exit criteria (from `SPEC-organs.md` §11, M17)

- [x] System, edges, both layers' runtime and authoring halves, registry lines (CW, CX; the registry lines exist since M16 CQ).
- [x] Generic `npm run adjacency`, its report and its sanity checks (CV).
- [x] All content written and validated; synonyms (CY, CZ, DA).
- [x] Panels, tree, presets, search, labels (DB: the topmost visible structure); colours (membranes colour chosen and tested in M16 CQ; the colour-by-region pause in place since M16 CQ; the duct shade) (CX).
- [x] New goldens approved; existing goldens unchanged (DA).
- [x] No regression with the organ layers Off: unit and e2e tests, `perf-load`, bench parity, main chunk ≤ 509.5 kB (DC).
- [x] `tests/registryIsolation.test.ts` passes with an empty file allowlist; nothing organ-specific outside `src/systems/organs/**`, `content/organs/`, `content/membranes/` and the build files (spec §2.1).
- [x] **Hosted copy is live and linked below** (an extra requirement for every milestone). `/m17/`: https://ajmarr04-ux.github.io/SkeletonViewer/m17/

## Decisions made in this plan (say if any should change)

1. **Relationships before content, authoring before runtime.**
   - CW writes the full schemas, the edge types and the extractors with the content folders still empty, so `validate-content` checks every content file from its first line.
   - CX then switches the runtime from the placeholder to the real tiers, panels, tree and search, so each content session sees its files in the real panel.
   - The cost: CX's goldens are approved with placeholder text in the panels, and every content session changes them again (decision 2).
2. **One golden checkpoint, at the end of DA** (the user's choice at the start of CU; the plan proposed one per session).
   - CU, CV and CW must leave the goldens unchanged and end fully green.
   - CX, CY and CZ end green **except for the golden comparison**, whose differences must all be organ-system IDs. Each of them runs `npm run golden`, checks that no musculoskeletal ID's entry changed, and says so in its notes and handoff. A musculoskeletal difference stops the session.
   - **Musculoskeletal search changes** (spec §2.3: a query's top 10 may now include organs) are listed by CX and approved at DA's checkpoint with the rest.
   - DA ends with `npm run golden`, the differences grouped by file and ID, and `--write --force` only after the user approves; then `npm run check` passes in full again.
3. **A transitive tier step** (spec §6.2: a duct's tier 2 is "its whole branching tree", and the engine has no such step).
   - A generic `transitive?: true` on a `follow` step: follow the named edge types repeatedly from what each round reached, until nothing new is found (cycles are safe).
   - Unit tests are in `tests/graphQuery.test.ts` on a synthetic graph and on the fixture.
   - Reason recorded per the platform rule: the alternative, a derived edge per ancestor and descendant, would put about 1,000 edges in the organs chunk to say what four lines of the engine say.
4. **A generic `byField` tree builder** (spec §7.2: "Organs root grouped by organ system → organ → parts").
   - `regionCompartment` needs a hand-written hierarchy file that would repeat the ID table's `group`.
   - `byField` groups a layer's structures by an ID row field (`group`), listing a structure under every value it has (the pharynx under Respiratory and Digestive). Parts stay under their structure; values are ordered and labelled by the spec.
   - It is proven on the fixture (a field on the widgets) and by a unit test. The organs use it on `group`; the membranes keep `byKind`.
   - The group keys (`organs.respiratory`, …) are tree groups, so `grp=` isolates them like any group.
5. **Presets can isolate a group** (spec §7.2: Respiratory, Digestive, Urinary and Endocrine are "organs On, isolated as a group").
   - A generic optional `group` on `PresetDescriptor`: the preset sets its modes, then isolates that tree group (`grp=`), announced as one action.
   - It is tested on the fixture.
   - The organs system's presets: Organs (organs On, membranes Off), Respiratory, Digestive, Urinary, Endocrine. "Thorax in section" is M18's.
6. **Adjacency** (spec §6.3) is a generic script over the committed high-LOD models, with no Blender.
   - **Files:** `scripts/adjacency/compute.ts`, its lib `scripts/lib/adjacency.ts`.
   - **Source layers:** named by the system's content half (`adjacency: { sources: [layers], out }`), so the script names no layer.
   - **Measurement:** each source structure's vertices are sampled (all, up to 4,000 per structure, evenly strided). A structure on **any** layer becomes a neighbour when its surface lies within **4 mm** of at least **5 %** of the samples (three-mesh-bvh `closestPointToPoint`). An organ–organ pair is measured both ways and kept if either way passes. The edge carries the larger share and the minimum distance.
   - **Outputs:** `assets/build/adjacency-organs.json` and `REPORT-adjacency.md`, with the spec's sanity checks as a table of expected pairs and their measurements.
   - **Overrides:** `content/organs/adjacency-overrides.json` (add or remove a pair, one-line reason each).
   - **Checks:** `adjacency -- --check` is added to `npm run check`. Tested on the fixture's widgets (two boxes 3 mm apart are neighbours, 10 mm apart are not).
   - **Missing pairs:** an expected neighbour that's missing (for example the stomach ↔ spleen, which isn't built) gets a QUESTIONS entry, never an override from memory.
   - **Quantisation:** the committed models are quantised; the high LODs are used, and their measured drift (the build reports, `check-models`) is far inside 4 mm.
7. **`adjacent_to` reaches the musculoskeletal side only as an edge, never as a tier or a panel row.**
   - The edges ship in the organs chunk (lazy), so they load with the organs layer or the first search.
   - The bone and muscle rules don't name the type, so their tiers can't change, and the goldens prove it.
   - A bone's panel has no section that reads it.
8. **Content** (spec §7.1).
   - Three routine sessions by organ system (30, 42 and 16 files, plus the synonyms), written by the main session; the shared fields and the per-kind fields and word counts follow the spec's table.
   - `reviewed: false` throughout. Every fact the content asserts as a relationship (`parts`, `continuousWith`, `drainsInto`, `branchesFrom`, `covers`) must agree with the ID table and the mapping; the CW validator checks the targets exist.
   - Uncertain anatomy goes to QUESTIONS from 154. The 11 one-sided bronchi and lobes are written by hand; the 24 twins come from `content:mirror`.
   - The caecum, ileum, rectum and anal canal get content and the "No 3D model" note, like the wisdom teeth.
9. **Regions are re-run in CX.** With tier rules in place, the four structures without a mesh can inherit regions through their tier-1 neighbours (M13 BL), so `npm run regions` is re-run and their `regions.json` golden entries are part of CX's checkpoint. If one still has none, it is listed, not forced.
10. **Labels: the topmost visible structure wins** (spec §7.2 says "organs take label priority over muscles when the organs layer is the focus layer"; the user asked, at the start of CU, for a rule that labels the structure actually visible).
    - Today a label is placed by priority and size, with the focus layer winning ties within 10 %, whether or not its structure is hidden behind another drawn structure. With organs inside the ribs and muscles, that labels what can't be seen.
    - The rework is generic and gets its own design session, **DB** (labels), after CX:
      - a label candidate counts only if its structure is visible at its anchor: the first solid surface along the camera ray to the anchor belongs to that structure, or every surface in front of it is ghosted;
      - among visible candidates, the existing priority and size rules apply;
      - the visibility test reuses the pick BVHs and runs only at rest, so the measured label layout cost (`LABELS=1 npm run bench-container`) stays within today's.
    - Unit tests on the pure layout; an e2e check on a thorax view with organs, ribs and muscles drawn (organs ghosted under solid muscles: the muscles are labelled; muscles ghosted: the organs are).
    - Any change to which labels the musculoskeletal views show is a visible change, not a golden one (labels aren't in the goldens); DB shows before-and-after screenshots of three views for the user.
11. **The duct shade** (spec §7.3) is `shades.duct` on the organs layer if a shade passes `tests/colourVision.test.ts` against every colour it can meet; otherwise ducts use the organ colour and the note says why. It is chosen in CX.

---

## Step 0 (handover): freeze `m16`, plan M17

`deploy/pages.json`: `m16` frozen at `a239e9c` (the merge of ajmarr04-ux/SkeletonViewer#37), `current` 17. `/m16/` confirmed live by the user; ticked in the M16 plan, README row 16 updated, row 17 added. This plan.

## Step 1 (CU): generic platform extensions

Decisions 3, 4, 5. Each one in `src/graph/` or `src/tree/` or the preset code, typed in `src/systems/types.ts`, proven on the fixture and by unit tests, named nowhere for organs. All goldens unchanged; the fixture e2e still passes (run the fixture project in the background).

## Step 2 (CV): adjacency

Decision 6. Script, lib, report, overrides, `--check`, fixture test; the organs' file and report committed; the sanity table read and every missing expected neighbour in QUESTIONS.

## Step 3 (CW): relationships, authoring side

Spec §6.1 edge types in `src/systems/organs/edges.ts` (labels must not collide with the musculoskeletal ones). Per kind in the layers' `content.ts`: the spec §7.1 schema (replacing `placeholderSchema`), `bodyWords`, the `edges` extractor. The system content half: the adjacency file as a source (as `located_in`). `validate-content` checks the relationship targets exist and their kinds make sense (a `branchesFrom` target is a duct or an organ; `covers` targets are organs or parts). `docs:tables`. Goldens unchanged.

## Step 4 (CX): runtime descriptors

Spec §6.2 tier rules with `wording`, spec §7.2 panel sections, the `byField` tree, the five presets, search fields (`name`, `common`, `synonyms`, `latin`) and the noun, label priorities, the duct shade. `npm run regions`. Unit tests for the organ tiers on a few IDs (a lobe, a segmental bronchus, the thyroid, the pleura). `npm run golden`: differences on organ IDs only, musculoskeletal search changes listed for DA (decision 2).

## Steps 5–7 (CY, CZ, DA): content

Spec §7.1. Each session: write its files, `npm run content:mirror`, `npm run validate-content`, read a few panels in a `vite build` + `vite preview` page, `npm run golden` (organ IDs only). DA adds the synonyms of spec §7.1, ends with no "content pending" warning, and holds the golden checkpoint (decision 2).

## Step 8 (DB): labels

Decision 10. The visibility rule in `src/scene/labels.ts` and `LabelProbe`, generic; layout unit tests; the thorax e2e; label layout cost measured before and after; screenshots for the user.

## Step 9 (DC): wrap-up

- **The organ e2e of spec §10** (without the section part, which is M18's): organs On → click a lobe → the lung is selected → click again → the lobe → Show connections → Show neighbours (the diaphragm and ribs appear with bones and muscles On) → Back ×3.
- **Checks:** `npm run check` in a fresh clone (`node_modules` symlinked); Playwright, both projects, in the background with a log grep; `perf-load` and `bench-container` against M16 (organs Off for parity; `EVERY=1` for organs On); the main-chunk size.
- **Notes:** the ADDING-A-SYSTEM findings collected in these notes; a short M17 note in `STATUS.md`.
- **Hosting:** the `/m17/` snapshot and the README link.

---

## Session notes

### Handover (2026-12-03, design)
- M16 merged as `a239e9c` (ajmarr04-ux/SkeletonViewer#37); `/m16/` live (the user confirmed). Frozen in `deploy/pages.json`, `current` 17.
- Counted from `content/organ-ids.json` for the content sessions: files to write by hand per organ system are respiratory 30 (organ 4, part 6, duct 20), digestive 42 (organ 18, part 19, duct 5), urinary 4, endocrine 7, membranes 5. That's 88, plus 24 mirrored.
- Found while planning: the colour-by-region pause (spec §7.3) and the membranes colour were already done in M16 CQ, so they're no longer M17 tasks. The tier engine has no transitive step, and presets can't isolate a group (decisions 3, 5).

### CU (2026-12-04, design)
- **The user's answers to the plan:** decision 2 → one golden checkpoint, at the end of DA; decision 6 → best judgement, no mistakes; decision 10 → rework the label rule so the topmost visible structure is labelled. The plan was updated:
  - decision 2 rewritten; decision 10 rewritten;
  - a new design session **DB** (labels), so the wrap-up is now **DC**;
  - the checkpoint list and exit criteria follow.
- **Transitive tier step** (decision 3): `transitive?: true` on a `follow` step (`src/graph/types.ts`, `src/graph/query.ts`).
  - Round after round from what the last round reached, each round in the step's order; the source never counts as found; cycles end the walk; parts are expanded in the output but never walked from; `exclude` applies as for a plain step.
  - 5 tests in `tests/graphQuery.test.ts` on a synthetic tree with a cycle and a part.
  - **On the fixture:** the widgets' tier 2 was worded "its whole gear train" but followed the meshing one step past tier 1. It is now transitive, so the wording is true. Spring 1 and gear 1 now reach gear 4 (`tests/fixture.test.ts`); gear 2's tier 2 and the fixture e2e are unchanged.
- **`byField` tree builder** (decision 4): `src/tree/byField.ts`, `ByFieldTreeSpec` in `src/systems/types.ts`, wired in `src/tree/build.ts`; `TreeEntry.group` typed in `src/tree/leaves.ts`.
  - It groups a layer's rows by an ID table field (one value or a list): a structure is listed under each value, in the spec's order then table order.
  - Parts stay under their structure and are never listed at the top, so it avoids the `byKind` double listing noted in M16 CQ.
  - A structure with no value goes under `other`, or the build fails; an unlisted value fails the build (catches typos).
  - Tests: `tests/treeByField.test.ts`, synthetic rows plus the fixture's widget rows grouped by `kind`. The fixture's own tree stays `byKind`.
- **Presets that isolate a group** (decision 5): `PresetDescriptor.group` (`src/systems/types.ts`).
  - `applyLayerPreset` (now async, synchronous for a preset without a group) loads the group's tree chunk if needed, sets the modes, then isolates the group and frames it once its layer shows.
  - `presetOf(modes, grp)`: a preset with a group matches only while its group is isolated, and wins over a layers-only preset with the same modes. A preset without one matches whatever is isolated, as before; the Layers panel passes the store's `grp`.
  - The composer says the group preset's own message instead of the isolation message when both change in one action, however many layers changed (`layersAnnouncement`'s new `grp` argument, passed only when the isolation changed).
  - Side effect: isolating a preset's group from the sidebar with its layer Off also matches that preset, so it is announced and pressed as the preset (the same state).
  - **On the fixture:** a demo preset "Gears" (bones and widgets on, `widgets.gear` isolated); unit test in `tests/fixture.test.ts`; e2e in `tests/e2e/fixture.spec.ts` (URL, isolation, solid widgets, pressed state, one message, another preset leaves the group isolated).
- **Checks:**
  - `npm run check` passes; Vitest 973 tests, all six goldens unchanged.
  - Playwright: fixture project 11 passed; app `layers.spec.ts` and `announce.spec.ts` 22 passed.
- **Docs:** `STATUS.md` §2 (the fixture), §4 (`presets`, `tree`) and §9 (tier steps); CLAUDE.md rows for the tree builders, the tier engine and the Layers panel.
- **ADDING-A-SYSTEM finding:** a new system should know these three exist (step 5: tree builders and presets; tier rules' steps). M19 adds them to the doc.

### CV (2026-12-04, design)
- **The script** (decision 6): `scripts/adjacency/compute.ts` (`npm run adjacency`, `-- --check` in `npm run check`), lib `scripts/lib/adjacency.ts`, and `readNodeMeshes` in `scripts/lib/glb-points.ts` (world triangles per named node, as `readNodePoints` reads the vertices; fails on a non-triangle primitive).
  - Generic: `SystemContent.adjacency` (`src/systems/contentTypes.ts`) names the source layers, the edge file, the report, the overrides file, the thresholds (4 mm, 5 %, 4,000 samples, each with that default) and the report's sanity `checks`. The script names no layer, kind or ID, and checks that each source layer is registered and belongs to its system.
  - Measurement: as decided. A structure without a mesh is read as its parts in the checks (the lungs, the liver); the edge file holds structures with a mesh only (CW's tier rules reach a whole through its parts, spec §6.2).
  - **One judgement call:** a structure and its own part (the stomach and its mucosa, a kidney and its renal pelvis, the soft palate and the uvula) are not measured: the mucosa lies 1 mm inside the stomach wall, so the pair would always pass and say nothing the `parts` relation doesn't. Sibling parts *are* measured (the lobes of a lung, the liver segments), since lying against each other is real.
  - The edge file: one pair per line, `a` before `b` in ID order, `share` (the larger way), `minMm`, and `ways` (each measured way: [share, minMm], keyed by the structure whose samples were measured), so CW can read either direction; overrides marked `override: "add"`. `sourceHash` of the overrides file, so `--check` says which input changed.
  - The report: settings, the sanity table (for a missing pair, the nearest miss measured whatever the thresholds: share within 4 mm and the closest distance), pairs per layer, source structures without a neighbour, overrides, every source structure's neighbours by layer.
  - Overrides `content/organs/adjacency-overrides.json` (`{a, b, reason}` in `add`/`remove`): a pair needs a source structure, known IDs and a reason, and must change something; problems are listed and fail the run.
- **The organs' run:** 103 source structures against 1,175 meshes, **818 pairs** (327 between organs-system structures; 126 to bones, 6 cartilage, 23 ligaments, 336 muscles), about 5 s. Left and right agree closely throughout (the source is mirrored).
  - Sanity checks: lungs ↔ diaphragm (44 % left, 49 % right inferior lobes), lungs ↔ ribs (ribs 3–8 left, 2–8 right, 6–11 %), kidneys ↔ psoas major (23 %, 36 %), liver ↔ diaphragm (all eight segments, 10–50 %), thyroid ↔ trachea (15 %): **found**.
  - **Missing:** kidney ↔ quadratus lumborum, both sides (nearest 15.3 mm left, 22.2 mm right: the source leaves the room for the renal fat and fascia) → **QUESTIONS 154**, default no edge. Stomach ↔ spleen: absent as the spec expects (not built) → **QUESTIONS 155**.
  - `pineal_gland` has no neighbour (the brain isn't built). Not an expected pair, so no question; its tier 1 and 2 will hold no `adjacent_to` until the nervous system is built.
- **Tests:** `tests/adjacency.test.ts` (10) on the fixture's widget boxes (`boxMesh` exported from `tests/fixtures/systems/demo/widgets/generate.ts`): 3 mm apart neighbours (share 50 %, the facing corners; min 3 mm), 10 mm apart not, a face offset sideways still 3 mm (surface, not vertices), two sources measured once each way, a pair kept when only one way passes, skipped pairs, the probe, sampling, overrides and their errors.
- **Checks:** `npm run check` passes; goldens unchanged (nothing at run time reads the file until CW and CX).
- **Docs:** CLAUDE.md key-file row; `STATUS.md` §4 (`SystemContent.adjacency`) and §6 (Adjacency).
- **ADDING-A-SYSTEM finding (for M19):** a system that wants geometric neighbours sets `adjacency` in its content half and commits the edge file; its overrides file must exist (it may be empty).

### CW (2026-12-04, design)
- **QUESTIONS 154 answered (b)** at the start of the session: both kidney ↔ quadratus lumborum pairs are in `content/organs/adjacency-overrides.json` with the reason; the report marks them "added by hand (override)". 820 pairs.
- **Edge types** (`src/systems/organs/edges.ts`, spec §6.1): `part_of_organ` (has organ part), `branches_from` (gives off), `drains_into` (receives), `continuous_with` (symmetric), `covers` (covered by), `adjacent_to` ("lies against", symmetric, derived). No step name repeats a musculoskeletal one (the index throws otherwise; tested).
- **Schemas** (`src/systems/organs/schema.ts`, spec §7.1), replacing M16's placeholder; both layers' `content.ts` use them. `contentPending` stays until DA.
  - Shared fields as for every kind; `latin` nullable (the ID table has none yet).
  - **Judgement call:** `organSystem` is a list, primary first, and must equal the row's `group`: the pharynx and its parts are respiratory and digestive (QUESTIONS 148), which a single value can't say. A gland's is exactly `[endocrine]`.
  - `parts` (as a set), `parent` and `partType` must equal the ID table's; a part's parent must be an organ that lists it. The part types (`lobe`, `segment`, `layer`, `portion`, `band`) are a constant in the authoring half; CX may move them to the kind's `partTypes` if the panel needs them.
  - Relationship targets: they exist and aren't on the other side (the shared `ref`), aren't the entry itself, aren't listed twice, and are of a kind that makes sense: `continuousWith` and `drainsInto` an organ, part or duct; `branchesFrom` a duct or an organ (plan step 3); `covers` an organ or a part.
- **Extractors:** `part_of_organ` from the part to its organ, written from both the organ's `parts` and the part's `parent` (the compiler keeps one, so either file alone is enough); the rest as written. Glands declare no edges of their own (their tiers are `adjacent_to`).
- **`adjacent_to`** comes from a **system rule** (`adjacentTo`, `src/systems/organs/content.ts`) that reads the committed adjacency file, not from a `source` as the handoff put it: the spec marks the type derived, and the compiler only accepts a derived type from a rule, so a front matter field can never write it.
- **Shipping (decision 7):** a symmetric edge ships with both endpoints' chunks, so an organ ↔ bone pair would have gone into the main chunk and a muscle pair into the muscles chunk. A generic flag on the edge type, `shipsWithOwnSystem` (`src/graph/types.ts`), with `edgeTypeShipLayers` (registry) and an `onlyIn` option on `shipEdges`, keeps it in the organs system's chunks. Measured with `vite build` against the CV commit: the main chunk is the same size (1,748.42 kB, gzip 489.51 → 489.53 kB, the registry's new descriptors), the bones', muscles', ligaments' and cartilage chunks are byte-identical; the organs content chunk grows 0.08 → 10.3 kB and the membranes' 0.08 → 2.4 kB.
- **Tests:** `tests/organContent.test.ts` (10: one valid file per kind against the real content, the ID-table checks, the target checks, strictness, the extracted edges, unique labels, `adjacent_to` = the committed file and written only by the rule); `tests/graphShip.test.ts` (the `onlyIn` rule on a fixture, the real graph's main chunk holds no `adjacent_to`); `tests/graph.test.ts` allows a system with every layer `contentPending` to have no authored edges yet; two fixture stubs give the adjacency file.
- **Checks:** `npm run check` passes (995 tests); goldens unchanged; `validate-content` passes with the folders empty (112 warnings, as before); `docs:tables` rewritten (20 types, 21,059 edges); app and fixture builds pass.
- **ADDING-A-SYSTEM findings (for M19):** a computed edge type that reaches another system needs `shipsWithOwnSystem`; a derived type fed from a file is a system `rule` that reads it; tests that compile the graph from stub JSON must stub every file a system rule reads.

### CX (2026-12-04, design)
- **Runtime descriptors** replace M16's placeholder kinds (`src/systems/organs/placeholder.ts` removed): `tiers.ts`, `panel.ts`, `systems.ts` (the organ systems and part types with their labels; the schema's constants now come from it), `search.ts`, both `layer.ts`, presets in `system.ts`.
- **`part_of_organ` from the ID table:** the CW handoff said parts expansion uses the ID table; it uses graph edges (`tierContext.partsOf` follows `parentOf.via`). The organs system's content half now has `sources`: each part's `part_of_organ` from `content/organ-ids.json`, so tiers, nested selection and the Parts section work before any file is written; the files' own edges are dropped as duplicates (29 edges either way).
- **Tier rules** (spec §6.2), each sorted by ID, worded "Show connections" / "Show neighbours" for every kind. Judgement calls, also written at the top of `tiers.ts`:
  - A structure's connections are every written relationship both ways (`continuous_with`, `drains_into` / receives, `branches_from` / gives off). For a duct the spec names branches, gives off and drains into; it also gets `continuous_with` (the spec writes trachea ↔ main bronchi that way) and receives.
  - An organ's connections are its own and its parts' (`from: "self+parts"`: the colon's are written on its portions); its tier 2 adds `adjacent_to` and `covered by` from itself and its parts.
  - A part's tier 1 is its organ (with the organ's other parts) and its own connections; its tier 2 adds its `adjacent_to`.
  - A duct's "whole branching tree (transitive both ways)" is **two walks**: up `branches_from` to the root, and down everything it gives off. One walk both ways would climb to the trachea and come down the other lung.
  - The spec's "a segmental bronchus serving a lobe arrives through `branches_from`" can't happen: CW's check (plan step 3) only lets a duct branch from a duct or an organ. The bronchi inside a lobe arrive with the lobe's measured neighbours at tier 2 (every segmental bronchus lies against its lobe).
  - A gland's tier 1 is `adjacent_to` with the generic `filter` step to the organs layer; a membrane's tier 2 follows `adjacent_to` from the covered organs (`from: "previous"`).
- **`parentOf`** on the organ kind (`via: part_of_organ`): **`maxParts` 9**, the colon (6 portions with the appendix, 3 taeniae), not the liver's 8 (tested). The organs are now the second layer with nested parts: one label per organ at its parts' union (`Labels.tsx`), nested clicks as the muscles'. `NESTED_LAYER` (attachments, antagonists) stays the muscles, first in registry order (`tests/registry.test.ts`).
- **Panels** (spec §7.2), every section shown while unwritten (`unwritten: "all-sections"`), because the parts and the measured neighbours are real before the content. A relationship the structure's own file writes says "Not written yet", then is left out while empty; reverse relationships (gives off, receives, covered by) are left out while empty.
  - Organ: Summary, Parts, Organ system, Continuous with, Gives off, Drains into, Receives, Covered by, Lies against, Functions, Clinical note. Part: the same without Parts and Organ system (the chrome's "Part of" line names its organ). Duct: Organ system, Branches from, Gives off, Drains into, Receives, Continuous with, Lies against. Gland: Organ system, Hormones, Lies against. Membrane: Covers, Lies against.
  - Two generic panel options: `list` `labels` (organ system keys → "Respiratory") and `links` `groupBy: "layer"` ("Lies against" under one heading per layer, in registry order; the model's `byLayer`, rendered as `<h4>` lists). No new custom section.
  - The no-model note is now generic: not for a parent drawn as its parts (the lungs, liver, colon, pharynx), only for the ileum, caecum, rectum and anal canal.
  - Chrome: "Organ part: lobe, left"; badges layer + kind; trail `Organs › organ › part` with the parent crumb; the duct's label is "Duct or airway" (spec §3).
  - Part types stay out of the kind's `partTypes`: that list feeds the muscle parts' schema enum (registry `PART_TYPES`), which would then accept "lobe". The chrome reads `ORGAN_PART_TYPE_LIST` instead.
- **Tree:** `byField` on `group`, in the spec's order. The pharynx and its three portions are listed under both Respiratory and Digestive (`tests/softTree.test.ts` now expects that). Membranes keep `byKind`.
- **Presets:** Organs (organs On, membranes Off, **every other layer Off**: the literal reading, since a preset's unnamed layers are Off and the spec's section preset names the bones and muscles when it wants them), Respiratory, Digestive, Urinary, Endocrine (organs On, `organs.<system>` isolated). The registry's `PRESETS` flatMap needed an explicit element type once a second system had presets.
- **Search fields:** name, common, synonyms, Latin; the noun "organ" stays the layer's generic word. No musculoskeletal search change (the search golden is unchanged).
- **Label priorities** kept (membranes 7, organ 8, part 9, gland 10, duct 11); which labels win over the muscles is DB's.
- **Duct shade (decision 11): none.** An sRGB grid search (step 4, within ΔE2000 25 of `#bea5a5`) through the colour-vision rule, with the future colours included, found 9 passing colours. None is nearer than ΔE 23 to the organ colour (an orange `#fcb064`, a cream `#fcf0d4`: not a shade of it), and each sits at ΔE 8.0–8.8 from the bones or the proposed nerves, so it would become their nearest neighbour and use up the room M14 BW kept for the future systems. Ducts use the organ colour; the reason is in `organs/layer.ts`.
- **Regions (decision 9):** the caecum now inherits through tier 1 (its colon's other parts): the lower abdominal cavity and the pelvis. The ileum, rectum and anal canal have no parts and nothing at tier 1 until their files say what they're continuous with, so they are listed as not placed, not forced. This is a new generic reason in `scripts/regions/membership.ts` ("tier 1 reaches nothing yet"). Re-run `npm run regions` after CZ. 2,601 `located_in` edges.
- **Golden harness:** `loadEverything` named the three musculoskeletal layers, so the organ tiers and panels read no organ chunk and recorded nothing. It now loads every lazy layer from the registry, and records a by-layer section's headings with their counts.
- **Goldens (decision 2): every difference is on an organ ID.**
  - tiers: 103 (the organ IDs with a tier); panels: 112; tree: 206 (the organ rows and their ancestors). `rows:order` differs only in the organs root: the 1,350 musculoskeletal rows are identical and in the same order.
  - regions: 1 (the caecum); search: 0; URLs: 0.
  - The three tests that read `tests/golden/tiers.json` (`graphTiers` all-On, `graphShip` two load orders) differ on the same organ IDs.
  - **No musculoskeletal search change** for DA's list.
- **Tests:** `tests/organTiers.test.ts` (14 tests): a lobe, a lung, a segmental bronchus and the main bronchus, the thyroid, the pleura, the pharynx's parts' connections, the wording, `maxParts`; the panels' sections while unwritten, Lies against by layer, the no-model note, the chrome; the tree's groups and the presets. The `fixture`, `layers`, `registry` and `softTree` tests are updated for the organ presets, the second nested layer and the pharynx's two listings; the graph test stubs give `organ-ids.json`.
- **Checks:**
  - tsc passes. 1,002 tests pass and 7 fail, all of them the golden comparisons above.
  - check-models (both registries), regions, adjacency, `validate-content` (the same 2 content-pending warnings), migrate-attachments and `docs:tables` (21,090 edges) pass.
  - `vite build`: the main chunk goes 1,748.42 → 1,748.90 kB (the descriptors); the organs content chunk is 10.49 kB and the organs tree 8.37 kB. The fixture build passes.
- **ADDING-A-SYSTEM findings (for M19):** a parent kind's parts need their part-of edges in the graph from the start (a system `source` from the ID table), not only from content; `PART_TYPES` is shared across systems and should be per kind; the golden harness must load every lazy layer.

### CY (2026-12-05, routine)
- **42 respiratory files** in `content/organs/` (organ 5, part 7, duct 30; the plan's "30" counted left and midline only): 36 written by hand, 6 by `content:mirror`. The plan expected 30 by hand and 12 mirrored; the difference is the asymmetric anatomy below. Every file `reviewed: false`, Latin and clinical notes drafted from general knowledge.
- **Twins whose anatomy differs** can't be mirrors: the lungs (three lobes vs two), the superior lobes (the lingula), the main bronchi, the inferior lobar bronchi (the right one comes off the intermediate bronchus) and the left anterior and medial basal bronchi (off the anteromedial trunk). New generic `LayerContent.handWrittenTwins` (side-free keys): `content:mirror` and the mirror check skip them, `checkNoJointLists` checks each key is a left/right pair. A right-side ID with no left twin (the middle lobe, the right apical, posterior, lateral and medial segmental bronchi, the intermediate and middle lobar bronchi) is written by hand and is no longer an error; the message names the missing left file.
- **Drafting calls** (QUESTIONS, CY section): the trachea's common name "Windpipe"; the lingular bronchi branch from the superior lobar bronchus (the lingular trunk isn't modelled); the main bronchi `continuousWith` the trachea (spec §6.1). **QUESTIONS 156:** the left medial basal bronchus is written off the anteromedial trunk, as its name says, though the geometry puts it against the inferior lobar bronchus (default (a)).
- **Fix:** `softCompile.ts` `withShipped` read every entry's `actions` for joint names; organ front matter has none (a crash in `validate-content`).
- **Graph:** `branches_from` 26, `continuous_with` 6; `docs:tables` rewritten (21,122 edges). `npm run regions`: no change (the ileum, rectum and anal canal wait for CZ).
- **Panels read** in `vite build` + `vite preview`: the left lung, the superior lingular bronchus, the pharynx, the trachea. The lung and pharynx have no mesh of their own, so their "Lies against" reads "None measured"; their parts carry the neighbours (CX's design). The organs content chunk is 41.9 kB.
- **Goldens (decision 2): every difference is on an organ ID.** tiers 103, panels 112, tree 206 (+ `rows:order`, the organs root only), regions 5: the caecum's entry and four regions whose only change is the caecum joining their organs members (abdomen, lower abdominal cavity, pelvis, pelvis and perineum; CX's re-run). search 0, URLs 0. **No musculoskeletal search change.**
- **Tests:** `tests/organContent.test.ts` "twins" (4 tests: the real content passes, an unlisted twin that drifts fails, a twinless right file passes while a missing left file is named, the `handWrittenTwins` keys are pairs).
- **Checks:** tsc passes; 1,006 tests pass, 7 fail (the golden comparisons above); check-models, regions, adjacency, `validate-content` (2 warnings: 65 organs and 5 membranes pending), migrate-attachments and `docs:tables` pass.
- **ADDING-A-SYSTEM findings (for M19):** a system with asymmetric left/right anatomy needs `handWrittenTwins` (and twinless right-side IDs are allowed); the soft compiler assumed musculoskeletal front matter (`actions`) and must stay field-agnostic.

### CZ (2026-12-05, routine)
- **48 digestive files** in `content/organs/` (organ 23, part 19, duct 6): 42 by hand and 6 mirrored (the right parotid, accessory parotid, submandibular and sublingual glands and the parotid and submandibular ducts), as planned. The 4 digestive membranes are DA's. Every file `reviewed: false`.
- **Relationships:** the gut as one `continuousWith` chain both ways, from the laryngopharynx (CY) to the anal canal, with the appendix on the caecum. The bile duct branches from the liver and the gallbladder (the hepatic and cystic ducts aren't modelled) and drains into the duodenum, as do both pancreatic ducts (branching from the pancreas). Each salivary duct branches from its gland, with no `drainsInto` (the mouth isn't a structure); the accessory parotid gland drains into the parotid duct. Drafting calls in QUESTIONS' CZ note. Graph: `continuous_with` 18, `branches_from` 34, `drains_into` 5; `docs:tables` rewritten (21,153 edges).
- **Regions (decision 9):** the ileum, rectum and anal canal now inherit through tier 1, so no structure is left unplaced (2,607 `located_in` edges). The anal canal inherits from the rectum, which has no mesh either, and the pass ran in row order, so the anal canal came up empty: `inheritAll` (`src/regions/membership.ts`) now repeats the pass until nothing changes, capped at one round per structure (test in `tests/regionMembership.test.ts`). Every changed entry is an organ: the ileum and caecum in the lower abdominal cavity and the pelvis, the rectum and anal canal in the pelvis and pelvic cavity. **QUESTIONS 157:** the anal canal belongs in the perineum, which admits the musculoskeletal system only (the user's CR answer); default (a) keeps the inherited regions.
- **Panels read** in `vite build` + `vite preview`: the bile duct, segment IV, the caecum (no-model note) and the mirrored right parotid gland. The organs content chunk is 78.2 kB (16.5 kB gzipped).
- **Goldens (decision 2): every difference is on an organ ID.** tiers 106, panels 112, tree 206 (the 1,350 musculoskeletal rows identical and in order), regions 9 (organ entries, and five regions whose only change is their organs members: abdomen, lower abdominal cavity, pelvis, pelvic cavity, pelvis and perineum). search 0, URLs 0. **No musculoskeletal search change.**
- **Checks:** tsc passes; 1,007 tests pass, 7 fail (the golden comparisons); check-models (both registries), regions, adjacency, `validate-content` (2 warnings: 17 organs and 5 membranes pending), migrate-attachments and `docs:tables` pass.
- **ADDING-A-SYSTEM finding (for M19):** region inheritance must settle chains of structures without a mesh (now generic); a system whose regions admit only some systems may leave a structure in its second-best region (QUESTIONS 157).

### DA (2026-12-05, routine, checkpoint)
- **22 files:** urinary (kidneys and renal pelves, ureters, bladder), endocrine (thyroid, four parathyroids, suprarenals, adeno- and neurohypophysis, pineal) and the five membranes (`content/membranes/`); 16 by hand, 6 mirrored. Every organs-system ID now has a file: `validate-content` gives 1,012 of 1,012 soft files and **no warning**. Drafting calls in QUESTIONS' DA note (what each membrane covers; each ureter branches from its kidney, is continuous with the renal pelvis and drains into the bladder).
- **Synonyms (spec §7.1):** "food pipe", "gall bladder", "adrenal gland" as ID synonyms ("windpipe" and "gullet" are the common names already). "Small intestine", "large intestine" and "pituitary gland" each name several IDs, so they are **sets** (QUESTIONS 148 had "small intestine" as a tree group): Small intestine (duodenum, jejunum, ileum), Large intestine (colon, rectum, anal canal), Pituitary gland (its two lobes), with "small bowel", "large bowel" and "hypophysis".
- **Synonym sets per layer (generic):** only one layer could hold sets (`SYNONYM_SETS` found the one tree spec with `sets`). Now any layer's tree spec may say `sets` (`ByFieldTreeSpec` too); a set joins the root its key names (`<layer>.sets.<name>`); its members are that layer's whole structures (kinds that aren't another kind's part: the muscles' muscle, the organs' organ, gland and duct). `SYNONYM_SETS` is a list, `synonymSetOf(key)` finds one; `src/tree/build.ts` routes each set. The muscles' sets are unchanged. Tests: `tests/softTree.test.ts` (organ sets, their chunk, search finds them first), `tests/search.test.ts` (a part can't be a member).
- **Panels read:** the mirrored right kidney, the thyroid (hormones, neighbours on five layers), the pleura. The organs content chunk is 93.3 kB (19.6 kB gzipped), membranes 6.5 kB.
- **Golden checkpoint (decision 2): approved by the user.** Every difference was on an organs-system ID: tiers 111 (the pineal gland's stay empty: nothing written, nothing measured, no brain), panels 112, tree 209 (by organ system now; the three sets), regions 9 (the four gut structures without a mesh and five regions' organs members). No musculoskeletal tier, panel, URL, golden search or tree row changed. The wider search check (all 820 musculoskeletal names and synonyms as queries, with and without the organs) found two queries whose top 10 gains organs: "pelvis" (both renal pelves) and "Nasalis" (the nasopharynx's Latin; the basal bronchi by one-letter fuzzy matching). Written with `golden --write --force` after the approval; checked equal to what was reviewed.
- **Test fix:** `tests/graphShip.test.ts`'s mixed load order named only the first three lazy layers, so the organs never registered; it passed only while the organ tiers were empty. It now registers every lazy layer.
- **Checks:** `npm run check` passes in full (1,015 tests).
- **ADDING-A-SYSTEM finding (for M19):** a system with group synonyms sets `sets` on its tree spec; tests that list load orders or chunks must include every lazy layer.

### DB (2026-12-05, design, checkpoint)
- **The rule (decision 10), generic:** a label is placed only for a structure seen at its anchor (its bounding-sphere centre, as before): the ray from the camera to the anchor meets that structure's own solid surface first, or nothing solid (ghosted, hidden and out-of-region structures don't count, `isPickableIn`, as picking). A muscle's or organ's parts count as it (`labelKey`). Pure parts in `src/scene/labels.ts` (`seenAtAnchor`, `visibleCandidates`, unit-tested); the raycast in `LabelProbe` (`src/ui/Labels.tsx`) over every drawn solid batch's three-mesh-bvh trees, `firstHitOnly`. The focus is always labelled. M10's layer rule (a bone under a solid topmost layer is covered) remains only as the fallback before the raycasting trees exist; bones are no longer dropped wholesale.
- **Cost:** the test runs only at rest, once per rest pose, in label order until the thinning cap (60) has that many seen (the result is the same as testing all), and is spread over frames at 2 ms a frame (`ANCHOR_BUDGET_MS`); the labels on screen stay until it answers (a few frames; under 0.2 s in the thorax). The first version, all candidates in one frame and again at every 500 ms refresh, cost 86–100 ms a layout with every layer on; not shipped. Measured in the container (`vite preview`, high LOD), before → after:
  - `LABELS=1 EVERY=1 npm run bench-container` (orbit, the moving path): bones only median 0.5 → 0.5 ms, max 4.6–5.4 → 2.5–4.9; four layers 0.8–1.0 → 1.0–1.2, max 1.7–7.8 → 2.0–2.6; every layer 0.9 → 0.9–1.1, max 1.5–6.7 → 2.0–3.4; four layers in the thorax 0.7–0.9 → 0.8–0.9.
  - At rest (15 s, 500 ms refresh): bones 0.4 → 0.5 ms, every layer 0.7–0.8 → 0.8, the thorax 0.6–0.7 → 0.3–0.4 (fewer candidates).
  - The slowest frame after the camera stops (6 stops each): bones 0.6–1.5 → 2.2–3.3 ms, every layer 0.8–1.4 → 2.2–3.5, thorax with organs and muscles 0.9–5.1 → 2.4–2.6. Within today's moving maxima (up to 7.8 ms).
- **What changes (screenshots for the user, 1280×860):** bones only 28 → 23 labels (ribs 3 and 5, the parietals and the occipital are covered at their anchors; both clavicles gain); muscles on, front: back muscles labelled through the trunk are gone, front ones and bone showing through (frontal bone, tibia) are labelled; thorax with muscles solid 37 → 13 (superficial muscles, sternum, trachea; no lung, diaphragm or deep back muscle); thorax with muscles ghosted 42 → 16 (both lungs, sternum, trachea, rib 1, ribs 9–12, T10–T12).
- **Known limit (for the user; fixed in DC at the user's request):** the anchor is the bounding-sphere centre, which for a curved structure can lie inside another: ribs 2–8 sit around the lungs, their centres inside the chest, so with the lungs solid the ray meets a lung first and those ribs aren't labelled though visible. A fix would choose the anchor on the visible surface (for example the nearest point of the structure along the view); left for the user to decide, not done here.
- **Tests:** `tests/labels.test.ts` (3 new); `tests/e2e/labels-layers.spec.ts` two thorax tests (waiting on `__viewer.labelsAnchored()`); debug hooks `labelsAnchored`, `drainLabelTimes` (at-rest timings). `polish.spec.ts`' share-link test is flaky (the pose still settling as the link is copied) on the build before DB too: unrelated, noted for DC.
- **Checks:** `npm run check` passes (1,018 tests).
- **ADDING-A-SYSTEM finding (for M19):** nothing per system: the rule reads the solid batches and `parentOf`; a new layer is covered once its batch has raycasting trees.

### DC (2026-12-05, routine, wrap-up)
- **Rib anchors (the user's answer to DB's known limit: fix it):** a label's anchor must now lie on its structure. The centre counts only when the first solid surface towards it is the structure's own (nothing solid in front no longer counts: a point in the air, such as a rib's centre inside the chest, is no place for a label). Otherwise up to 3 of its surface points are tried, nearest the camera first: the vertices furthest along 26 directions (`extremeVertices`, `surfaceTries` in `src/scene/labels.ts`; read once per geometry, aimed 0.5 mm inside, the ray running 2 mm past), and the label sits on the first one seen. Same four views (screenshots for the user): bones only 23 → 28 (ribs 3, 5, 8–10, both scapulae, a parietal), muscles 30 → 36 (the flank and calf muscles at their visible edges; bones only where they show between muscles, the femur at the knee), thorax with muscles solid 13 → 19 (deltoids, trapezius, latissimus, sternocleidomastoids at their visible edges), thorax with muscles ghosted 16 → 31 (ribs 1–11 both sides, each on the rib).
- **Its cost:** more rays for covered structures, so the per-frame budget went 2 → 4 ms (the slowest frame after a stop 4.0–6.1 ms, under the moving layout's worst 7.8 ms). Time until the labels settle after a stop, in this container (2.7–10 fps under SwiftShader): bones 0.2 s, the thorax 2–2.5 s, muscles about 9.5 s, every layer about 27 s; about 0.3 s of work for every layer, so roughly 1.3 s at 60 fps. The labels on screen stay meanwhile.
- **The organ e2e (spec §10, without the section part):** `tests/e2e/organs.spec.ts`: organs only drawn, the inferior lobe of the left lung clicked from behind (from the front the superior lobe covers its centre) → the lung → the lobe; bones and muscles On (no history entry); Show connections (the lung's other lobe, no neighbour); Show neighbours (the diaphragm and ribs 6–8 solid, the femur not); Back ×3 to the lung. The lung itself has no mesh (drawn as its lobes), so it is checked by the panel, not `solidNow`.
- **Playwright (both projects, background, logged):** 208 of 209 passed in 15.4 min; the one failure was `layers.spec.ts` "labels come from every solid layer", which asserted M10's rule (muscles solid → only muscles labelled). It now waits for the anchor test and asks for at least two thirds muscle labels (bones that show between the muscles are labelled, decision 10); passes twice. The share-link test that was flaky at DB passed.
- **Main chunk** (`gzip -9` over `index` plus its modulepreloads): **499.4 kB** against M16's 497.0 kB (+2.4 kB: the organs' descriptors and tiers, the label anchor test), under 509.5 kB.
- **`perf-load`** (medians of 3, M16 `a239e9c` against M17 in the same session): desktop skeleton 2.02 / 2.03 s, full detail 4.99 / 5.18 s, muscles on 3.46 / 3.57 s; phone 2.02 / 2.08 s, 5.12 / 5.12 s, 3.68 / 4.00 s. The same within spread; the desktop muscles budget (3 s) fails in both, the known SwiftShader limitation (STATUS §12).
- **`bench-container`** (medians of 3): bones only 9.8 / 9.8 fps; the four musculoskeletal layers 3.1 / 3.2 fps; every layer On (M17) 3.8 fps, 6 draw calls, 1.24 M triangles.
- **Registry isolation:** the file allowlist is empty and the test passes; outside `src/systems/organs/**` and the content folders, the organs are named only in comments.
- **ADDING-A-SYSTEM findings collected for M19** (from CU to DC):
  - Step 5 (descriptors): the tree builders (`byField` with `sets`), presets with a `group`, tier steps with `transitive` follows exist and a new system should know them (CU, DA).
  - Geometric neighbours: set `adjacency` in the content half, commit the edge file, keep an overrides file (it may be empty) (CV).
  - A computed edge type that reaches another system needs `shipsWithOwnSystem`; a derived type fed from a file is a system `rule` that reads it; tests compiling the graph from stub JSON must stub every file a system rule reads (CW).
  - A parent kind's parts need their part-of edges from the ID table (a system `source`), not only from content; `PART_TYPES` is shared across systems and should be per kind; the golden harness must load every lazy layer (CX).
  - Asymmetric left/right anatomy needs `handWrittenTwins`; the soft compiler must stay field-agnostic (CY).
  - Region inheritance settles chains of structures without a mesh (generic now); regions that admit only some systems can leave a structure in its second-best region (CZ, QUESTIONS 157).
  - Group synonyms: `sets` on the tree spec; tests that list load orders or chunks must include every lazy layer (DA).
  - Labels need nothing per system (DB, DC): the anchor test reads the solid batches, their raycasting trees and `parentOf`.
- **Checks:** `npm run check` in a fresh clone (`node_modules` symlinked) passes (see below); tsc, vitest, `validate-content` pass here.
- **Hosting:** the README row says the `/m17/` copy goes live when the M17 branch is merged (`deploy/pages.json` `current` is 17); the "Hosted copy is live" tick waits for the user's confirmation at the M18 handover.

### M18 handover (2026-12-06)
- Merged as `179c62e` (ajmarr04-ux/SkeletonViewer#38); `/m17/` live (the user confirmed). Frozen in `deploy/pages.json`, `current` 18; "Hosted copy is live" ticked.
