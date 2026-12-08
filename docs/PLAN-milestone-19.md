# Milestone 19 Plan: Polish and measurement (Organs spec, M19)

Source of truth: `SPEC-organs.md` §9 (budgets), §10 (tests), §11 (M19), §12 (open questions: the desktop budget) and §13 (working rules: M19 fixes `docs/ADDING-A-SYSTEM.md`). The earlier specs, `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **159**. This is the last milestone of the organs phase.

## Goal

Measure and close the organs phase:
- the **user bench gate** on real devices: the PC with every layer solid (it decides whether the desktop budget rises from 1.5 M to 2.0 M), the iPhone with the Thorax at low, and a section on, on both;
- **stencil capping** only if the bench and the hole report (`assets/build/REPORT-sections.md`, QUESTIONS 158) justify it;
- **accessibility on the new UI**: axe-core on every UI state the organs and sections added, the keyboard-only pass extended to them, and the announcements for organs and sections checked and tested;
- **the documents**: `STATUS.md` describes the organs system (§2–§5), sections and the new regions; `docs/ADDING-A-SYSTEM.md` gains everything this phase found missing (the curve stage, `admits`, adjacency, and the findings collected in the M16 CT, M17 DC and M18 DH notes).

**Nothing else changes** unless a measurement calls for it: every golden stays identical, draw calls and the container bench match M18, and the main chunk stays at or under 509.5 kB (M18: 504.7 kB).

Out of scope: new content, new systems, the vessels and nerves (a later spec), the content review of `content/QUESTIONS.md` (open any time).

## What exists already (M1 to M18)

- **Budget governor** (M13 BP, `src/scene/budget.ts`): `DESKTOP_BUDGET` 1.5 M, `PHONE_BUDGET` 450 k, counted from the index's triangle totals for the view; it caps layers to low, then prompts for a region. Every layer On is 1.81 M high, so today the desktop governor caps the heaviest layers (M18 container bench: every layer on, 1.24 M drawn).
- **Bench** (`?bench`, `src/scene/bench.ts`): a 360° orbit over 10 s, median and 5th-percentile FPS, draw calls, triangles, LOD. The user benched the live site at M2, M4, M7 and M14 (STATUS §12; M14 BZ with `DEVICE=1` links). `npm run bench-container` has `EVERY=1` and, since M18 DH, `SECTION=1`. In the container a section roughly halves the frame rate (bones 7.3 → 4.5 fps): the solid batches turn double-sided and every fragment runs the clip test.
- **Region triangle totals:** `regionTriangles(layer, lod, key)` in the ID index (`src/regions/index.ts`), the same numbers the governor counts.
- **Caps** (M18 DE): back faces drawn flat and darker, no stencil. 45 structures have open edges (`REPORT-sections.md`); among the organs, the stomach and its mucosa, the trachea, the hypophysis, the duodenum and two lung lobes (QUESTIONS 158, default: leave them, decide here).
- **Accessibility:** axe-core on every M10–M13 UI state and the M18 Section control and legend row (`tests/e2e/a11y.spec.ts`); the keyboard-only pass (`tests/e2e/keyboard.spec.ts`) predates the organs and sections; announcement tests (`tests/e2e/announce.spec.ts`, unit tests in `tests/fixture.test.ts` and elsewhere).
- **Documents:** `STATUS.md` was rewritten for the platform at M15 CI; M16, M17 and M18 each added only a short note at the top. `docs/ADDING-A-SYSTEM.md` (73 lines, M15 CJ) predates the organs; the findings for it are in the M16 CT, M17 DC and M18 DH notes.

## Progress

Session kinds: **design** = strong model; **routine** = Sonnet is fine. **No subagents** (no batch of 100+ judgement items). Session IDs continue from M18 (DI onwards).

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | design | Freeze `m18`, `current` 19, this plan (step 0) | none | `SPEC-organs.md` §9, §11 | `m18` frozen at `9de3f6c`, plan written | **Done** (2026-12-08) |
| DI | routine | Bench preparation: the device links, the phone Thorax check from the region totals, the container figures, and a short page of instructions for the user (step 1) | none | decisions 1–3 | links and instructions ready; Thorax-at-low total reported | **Done** (2026-12-08). See DI notes |
| (user) | — | **User bench gate**: the user runs the links on the PC and the iPhone on the live `/m19/` copy and reports the figures, and answers QUESTIONS 158 if they wish | — | DI | figures reported | **Done** (2026-12-08), after DM; figures in the DJ notes |
| DJ | design | The budget decision (2.0 M or 1.5 M) from the figures, and the stencil-capping decision; build stencil capping only if decision 5 says so (step 2) | none | the user's figures, decisions 4–5 | budget set and tested; stencil built or the reason not recorded | **Done** (2026-12-08): 2.0 M; no stencil. See DJ notes |
| DK | routine | Accessibility: axe on every new UI state, the keyboard pass extended to the organs and sections, the announcements checked and tested (step 3) | none | decisions 6–8 | the new tests pass; any violation fixed | **Done** (2026-12-08), before DJ (the user can't run the bench yet). See DK notes |
| DL | design | The documents: `STATUS.md` §2–§5 for the organs system, sections and regions, §12 with the device figures; `docs/ADDING-A-SYSTEM.md` with every finding (step 4) | none | decision 9, the CT/DC/DH notes | both rewritten; `tests/docsPaths.test.ts` passes | **Done** (2026-12-08), before DJ; §12's device rows wait for DJ. See DL notes |
| DM | routine | Wrap-up: full checks in a fresh clone, Playwright, `perf-load`, bench, main chunk, notes, `/m19/` (step 5) | none | everything above | exit criteria ticked; `/m19/` live | **Done** (2026-12-08), before DJ (the gate is still open). See DM notes |

## Exit criteria (spec §11 M19)

- [x] **User bench gate** (DJ: every link at the display rate): PC with everything solid (decides the 2.0 M budget); iPhone with Thorax at low; a section on, on both. Low Power Mode off on the iPhone if possible (STATUS §12).
- [x] Stencil capping, only if the bench and the hole report justify it (built, or the reason it wasn't recorded): not built, the reason in the DJ notes.
- [x] axe-core on every new UI state; the keyboard pass extended; announcements for organs and sections (DK).
- [x] `STATUS.md`: the organs system in §2–§5, sections, the new regions; `ADDING-A-SYSTEM.md` updated with everything this phase found missing (the curve stage, `admits`, adjacency) (DL; STATUS §12's device rows DJ).
- [x] Phone: the Thorax with every layer at low stays under 450 k (spec §9), from the region totals (DI: 172,167; pinned in `tests/budget.test.ts`).
- [x] All goldens unchanged; bench and `perf-load` match M18; main chunk ≤ 509.5 kB; the registry isolation test passes with no new allowlist entry (DM: 504.7 kB).
- [x] **Hosted copy is live and linked below** (the user ran DJ's bench on it) (an extra requirement for every milestone). `/m19/`: https://ajmarr04-ux.github.io/SkeletonViewer/m19/

## Decisions made in this plan (say if any should change)

1. **The bench links** (DI) are printed by `bench-container` (a new `DEVICE=m19` list beside M14's `DEVICE=1`) and listed in the instructions with the live `/m19/` base URL. They are `?bench` links, so the figures come from the same page as every earlier row of STATUS §12:
   - PC: every layer On, solid, high LOD, with a `?budget=` override above 1.81 M so the governor doesn't cap anything (the question is whether the PC holds its frame rate *uncapped*); the same with a transverse section on; the same with a muscle at tier 2, antagonists and a section (the draw-call view).
   - iPhone: every layer On at low in the Thorax (`reg=thorax&lod=low`); the same with a section on; "Thorax in section" itself.
   The user runs each once (two if the first is noisy) and reports median and 5th-percentile FPS, draw calls and triangles. DI checks first that the override exists for a bench link, and adds it generically if it doesn't (no layer named).
2. **"Holds the frame rate"** (spec §9) means the median is at the display's refresh rate within 5 % (PC: 75 Hz, so ≥ 71.3 fps) and the 5th percentile is at least 90 % of it. The section links are reported, not gated.
3. **The phone Thorax check** (spec §9) is computed in DI from `regionTriangles` for every layer at low in `thorax` (the same count the governor uses) and reported; if it is over 450 k, that is a QUESTION, not a fix.
4. **The budget** (DJ): if the PC holds its frame rate with every layer solid, `DESKTOP_BUDGET` becomes 2.0 M (spec §12's default) and the governor's tests and `tests/e2e/budget.spec.ts` follow; otherwise it stays 1.5 M and the reason goes in the notes. The phone budget doesn't change.
5. **Stencil capping** (DJ) is built only if both hold: the user answers QUESTIONS 158 with (c) or asks for solid cuts, and the section benches leave room for a second pass (the section links at the display rate on the PC and at or above the iPhone's Thorax figure without a section, within 10 %). Otherwise the v1 caps stay, and the notes record which condition failed. If built, it is generic (no layer named), off-switchable, and passes the M18 pixel check, the draw-call limit (20) and the main-chunk limit.
6. **axe-core** (DK) gains the states the organs and sections added: an organ's panel (with "Lies against" grouped by layer), a duct's, a gland's and a membrane's; the sidebar's Organs system row and its tree open; an organs preset pressed; the region picker's Inside view; "Thorax in section" on, with the Section dialog and the legend row. WCAG 2.2 A/AA, no rule disabled, as before.
7. **The keyboard pass** (DK) gains: the Section dialog by keys (choose a mode, move the slider, Flip, Lock), the `C`, `Shift+C`, `,`, `.` keys from the canvas, an organs preset from the Layers panel, an organ selected from the tree and its tiers, and the region picker's Inside view, each with a visible focus ring.
8. **Announcements** (DK): an e2e in `announce.spec.ts` for the organs (an organ's tiers counted by kind: organs, ducts, glands, membranes; a part selected through its organ; an organs preset) and for sections (a mode, a step, Flip, the lock, Off, and "Thorax in section" as one message). Wording that reads wrong is fixed in the descriptors' `wording`, never in generic code by name.
9. **The documents** (DL): `STATUS.md` §2 (systems and layers: the organs system), §3 (what a new system needs: with the curve stage, `admits`, adjacency, `shipsWithOwnSystem`, `handWrittenTwins`, region and section presets), §4 (the descriptor reference: every field added in M16–M18), §5 (edge types: already generated), plus sections in §7 and §9, the new regions in §11 and the device figures in §12. The M16–M18 notes at the top are folded in and removed. `ADDING-A-SYSTEM.md` takes each finding from the M16 CT, M17 DC and M18 DH notes, and each step still names the fixture file that does it.

---

## Step 0 (handover): freeze `m18`, plan M19

`deploy/pages.json`: `m18` frozen at `9de3f6c` (the merge of ajmarr04-ux/SkeletonViewer#39), `current` 19. `/m18/` confirmed live by the user; ticked in the M18 plan, README row 18 updated, row 19 added. This plan.

## Step 1 (DI): bench preparation

Decisions 1–3. The `DEVICE=m19` links, the budget override check, the Thorax-at-low total, the container figures for the same links (for comparison only), and a short instructions page for the user (in the plan's DI notes, with the links in full). Then hand over to the user.

## Step 2 (DJ): budget and stencil

Decisions 4–5, from the user's figures. STATUS §12 gains the M19 rows.

## Step 3 (DK): accessibility

Decisions 6–8.

## Step 4 (DL): the documents

Decision 9.

## Step 5 (DM): wrap-up

- **Checks:** `npm run check` in a fresh clone (`node_modules` symlinked); Playwright, both projects, in the background with a log grep; `perf-load` and `bench-container` against M18; the main-chunk size.
- **Notes:** a closing note for the organs phase (what M16–M19 delivered, what stays open).
- **Hosting:** the `/m19/` snapshot and the README link.

---

## Session notes

### Handover (2026-12-08, design)
- M18 merged as `9de3f6c` (ajmarr04-ux/SkeletonViewer#39); the Deploy run succeeded and the user confirmed `/m18/` is live. Frozen in `deploy/pages.json`, `current` 19; README rows 18 and 19 updated.
- This plan written from `SPEC-organs.md` §9–§13. The decisions above are the plan's proposals; the user may change any of them before DI.

### DI (2026-12-08, routine): bench preparation (the gate is open)

- **The budget override on a bench link.** `?budget=` was read only with `?debug` (M13 BP), so a plain `?bench` link couldn't lift the governor. `deviceBudget` (`src/scene/budget.ts`) now reads it with `?debug` **or** `?bench` (generic, no layer named): the PC links measure the candidate budget itself (2.0 M, spec §12) without the debug overlay. Test: `tests/budget.test.ts` (`?bench&budget=2000000` → 2.0 M from the URL; a bare `?budget=` still ignored). Every layer On at high is 1,809,608 triangles, so at 2.0 M the governor caps nothing and shows no prompt.
- **The phone Thorax check (decision 3):** every layer at low in `thorax`, from `regionTriangles` (the governor's own count): bones 27,303, cartilage 23,072, ligaments 9,026, muscles 83,536, organs 21,400, membranes 7,830, **total 172,167**, well under 450 k (38 %). Pinned in `tests/budget.test.ts` (the exit criterion "Phone: the Thorax … under 450 k").
- **`DEVICE=m19 npm run bench-container`** runs the six links below in the container (with `?debug` added for the figures); `DEVICE=m19 DEVICE_BASE=<url> npx tsx scripts/bench-container.ts` prints them on a base and runs nothing. Every `layers=` is written from the registry; the iPhone's preset link from each preset that sets a section (`presetModes`, its region and `formatSection`), so a new section preset adds a link.
- **Container reference** (SwiftShader, 1280 × 800, labels off, medians of 3; for comparison only, real devices decide):

| Link | Median / 5th pct FPS | Draw calls | Triangles | LOD |
| --- | --- | --- | --- | --- |
| PC 1. every layer solid, budget 2.0 M | 1.9 / 1.1 | 6 | 1,809,608 | high (uncapped) |
| PC 2. the same, `cut=t:0.5` | 0.8 / 0.7 | 6 | 1,809,608 | high |
| PC 3. the same, FCR (left) tier 2, antagonists, section | 0.9 / 0.7 | 11 | 1,652,357 | high |
| iPhone 1. every layer, `reg=thorax`, low | 4.7 / 3.3 | 6 | 172,167 | low |
| iPhone 2. the same, `cut=t:0.5` | 1.2 / 0.9 | 6 | 172,167 | low |
| iPhone 3. "Thorax in section", low | 2.2 / 2.0 | 3 | 132,239 | low |

  PC 1 draws the whole 1,809,608 (the governor capped it to 1.24 M at M16/M18), so the override works; iPhone 1 draws exactly the index's Thorax total. Draw calls stay under 20 everywhere. A section costs the container 55–75 % of its frame rate here (more than M18's "about half" on bones only: more fragments, double-sided).
- **Hosting.** The live `/m19/` is built from `main`. Links iPhone 1–3 work there now; links PC 1–3 need this session's `?bench&budget=` (before it, `budget=` is ignored without `?debug` and the governor caps the PC to 1.24 M), so **merge DI to `main` before the PC runs** (as M14 BZ did). Until then the PC links work with `?debug&bench&…` instead (the debug overlay draws on top; figures comparable but not identical).
- **Checks.** `npm run check`: pass (1,062 tests, 1 skipped). `tests/e2e/budget.spec.ts`: 7 passed. (The env value is `m19`, not the system's ID: the registry isolation test refuses a quoted system ID in `scripts/`.)

#### Instructions for the user (the bench gate)

On each device, open each link, wait for the orbit to finish (about 10 s after the models load), and copy the bench panel's figures: **median FPS, 5th percentile FPS, draw calls, triangles, LOD** (a screenshot of the panel is fine). Run each once; run it again if the first looks noisy (a stutter while loading). Leave labels off.

**PC** (Chrome, the 75 Hz display; after DI is merged):
1. Every layer solid, uncapped: https://ajmarr04-ux.github.io/SkeletonViewer/m19/?bench&budget=2000000&layers=b:on,c:on,l:on,m:on,o:on,p:on
2. The same with a transverse section: https://ajmarr04-ux.github.io/SkeletonViewer/m19/?bench&budget=2000000&layers=b:on,c:on,l:on,m:on,o:on,p:on&cut=t:0.5
3. The same with a muscle at tier 2, antagonists and the section: https://ajmarr04-ux.github.io/SkeletonViewer/m19/?bench&budget=2000000&layers=b:on,c:on,l:on,m:on,o:on,p:on&sel=flexor_carpi_radialis_left&tier=2&ant=1&cut=t:0.5

**iPhone** (Safari; **turn Low Power Mode off** first, Settings › Battery, or it caps Safari at 30 fps as at M14):
1. Every layer in the Thorax at low: https://ajmarr04-ux.github.io/SkeletonViewer/m19/?bench&layers=b:on,c:on,l:on,m:on,o:on,p:on&reg=thorax&lod=low
2. The same with a transverse section: https://ajmarr04-ux.github.io/SkeletonViewer/m19/?bench&layers=b:on,c:on,l:on,m:on,o:on,p:on&reg=thorax&lod=low&cut=t:0.5
3. "Thorax in section": https://ajmarr04-ux.github.io/SkeletonViewer/m19/?bench&layers=b:ghost,c:off,l:off,m:ghost,o:on,p:off&reg=thorax&cut=c:0.5&lod=low

What the figures decide (decisions 2, 4, 5): PC 1 at ≥ 71.3 fps median with the 5th percentile ≥ 90 % of it → the desktop budget rises to 2.0 M in DJ, otherwise it stays 1.5 M. The section links are reported, not gated, but they decide whether stencil capping has room (decision 5). Optionally answer **QUESTIONS 158** (the holes seen in a cut: leave them, or ask for solid cuts, option (c)); stencil capping is built only with (c) and room in the section figures.

### DK (2026-12-08, routine): accessibility (run before DJ)

- **Order changed.** The user can't run the bench links yet, so DK ran before DJ (DK doesn't depend on the figures). DJ waits for the gate; if the figures are still out after DK, DL (the documents) goes next and DJ follows whenever they come in.
- **axe-core** (`tests/e2e/a11y.spec.ts`, "axe: M19 session DK", decision 6): four tests, every state with no violation and no rule disabled: the panels of the left lung (an organ; its lobes as parts, "Lies against" grouped by layer), the trachea (a duct), the thyroid gland (a gland, Hormones) and the pleura (a membrane, Covers), with the bones, organs and membranes On; the sidebar's Organs system open to the respiratory system; the Respiratory preset pressed; the region picker's Inside view; "Thorax in section" with the Section dialog open and the legend's "Section: coronal" row. **No violation found, nothing to fix.**
- **The keyboard pass** (`tests/e2e/keyboard.spec.ts`, two "M19" tests, decision 7), keys only, every stop checked for a focus ring: from the canvas `C` (a transverse cut at 0.5), `.`, `,`, `Shift+C`, `C` again (sagittal); the Section dialog by Tab and arrows (the checked mode's radio, ArrowDown to coronal, the slider, Flip by Enter, Lock by Space: `cutlock=0` and back); the Respiratory preset from the Layers panel; the tree from `/`, Tab, End, up to the organs root, into the respiratory system, down to the trachea, Enter; its tiers by `R` and `E` ("Show connections", "Show neighbours"); the sidebar closed by its Close button; the region picker's Inside button by Tab and Enter. **No trap and no missing ring found.** (Finding for the tests, not the app: with the sidebar open at 1280 px the region tool is in "More", so the pass closes the sidebar first.)
- **Announcements** (`tests/e2e/announce.spec.ts`, two tests, decision 8), the wording read off the page by a probe first: the liver's tiers ("Liver: connections shown, 8 organ parts and 1 duct."; neighbours counted by every kind on every layer: muscles, muscle parts, membranes, organs, organ parts, glands, ducts), the thyroid gland's and the pleura's; the lung then its lobe ("… selected. Part of lung."); the Respiratory preset as one message; from the canvas `C` ("Section: transverse, 50 % from the top."), `.`, `Shift+C` ("Section flipped: …"); the dialog's mode, lock ("Section through the whole body: …", "Section through the region: …") and Off ("Section off."); "Thorax in section" as one message, then the loads.
- **Wording fixed (in the descriptor, decision 8):** a muscle part's noun was "part", so with the organs on the liver's neighbours read "6 muscles, 1 part, 2 membranes, 4 organs, 8 organ parts, …". The muscle part's `noun` is now "muscle part" (`src/systems/musculoskeletal/muscles/layer.ts`), so the triceps' tier 1 reads "2 bones and 3 muscle parts" and "Show attached muscles" "… 1 muscle and 1 muscle part". Tests updated: `tests/announce.test.ts` (4), `tests/muscleDepth.test.ts` (the validator's message), `tests/softPanel.test.ts`, `tests/e2e/announce.spec.ts`. No golden changed.
- **QUESTIONS 159** (new): a preset without a group pressed after one with a group and the same modes ("Organs" after "Respiratory") changes nothing and says nothing (M17 CU's rule: such a preset leaves the isolation as it is). Default (a): leave it; the options are in the question.
- **Section keys need the canvas focused:** `C` and the others do nothing with focus on the page body (the probe's first try). That is the M18 design (the keys are the canvas's, as the orbit keys are), so not changed; the keyboard pass presses them from the canvas.
- **Checks.** `npm run check`: pass (1,062 tests, 1 skipped; goldens unchanged). Playwright `a11y`, `keyboard` and `announce` specs in full: **32 passed** (7.4 min).

### DL (2026-12-08, design): the documents (run before DJ)

- **`STATUS.md`** brought up to date for the organs phase (decision 9). The M16, M17 and M18 notes at the top are folded in and removed (one paragraph on the phase stays). §1: 1,250 structures in two systems. §2: the organs system, its layers and kinds, body regions with `admits` and the cavities, sections as a platform feature; the goldens at 1,250 IDs. §3: the checklist with every finding (below). §4: the `noun` rule, `byField`'s `values`/`other`/`sets`, `colour.dim` for the organs, `holeMaxEdges` per system, `AdjacencySpec`, and `admits` (authored in `regions.json`, not a descriptor). §5: generated, unchanged. §6: collection 8, the organs' mapping, the curve stage. §7: the organs' files and the every-layer totals (1,809,608 high, 542,849 low), draw calls, the cross-section rendering, the debug hooks. §8: the organs' five kinds and `handWrittenTwins`. §9: state, URL (`cut=`, `cutlock=0`, the `layers=` rule), the organs' tier rules, nested organ parts, panels, announcements (with the M19 DK wording), the section keys and dialog, the a11y coverage. §10: the organs' and membranes' colours, the pause rule. §11: rewritten (42 fine regions, the cavities, `admits`, inheritance, the Inside views, the governor now triggering, the Thorax at low). §12: main chunk M17 and M18, lazy chunk sizes, the container bench M17–M19, a pending row for the device gate (DJ fills it). §13: a new table for the organs spec. §14: QUESTIONS to 159, holes seen in a cut, the preset no-op, `pages.json`. §15: the folder layout.
- **`docs/ADDING-A-SYSTEM.md`** rewritten (19 steps, was 18): every finding from the M16 CT, M17 DC and M18 DH notes, and M19's (the noun rule from DK, the option name from DI, the accessibility tests from DK), each at the step it belongs to; a new step 14 (neighbours from geometry) and a "What needs nothing per system" section (labels, picking, sections, the hole report, the governor, the Inside views). Each step still names its fixture file, and the organs file to copy where the fixture shows too little. One finding recorded as a limit rather than fixed: `PART_TYPES` is still one list across systems (M17 CX), so a new part type's ID must not repeat another's.
- **Checked against the code, not the notes:** the `layers=` rule (`formatLayers`: another system's codes only when one of its layers isn't at its default), the organs' breadcrumb (`Organs › organ › part`), the golden harness loading every lazy layer (`LAZY_LAYERS`, since M17 CX), the registry isolation test (layer and kind IDs; `organs` is both a system and a layer ID), the mapping's exclusions (the male genital organs and urethra, the whole liver, lettering), the chip rule (two or more systems, so the app has had chips since M16).

### DM (2026-12-08, routine, wrap-up; run before DJ)

- **Order.** The user can't run the bench links yet, so the wrap-up ran before DJ. Everything DM checks is done; the bench gate and DJ (budget and stencil) stay open, and so do their two exit criteria. DJ can run whenever the figures come in, on this branch or after the merge (the live `/m19/` follows `main` until the M20 handover freezes it).
- **`npm run check` in a fresh clone** (`node_modules` symlinked): passes (vitest 1,062 passed, 1 skipped; goldens unchanged; every `--check`).
- **Playwright, both projects** (background, logged): **230 of 230 passed** in 18.6 min (M18 DH: 221 of 222; +8 from DK).
- **Main chunk** (`gzip -9` over `index` plus its modulepreloads): **504.7 kB**, the same as M18 (DI's and DK's changes are a few bytes), under 509.5 kB.
- **`perf-load`** (medians of 3; M18 `9de3f6c` and M19 both built here today): desktop skeleton 2.23 / 2.22 s, full detail 5.33 / 5.23 s, muscles on 3.51 / 3.61 s; phone 2.13 / 2.00 s, 5.30 / 5.05 s, 4.00 / 4.20 s. The same within spread; the desktop muscles budget (3 s) fails in both, the known SwiftShader limitation.
- **`bench-container`** (`EVERY=1 SECTION=1`, medians of 3, M18 then M19): bones only 9.1 / 8.0 fps, the four layers 2.9 / 2.6, every layer 3.2 / 3.4 (6 draw calls); section on: bones 5.4 / 4.9, the four layers 1.3 / 1.2, every layer with a muscle at tier 2 1.5 / 1.4 (11 draw calls). The bones-only gap was re-run in reverse order (M19 then M18): 8.3 / 8.6, with single runs from 7.6 to 9.2, so it is the container's spread; M19 changes nothing drawn (DI: the budget override's URL rule; DK: a noun). Draw calls unchanged.
- **Goldens and the allowlist:** `tests/golden/` and `tests/registry-allowlist.json` are unchanged since M18 (`git diff 9de3f6c`).
- **STATUS §12:** M19's main-chunk column, the `perf-load` and container pairs. The device row stays *pending* for DJ.
- **Hosting:** the README row stays "In progress" until the merge; `/m19/` builds from `main` (`current` 19), and the "Hosted copy is live" tick waits for the user's confirmation at the M20 handover (or at DJ).

#### Closing note: the organs phase (M16–M19)

- **Delivered.** The first non-musculoskeletal system, added through the platform without touching generic code by name: collection 8 audited and mapped (112 IDs, 103 meshes), the organs and membranes layers built by the generic Blender build with a new curve stage; body regions with `admits` and seven cavities, the Inside views; six edge types (`adjacent_to` measured from geometry), tier rules, panels, tree, presets and content for every organ; labels anchored on what is visible; cross-sections over every layer (caps, picking and labels on the kept side, section presets); accessibility tests on all of it; `STATUS.md` and `docs/ADDING-A-SYSTEM.md` rewritten for a second system.
- **Measured.** Every layer solid, with or without a section, at the display's rate on the PC (high, 1.81 M) and the iPhone (the Thorax at low); the desktop budget rose to 2.0 M (DJ).
- **Still open.** Stencil capping waits on QUESTIONS 158. The content review of `content/QUESTIONS.md` (1–159, every organ file `reviewed: false`). Known limits recorded in STATUS §14: holes seen in a cut, the group-preset no-op (QUESTIONS 159), `PART_TYPES` shared across systems. Out of the phase's scope: vessels and nerves (the M15 curve spike measured them; a later spec).

### DJ (2026-12-08, design): budget and stencil

- **The figures** (the user, on the live `/m19/`; `?bench`, median / 5th percentile fps):

  | Link | Device | fps | Frame time (median / p95 / max ms) | Frames | Draw calls | Triangles | LOD |
  | --- | --- | --- | --- | ---: | ---: | ---: | --- |
  | PC 1: every layer solid | PC, 75 Hz, pixel ratio 1 | 75.2 / 74.6 | 13.3 / 13.4 / 168.2 | 731 | 6 | 1,809,608 | high |
  | PC 2: the same, transverse section | PC | 75.2 / 74.1 | — / — / 1,129.9 | 649 | 6 | 1,809,608 | high |
  | PC 3: `flexor_carpi_radialis_left` tier 2, antagonists, section | PC | 75.2 / 74.6 | | 729 | 11 | 1,713,714 | high |
  | iPhone 1: every layer in the Thorax | iPhone, 60 Hz | 58.8 / 58.8 | | | 6 | 172,167 | low |
  | iPhone 2: the same, section | iPhone | 58.8 / 58.8 | | | 6 | 172,167 | low |
  | iPhone 3: "Thorax in section" | iPhone | 58.8 / 58.8 | | | 3 | 132,239 | low |

  Every link ran at the display's rate. The two long maximum frames (168 ms, 1.1 s) are single stalls (shader compilation on the first frames, most likely, since PC 2 turns the solid batches double-sided); the 5th percentiles show no sustained drop.
- **The budget (decision 4):** PC 1 holds (75.2 ≥ 71.3, and 74.6 ≥ 90 % of 75.2). `DESKTOP_BUDGET` is now **2.0 M** (`src/scene/budget.ts`), so with every layer On nothing caps on desktop (1,809,608 drawn). `tests/budget.test.ts` pins the new figure and that the old 1.5 M capped; `tests/e2e/budget.spec.ts` checks the shown `data-budget`. The phone budget is unchanged (450 k): the Thorax at low is 172,167.
- **Stencil capping (decision 5):** not built. The section links show room (PC 2 and iPhone 2 at the display rate), but QUESTIONS 158 is unanswered, and its default, (a), leaves the holes. The M18 caps stay. If the user answers (c), stencil capping can be built without a new bench.
- **Docs:** STATUS §1, §7, §11, §12 (the six rows), §13; `CLAUDE.md`; `docs/ADDING-A-SYSTEM.md` (the budget in step 11); `docs/HANDOVER-M19.md` §1, §3, §7, §8.
