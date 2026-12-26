# Milestone 26 Plan: Brain, spinal cord, eye and ear: mapping, geometry, visibility (SPEC-nervous M26)

Source of truth: `SPEC-nervous.md` (M24–M27), §11 M26, with §0 (D2, D4, D7), §2, §3, §6, §7, §9, §10 and §13. The groundwork is `docs/HANDOVER-M23.md` §6, `docs/HANDOVER-M19.md` §6 and the M24 audit (`assets/audit/nervous.json`, which already holds every object of this layer). The steps follow `docs/ADDING-A-SYSTEM.md`; note every gap (M27 fixes the doc).

`SPEC-nervous.md` wins over the earlier specs where they conflict; on facts about the build, `docs/HANDOVER-M23.md` wins over it. `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **216**.

Subagents: none planned. The names and lobe tables are judgement tables in the main session (§2 rule 6).

## Goal

The second nervous layer, `neuraxis` ("Brain, spinal cord and senses"), built, placed, coloured and reachable, with **no content yet**:

- **Mapping (§6.1):** 329 source objects → IDs, with the names table, the lobe table and the brainstem joins. **Report back.**
- **Geometry (§6.2):** nesting measured, holes closed where they aren't real openings, about 330 k triangles at high, the head's phone budget held.
- **Visibility (§6.3, §7.1, §7.2):** the depth peel for any layer, "Peel to see", a sweep over every buried part. **Checkpoint** (D4).
- **Colour (§9):** natural colours per structure. **Checkpoint** (D2).
- **Neighbours (§7.3)** inside the layer, with a report.
- **The nerves' waiting origins** (27 left and midline files) turned into real links.
- **Bench gate (§10)** and the desktop budget (D7).

**Nothing else changes:**
- Existing goldens stay identical, the muscles' depth URLs and file included. The exceptions, each listed for approval: the nerves' new links, the nerves with no model that take their region from a neighbour, and the new IDs' own entries. **No standing approval covers this system.**
- No regression with the layer Off. Draw calls under 20. Phone budget 450 k. Main chunk ≤ 533 kB (521.3 today, to last through M27).

## Where the spec and the build differ

Checked on 2026-12-24 against the repo, the audit and the source file. The spec's intent stands; the right-hand column is what this plan does.

| # | Spec says | The build or the source | What this plan does |
| --- | --- | --- | --- |
| 1 | §3: join the brainstem halves, as the sternum's three objects | Each half is **walled at the midline**: 20 % of the midbrain half's surface, 16 % of the pons's and 26 % of the medulla's lies within 0.5 mm of it. A plain join would leave a double wall inside, which every section across the midline would show | FD tries the join with the two inner walls removed and the edges welded, and shows it cut as well as whole. If it isn't clean, the spec's fallback: halves as parts of a no-mesh parent |
| 2 | §7.1: the stops hide the meninges, then the cortex and shells, then the white matter; "what is left: nuclei" | **The midbrain, pons and medulla are in no stop,** so the 28 nuclei inside them would never show | Proposed: they go at stop 3, with the hemispheres' white matter |
| 3 | §7.1: stop 2 hides "the cord's outer tracts" | The cord's surface is one mesh, `White matter of spinal cord`; 26 of the 29 other parts are buried in it, the outer tracts included | Proposed: that mesh at stop 2, the tracts at stop 3, the grey matter left |
| 4 | §7.1: "parts inherit unless listed" | A nucleus is a part of the pons, which stop 3 hides, so inheriting would hide it too | Every buried part is listed; a test fails if a part measured inside a structure isn't deeper than it |
| 5 | §7.1: four settings (All, 1, 2, 3) for this layer | The build has one depth layer (`DEPTH_LAYER`, one `muscleDepth` in the store, one `DEPTH_FILE`), typed for the muscles' three settings, across 19 files in `src/`. A third stop in a muscles link is an old value read as 2 (`legacy`) | FF: stops, file, store and URL per layer; the muscles' form and legacy value unchanged, tested on the fixture too |
| 6 | §6.1: cortex patches belong to a lobe | The "128 patches" include the **hippocampus** (filed under the limbic lobe), which is deep; and 18 patches sit under "Interlobar sulci", with no lobe | The hippocampus is a deep structure at the depth of the nuclei. The 18 get a lobe each from the table |
| 7 | §3: the cauda equina and roots are `spinal_cord_part`; the cochlear nerve may be in either layer | All are already in the `nerves` layer (M24), with content and links | They stay there |
| 8 | §3: eye parts are cornea to lacrimal apparatus | The ciliary body is an empty curve. *Corrected in FD:* the "anterior" and "posterior segments" aren't spaces but the ciliary body and the choroid | Named for what they are, asked at FD's gate (QUESTIONS 217) |
| 9 | §12: zonular fibres are 68 k triangles | Only the right eye's; the left has 704 | Both decimated to the same target, or the left mirrored if they look different (that is geometry we'd make: **asked first**) |
| 10 | §10: room for about 190 k in the head at low | The head is at **292 k** today: 260 k then, and 32 k of nerves since (target 30 k). 158 k are left | The spec's 140 k ceiling still fits, with 18 k spare |
| 11 | §10, D7: decide the budget at the bench | The desktop has 6 k triangles left, so from the first build "everything at high" (about 3.32 M) is over 3.0 M and the governor drops layers to low. Nothing breaks, but the PC looks different until the gate | The gate comes before the merge, so `main` never ships that state undecided |
| 12 | §10: if draw calls pass 20, merge the outline batches | Already done (M22 EL). The worst case is 16 to 18 (the thoracic aorta at tier 2), and this layer adds one, or two with its ghosts | Measured as soon as the layer is registered (FG), not at the end. If it is over, options go to the user |
| 13 | §7.3 limits neighbours to this layer, bones and ganglia; §7.4 gives the eye its muscles through them | Pairs that aren't measured can't appear (difference 9 in M24's plan) | FI also measures the eye against the muscles |
| 14 | §5.1 validates the waiting `emerges_from` entries in M26; §11 lists it in M27 | `validate-content` fails as soon as an ID has a waiting key | M26, in FI |
| 15 | §7.2: "Inside: Pons" | Nothing records what is inside what | FE's nesting measurement is committed as data, and the button reads it |
| 16 | §4.3: `cranial_cavity` fitted "to the brain parts once mapped" | Fitted round the skull in M24 (approved) | Checked against the brain in FG; changed only if a brain part falls outside, and then listed |

## The user's decisions

The spec's recommendations are the defaults until the user answers. The stops in M26: the mapping report (FD), the visibility rule D4 and the colours D2 (FH), the bench and budget D7 (FJ), and every golden change.

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m25` at the #50 merge (`0fb0223`), `current` 26, this plan | none | the user (`/m25/` live) | `m25` frozen, plan written | **Done** (2026-12-24) |
| FD | design | The mapping script: IDs, kinds, parents, sides, `content/neuraxis/names.json`, the lobe table, exclusions, and the trial join of the brainstem halves | none | §3, §6.1, `assets/audit/nervous.json` | every one of the 329 objects mapped or excluded with a reason; tests like `tests/nerve-ids.test.ts`; **gate: report back with counts, both tables and the join pictures** | **Done** (2026-12-24); all four proposals approved |
| FE | design | Measure the geometry: what lies inside what, which holes are real openings, the section pictures of the cord and cerebellum | none | FD | nesting data committed; a hole list with a decision per hole | **Done** (2026-12-24; `docs/batches/FE/report.md`) |
| FF | design | The depth peel for any layer: stops, file, store, URL, Layers panel, announcements; tested on the fixture | none | §7.1, the muscles' depth | no golden change; two layers with their own depth in the fixture build | **Done** (2026-12-24) |
| FG | routine | Register the `neuraxis` layer (kinds `contentPending`, provisional colours), build it chunked, place it in the regions, check the AO, the head's phone budget and the draw calls | none | FD, FE, §6.2, `admits` | `check-models` passes; head at low ≤ 140 k for this layer; draw calls < 20; new IDs' goldens shown to the user | **Done** (2026-12-24; `docs/batches/FG/report.md`); goldens approved (2026-12-25) |
| FH | design | The depth file, "Peel to see", the sweep over every buried part, the natural colours, and the checkpoint's pictures | none | FE–FG, §6.3, §7.2, D2, D4 | the sweep passes; **gate: the user approves the visibility rule and the colours** | **Built** (2026-12-25; `docs/batches/FH/report.md`); **gate approved by the user** (visibility, colours, the mirrored right retina) |
| FI | design | `part_of_division`, the measured neighbours with their report, and the 27 nerves' waiting origins as real links | none | FG, §5.1, §7.3 | `awaiting.json` empty; pair count reported; **golden list approved** | **Done** (2026-12-25; `docs/batches/FI/report.md`); golden list approved and written |
| FJ | routine | The bench links and the worst-case measurements | none | everything above, §10 | **gate: the user's PC and phone figures; D7 decided** | **Done** (2026-12-25; `docs/batches/FJ/bench-gate.md`): every link at its display's rate, **the desktop budget is 3.5 M**; draw calls 17 at most |
| FK | routine | Wrap-up: e2e for the layer, main chunk, `STATUS.md`, fresh-clone check, full Playwright, `/m26/` | none | everything above | exit criteria ticked | **Done** (2026-12-25), but for the merge and the user's look at `/m26/` |


