# Milestone 23 Plan: Supply on existing panels, and polish (SPEC-circulatory M23)

Source of truth: `SPEC-circulatory.md` (M20–M23), §11 M23, with §7.3, §8 and §13. This milestone ends the lymphatic and cardiovascular phase. `SPEC-circulatory.md` wins over the earlier specs where they conflict; `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **195**.

Subagents: none planned. Every session runs in the main session.

## Goal

- **Blood supply and venous drainage on existing panels (§7.3).** The organ, muscle and bone kinds gain two panel sections: **"Blood supply"** (the inverse of `supplies`) and **"Venous drainage"** (the inverse of `drains_blood_from`), each hidden when empty. They are **not** added to those kinds' tier rules. This is the phase's one planned golden change to existing entries: every changed `panels.json` entry is listed for the user's approval. A first count from the vessels' front matter is about 230 structures: about 160 muscles, 40 organs and 13 bones, plus a few ligaments, lymph nodes and a membrane, which the spec doesn't name (EM decides them; see Decisions).
- **Accessibility and keyboard polish:**
  - axe-core on every new UI state (the vessel, heart and heart-part panels, the new tree roots, the presets, the hidden list and structure menu with vessels in them);
  - a keyboard pass covering the tree walk (`{` / `}`) and picking by keyboard (the Tab cursor onto a vessel);
  - announcements for the new kinds and links (tier counts by kind for arteries and veins, the Supply and Drainage links).
- **Sections through the heart and great vessels:** the cut faces checked, and the hole report (`npm run sections:report`) updated for the heart, arteries and veins.
- **Docs:** `STATUS.md` and `docs/ADDING-A-SYSTEM.md` updated with what this phase found: chunking, centreline data, brief entries, cross-system panel sections, and the gaps M20–M22 noted (list below).
- **`docs/HANDOVER-M23.md`** for the nervous system spec, with the same shape as `docs/HANDOVER-M19.md`.

**Nothing else changes:**
- Existing goldens stay identical except the §7.3 panel entries, listed and approved in EM.
- The standing approval (2026-12-18) still covers changes confined to cardiovascular IDs. It does **not** cover §7.3: those entries belong to other systems and wait for the user.
- No new layer, edge type or tier rule. (EPA changed one tier rule with the user's approval: the lymphoid organs' tier 2.)
- The main chunk stays ≤ 519.7 kB. It was 514.8 kB at M22 EL (wrong: 522.0, see the EP notes). Panel sections are descriptors in the lazy content halves where possible, so they should cost the main chunk little; measure it in EM.

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m22` at the #47 merge (`61468b1`), `current` 23, this plan | none | the user (`/m22/` live) | `m22` frozen, plan written | **Done** (2026-12-21) |
| EM | design | "Blood supply" and "Venous drainage" panel sections on the organ, muscle and bone kinds (inverse `supplies` / `drains_blood_from`, hidden when empty, links that select the vessel and turn its layer on); the changed `panels.json` entries counted and listed by kind | none | §7.3; the kinds' `panel` sections | panel tests; the golden list approved by the user, then written; no `tiers`, `urls`, `search`, `tree` or `regions` change | **Done** (2026-12-21) |
| EN | routine | axe-core on every new UI state; the keyboard pass (tree walk, picking by keyboard); announcements for the new kinds and links | none | §11 M23; `a11y.spec.ts`, `keyboard.spec.ts`, `announce.spec.ts` | e2e pass; any fix listed | **Done** (2026-12-21) |
| EO | routine | Sections through the heart and great vessels (each mode, the cut faces and picking on them); the hole report updated for the cardiovascular layers | none | §8.5, M18 DG; `REPORT-sections.md` | `sections:report -- --check` passes; e2e on the heart in section | **Done** (2026-12-21) |
| EP | design | `STATUS.md` (§1–§3 counts, §9 panels, §12 measurements, §13 differences from `SPEC-circulatory.md`, §14) and `docs/ADDING-A-SYSTEM.md` (the gaps below, each with its fixture or real example) | none | the M20–M22 plans' notes | `tests/docsPaths.test.ts` passes; every gap below closed or noted | **Done** (2026-12-22) |
| EPA | design | Bring the main chunk back under 519.7 kB (523.2 now): compact the ID index's wire format (generic, with a test), and a check that fails when the limit is passed | none | EP notes; `src/content/indexCodec.ts`, `scripts/lib/index-plugin.ts`; §2.4 | ≤ 519.7 kB by the EP measure; no golden changed; the check in `npm run check` or the build | **Done** (2026-12-22) |
| EQ | routine | `docs/HANDOVER-M23.md` (outcome, platform changes, performance, adjacency, regions, groundwork for the nervous system from collection 7, open items, recommendation); wrap-up: fresh-clone `npm run check`, the full Playwright run, exit criteria, `/m23/` | none | `docs/HANDOVER-M19.md`'s shape; `assets/audit/curve-spike.json` (nerves) | handover written; checks pass; the PR, merge and `/m23/` when the user asks | **Done** (2026-12-22); merged (#48) and `/m23/` confirmed live |

