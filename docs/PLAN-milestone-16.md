# Milestone 16 Plan: Organs — mapping, geometry and regions (Organs spec, M16)

Source of truth: `SPEC-organs.md` §2 (hard rules), §3 (systems, layers, kinds), §4 (source, mapping, geometry), §5 (body regions), §9 (budgets), §11 (M16) and §13 (working rules). The earlier specs, `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. The new system goes in by following `docs/ADDING-A-SYSTEM.md`; every place it is wrong or incomplete goes in the session notes (M19 fixes the doc). QUESTIONS start at **141**.

## Goal

The first non-musculoskeletal system's **geometry and place in the body**. Z-Anatomy collection 8 (`8: Visceral systems`) is audited for what the mapping needs, mapped to stable IDs with the whole-versus-part policies of spec §4.2, and built into two new layer files, **organs** and **membranes**, by the existing registry-driven pipeline. The pipeline gains a **generic curve stage** (the M15 spike's rules at 8 sides), since 44 of the 121 geometry objects are bevelled curves. The body regions gain a **generic `admits` rule** and **7 cavity regions**, so organs get `located_in` edges in the chest and abdominal cavities rather than in the walls and shoulders.

M16 ships the geometry, the IDs and region membership, not the organs' content, relationships or UI: that is M17. The organs layers appear in the Layers panel (Off by default) with placeholder panels (decision 1).

**The musculoskeletal side doesn't change.** Every existing ID's entry in all six goldens stays identical (spec §2.3); the committed musculoskeletal models and manifests are untouched; main chunk growth stays within the phase's +15 kB.

Out of scope (M17–M19): content files, edge types, tier rules, panel sections, tree, presets, search fields, the colour-by-region pause, adjacency, cross-sections, device benches.

## What exists already (M1 to M15)

- **Audit.** `assets/audit/REPORT-body-systems.md` §8 and the per-object rows in `assets/audit/body-systems.json` (`8: Visceral systems`): 479 objects, **121 with faces (77 meshes + 44 curves)**, 493,859 mesh triangles + 221,184 curve triangles. Lobes and liver segments are single objects; only paired glands (and gonads) are split by side, 13 as negative-scale linked duplicates. 61 of 121 non-manifold (segmental bronchi about 200 edges each), 31 with inward normals, `Liver` has 47 loose vertices. The audit script itself was never committed (it lived in M10's scratch folder).
- **What collection 8 holds, by object** (from the audit rows): 5 lung lobes; trachea and 26 bronchus curves (main, intermediate, lobar, segmental); `Liver` plus 8 segments parented to it; `Stomach` plus `Mucosa of stomach` parented to it; duodenum, jejunum (curve), oesophagus (curve); ascending, transverse, descending and sigmoid colon, 3 taeniae, vermiform appendix; pancreas, pancreatic and accessory pancreatic ducts (curves), bile duct (curve), gallbladder; kidneys, renal pelves, ureters (curves), urinary bladder, urethra (curve); naso-, oro- and laryngopharynx; thyroid, 4 parathyroids, 2 suprarenals, pineal, adeno- and neurohypophysis; pleura (one object), greater and lesser omentum, mesocolon, meso-appendix; male genital organs (14 objects); and **objects the spec doesn't name** (decision 6): parotid, accessory parotid, submandibular and sublingual glands with the parotid and submandibular ducts; tongue, soft palate, uvula, gingiva; epiglottis; mucosa of nasal cavity. Not in the file: ileum, rectum, anal canal, **caecum**, a whole lung, the larynx (its cartilages are in collection 1, excluded since M6).
- **Pipeline.** `scripts/blender/build_layer.py` + `pipeline_lib.py` read each layer's `build.json` (`src/systems/buildSchema.ts`); `npm run build-models` loops over the **registry** (`scripts/lib/build-plan.ts`), and `check-models`, `regions:volumes` and `regions:membership` all enumerate registered layers. So the organs layers must be registered before they can be built (decision 1).
- **Curve rules.** `scripts/blender/rebuild_curves.py` (M15 CG, measure only): adaptive length per spline at 10° per segment, N sides, a 10k-triangle cap, end caps; the user chose **8 sides** (`assets/audit/REPORT-curve-spike.md`).
- **Regions.** 35 fine regions fitted round bones (`content/regions/regions.json`, `fit` anchors from the bones layer); membership by vertex share ≥ 15 % or the best region (`npm run regions`); QUESTIONS 140 (the shoulder box reaches over the left lung) is open.
- **Mapping template.** `src/systems/musculoskeletal/mapping/generate_soft_ids.py` (`map`, `merged`, `missing`, `missingNoId`, `excluded`), tests `tests/soft-ids.test.ts`.
- **Goldens** cover every registered ID, and an extra key fails (`goldenDiff` in `tests/golden.test.ts`), so registering new IDs needs the user's approval to write their entries (decision 2).
- **Layer codes in use:** `b`, `c`, `l`, `m`; the fixture has `w`.
- **Main chunk at M15:** 494.5 kB; the phase's ceiling is 509.5 kB (spec §2.4).

## Progress

Session kinds: **design** = strong model; **routine** = Sonnet is fine. **No subagents** (spec §2.6: about 110 IDs expected, under `WORKFLOW_NEW.md`'s threshold; if CM's count passes 150, CM stops and pilots a `mapper` batch first). Session IDs continue from M15 (CL onwards). Every Blender session runs `bash scripts/setup-blender.sh` first.

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (planning) | design | Add `SPEC-organs.md`, M15 → M16 handover, this plan (step 0) | none | `SPEC-organs.md` | spec committed, `current` 16, plan written | **Done** (2026-12-01). See step 0 |
| CL | design | The organ audit additions: overlaps, curves, sides, by one committed script → `REPORT-organs.md`; delete the two retired agent files (step 1) | none | spec §4.1 | `assets/audit/REPORT-organs.md` and its JSON committed | **Done** (2026-12-01). See "CL" notes |
| CM | design | `generate_organ_ids.py`: the ID table and mapping file with the whole/part policies as tables, tests, QUESTIONS (step 2) | none | decisions 5–7, CL | `npm run organ-ids` writes both files; `tests/organ-ids.test.ts` passes | **Done** (2026-12-01). See "CM" notes |
| CN | routine | The report back: counts per kind, the liver and stomach screenshots, the exclusions (step 3) | none | CL, CM | **gate: the user replies on the report** | done; the user kept every default (2026-12-02) |
| CO | design | The generic curve stage in `build_layer.py`, the `curves` block in `buildSchema.ts`, a synthetic-curve test, parity for the four layers (step 4) | none | decision 8 | parity with the committed files; curve test passes | **Done** (2026-12-02). See "CO" notes |
| CP | design | Generic region `admits` and `regions:volumes` anchors from any layer, proven on the fixture; `admits` on the existing regions (step 5) | none | decision 9 | `admits` tests pass; `golden/regions.json` and `located-in.json` unchanged | **Done** (2026-12-02). See "CP" notes |
| CQ | design | Register the organs system minimally, write both `build.json`, build both layers, commit the models and manifests (step 6) | none | decisions 1–4, CN's answer, CO, CP | `check-models` passes for six files; **checkpoint: the user approves the new IDs' golden entries** | |
| CR | design | The 7 new fine regions, fitted round anchor organs, and the body map (step 7) | none | spec §5.3, CQ | **checkpoint: the user approves the region list and a `?debug&regions` screenshot** | |
| CS | routine | Organs' `located_in`: membership written, report, the Thorax low-total check, docs tables (step 8) | none | CR's answer | `regions:membership -- --check` passes; existing IDs' regions unchanged; **checkpoint: the new IDs' region entries** | |
| CT | routine | Wrap-up: full checks in a fresh clone, Playwright in the background, plan notes, ADDING-A-SYSTEM findings, `/m16/` (step 9) | none | everything above | exit criteria ticked; `/m16/` live | |

Triggers: "begin session CL" to "begin session CT". Every session follows `docs/WORKFLOW_NEW.md` §7: read `docs/HANDOFF.md` and this file, do the one serial task, end with `npm run check`, commit, push to the session branch, tick the row, write `docs/HANDOFF.md`, and stop.

**Order:**
- CL → CM → CN (gate). CQ needs CN's answer (the liver and stomach decisions change which meshes are built).
- CO and CP need nothing from CL–CN and can run while the CN gate waits (CO first: it's the longer Blender job).
- CQ after CN's answer, CO and CP. CR after CQ (its anchors are organ meshes). CS after CR's checkpoint. CT last.

**User checkpoints**
- **Decisions 1 to 10 below.** Sessions build them as written unless the user says otherwise. Decisions 1 (registering in M16), 2 (golden approvals), 3 (layer codes) and 6 (the objects the spec doesn't name) are the ones most worth a look.
- **CN: the mapping report** (spec §4.2, §11 "Report back"). Counts per kind, liver and stomach screenshots, exclusions. Nothing is built until the user replies.
- **CQ: the new IDs' golden entries** (tiers, panels, urls, search, tree; placeholder state). Any change to an existing ID's entry, including a search query's top 10, is listed separately and is a bug until approved (spec §2.3).
- **CR: the region list and volumes** (spec §5.3 checkpoint), before membership is written.
- **CS: the new IDs' entries in `golden/regions.json`.**
- **Any change to an existing ID's golden entry** stops the session that caused it.

## Exit criteria (from `SPEC-organs.md` §11, M16)

- [x] Organ audit additions (§4.1) and `assets/audit/REPORT-organs.md` (CL).
- [x] Mapping script, ID table and mapping file; whole/part policies (§4.2) (CM).
- [x] **Reported back:** counts per kind, the liver and stomach decisions with screenshots, the exclusions (CN; the user's answer recorded).
- [x] Generic curve stage in `build_layer.py`; parity with the committed files; synthetic curve test (CO).
- [ ] Both layers built, within budget, passing `check-models`; manifests committed (CQ).
- [ ] Region `admits` (done, CP) and the 7 new fine regions with volumes; the user checked the list and the volumes (CP, CR).
- [ ] Organs' `located_in`; `golden/regions.json` unchanged for existing IDs (CS).
- [ ] All six goldens unchanged for existing IDs; the new IDs' entries approved by the user (CQ, CS).
- [ ] No regression with the organ layers Off: unit and e2e tests, `perf-load`, bench parity, main chunk ≤ 509.5 kB (CT).
- [ ] `tests/registryIsolation.test.ts` passes with an empty file allowlist; nothing organ-specific outside `src/systems/organs/**`, `content/organs/`, `content/membranes/` and the build files (spec §2.1).
- [ ] **Hosted copy is live and linked below** (an extra requirement for every milestone). `/m16/`: https://ajmarr04-ux.github.io/SkeletonViewer/m16/

---

## Step 0: M15 close-out and handover (done in the planning session)

- `/m15/`: confirmed live by the user and frozen at `c978fb8` in the M15 handover. This session adds `SPEC-organs.md` to the repo root, sets `deploy/pages.json` `current` from `null` to **16**, adds an M16 row to `README.md` marked "In progress", and updates `CLAUDE.md` (the spec list and the status paragraph).
- **Not done here:** deleting `.claude/agents/mesh-auditor.md` and `verifier.md` (spec §13). The planning session's attempt was refused by the tool permissions, so CL does it, or the user does.
- **Still open, carried over:** QUESTIONS 1–140 (content review, any time; 140 is partly answered by CP/CR: `admits` keeps organs out of the shoulder, the vessels spec still owns the refit); the per-browser `?bench` table (M5 step 12); the M14 pattern-shader device frame rates (folded into M19's bench).

## Decisions made in this plan (say if any should change)

1. **The organs system is registered in M16, minimally** (spec §11 puts "registry lines" in M17). `build-models`, `check-models`, `regions:volumes` and `regions:membership` all enumerate registered layers (`scripts/lib/build-plan.ts`), so nothing can be built or given membership until the layers exist. CQ therefore writes, following `docs/ADDING-A-SYSTEM.md` steps 3–8 and 11–12:
   - `src/systems/organs/system.ts` (`id: "organs"`, label "Organs", `edgeTypes: []`, no presets yet), `edges.ts` empty;
   - both layers' runtime halves (`layer.ts`: code, label, colour, `models`, `defaultSetting: "off"`, a flat `byKind` tree, and the kinds from CN's confirmed list with `noun`, `labelPriority`, `searchFields: ["name"]`, **no tier rules** and the generic placeholder panel);
   - both authoring halves (`content.ts`: `folder`, `build`, `searchChunk`, `idsFile`, a minimal zod schema per kind; no content files, so every panel shows the placeholder);
   - the registry lines.
   M17 then fills these in (edges, tiers, panels, tree, presets, search, content). The cost: `/m16/` shows two Off-by-default layers whose panels say content is coming. If the user would rather hide them until M17, CQ adds nothing to the Layers panel for a layer whose descriptor sets a generic `hidden: true` (a platform field, tested on the fixture); say so before CQ.
2. **Golden entries for the new IDs are approved twice in M16, and again in M17.** The golden test fails on an extra key, so CQ ends with a checkpoint: `npm run golden` lists every difference; the new IDs' entries (placeholder panels, no tiers, flat tree, name-only search) are written with `--write --force` only after the user approves; any existing ID's difference is a bug. CS does the same for the new IDs' `regions.json` entries. M17 changes the new entries again (real content) and asks again. No harness change.
3. **Layer codes: `o` for organs, `p` for membranes** (spec §3 says "pick an unused letter"). Codes are never reused and appear in URLs (`layers=…,o:on,p:ghost`). `v` and `n` stay free for vessels and nerves.
4. **Colours at registration.** Organs `#bea5a5` with `dim` 0.4 (spec §7.3). The colour-vision test runs over the registry, so the membranes colour must pass from CQ on: CQ starts at `#e3d6b4` and takes the smallest step that passes (spec §7.3's M17 task, pulled forward because registration needs it), and records it in `tests/fixtures/future-colours.json`. `shades.duct` and the colour-by-region pause stay in M17. Until then, colour-by-region with an organs layer drawn colours the organs by region like any structure; nothing in M16 defaults it on.
5. **IDs follow spec §4.3.** `src/systems/organs/mapping/generate_organ_ids.py` (`npm run organ-ids`) writes `content/organ-ids.json` and `assets/mapping/organ-to-id.json`. Rows carry `layer` (`organs` or `membranes`), `kind`, `organSystem` (as the row's `group`), `parent`/`parts`, `partType`, `meshAvailable`. No-mesh IDs: `ileum`, `rectum`, `anal_canal` (missing from the source) and the parents `lung_left`, `lung_right`, `liver`, `colon`, `pharynx`. Liver segments become `liver_segment_i` … `liver_segment_viii`, segmental bronchi `<name>_bronchus_<side>_lung` with the Roman code dropped (it goes in `latin` or a synonym in M17).
6. **Objects the spec doesn't name** (from the audit rows). Defaults, each a QUESTIONS entry from 141 on; CN's report lists them for the user:
   - **Salivary glands** (parotid, accessory parotid, submandibular, sublingual, by side) → `organ`, digestive; **their ducts** (parotid, submandibular) → `duct`. Kind `gland` stays endocrine only, as the spec defines it (it has `hormones`).
   - **Mouth:** tongue, soft palate, gingiva → `organ`, digestive; the uvula → `organ_part` of the soft palate (`partType: portion`).
   - **Epiglottis** → `organ`, respiratory. It's laryngeal cartilage, which M6 left out of the cartilage layer; but there is no larynx in the organs, and it closes the airway, so it is kept here. Ask.
   - **Mucosa of nasal cavity** → `organ`, respiratory (`nasal_cavity_mucosa`).
   - **Vermiform appendix** → `organ_part` of `colon` (`partType: portion`); **meso-appendix** → `membrane`.
   - **Caecum: not in the source.** Spec §6.1's continuity chain passes through it, so the default adds `caecum` as a **no-mesh `organ_part` of `colon`**, like the ileum. Not invented anatomy, but an ID the spec didn't list: ask.
   - **Pleura** is one object for both sides → one `membrane`, `pleura`, no side. It is not split (splitting by x is possible but needs a reason).
   - **Duodenum, jejunum, ileum** → three `organ`s; "small intestine" is a tree group and a synonym, not an ID.
   - **The trachea** → `duct` (an airway), as are the main, intermediate, lobar and segmental bronchi; the **oesophagus** → `organ`.
   - Excluded with reasons: the 14 male genital objects, the urethra (spec §12), `Visceral systems.g` and `Pharynx.j`, and the whole `Liver` unless CN's check fails (spec §4.2).
   That gives about **110 IDs** (about 100 with a mesh). If CL finds something in collection 8 that belongs to another system, it is recorded for that system's spec, not mapped.
7. **Whole-versus-part checks are measured, then shown.** CL's script measures, for `Liver` against the union of its 8 segments and `Stomach` against `Mucosa of stomach`: the distance from each surface's vertices to the other surface (min, median, 95th percentile), the share of coincident vertices (≤ 0.1 mm), whether one encloses the other (ray parity from sample points), and for the liver the gap area between segments. CN renders, with the CH shot page (`scripts/curve-spike/shots.ts`, the app's `<Lighting />`), front, back and inferior views of the segments against the whole liver, and the stomach with the mucosa in a cut-away. The defaults of spec §4.2 decide unless the numbers or the pictures say otherwise; CN states which.
8. **The curve stage is a step of `build_layer.py`, configured by a `curves` block** (`{ sides, maxAngle, cap, fillCaps }`, spec §4.4) in `buildSchema.ts`, with `buildConfigErrors` rejecting it on a `generator` source. The rules move from `rebuild_curves.py` into `pipeline_lib.py`; `rebuild_curves.py` then imports them, so the spike reproduces its committed `curve-spike.json` (a second parity check). Curve objects are rebuilt and converted to meshes before the existing clean, origin, bounds and AO steps; the bounds check compares with the source curve's evaluated bounds within the existing tolerance plus the bevel change (the spike measured it). **Tests:** a Python test, `scripts/blender/test_curve_stage.py` (`npm run test:blender`), builds a synthetic bevelled curve in `bpy` and checks the triangle count by sides, the cap and closed ends; Vitest covers the schema and `buildConfigErrors`. The fixture's generator has no Blender, so "fixture generator" in spec §10 is read as this synthetic curve. **Parity:** CO rebuilds the four musculoskeletal layers into `.cache/` (about 8 min, background) and `npm run models:parity` must pass against the committed files.
9. **`admits` is a field on a fine region, read only by membership** (spec §5.2). `regions.json` gets `admits: ["musculoskeletal"]` on `thoracic_wall`, `abdominal_wall`, `posterior_abdominal_wall`, every `back_*` and every limb region; the rest leave it out. Membership filters candidate regions by the structure's layer's system before the share rule and the best-region fallback. A structure admitted by no region gets no `located_in` and a line in the report (never a forced region). CP proves it on the fixture (a fixture region admitting only `demo`) and shows `located-in.json` and `golden/regions.json` unchanged. `regions:volumes` accepts `fit` anchors from any registered layer, by ID through the index (today it reads bones only).
10. **Budgets as spec §4.5**, both files `"chunking": "single"`: organs 250k high / 75k low, membranes 60k / 18k; decimation weighted so the parathyroids, segmental bronchi and pineal keep their detail and the pleura and greater omentum lose the most; AO per object, as the soft tissue. Size caps (`maxMiB`) are set in CQ from the first build, at about 1.3× the measured size, like the soft-tissue layers. If CQ's build shows visible quality loss at these targets, it proposes new ones rather than shipping them.

---

## Step 1 (CL): organ audit additions

One committed Blender script, `src/systems/organs/mapping/audit_organs.py` (read-only on the `.blend`, like `audit_soft_tissue.py`), writing `assets/audit/organs.json`, and a report `assets/audit/REPORT-organs.md`:
- every geometry object in collection 8 with type, triangles, parent, side by name and by x, negative scale, non-manifold edges and inward normals (re-measured; the M10 rows are the cross-check);
- every curve: spline count, bevel, resolution, and the triangles the M15 rules give at 8 sides (from `rebuild_curves.py`'s counting function);
- the overlap measures of decision 7 for `Liver`/segments and `Stomach`/mucosa;
- a list of objects that don't fit the spec's systems (the decision 6 list, confirmed or corrected).
Also: delete `.claude/agents/mesh-auditor.md` and `verifier.md` (spec §13), and add the `npm run audit-organs` script.

## Step 2 (CM): IDs and mapping

`generate_organ_ids.py` copying `generate_soft_ids.py`'s structure: tables for names → IDs, kinds, parents, part types, organ systems and exclusions (with reasons); checks against `organs.json` (every geometry object mapped or excluded exactly once; sides consistent with x). `npm run organ-ids`. `tests/organ-ids.test.ts` like `tests/soft-ids.test.ts` (IDs unique and snake_case, parents exist and list the part, every no-mesh ID has a reason, right/left pairs complete). QUESTIONS 141 onwards for decision 6's defaults and anything CL turned up.

## Step 3 (CN): report back (gate)

A short section at the top of `assets/audit/REPORT-organs.md` and a message to the user: counts per layer and kind, the liver and stomach numbers and screenshots (`assets/audit/organs/`), decision 6's list, the exclusions, and the expected high/low triangle totals per layer from CL's numbers. The session ends; the next starts after the user's reply.

## Step 4 (CO): the curve stage

As decision 8. Also `docs/ADDING-A-SYSTEM.md`'s missing step is noted (fixed in M19).

## Step 5 (CP): `admits`

As decision 9. `tests/regionMembership.test.ts` gains the `admits` cases; the README in `content/regions/` documents the field.

## Step 6 (CQ): register and build

As decisions 1–4 and 10, after CN's answer. Both `build.json` files (`src/systems/organs/{organs,membranes}/build.json`); `npm run build-models -- --layer organs --layer membranes` in the background, then `--write-manifests`; commit the `.glb` files and manifests; `check-models` passes for every file. Measure the main chunk. Then the golden checkpoint (decision 2). `regions:membership -- --check` will fail until CS, because the organs have no membership yet: CQ runs `npm run regions` with the existing regions (and CP's `admits`), commits the provisional membership, and its golden entries are part of the checkpoint, marked provisional.

## Step 7 (CR): the cavity regions

`mediastinum`, `pleural_cavity_left`, `pleural_cavity_right` (Thorax); `abdominal_cavity_upper`, `abdominal_cavity_lower`, `retroperitoneum` (Abdomen); `pelvic_cavity` (Pelvis and perineum), each `admits: ["organs"]`, fitted round anchor organs (lobes for the pleural cavities, kidneys and suprarenals for the retroperitoneum, and so on; the anchors are listed for the checkpoint). The body map gets them. Checkpoint: the list, the anchors and a `?debug&regions` screenshot per coarse region.

## Step 8 (CS): membership

`npm run regions`; `REPORT-regions.md` lists each organ's regions and any organ admitted nowhere. Check that Thorax at low, with everything on, totals under 450k (spec §9), from the report's triangle totals. `npm run docs:tables`. Golden checkpoint for the new IDs' region entries.

## Step 9 (CT): wrap-up

`npm run check` in a fresh clone (`node_modules` symlinked), Playwright (both projects) in the background with a log grep, `perf-load`, `bench-container` with the organ layers Off (parity with M15) and On, the main-chunk size; the ADDING-A-SYSTEM findings collected in these notes; `STATUS.md` gets a short M16 note (the full update is M19's); the `/m16/` snapshot and the README link.

---

## Session notes

### Planning (2026-12-01, design)
- Spec added as `SPEC-organs.md`. Collection 8's audit rows were read to write decisions 5–6: the spec doesn't name the salivary glands, the mouth, the epiglottis or the nasal mucosa, and the caecum is missing from the source.
- The registry drives the build, the model checks and the regions, so registration moved from M17 into M16 (decision 1), with the golden approvals that follow (decision 2).
- **ADDING-A-SYSTEM findings so far:** step 11 has no curve stage; step 13 doesn't mention `admits` or that `regions:volumes` reads bone anchors only; nothing says the goldens fail on new IDs until their entries are approved (step 17 implies it, but not that it blocks `npm run check` from the moment the layer is registered).

### CL (2026-12-01, design)
- `src/systems/organs/mapping/audit_organs.py` (`npm run audit-organs`, about 30 s; `--report-only` rewrites the report from the JSON) → `assets/audit/organs.json`, `assets/audit/REPORT-organs.md`. It imports `rebuild_curves.py`'s calibration and adaptive-length helpers and repeats the spike's cap schedule (about 25 lines); CO moves both copies into `pipeline_lib.py`.
- **Cross-check:** all 121 geometry rows match the M10 rows (triangles, non-manifold edges, side by x, negative scale). 104 objects kept for mapping (485k mesh triangles + 45k rebuilt curve triangles), 15 excluded, 2 marks. Nothing in collection 8 belongs to another system. The absent structures (ileum, caecum, rectum, anal canal, whole lungs, larynx) were confirmed by searching every object name in the file.
- **Liver:** the segments cover the whole surface (none of it more than 2 mm from a segment, largest 3.2 mm; segments' volume 96 % of the whole's). Between segments, 8.8 % of their surface is more than 1 mm from both the whole and any other segment, but almost none is more than 2 mm (0.0 %): the segments meet within 1–2 mm. The default stands on the numbers; CN's pictures decide whether seams show.
- **Stomach:** the mucosa is a constant 1.00 mm inside the wall (a Geometry Nodes offset, normals inward), 98 % of it enclosed; the only coincident vertices are on the open rims; coincident face area 0.00 %. The default (keep it, `partType: layer`) stands.
- **Curves, findings for CO:** (1) the **oesophagus uses a profile object** (`bevel_mode` OBJECT, `Oesophagus-profile`, 4 points) plus a Solidify modifier: the spike's rules set `bevel_resolution`, which a profile ignores, so the curve stage needs a rule for object bevels (keep the profile and only adapt the length, or replace it). (2) With caps on, each spline's tube and caps are separate rings (32 non-manifold edges per spline) until merged; merging closes single-spline tubes, but on branched curves whose spline ends meet (pancreatic ducts, the oesophagus) it creates edges shared by more than two faces (144, 560, 96). (3) Rebuilt bounds move at most 0.34 mm against the source curve's bounds: the allowance the stage's bounds check needs. (4) Two curves hit the 10k cap (jejunum at 30°, pancreatic duct at 45°), none stays over it.
- **Budgets:** the kept membranes are 211k triangles (pleura 112k, greater omentum 78k) against a 60k high target: a 3.5× cut, the largest of any layer. CN reports it; CQ judges the quality (decision 10).
- `.claude/agents/mesh-auditor.md` and `verifier.md` deleted (spec §13); STATUS's known-issue line about them removed.

### CM (2026-12-01, design)
- `src/systems/organs/mapping/generate_organ_ids.py` (`npm run organ-ids`, plain Python, reads `organs.json`) → `content/organ-ids.json` and `assets/mapping/organ-to-id.json`; `tests/organ-ids.test.ts` (14 tests); QUESTIONS 141–151.
- **Counts: 112 IDs, 103 with a mesh** (no fan-out needed). organs layer 107: `organ` 30 (8 without a mesh: the parents `lung_left`, `lung_right`, `liver`, `colon`, `pharynx` and the missing `ileum`, `rectum`, `anal_canal`), `organ_part` 29 (`caecum` without a mesh), `duct` 38 (39 curve-built IDs in all, with the oesophagus and jejunum), `gland` 10; membranes layer 5. 18 objects excluded (14 male genital, urethra, the whole `Liver`, 2 marks); every one of the 121 geometry objects is used exactly once.
- **Whole/part policies are a table, `WHOLE_PART`**, with both alternatives implemented (`liver`: `segments` | `whole`; `stomach_mucosa`: `part` | `excluded`), so CN's answer is a one-word change and a re-run. The choice in force is written to the mapping's `policies`.
- **Deviation from spec §4.3's example:** bronchus IDs end in the side (`superior_segmental_bronchus_right`, not `…_right_lung`), because `softOpposite`, `content:mirror`, `sideFree` and the tree's leaf names all strip a final `_left`/`_right` (QUESTIONS 149). Lobes are `superior_lobe_lung_left`. 11 airway IDs have no twin, each with a reason (`UNPAIRED`); the test pins the list.
- **Shape for registration (CQ):** rows match `RawSoftId` (`id`, `name`, `latin`, `kind`, `layer`, `side`, `group` as a list, `parent`/`partType`, `parts`, `inconstant`, `meshAvailable`), so the index plugin can read `organ-ids.json` as an `idsFile` unchanged. New for the trimmed-entry code: a **no-mesh part** (`caecum`) and **parents with a mesh** (stomach, kidneys, soft palate; QUESTIONS 150); the muscle rule "a parent has no mesh, every part has one" doesn't hold here, so anything in `src/` that assumes it must be checked in CQ/M17. `partType` gains `lobe`, `segment`, `layer`, `band` (the `PartType` union is the muscles').
- **Extra data for later sessions:** `curves` (the 39 curve-built IDs, for CO and CQ's budgets) and `sourceParents` (the source's object tree between mapped objects: every bronchus under its parent bronchus, ducts under the pancreas; input for M17's `branches_from`, not an edge list).
- **ADDING-A-SYSTEM finding:** the side-suffix rule (`_left`/`_right` last, used by the side toggle and mirroring) isn't written down as a requirement for a new system's IDs.

### CN (2026-12-02, routine)
- Report-back section at the top of `assets/audit/REPORT-organs.md` (between markers that `audit_organs.py --report-only` now keeps; checked: a rewrite leaves the file identical). Screenshots in `assets/audit/organs/` from `src/systems/organs/mapping/shots/` (`export_overlaps.py` → `.cache/organ-shots/overlaps.glb`, `shots.ts` with the app's `<Lighting />`).
- **Liver:** the outline matches the whole from every side, but the segments' seams show (dark grooves in front, light lines behind and below). The default stands (QUESTIONS 153); the user decides.
- **Stomach: new asset finding.** Wall and mucosa both have a ~47 × 50 mm window in the anterior wall (a third boundary loop, 78 edges; CL had counted it among the "open rims"). Drawn front faces only, as the app does, the stomach is see-through there. QUESTIONS 152 lists the options; default: ship as the source has it. **For CQ:** the musculoskeletal `cleanup.holeMaxEdges: 100` would silently cap the window and the cardia (26 edges) and pylorus (36) rims; the organs' `build.json` must set it lower and the fill log be checked.
- Expected totals: organs 306,566 source → 250k / 75k; membranes 211,252 → 60k / 18k (3.5× / 11.7×).
- **The user's answer (2026-12-02):** every default stands. Liver: the 8 segments (seams and all), whole mesh excluded. Stomach mucosa: kept as an `organ_part`. Stomach window (QUESTIONS 152): (a), shipped as the source has it, a see-through opening; CQ keeps `holeMaxEdges` below 26 for the organs so neither the window nor the cardia and pylorus rims are capped. Decision 6's list (QUESTIONS 141–151): as it is. No change to `WHOLE_PART`, the IDs or the mapping.

### CO (2026-12-02, design)
- **Schema:** `curves` is an optional block in `common` (`buildSchema.ts`), so `buildConfigErrors` can reject it on a generator source by name. Fields: `sides`, `maxAngle`, `cap`, `fillCaps` as decision 8, plus **`boundsTol`** (m, added to `cleanup.bboxTol` for a curve-built ID's bounds against the source curve's): the "bevel change" decision 8 names had to live somewhere, and every value is a `build.json` field (`pipeline_lib.py` holds none). The organs should use 0.0005 (CL measured at most 0.34 mm). Absent block = no curve stage; a curve object in the mapping then fails the build (`rebuild_curves` in `pipeline_lib.py`). Python reads the block's keys with `req` like every other key.
- **Rules moved** into `pipeline_lib.py` §0: `CAP_ANGLES`, `BEZIER_SAMPLES`, `tris_of`, `calibrate_sides`, `bevel_resolution_for`, `segment_turns`, `spline_res`, `curve_state`, `apply_curve`, `settle_curve` (the spike's cheapest-first schedule), and the build's `rebuild_curves(names, cfg)` (rebuilds the mapped curves in the open source, in memory; linked duplicates once, with `sharedWith`; manifest rows). `rebuild_curves.py` and `audit_organs.py` import them. `build_layer.py` opens the source, runs the stage, then `extract_open`; the manifest gets a `curves` key only when the file has curves. The old `extract` helper (open + extract) had no callers left and was removed.
- **Object (profile) bevels:** the rule is "keep the profile, only the length adapts" (what the spike's code already did: `bevel_resolution` is ignored by a profile); rows say `bevel: "profile"`, `sides: null`. The oesophagus rebuilds to 4,600 triangles that way.
- **Parity, three ways:** (1) `npm run models:parity -- .cache/parity/co` passes for all ten musculoskeletal files (same names, order, triangles; bounds drift 0.0000 mm; AO differences as in M15). (2) `rebuild_curves.py` with the CG command reproduces `assets/audit/curve-spike.json` exactly apart from `seconds` (rows, totals, file triangles and packed bytes). (3) `npm run audit-organs` reproduces `organs.json` and its report apart from `seconds`.
- **Tests:** `scripts/blender/test_curve_stage.py` (`npm run test:blender`, about 5 s, not in `npm run check`: no Blender there), 11 tests on synthetic curves: calibration (sides = 4 + 2·resolution), triangles by sides with and without caps, adaptive length (a 90° segment → 9), the cap schedule (coarser angle, then fewer sides, an unmeetable cap flagged), closed after clean-up, open ends left as 8-edge holes, the bounds check with and without the allowance, a profile bevel, linked duplicates under a mirroring matrix, meshes untouched and the missing-block failure, Subdivision off/Solidify kept. Vitest: `tests/buildConfig.test.ts` covers the block (accepted, missing/bad/extra field, rejected on the fixture's generator).
- **Dry run on the organs' curves (for CQ, nothing committed):** the 39 curve-built IDs go 206,784 → 44,972 triangles (CL's figure), the bounds check passes with `boundsTol` 0.0005, no hole is filled and no normals are recalculated; every one is closed (0 boundary edges). Only the three Solidify curves keep non-manifold edges after clean-up (pancreatic duct 560, accessory pancreatic duct 144, oesophagus 96): internal walls where spline ends meet, as CL found. Left as is (logged in the cleanup log, like the bones' leftovers); CQ checks the build report.
- **ADDING-A-SYSTEM finding:** step 11 (build) still has no curve stage; M19 adds the `curves` block and `npm run test:blender`.

### CP (2026-12-02, design)
- **The field:** `admits?: string[]` on a fine region in `content/regions/regions.json` (`RegionSpec`), copied by `expandRegions` to both sides of a sided region and by `resolveRegions` into `region-volumes.json` (`ResolvedRegion.admits`, absent when left out), which is what membership reads. `checkRegionsFile` takes the system IDs (registry `SYSTEM_IDS`, new, with `systemOfLayer`) and rejects `admits` on a coarse region, an empty list, a repeated system and an unknown one.
- **The rule** (`src/regions/membership.ts`): `admittedMask(regions, system)` → `memberIndices(shares, threshold, admitted)` filters the candidates before both the threshold rule and the best-region fallback; none admitted → no region. **Shares and the home coarse region stay geometric** (the home is the chunk a structure's geometry goes in, not a membership). Inheritance takes and counts only admitted regions; an override can't add a region that doesn't admit the structure. `checkMembership` (`validate-content`) gains `admitted`: no structure in a region that doesn't admit it, and a structure with a mesh may have no region only when no region its vertices reach admits it. `npm run regions` lists such structures in a new "Not admitted" section of `REPORT-regions.md` (none today) and the regions with `admits` in its header.
- **Anchors and structures from any layer:** `scripts/lib/region-files.ts` now reads every ID file the registry's layers name (`readLayerIds` from `index-plugin.ts`: `regionRows`, `meshLayers`, `structureSystems`, `takenKeys`, each taking a registry option), so `regions:volumes`, membership and `validate-content` see the organs once their layer is registered with `idsFile`. Not "through the index", which scripts never load (CLAUDE.md); the same files the index is built from.
- **`admits` on the existing regions** as decision 9: 16 entries (the three walls, the three back regions, the five upper- and five lower-limb templates; 26 fine regions once sided). **Result:** `located-in.json`'s structures, triangles and region lists are byte-identical; only its `sourceHash` line changes (it hashes `region-volumes.json`, whose hash of `regions.json` changes with any edit). `region-volumes.json` changes only by the 26 `admits` arrays and its hash; `tests/golden/regions.json` is unchanged.
- **The fixture:** its springs sit in `thoracic_wall` and its levers in `thigh_left`, both now musculoskeletal-only, and the authoring file can't name `demo` (not a real system). So the fixture adds its own system to the places it uses (`fixtureVolumes` in `tests/fixtures/systems/demo/widgets/membership.ts`) and `widgetsMembership` applies `admits` for the demo system; re-running `generate.ts` changes only the fixture membership's `sourceHash` (the chunk files are byte-identical). Tests (`tests/regionMembership.test.ts`, "admits on the fixture"): with the real `admits` only, springs and levers lose their regions but keep their homes and shares; with the fixture's additions, the committed file; **a fixture region admitting only `demo`** (the face) keeps the gears and refuses a musculoskeletal structure at the same vertices. Also: the pure rules, the checks, every real structure in a region that admits it (`regionMembership.test.ts`); the authoring checks, the copy-through, the decision 9 list, and anchors from the fixture registry's widgets (`regionVolumes.test.ts`).
- **ADDING-A-SYSTEM finding:** step 13 should say to add the new system to the `admits` of any region it belongs in, and that a region admitting only it (a cavity) is how organs stay out of the walls; the bone-anchor limit is gone.