## Exit criteria (spec §11 M26)

- [x] The handover (`m25` frozen at `0fb0223`); the list of differences between the spec and the build.
- [x] Mapping, the names table, the lobe table, the brainstem joins. **Report back** (approved).
- [x] Nesting measured; holes closed where they aren't openings; build; the AO check.
- [x] Generic multi-layer depth peel; the "Peel to see" button; the buried-part e2e sweep. (FF, FH)
- [x] **Visibility checkpoint** (§6.3) and **colour checkpoint** (D2). (approved 2026-12-25)
- [x] Neuraxis adjacency, and its report; the waiting `emerges_from` entries validated.
- [x] **Bench gate** (§10) and the D7 decision (3.5 M desktop); the worst-case draw calls under 20 (17 at most).
- [x] No regression with the layer Off; registry isolation allowlist empty; main chunk ≤ 533 kB (524.6).
- [x] `npm run check` passes in a fresh clone; the full Playwright run passes.
- [ ] **Hosted copy is live and linked below**: `/m26/`: https://ajmarr04-ux.github.io/SkeletonViewer/m26/

## Decisions made in this plan (say if any should change)

1. **One layer,** not a separate "Sense organs" one: the draw-call worst case is 16 to 18, and the spec allows a split only at 17 or less.
2. **The kind stays `brain_division`** in the data, as in the spec, also for the eye and the ear; its wording on screen follows the structure.
3. **The kinds stay `contentPending`** until M27, with placeholder panels. The tier rules (§7.4) are M27's.
4. **No brain content before the visibility checkpoint** (§6.3).