## Exit criteria

- [x] The M22 freeze and handover.
- [x] "Blood supply" and "Venous drainage" sections on organ, muscle and bone panels (and ligaments); the golden change listed and approved.
- [x] axe-core on every new UI state; keyboard pass (tree walk, picking by keyboard); announcements for the new kinds and links.
- [x] Sections through the heart and great vessels; the hole report updated.
- [x] `STATUS.md` and `docs/ADDING-A-SYSTEM.md` updated with what this phase found (chunking, centreline data, brief entries, cross-system panel sections).
- [x] `docs/HANDOVER-M23.md` for the nervous system spec, with the same shape as HANDOVER-M19.
- [x] Main chunk ≤ 519.7 kB: **517.8 kB** at EPA (523.2 at EP); `npm run check-main-chunk` holds it.
- [x] `npm run check` passes in a fresh clone; the full Playwright run passes (see the EQ notes).
- [x] **Hosted copy is live and linked below** (frozen at `bc06f3e`, the #48 merge; confirmed live by the user 2026-12-22): `/m23/`: https://ajmarr04-ux.github.io/SkeletonViewer/m23/

## Decisions

1. **Which kinds get the sections.** The spec names organ, muscle and bone. The defaults:
   - every kind on those layers gets them (organ parts, ducts and glands; muscle parts; bones and teeth);
   - a part with no edge of its own shows nothing (no inheritance from its whole, which would repeat the whole's list on every part);
   - ligaments, cartilage, membranes and lymph structures that vessels name stay without the sections in this phase.

   EM puts this in QUESTIONS 195 with the counts, and the user can widen it.
2. **Panels only.** No tier rule on an existing kind changes (§7.3), so `tiers.json` stays identical.
3. **Order:** the two sections come after the kind's relationship sections and before Functions and the clinical note. EM shows one panel of each kind to the user with the golden list.
4. **Links** in the sections behave as every cross-layer link does: selecting the vessel turns its layer On (`selectLink`).

## Gaps for `docs/ADDING-A-SYSTEM.md` (from the M20–M22 notes)

- Brief entries (`entry: brief`) and their schema and validation (M20).
- Per-structure (natural) colours, already added in M20 DP; check it still reads right.
- Region-target edges (`toRegion`, M20 DT).
- The colour rules beyond the pair rule (legend 3:1, caps), and that a code mustn't be an overlay's debug code (M21).
- Curve layers: the per-LOD form, `centrelineStep`; a LOD target is a ceiling (leave room for the caps cleanup); size `boundsTol` per LOD from the thickest tube's radius (M21).
- A curve layer with `centrelineStep` is placed by its samples with no further step (M21 EB).
- Real region chunking for a layer and its first build (`chunk-homes.ts`, M21 DZ).
- The thin-structure interaction comes from the manifest's centreline file alone; `labelAnchor` and `treeWalk` are per kind (M22 EK).
- Cross-system panel sections: a system's edges shown on another system's kinds (this milestone, EM).
- The multi-outline for wholes with many parts, and the worst-case draw-call e2e (M22 EL).

## Session notes

### Handover notes
- `m22` frozen at `61468b1` (the #47 merge), confirmed live by the user on 2026-12-21; `current` 23. README row added, M22 plan ticked.
- Open QUESTIONS with defaults: 194, 193, 192, 191, 189, 187, 186. The next is 195.

### EM notes (design, 2026-12-21)
- **The sections:** `BLOOD_SUPPLY` and `VENOUS_DRAINAGE` in `src/systems/cardiovascular/supply.ts` (links along `supplied by` / `drained by`, by name, `omitEmpty`), listed by the bones' and teeth's panel (after Attached muscles), the muscles' and parts' (after Innervation) and the organs', organ parts', ducts' and glands' (after Lies against, before Functions). Not on membranes, ligaments, cartilage or lymph structures (decision 1, QUESTIONS 195).
- **Shipping (generic):** `edgeTypeShipLayers` now also returns every other system's lazy layer whose panels read the type (`panelEdgeTypes`, now cached), so the muscles' and organs' chunks carry the `supplies` / `drains_blood_from` edges that reach them, and the bones' content chunk gets theirs through `readEagerContentEdges` as before. The main chunk carries none. Without this the sections would be empty with the vessel layers Off. Checked in the built app: a muscle, the ileum and the calcaneus show their vessels with only their own layer On; a link selects the vessel and turns its layer On.
- **The golden change:** 206 `panels.json` entries (9 bones, 4 teeth, 147 muscles, 10 muscle parts, 18 organs, 11 organ parts, 7 glands), each differing only by the added sections; listed in `docs/batches/EM/panels-change.md`, with three panels as pictures beside it. `tiers`, `urls`, `search`, `tree` and `regions` unchanged.
- **Sizes (gzip):** main chunk 514.8 kB (`index` alone; see the EP notes); muscles' content +1.3 kB, organs' +0.9 kB, bones' content +0.2 kB.
- Tests: `tests/supplyPanels.test.ts` (order, empties, parts, the kinds without, no tier rule, the shipping).
- **The user's answer (2026-12-21):** the golden approved, with the cruciate ligaments added (QUESTIONS 195): the ligament kind lists both sections after Connects (`jointPanel(…, { supply: true })`; cartilage unchanged). 210 `panels.json` entries written (the 206 plus 4 ligaments); `docs/batches/EM/panels-change.md` updated.

### EN notes (routine, 2026-12-21)
- **axe-core** (`a11y.spec.ts`, "axe: M23 session EN"): the artery, vein, heart, heart-part (a chamber and a no-model leaflet), lymph node and lymphoid organ panels; Blood supply / Venous drainage on a muscle, a bone and an organ; the sidebar with the lymph nodes, the heart and the left upper limb's arteries open; the Heart, Heart and great vessels and left upper limb arteries presets pressed; the structure menu on an artery; the hidden list with an artery and a vein. No violations.
- **Keyboard** (`keyboard.spec.ts`, "M23: …"): the Tab cursor onto an artery (`]` from the bones), Enter selects it, `{` / `}` walk the selection up and down its tree; a muscle's Blood supply link by Tab (with its ring) and Enter turns the arteries On; the sidebar's heart root and the heart's row by the arrows.
- **Announcements** (`announce.spec.ts`, "cardiovascular: …"): tiers counted by kind for an artery (branches, territory), a vein (tributaries, drainage area), the heart (great vessels, coronary vessels and neighbours) and a chamber; a Blood supply and a Venous drainage link with their layer Off say one selection message with the layer folded in, then "loaded". The tree walk's own wording stays in `thin.spec.ts`.
- **Fix found by the new axe test: the sidebar's rows could share a key.** The heart layer's root (group key `heart`, the layer ID) and the heart itself (ID `heart`) gave two rows with one React key and one DOM id; `tabIndex` and `aria-selected` could land on both, and the arrows moved from the first row with that key (Down from the heart went back to it, Left found itself). Now each row has an identity, `s:<id>` for a structure and `g:<key>` otherwise (`rowIdent`, `src/content/tree.ts`), used for the DOM id, React key and roving focus; `treeKey` and `typeAhead` take the focused row's index, and Left finds the parent one level up. A structure's row is selected with the selection, any other row with the group. UI only: the tree golden is keyed by key and is unchanged (its `row:heart` records the root, as before). Main chunk 515.0 kB (`index` alone; see the EP notes). Unit: `tests/sidebar.test.ts` (the moves carry the row index). Tests: `tests/softTree.test.ts` (the shared key), the e2e above.

### EO notes (routine, 2026-12-21)
- **What was already there:** the hole report has been generic since M18 DG, so the heart, arteries and veins were already in it (5, 5 and 3 structures). M22 EK had checked the transverse caps on the aorta and the venae cavae (`thin.spec.ts`).
- **The cut-face point (generic):** `cutCentroid` falls in the cavity of a hollow section (a chamber), so `cutInside` / `cutInsidePoints` (`src/state/section.ts`) find points in the cut material itself. Each cut segment's outward side is its face normal laid in the plane. An in-plane ray goes inward to the first segment that faces out, the halfway point is a candidate, and the deepest candidates come first. The even–odd rule was tried first; it chose points in the gaps of the open shells. Debug `__viewer.cutInside(id, n)`; `cutPoints` in `tests/e2e/sectionCheck.ts` (`cutThrough` is unchanged for its callers). Unit tests: solid, hollow, open and oblique boxes (`tests/sectionClip.test.ts`).
- **The e2e (`tests/e2e/heart-section.spec.ts`, 7 tests):**
  - Each chamber is shown alone (selected, ghosts off, the other 16 heart parts hidden: a heart part's sibling parts stay drawn with it) and cut in all four modes (Match view: an oblique plane seen from the front).
  - Of up to 8 points inside each cut, at least one must show a cap, and every point that isn't the background must pick the chamber.
  - The whole heart is cut transverse and coronal through each chamber: every point is warm (a cap), and at least half pick that chamber.
  - The ascending aorta, the aortic arch, the thoracic and abdominal aorta, the pulmonary trunk, the superior vena cava and both parts of the inferior vena cava are cut sagittal, coronal and in Match view, with the same check.
- **What the cuts show:**
  - Every great vessel caps at every point checked, except the pulmonary trunk in Match view.
  - The chambers show the background at a few points, near their open rims: 7 of 8 on the right atrium's sagittal cut, otherwise 0 or 1. One whole-heart point on the right atrium (transverse) picks the right ventricle through the rim. This is QUESTIONS 182, answered: leave them open.
  - The pulmonary trunk is an open-ended mesh (two 23-edge ends), so an oblique cut looks out through it. With the basilar venous plexus and the cavernous sinuses (48-edge ends), this is the new **QUESTIONS 196**, default leave them open; option (b) is a vessel rebuild with `holeMaxEdges: 48`. The pictures are in `docs/batches/EO/`.
- **The report:**
  - It now gives each layer's hole cap (`cleanup.holeMaxEdges` from its `build.json`; "none (0)" for the heart, "no cleanup" for a generated layer).
  - It says when a hole left open is under the cap, which means `holes_fill` made no faces for it (36 of the bones' holes, for example). The earlier wording would have called those holes "larger".
  - The stale sentence about deciding stencil caps "after the M18 bench" now gives M19 DJ's decision.
  - `npm run sections:report -- --check` passes.
- **Sizes:** main chunk 515.9 kB gzip (was 515.0; the new function is in `section.ts`, which the main chunk holds). This is `index` alone; see the EP notes.
- **QUESTIONS 196 answered: (b), close them (same day).** `holeMaxEdges` 16 → 48 in the arteries' and veins' `build.json`, both layers rebuilt (`models:parity` against the committed files: only the pulmonary trunk, the basilar venous plexus and the two cavernous sinuses differ; nothing moved).
  - Only the chunks that hold them were replaced (`arteries-thorax`, `veins-head`), with the two manifests. The other rebuilt chunks differed by AO bake noise only, so the committed ones stay.
  - The hole report drops from 86 to 82 structures (50 with open edges; the veins have none). Region membership is unchanged; its triangle totals, and the totals pinned in `tests/budget.test.ts` and `tests/regionMembership.test.ts`, rise by 44 at high and 42 at low. No golden changed.
  - `npm run adjacency`: the same pairs; only the measured shares between the trunk and its three valve leaflets changed (`adjacency-heart.json`).
  - The e2e cuts the pulmonary trunk in all four modes and requires every point to cap.
  - **Fixed after it (2026-12-22): the outline patches on a cut face** (`docs/batches/EO/closed-ends.png`, top left; before and after in `outline-fix.png`). The hull is moved across the screen by its width in device pixels (3 at pixel ratio 1, 6 at 2) but keeps its depth, so on a sloping face it lies up to width × slope in front of the face it came from. A cap has the depth of the far wall it is drawn from, so there the hull beat the cap. The depth push while a section is on covered 2 pixels' worth (`polygonOffset` factor 2); it now follows the hull's width (`outlineSectionOffset`, `setHullWidth` in `src/scene/sectionClip.ts`: factor ⌈√2 × width⌉ + 1). With the section Off nothing changes. The new e2e (`heart-section.spec.ts`, pixel ratios 1 and 2) fails on the old build with 3,522 and 48,037 patch pixels, and finds none now; the ring round the structure is still drawn.

### EP notes (design, 2026-12-22)
- **`STATUS.md`** covers M20–M23: the counts (2,045 structures, 1,963 with a mesh, four systems, ten layers), the lymphatic and cardiovascular kinds in every table (content, tiers, panels, colours, build settings), the measured figures, a differences table for `SPEC-circulatory.md`, the loose ends and the folder layout. Figures were taken from the manifests, reports and a fresh build, not from the notes.
- **`docs/ADDING-A-SYSTEM.md`:** every gap in the list above is closed, plus the sidebar's row identity (EN), what to re-run after a model change, and how to measure the main chunk. It now names which of the three real systems to copy for what.
- **Found: the main chunk is over its limit, and has been since M22.** `SPEC-circulatory.md` §2.4 allows 519.7 kB; it is **523.2 kB**.
  - The series in `STATUS.md` §12 is `gzip -9` over `index` and its modulepreloads. From M22 EK on, the figure noted was Vite's printed size of `index` alone, without the `registry` chunk (14.7 kB).
  - Rebuilding the milestones and measuring all scripts gives M19 504.7 (as recorded), M21 515.4 (recorded 515.1), M22 **522.0** (recorded 514.8) and EO 523.1 (recorded 515.9). M22's exit criterion was ticked in error; it is corrected in that plan.
  - The records are corrected, and nothing was changed to reduce the size here: it is code in the always-loaded path, so it has its own session, **EPA**, before EQ. The spec says how: compact the index format first, don't raise the ceiling. The index data is about 31 kB of the total.
- **Found: a lymphoid organ's tier 2 lacks the vessels that supply or drain it,** which §7.2 asks for once the cardiovascular layers exist (three written links reach one). Recorded in `STATUS.md` §13 and §14. It changes lymphatic goldens, so it waits for the user (approved, done in EPA).
- **Goldens:** none changed.

### EPA notes (design, 2026-12-22)
- **Lymphoid organs' tier 2** (§7.2, the user's approval): `LYMPHOID_ORGAN_TIERS.t2` also follows "supplied by" and "drained by", from the organ and its lobes. The edges come with the vessel layers' chunks, so the vessels show only while those layers are On or Ghost. **Two golden entries changed, both in `tiers.json`:** the spleen (+ splenic artery and vein) and the thymus (+ left brachiocephalic vein). No written link reaches the tonsils or one lobe of the thymus, so theirs are unchanged. Test: `tests/lymphTiers.test.ts`.
- **The ID index's wire format** (`src/content/indexCodec.ts`): one column per field instead of a row per structure. Kinds, layers and part types are numbers into short tables; IDs are one joined string; a name is sent only where it isn't the ID's own words (`plainName`; about four in five aren't sent); parts are distances within the index. Mirrored right sides still cost no row. It names no layer or kind, and the encoder refuses what it can't write (an ID with a space, a name with "|", a part outside the index). Round trip tested on the real and the fixture data.
- **Sizes (`gzip -9`):** the index 16.6 → 10.9 kB; **main chunk 523.2 → 517.8 kB**, 1.9 kB under the ceiling.
- **The check:** `npm run check-main-chunk` (last in `npm run check`, so also in the deploy; about 15 s) builds into `.cache/main-chunk` and measures every script the page names, with the `gzip` command: Node's zlib reads about 1.3 kB higher than the series the ceiling comes from. Given the build from before the compaction, it fails (523.2 kB). Tests: `tests/mainChunk.test.ts`.
- **Goldens:** none changed by the compaction.

### EQ notes (routine, 2026-12-22)
- **`docs/HANDOVER-M23.md`** for the nervous system spec. Beyond the committed figures, it has two new measurements (read-only, about 15 s of Blender each; scratch scripts, the rules are in its §6):
  - **How the brain nests:** the cortex patches are shells lying on the white matter and can be clicked directly; 28 of 32 brainstem nuclei, 26 of 29 spinal cord parts and 8 of 9 parts of the eye are buried in their outer structure and need a depth peel, a section or the tree.
  - **Innervation:** 116 of the 216 muscles with an innervation text match a nerve in the source exactly (117 links, 31 nerves). Several well-known nerves are missing from the source, among them the phrenic, recurrent laryngeal and inferior gluteal.
- **Fresh clone** (`372792a`): `npm ci` and `npm run check` pass: 1,266 tests, 1 skipped by design, main chunk 517.8 kB.
- **Full Playwright run** (277 tests, both projects, 25.7 min): 274 passed, 3 failed. All three were faults in the tests, not the app:
  - Two section lists in `attached.spec.ts` (triceps brachii, the anterior cruciate ligament) didn't have EM's approved "Blood supply" section. EM and EN didn't run that spec. Corrected; the panels agree with `panels.json`.
  - `tiers.spec.ts` read `window.__viewer` before the app had set it, which happens only on a busy machine (it passed in EPA's run and 3 of 3 alone). Fifteen specs lacked the wait that the others have; all have it now.
  - Every changed spec was run again: 89 of 89 pass.
- **Goldens:** none changed. No app code changed in EQ.