## Session notes

(Each session adds its notes here, newest first.)

### FK (2026-12-25): wrap-up
- **New e2e:** the layer's own depth control (`neuraxis.spec.ts`): at each stop exactly the depth file's structures are drawn, On and Ghost, the muscles' stop stays, axe passes with the control open, and a shared link keeps the stop.
- **Fresh clone** (`afe65d2`): every step of `npm run check` passes: 1,382 tests, 1 skipped by design; main chunk 524.6 kB of 533. Run as three parallel groups it takes a minute and a half.
- **Full Playwright run:** 300 of 300 pass in 18.7 min with `--workers 3 --fully-parallel`.
- **Load against M25, the layer Off** (`perf-load`, M26 / M25, the clean pair): desktop skeleton 2.02 / 2.02 s, full detail 5.02 / 4.99, muscles on 3.52 / 3.51; phone 2.02 / 2.02, 5.01 / 5.04, 3.75 / 3.70. No regression. Run nothing beside `perf-load`: file commands during a first pair cost M26 0.4 s on the desktop skeleton.
- **`STATUS.md`** describes M26: counts (2,701 structures, 2,579 with a mesh), mapping, neighbours, where the build differs from the spec, loose ends. The nerves' tier rules were missing from its table since M25 and are in it now.
- No golden changed.
- **For M27:** the hole report says of this layer that "every hole of the source stays open" (`holeMaxEdges: 0`), but the `repairs` stage closes all but the real openings and seams; §11 has M27 update that report.

### FJ (2026-12-25)
- **The gate is closed (D7):** the PC holds 75.2 fps with every layer solid (5th percentile 74.1, 73.5 with a section), the iPhone 58.8 on all three links, and loads are under 0.75 s. `DESKTOP_BUDGET` is 3.5 M, with 177 k to spare; everything On is no longer capped.
- The 27 nerves' goldens of FI were approved and written: only their panels and tiers changed.
- The links, the instructions and the container's figures: `docs/batches/FJ/bench-gate.md`. `DEVICE=m26 npm run bench-container` runs the five; with `DEVICE_BASE=<url>` it prints them and the two load links.
- **"Brain in section" has no preset yet** (M27), so link 3 spells the view out: the brain On, the bones ghosted, the head, a sagittal cut at 0.5.
- **Draw calls:** the brain ghosted under a muscle or a nerve at tier 2 is new in `tests/e2e/worstcase.spec.ts`; the highest of all views is 17.
- **Difference 11 can't hold as written:** the hosted copy is built from `main`, so the user's devices can't open the links before a merge. The user merged first (#51, `35136de`); until this session's change reaches `main`, the live site draws the muscles at low with everything On.

### FI (2026-12-25)
- Report `docs/batches/FI/report.md`, golden list `goldens.md` beside it (27 nerves, one link each).
- **Neighbours at 1 mm and 10 %**, not 4 mm and 5 %: the distance is the lever, a stricter share isn't. 893 pairs, five structures above 20. `AdjacencySpec.targets` takes a layer's kinds or IDs (the ganglia, the eye muscles; difference 13).
- `part_of_division` (280, from the ID table); 27 `emerges_from` links; `awaiting.json`, `AWAITING` and its warning are gone. `LayerContent.warn` stays, unused.
- "Spinal cord" as an origin is the whole (no mesh), drawn as its parts. No no-model nerve changed region.
- The right retina is `mirror:Retina.l`; only the head chunks changed. A mapping change to one structure is a rebuild of the layer (about 3 min), then `neuraxis-peel`, `regions`, `adjacency`, `docs:tables`, `colours:report`.
- A colour table may allow a swatch beside another layer's one colour (`allowed`; QUESTIONS 234).
- Checks: the full Playwright run (297); every step of `npm run check` but the goldens and the graph tests that read them, which wait for the user.
- **For M27:** the tier rules and panels follow the two new types; QUESTIONS 235 (the pituitary and pineal glands).

### FH (2026-12-25)
- Checkpoint report with pictures: `docs/batches/FH/report.md` (pictures from the app: `src/systems/nervous/mapping/neuraxis/checkpoint.ts`).
- `content/neuraxis/depth.json` (1 to 4) with the layer's `depth`; `npm run neuraxis-peel` measures how hidden each structure is at each stop on the shipped models (8 s, `--check` in `npm run check`) into `assets/build/neuraxis-peel.json`, shipped in the layer's content chunk (`LayerContent.peel`, `src/content/peel.ts`, `PeelNote` in `InfoPanel.tsx`). Generic; the fixture's widgets have one.
- `siblings: "ghost"` on a layer: a selected part's siblings are ghosted instead of solid.
- Colours: `content/neuraxis/colours.json`, `mode: "per-structure"`. Fitted by a search against the touching pairs, the marks and the cap rule. Changing one means checking all three (`tests/neuraxis-visibility.test.ts`, `colourVision`, `sectionClip`).
- No golden changed. Checks: every step of `npm run check`; the full Playwright run (297). Main chunk 524.6 kB.
- **For FI:** once `neuraxis_adjacent_to` has its file, `colours:report` and `tests/colourVision.test.ts` hold the touching pairs from it, and the live measurement in `tests/neuraxis-visibility.test.ts` can go. The white matter of a hemisphere has 78 neighbours, the pons 75, the medulla 60 at 4 mm and 5 %, so §7.3's stricter share is needed.

### FG (2026-12-24)
- Report `docs/batches/FG/report.md`, golden list `goldens.md` beside it. The layer is `neuraxis`, code `e` (`x` is an "unknown code" in a golden address, so it stays unknown).
- **The repairs are a build stage** (`scripts/blender/repair_lib.py`, `repairs` in `build.json`, `joins` and `mirror:` in the mapping); `trial_join.py` and `measure_holes.py` use the same code. New: `specks` (QUESTIONS 228). A structure whose inner sheet or speck stuck out is checked against its bounds without it.
- 329,802 / 149,909 triangles; the head at low 129,855 of this layer, 421,717 of the phone's 450,000 with every layer On, so 28 k are left. Everything at high is 3.32 M: until D7 the governor draws the muscles at low there.
- Draw calls 12 to 17 (`tests/e2e/worstcase.spec.ts`). Main chunk 524.3 kB.
- 157 regions removed and 6 added by `overrides.json` for the new structures only (QUESTIONS 227); no existing structure moved.
- Checks: every step of `npm run check` passes but the goldens and the ID count that follows them (approved and written 2026-12-25); 25 Blender tests; the full Playwright run passes (294).
- **For FH:** the tan passes every colour rule with ghosts held to 25 %. `depth` and its file still go in together. `parentOf.childKind` takes one kind, and this layer's divisions have parts of several: extend it before nesting or "Peel to see" needs it.
- **For FI:** the five keys of `awaiting.json` are IDs now and only warned about; delete that branch in `emergence()` with the file's last key. The no-model nerves may change region then.

### FF (2026-12-24)
- Any layer may have its own depth peel: `depth: { stops, hides, legacy? }` in `layer.ts` and `depthFile` in `content.ts`. One control per layer in the Layers panel (`depth-<layer>-<stop>`), one store field (`depths`, only the peeled layers listed), the muscles' URL form for each (`m:ghost:2,w:on:3`), presets' `depths`.
- **Unchanged for the muscles:** the file, the URLs, the old value 3 read as 2, the announcements and every golden (the harness reads `depths.muscles` instead of `muscleDepth`).
- The announcement is worded by the layer (`hides`) and counted by kind, a whole's parts once.
- A system other than the bones' is also written to the URL when one of its layers is peeled while Off, as the muscles were.
- The fixture's widgets have four stops, the number the brain's layer will have, so two layers peel in the fixture build.
- Checks: Vitest 1,360 passed, every step of `npm run check` passes, the full Playwright run passes (290 tests).
- For FG: register `neuraxis` without `depth`, or with it and the file together; one without the other fails `validate-content`.
- For FH: the brain's stops are All, 1, 2, 3, so its file uses depths 1 to 4, and 4 is what is never peeled. `setLayerDepth(layer, stop)` is what "Peel to see" calls; `peeledIn(layer, stop)` says what a stop hides.

### FE (2026-12-24)
- Report `docs/batches/FE/report.md`; tables `assets/build/REPORT-neuraxis-geometry.md`; data `assets/build/neuraxis-nesting.json` (`npm run neuraxis-nesting`, Blender, about a minute). QUESTIONS 224–226.
- **For FG, four repairs beside the joins**, all working as trials in `neuraxis/measure_holes.py`: `inner_sheets`, `close_recessed` (`RECESS_MM`), `trim_sleeves` (the spinal dura) and the closing of loops Blender's filler refuses (`close`). `cleanup()`'s one `holeMaxEdges` isn't enough: it needs a list of structures left open (`REAL_OPENINGS` in `neuraxis/rules.ts`). Close holes before judging the winding.
- **For FH:** only 71 of the 189 structures hidden from outside have a container. The thalamus, basal nuclei and ventricles are inside nothing, so "Inside: X" needs a second wording, and the depth test "deeper than its container" doesn't cover them: use `hidden` (≥ 0.98) for the sweep.
- **For FH's pictures:** a section shows the inside of the cord between its tracts (QUESTIONS 225). Drawing caps at the plane's depth was tried and smears them.
- The sclera, dura and other hollow shells fill solid in a section; the innermost cut face wins, so what they contain stays visible.

### FD (2026-12-24)
- 345 IDs, 319 with a mesh (`npm run neuraxis-ids`); all 329 objects used or left out with a reason. Report: `docs/batches/FD/report.md`; QUESTIONS 216–223.
- **Five meshes aren't what their names say** (internal capsule, choroid, ciliary body, vestibule with canals, middle frontal sulcus). Found by position and overlap, then by picture. FE should look at every structure it measures the same way.
- The joins work (difference 1): cutting 0.2 mm off each half at the midline removes the whole wall. `join_halves` in `neuraxis/trial_join.py` is the trial; **FG moves it into the build** as a generic step, with `mirror:` sources and the `joins` table. The bounds check must allow the 0.2 mm.
- Read `joins` from the mapping, not from the number of sources: the tentorium and central canal are plain joins.
- For FE: the sclera has no inner wall, so a section fills it solid and the eye's other caps lie over it. The inner ear's meshes face inwards in the source.
- For FF/FH: the largest division has 31 parts (the cerebellum), the frontal lobe 23, so `maxParts` is 31.

### Handover (2026-12-24)
- `/m25/` confirmed live by the user. `m25` frozen at `0fb0223`, `current` 26.
- The layer's 329 source objects: 326 meshes and 3 curves (one a short stretch of the central canal, two empty: the ciliary bodies), 1,196,040 triangles. Every `.l` has its `.r`, with equal triangle counts except the zonular fibres.
- Difference 1 comes from a read-only Blender check (share of each half's surface within 0.5 mm of the midline); the head's triangles from `assets/build/located-in.json`. The other figures are the audit's and the handovers'.
