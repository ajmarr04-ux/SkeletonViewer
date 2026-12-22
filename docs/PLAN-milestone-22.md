# Milestone 22 Plan: Cardiovascular relationships, content and interaction (SPEC-circulatory M22), plus Quick hide

Source of truth: `SPEC-circulatory.md` (M20–M23), §11 M22, with §6, §7.1–7.2, §8, §9 and §10. Quick hide is `SPEC-quick-hide.md`, an add-on the user scheduled into this milestone as its own session group. The steps follow `docs/ADDING-A-SYSTEM.md`; note every gap it has (M23 fixes the doc).

`SPEC-circulatory.md` wins over the earlier specs where they conflict. `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **186**.

Subagents: content-writer batches for the vessels (EF–EI, waves of at most 3), as in M20 DU. Everything else runs in the main session.

## Goal

The cardiovascular system made usable: relationships, content, panels, tree, search and presets. Also the generic interaction that thin structures need, and the Quick hide add-on.

- **Relationships (§7.1–7.2):**
  - the 9 cardiovascular edge types;
  - the front-matter schemas for `heart`, `heart_part`, `artery` and `vein`, with their extractors and cross-file checks;
  - the heart layer as an adjacency source (`heart_adjacent_to`; arteries and veins are not, the user's decision);
  - tier rules with their wording ("Show branches" / "Show territory", "Show tributaries" / "Show drainage area").
- **Content (§6):**
  - link seeds from the geometry (`vessel-parents.json`, the centrelines) for the writers;
  - the heart and its parts written in the main session;
  - the vessels in a pilot, then waves: full entries for the 173 `major`, brief for the rest;
  - right sides mirrored;
  - synonyms (aorta, vena cava, jugular, carotid, saphenous, portal vein);
  - `contentPending` removed.
- **Panels, tree, search, presets:**
  - the tree groups arteries and veins by region, then by trunk, and the heart by chambers and valves;
  - six presets: "Heart", "Heart and great vessels", "Arteries of the upper limb (left/right)" and "Arteries of the lower limb (left/right)".
- **Thin structures (§8, generic):**
  - centreline picking tolerance (8 px mouse, 20 px touch);
  - hover brightening as a tint;
  - `labelAnchor: "centreline"`;
  - `{` / `}` tree-walk keys, announced;
  - section caps confirmed on the aorta and venae cavae;
  - tested on the organs' ducts as well.
- **Quick hide (`SPEC-quick-hide.md`):**
  - Shift+click to hide;
  - the structure menu (right-click, long press, Shift+F10);
  - hide undo/redo;
  - the hidden list.
- **Heart colour and colour vision (§9).** The worst-case draw-call measurement (§10).

**Nothing else changes:**
- Existing goldens stay identical, apart from the cardiovascular IDs' own entries as their content arrives. Every changed entry is listed for the user's approval.
- **Standing approval (the user, 2026-12-18):** from EI to the end of the cardiovascular work, golden changes confined to cardiovascular IDs (the heart, its parts, arteries, veins) and caused by cardiovascular content or descriptors may be written with `npm run golden -- --write --force` without asking. Each session still counts and lists them in its notes (by golden file and kind) and confirms no other entry changed. Any change to another system's entry (bones, muscles, ligaments, cartilage, organs, membranes, lymph), or to `urls`, `search`, `tree` or `regions` for them, still waits for the user. Quick hide still changes no golden.
- Quick hide changes no golden.
- No regression with the new layers Off.
- The main chunk stays ≤ 519.7 kB (§2.4). It was 515.1 kB at M21. The tree-walk and menu code is small, but measure it in EK and QH.

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m21` at the #46 merge (`a06759f`), `current` 22, this plan | none | the user (`/m21/` live) | `m21` frozen, plan written | **Done** (2026-12-15) |
| ED | design | The cardiovascular edge types, front-matter schemas, extractors and cross-file checks; the heart as adjacency source; tier rules and wording (kinds stay `contentPending`) | none | §7.1, §7.2, `src/systems/organs/` and `lymphatic/` as models | unit tests on fixtures of front matter; `npm run adjacency` measures `heart_adjacent_to`; tier tests on synthetic edges | **Done** (2026-12-15) |
| EDA | design | Fix the adjacency measurement (QUESTIONS 188 (a)): the 4 mm distance checked on every hit, every pair measured both ways; re-measure the organs, lymphatic and heart files; the sanity checks re-read | none | QUESTIONS 188, `scripts/lib/adjacency.ts` | a test that fails on the old code (a vertex inside the padded box but beyond 4 mm); `npm run adjacency` rewritten; every changed golden entry (organs, lymph, heart: tiers, panels, regions) listed and approved by the user | Done (2026-12-16); goldens approved and written |
| EE | design | Link seeds (`scripts/vessels/seed-links.ts` → `assets/build/vessel-link-seeds.json`) from `vessel-parents.json` and the centrelines; the writer brief and item lists in `docs/batches/`; the heart's 21 entries written in the main session | none | §6, `assets/mapping/vessel-parents.json` | seeds reported (each a suggestion, never copied blindly); brief and items committed; heart entries validate | Done (2026-12-16); goldens approved and written |
| EF | routine | Vessel pilot batch (one region, full and brief entries), checked in full, brief fixed, tokens recorded | 1 content-writer | EE's brief | pilot validates; brief amended | Done (2026-12-17); goldens approved and written |
| EG–EI | routine | Vessel waves (≤ 3 batches each, about 8 batches in all: left and midline, 111 full and 226 brief), then the mirror, synonyms, `contentPending` removed, goldens listed for the user's approval | ≤ 3 content-writers per wave | EF's brief | `validate-content` passes; every left and midline vessel written; goldens approved and written | EG done (2026-12-17): A–C written, goldens approved and written; EH done (2026-12-17): D–F written, goldens approved and written; EI done (2026-12-18): right side, synonyms, veins' `contentPending` removed, goldens written (standing approval); QUESTIONS 190 answered (a) on 2026-12-20, the arteries' `contentPending` removed: every vessel written |
| EJ | design | Panels, tree, search and the six presets for the cardiovascular kinds | none | §6, §11 M22 | panel and tree tests; presets in `tests/layers.test.ts`; goldens listed and approved | Done (2026-12-20); goldens written (standing approval) |
| QH-1 | routine | Quick hide: Shift+click to hide, the hide undo/redo stack (Ctrl+Z / Ctrl+Shift+Z, 50 steps), its toast and announcements | none | `SPEC-quick-hide.md` | unit and e2e tests; no golden changes; existing gestures unchanged | Done (2026-12-21), one session |
| QH-2 | routine | Quick hide: the structure menu (right-click, 500 ms long press, Shift+F10) | none | `SPEC-quick-hide.md` | e2e on mouse, touch and keyboard; axe-core on the menu | Done (2026-12-21), one session |
| QH-3 | routine | Quick hide: the hidden list, the optional compact `hz=` URL, docs (STATUS, CLAUDE.md) | none | `SPEC-quick-hide.md` | e2e; URL round trip; docs updated | Done (2026-12-21), one session; Quick hide took three sessions |
| EK | design | Thin-structure interaction (§8): centreline picking tolerance, hover brightening, `labelAnchor: "centreline"`, `{` / `}` tree walk, section caps on the aorta and venae cavae | none | §8, the centreline files (M21 DW) | unit and e2e tests, also on the organs' ducts; draw calls unchanged | Done (2026-12-21) |
| EL | routine | Heart colour (QUESTIONS 180), colour-vision test; the worst-case draw-call measurement; wrap-up, `/m22/` | none | §9, §10 | colour-vision test passes; worst case < 20 draw calls; exit criteria ticked | Done (2026-12-21); merged as #47 (`61468b1`), `/m22/` live |

## Exit criteria

- [x] Edge types, tier rules, the heart's adjacency (ED, with EDA's measurement fix).
- [x] Link seeds; content written (pilot, then waves); validation; synonyms (aorta, vena cava, jugular, carotid, saphenous, portal vein).
- [x] Panels, tree (arteries and veins grouped by region, then by trunk; the heart by chambers and valves), search, presets ("Heart", "Heart and great vessels", "Arteries of the upper limb (left/right)", and the same for the lower limb).
- [x] Thin-structure interaction (§8): picking tolerance, hover brightening, centreline labels, tree-walk keys.
- [x] Quick hide (`SPEC-quick-hide.md`): Shift+click, the structure menu, hide undo/redo, the hidden list; no golden changes.
- [x] Heart colour (`#d2603c`, QUESTIONS 180); colour-vision test.
- [x] The worst-case draw-call measurement (every layer On, a muscle at tier 2 with antagonists, a section, an artery at tier 2): under 20, and the aorta's tier 2 renders inside it (17; `tests/e2e/worstcase.spec.ts`).
- [ ] Main chunk ≤ 519.7 kB. **Corrected in M23 EP: 522.0 kB, not 514.8.** The figure left out the `registry` chunk (see M23's EP notes); fixed in M23 EPA.
- [x] `npm run check` passes in a fresh clone (1,242 tests); the full Playwright run passes (262).
- [x] **Hosted copy is live and linked below** (frozen at `61468b1`, the #47 merge; confirmed live by the user 2026-12-21): `/m22/`: https://ajmarr04-ux.github.io/SkeletonViewer/m22/

## Decisions

1. **The kinds stay `contentPending` until their content is done.** The placeholder panels stay until then.
2. **`branchOf` / `tributaryOf` come from the seeds and are confirmed by the writer.** The seeds are `vessel-parents.json` and the centreline ends that meet. A writer never copies them blindly, and a doubtful link goes in QUESTIONS.
3. **Arteries and veins are not adjacency sources** (the user's decision, §7.1). Their links are written.
4. **Heart colour:** `#d2603c` stays unless the user picks otherwise in EL. QUESTIONS 180 asks whether to go back to `#803020` now that the swatch ring exists.
5. **The limb presets focus the region** (`PresetDescriptor.region`) and isolate the arteries' tree group.
6. **Quick hide is generic** (it names no layer or kind) and has its own commits. It changes no golden; if it would, stop and ask.
7. **Key choice:** `{` / `}` walk the branching tree. `[` / `]` keep jumping layers (M13 BQ).

## Session notes

### EL notes
- **Heart colour (QUESTIONS 180): `#d2603c` stays.** `#803020` was tried again now that the swatch ring (M21 EA) would fix its legend contrast, and it fails for a new reason: the arteries' red (`#b40404`, chosen after QUESTIONS 180 was asked) is too close. Under deuteranopia and protanopia the heart/arteries pair falls under ΔE 8, and the two caps side by side are ΔE 4.3 (≥ 7 needed). `#d2603c` passes every rule; the colour-vision test passes unchanged.
- **Worst case (§10), `tests/e2e/worstcase.spec.ts`:** every registered layer On at low, `cut=t:0.5`, steady draw calls with no hover: the section alone 10; a muscle at tier 2 with antagonists (`flexor_carpi_radialis_left`, `ant=1`) 15; the thoracic aorta at tier 2 17 (its tier-2 set drawn, arteries solid); the heart selected 12. All under 20.
- **Found and fixed: selecting the heart was 27 draw calls.** Every part of a selected whole had its own hull mesh (`moreSelected`, one per part up to `maxParts`), so the heart's 17 parts with a mesh were 17 outlines. Now one **multi-outline** per layer draws them all in one draw call (`createMultiOutline`/`setMultiOutlineTargets`, `src/scene/outline.ts`): one index range spanning the targets over the batch's shared buffers, each vertex finding its part by `gl_VertexID` against the parts' vertex ranges and taking that part's instance matrix from a uniform array (up to `maxPartsOf(layer) - 1`: 19 on the heart layer); any other structure's triangles inside the range go beyond the far plane. A selected whole is now at most two draw calls (the first part's hull, then the rest), whatever its parts. Checked by screenshots (the heart, the triceps' three heads) and in `tests/scene-isolation.test.ts`; `nested.spec.ts` unchanged.
- **Main chunk:** 514.8 kB gzipped (≤ 519.7 kB).
- **Goldens:** none changed.

### EK notes
- **Centreline data at run time** (the spec assumed it; it was build-only): each layer whose manifest names a centreline file gets a lazy chunk `virtual:skeleton-centrelines-<layer>` (`scripts/lib/centreline-plugin.ts`, importers `virtual:skeleton-centreline-importers`). Packed by `src/scene/centrelineCodec.ts`: 0.1 mm units, a spline's first sample as three int16, every next as three int8 steps (5 mm = 50 units), an escape for a longer step; steps between the rounded positions, so no drift (worst error under 0.1 mm on all three files). Gzipped: arteries 41.5 kB, veins 28.4 kB, organs 6.3 kB. `src/scene/centrelines.ts` fetches a layer's chunk once its batch is built and keeps each spline's bounding sphere.
- **Picking** (§8.1): a tiny structure's hit or proxy still wins first; then the tube whose centreline passes nearest within 8 px (mouse) or 20 px (touch), if nothing solid is nearer (no surface hit, the surface is the tube's own, or the centreline at that point is in front of the surface hit); then the surface. Splines are culled by their bounding spheres before their samples are projected; samples a section removes are skipped. A tube behind another structure (the ureter behind the jejunum from the front) never takes the click, as the e2e found.
- **Hover** (§8.2): the first try lifted the instance colour toward white, which did nothing: a uniform layer's instance colour is white and the material carries the colour. Now a gain (× 1.6) on the instance colour (the colours texture is float), restored at the start of the next apply; the pattern channel is kept. No draw call: the only extra one on hover is the existing outline.
- **Labels** (§8.3): `labelAnchor: "centreline"` on arteries, veins and ducts. Up to 12 samples per spline (`spreadIndices`, ends included) are tested, longest spline first, each seen if in view, kept by the section and its own surface is the first solid towards it; the anchor is the seen one nearest the middle of the seen run (`midRun`). Without a centreline, or with none seen, the usual anchor.
- **`{` / `}`** (§8.4, decision 7): `treeWalk.up` per kind (arteries: `continuation of`, `branch_of`, `arises_from`; veins: `continues_as`, `tributary_of`, `opens_into`; ducts: `branches_from`, `drains_into`), down flipped in the same order (`treeWalkSteps`), so the first child is the continuation, then the branches in written order. From the Tab cursor the cursor moves among the shown structures; with no cursor the selection moves (found on the way: with a vessel selected every other is a ghost, so a cursor-only walk could never leave it). Announced: "Up: External iliac artery, left. 12 of 300.", "Down: Femoral artery, left. Selected.", "… isn't shown.", "Nothing above it.", "No branches.", "Femur, left has no branching tree.".
- **Sections** (§8.5): caps confirmed on the abdominal and thoracic aorta, the superior vena cava and the inferior vena cava's abdominal part (each shown alone, cut transversely, the pixel at the cut point not the background, and a click there picks the vessel).
- **Applies to every curve-built structure**, not only the three kinds: the oesophagus and the jejunum (organs built from curves) get the picking tolerance and the hover brightening, but keep the box-centre label and have no tree walk.
- **Main chunk:** 514.2 kB gzipped (≤ 519.7 kB).
- **ADDING-A-SYSTEM gap for M23:** a curve-built layer gets the thin-structure interaction from its manifest's centreline file alone; `labelAnchor` and `treeWalk` are per kind and need a line in the doc.
- **Tests:** `tests/centrelineCodec.test.ts` (4), `tubePick.test.ts` (5), `centrelineLabels.test.ts` (2), `treeWalk.test.ts` (4); `tests/e2e/thin.spec.ts` (10).
- **Goldens:** none changed.

### QH-3 notes
- **The chip** is now a button ("N hidden", `data-testid="hidden-chip"`) that opens the hidden list as a dialog (`Popover` takes the chip's own look); Show all is the list's first button (`show-all-hidden`, `Shift+X` as before). On phones the list sits inline in "More". Four e2e that clicked the chip to show all now open it first (`layers`, `announce`, `a11y`, `keyboard`: the chip's name is "1 hidden", and focus lands on "Show all (1)").
- **Rows** (`hiddenRows`, pure): newest first (the store's set and `hid=` keep the order structures were hidden; an undone step comes back as newest), grouped by layer in the order of each group's newest row, the layer's label from the registry with a count. A whole whose every part is hidden is one row (hiding a muscle hides its parts), at its newest part; a part hidden on its own keeps its own row.
- **Show** (`showHiddenOne`): a `replace` like Show all (no history entry), one undo step named by the row, "Shown again: Triceps brachii, left. 1 hidden." and the "Shown again: … · Undo" toast. Focus moves to the row that takes the place, or to Show all; showing the last row closes the list and focuses the canvas.
- **The row highlight** was cheap, so it is in: the row under the pointer or keyboard focus sets store `listHover`, and `Isolation.tsx` points the hover outline at the hidden structure (a whole's first part). The inverted hull is drawn from the batch's buffers whatever the instance's visibility, so with the structure itself hidden it shows as a light silhouette where it sits (checked by a screenshot; debug `data-outline-hover`).
- **`hz=` skipped** (spec §5 makes it optional): ranks in the ID index shift whenever a system is added or a structure renamed, so an old compact link would silently hide the wrong structures; a stable table would cost far more than the 1 kB allowed. Recorded in STATUS §14. The `hid=` round trip is tested.
- **Tests:** `tests/hiddenList.test.ts` (5); `tests/e2e/hiddenlist.spec.ts` (5): the list, its order and outline, Show and its undo, the keyboard, a whole muscle as one row, the last row, the link round trip, axe-core on the list, the phone's "More".
- **Goldens:** none changed.

### QH-2 notes
- **Opening** (`CameraRig.tsx`):
  - A right click or Ctrl + click (`pressIntent` → "menu") is tracked by its own click-vs-drag state under the unchanged rule (≤ 5 px, ≤ 500 ms), so a right drag still pans and the click selects nothing. The browser's own menu was already prevented on the canvas.
  - A touch long press: one finger, 500 ms, within 10 px. When it fires, camera-controls' drag is cancelled and the view is put back where the press began, so no orbit or inertia is left. A second finger or a move beyond 10 px cancels it.
  - `Shift+F10` or the Menu key (`keyAction` → "menu") opens it on the Tab cursor's structure, else the selection, at its centre on screen; with neither, the view's menu at the canvas's centre.
  - The menu opens on what a click there would select (`resolveClick`), so its Select is that click and its Hide is Shift + click.
- **Items** (`src/state/structureMenu.ts`, pure):
  - On a structure: Select, Hide (Shift+click), Show only this, the kind's tier-1 button text from the registry ("Show related", "Show attachments", "Show connections"), disabled with `tierBlockedReason`'s reason or "Not available for this structure", Turn off the <layer> layer (the registry's label), and Show all hidden (N) while N > 0.
  - On empty space: Show all hidden (N), Undo hide (disabled with nothing to undo), Reset view.
- **"Show only this"** (`showOnlyThis`) selects at tier 0 and sets Ghosts to hide (`ghost=0`, no `hid=` list), saying "Showing only Femur, left." Back leaves the selection. The Ghosts toggle stays at hide afterwards, as the toolbar's toggle would; switch it back from the toolbar.
- **The menu** (`StructureMenu.tsx`):
  - The title is the display name ("View" on empty space). It is a `role="menu"` labelled by the title, and every item is a `menuitem`; a disabled item keeps focus and shows its reason.
  - Arrows, Home and End walk the items; Enter or a click runs one; Esc or Tab closes it, and focus goes back where it was.
  - Placed at the point, kept inside the viewport (`placeMenu`).
  - Closes on a press elsewhere, the wheel and an orbit (`controlstart`). On a phone it is the same popover by the finger.
- **Found on the way:** QH-1's "Shift + click on empty space does nothing" check clicked at the canvas's left edge, which is under the desktop sidebar. Both specs now find an empty point that really is on the canvas (`elementFromPoint`).
- **Tests:**
  - `tests/structureMenu.test.ts` (8): items, order, reasons, the arrow walk, placement, the keys, the long-press limits. `tests/hideUndo.test.ts`'s press-intent case is updated for the menu.
  - `tests/e2e/structuremenu.spec.ts` (5): right click and right drag, Ctrl + click, Esc and focus, Select, Show only this then Back, Show related, Turn off the layer, the empty-space menu, Shift + F10, closing on an orbit, a long press and a one-finger drag on a touch screen, axe-core on the menu (desktop, empty space, phone).
- **Goldens:** none changed.

### QH-1 notes
- **Shift + click** (`pressIntent`, `src/camera/input.ts`): a mouse press with Shift that ends as a click, under the unchanged ≤ 5 px / ≤ 500 ms rule, hides what a click would select (`shiftClickObject` = `hideStructure(resolveClick(…))`). A Shift double click doesn't centre. Shift + drag still pans.
- **The undo stack** (`src/state/hideUndo.ts`, store `hideUndo`):
  - A step is a difference (the IDs it hid and the IDs it showed), so undo stays right after browser Back or anything else has changed the hidden set.
  - The steps: Shift + click, `X`, the panel's Hide (all through `hideStructure`) and Show all. Capped at 50; a new step clears the redo steps.
  - Undo and redo replace `hid=` in place with no history entry. A hide that cleared the selection doesn't bring it back on undo (the spec counts only the hidden set). Browser Back still un-hides as before.
- **Keys:** Ctrl/Cmd + Z, Ctrl/Cmd + Shift + Z, Ctrl + Y (`keyAction`), only from the canvas or the page body, as the other keys. Nothing to undo says so.
- **Toast** (`Toast.tsx`):
  - "Hidden: Femur (left)" or "2 structures shown", with an Undo button, for 5 s; a new toast replaces the old.
  - It isn't `aria-hidden` (its button must be reachable) and isn't a live region: the action's message is announced once.
  - Over the URL's 100, the cap note joins the toast's text.
- **Messages** (spec §6): "Hidden: Femur, left. 3 hidden." replaces "Femur, left, hidden. 3 hidden."; the two e2e that read it were updated. "Shown again: …" (`shownAgainAnnouncement`) is ready for QH-3's list.
- **Tests:**
  - `tests/hideUndo.test.ts` (10): the stack, part vs whole, the click rule with Shift and the other buttons, the keys, the messages.
  - `tests/e2e/quickhide.spec.ts` (5): Shift + click hides and Shift + drag pans; the selection steps back; undo and redo by keys and by the toast; no undo while typing in search; axe-core on the toast.
- **Goldens:** none changed. The existing keyboard, select, viewer, layers, announce, polish, a11y and nested specs pass. `tests/announce.test.ts` and three e2e checks were updated for the new wording.
- **Found on the way (from EJ):** two keyboard e2e walk Tab through the Layers panel to the muscles row with a safety cap of 16 presses. EJ's six presets pushed the row past it. The cap is now 24.

### EJ notes
- **Panels** (`src/systems/cardiovascular/panel.ts`, replacing `placeholder.ts`):
  - The heart: Summary, Parts (from the ID table), Supplied by, Drained by, Lies against (by layer), Functions, Clinical note. It has no no-model note, since it is drawn as its parts.
  - A heart part: Summary, Gives rise to, Receives blood from, Supplied by, Drained by, Lies against, Functions, Clinical note. Its type and valve go in the badge ("Part of the heart: valve leaflet, mitral valve"). The crumb "Heart" selects the heart. The three parts the source lacks have the no-model note.
  - An artery: Arises from, Branch of, Continuation of, Continues as, Branches, Supplies. A vein: Opens into, Tributary of, Continuation of, Continues as, Tributaries, Drains. Functions is full entries only.
  - A link the structure's own file writes says "Not written yet" until it is written. A reverse link is left out while empty.
- **Search** (`search.ts`): name, common name, synonyms, Latin, for all four kinds.
- **Trees:**
  - The heart: the heart, then its parts under Chambers, Tricuspid, Pulmonary, Mitral and Aortic valve, and Papillary muscles. This uses `byField` extended with a list of fields (`["valve", "partType"]`, the first with a value wins) and `parts: "grouped"`.
  - The arteries and veins: the new generic builder `byRegion` (`src/tree/byRegion.ts`, `ByRegionTreeSpec`). The regions are the home coarse regions in the membership file, in the volumes' order. A structure with no home takes the first home up its tree. Within a region, the vessels go under trunks. A trunk is the highest vessel up the written links in that region:
    - arteries: `branchOf`, else the artery that `continuesAs` it;
    - veins: `tributaryOf`, else `continuesAs`.
  - A trunk with a tree in its region is a node ("Brachial artery (left) and its branches", key `arteries.upper_limb_left.brachial_artery_left`); a trunk alone is a leaf. Loops become trunks.
  - The old circuit groups (`arteries.systemic` and the like) are gone from the tree. The ID table keeps `group`.
- **Presets** (`system.ts`):
  - "Heart": the heart On.
  - "Heart and great vessels": the heart, arteries and veins On, with the mediastinum focused.
  - The four limb presets: the arteries On, `arteries.<upper|lower>_limb_<side>` isolated, and that coarse region focused (plan decision 5).
- **A preset with a region and a group** (the limb presets are the first) failed in the browser: focusing a region clears an isolation, so the group was lost. `applyLayerPreset` (`src/state/selection.ts`) now focuses the region first and then isolates the group inside it. Back leaves the group, then the region. The e2e is in `tests/e2e/vessels.spec.ts`.
- **Stale e2e patterns** (not part of `npm run check`): `tests/e2e/announce.spec.ts` expected the liver's tier 2 to name muscle parts and the thyroid's and pleura's to name bones. These have been gone since EDA's adjacency re-measure (approved then). The patterns now allow them to be absent. Nothing in EJ changed them.
- **Tests:** `tests/cardiovascularPanel.test.ts` covers the panels on the written content, both trees, the search fields, that the presets' groups exist, and the two builders on synthetic rows. `tests/layers.test.ts` and `tests/fixture.test.ts` list the presets.
- **Goldens** (written under the standing approval; nothing outside the cardiovascular system changed):
  - panels: 631 (artery 395, vein 215, heart part 20, heart 1);
  - tree: 1,441 (the cardiovascular rows and ancestors: artery 790, vein 430, heart part 40, heart 3; their group nodes: arteries 75, veins 87, heart 15; `rows:order`, whose non-cardiovascular rows are unchanged);
  - tiers, urls, search and regions: none.

### EI notes
- **The right side:** `npm run content:mirror` wrote 255 right-side files. 19 were written by hand in the main session:
  - 12 twins whose anatomy differs, listed as each layer's `handWrittenTwins`:
    - arteries: the common carotid and subclavian (from the brachiocephalic trunk), the renal (longer, behind the vena cava), the pulmonary (longer, three lobar arteries), and the superior and inferior lobar arteries of the lung;
    - veins: the brachiocephalic (short, vertical), the common iliac, the renal (short, no tributaries), the superior and inferior pulmonary veins (Latin *dextra*; the superior also drains the middle lobe), and the anterior vein of the lung.
  - 7 right-lung vessels with no left twin: the middle lobar artery and its lateral and medial segmental arteries, and the apical, posterior, lateral and medial veins.
  - All 274 right files now exist. No mirrored right file names the left side or the lingula.
  - The left internal jugular's clinical note no longer says "the right" (it would have mirrored wrongly).
- **Synonyms** (`content/synonyms.json`, 25 IDs): the aorta's segments (aortic root, arch of the aorta, descending aorta), the venae cavae (SVC, IVC, vena cava), the jugular veins (IJV, EJV), the carotids (CCA, ICA, ECA), the saphenous veins (long, short, lesser), the portal vein. Also the common other names: innominate artery and vein, main pulmonary artery, LAD (no side word: the validator refuses "left anterior descending"), peroneal artery and veins, profunda femoris and brachii, celiac trunk.
- **`contentPending`:** removed from the veins (every vein written). The arteries keep it: the held midline ID (QUESTIONS 190) still has no file, and `validate-content` warns about that one alone.
- **Goldens (written under the standing approval):**
  - `tiers`: 285 entries (188 arteries, 95 veins, the heart, `left_atrium`);
  - `panels`: 274 (every right-side vessel);
  - `regions`: 5. The no-mesh `descending_branch_of_lateral_circumflex_femoral_artery_right` now inherits `pelvis` and `hip_gluteal_right` from its mirrored parent. That puts it in the members of those two regions and of `lower_limb_right` and `pelvis_perineum`. QUESTIONS 190 (a) would give it the real right curve instead.
  - `urls`, `search` and `tree` unchanged. No other system's entry changes.
  - `located-in.json` and `REPORT-regions.md` rewritten, the STATUS edge table regenerated. `npm run check` passes (1,189 tests).

- **QUESTIONS 190 answered (a), 2026-12-20:**
  - `generate_vessel_ids.py` gains `UNSUFFIXED_SIDE`: a curve with no suffix lying clearly off the midline is sided by its centroid (this one sits at x −116 mm, the mirror of the `.l` curve). `npm run vessel-ids` now gives 631 IDs, 395 of them arteries; 625 have a mesh.
  - The midline `descending_branch_of_lateral_circumflex_femoral_artery` is gone, and the right ID has its mesh.
  - Its node is renamed in `arteries-lower_limb_right-{high,low}.glb`. Only the GLB's JSON chunk is rewritten; the binary chunk is untouched, so the geometry is identical. The manifest and the centrelines file are renamed to match, and `check-models` passes.
  - By its centreline it now sits in `thigh_right` (`npm run regions`). Its content is the mirror of the left file. `vessel-seeds` was re-run.
  - The arteries' `contentPending` is removed: `validate-content` finds 1,807 of 1,807 soft-tissue files with no warnings.
  - Tests updated for the counts: `vessel-ids`, `idIndex` (9 right sides keep their own row), `graphTiers` (2,045 IDs).
  - Goldens, under the standing approval:
    - `tiers`: 1 entry (the right ID; the midline one dropped);
    - `panels`: 2 entries;
    - `regions`: 7 (the two IDs, and their membership in `thigh_right`, `lower_limb_right`, `pelvis`, `pelvis_perineum` and `hip_gluteal_right`);
    - `tree`: 368 (the arteries' rows: the systemic group's size goes from 362 to 361, plus its order and the dropped ID's ancestors).
    - `urls` and `search` unchanged. No other system changes.
  - `npm run check` passes (1,189 tests).

### EH notes
- **Wave 2, batches D, E, F** (140 items: D 49 thoracic and great arteries, 37 full; E 38 left upper limb, 3 full; F 53 left lower limb, 4 full): three `content-writer`s at once, **D 80,631 tokens** (10 tool uses, about 4 minutes), **E 76,727** (8, about 2 minutes), **F 73,993** (10, about 2 minutes). F skipped `descending_branch_of_lateral_circumflex_femoral_artery_left`, reading the dispatch's held unsuffixed ID as this one (the dispatch's wording, not the writer's fault); written in verification. All 337 left and midline vessel files are now on disk except the held midline ID (QUESTIONS 190): 336.
- **Verified:** the required links hold (the thoracic aorta continues as the abdominal aorta; the subclavian artery `branchOf` the aortic arch, continuing as the axillary and that as the brachial, which has no parent; the femoral artery with no `branchOf`, the femoral vein continuing as the external iliac vein). The continuation check finds no artery with a parent and a continuation into it, and no artery continued into by two; the veins flagged are unions that drain on (common facial, external jugular, great saphenous, brachial veins, median antebrachial), as expected. The no-link list is the networks and sinuses with no receiving ID: the anterior communicating artery, the patellar anastomosis, the intercapitular veins of the foot, the intercavernous sinuses, the basilar plexus and the occipital sinus. Every file read: three fixes (the perforating veins drained vastus medialis, now the adductor magnus and hamstrings; the deep venous palmar arch and the dorsal venous network of the hand had one side chosen as parent, now none, by the brief's rule).
- **Questions:** the writers' 27 merged as QUESTIONS 194 (default as written).
- **Goldens (approved by the user and written 2026-12-18):** `tiers` 155 entries (111 arteries, 41 veins, and the heart, `left_ventricle` and `right_ventricle`, whose great vessels now include the ascending aorta and the pulmonary trunk); `panels` 140 (the wave's vessels: 106 arteries, 34 veins). `urls`, `search`, `tree`, `regions` unchanged; no other system's entry changes. After writing, `npm run regions` was stale: the two no-mesh left lobar arteries of the lung now inherit `pleural_cavity_left` from the segmental arteries written in D (`located-in.json` +2, `REPORT-regions.md`), so `regions` changes those two entries and the two arteries in the members of `pleural_cavity_left` and `thorax`, nothing else (written under the standing approval). `npm run check` passes (1,189 tests). The STATUS edge table regenerated (`located_in` 4,106).

### EG notes
- **Wave 1, batches A, B, C** (44 + 53 + 51 = 148 files), three `content-writer`s at once: **71,534 / 80,147 / 83,462 tokens** (235k in all, about 1,600 an item; 7–10 tool uses each, 1.5–2.6 minutes). All validate. C's run saw word-count errors in B's files while B was still writing; B fixed them before it finished.
- **Verified:** validation; every `continuesAs` checked against its target's own parent link (no double links; the pairs flagged were distinct junctions); every vessel with no link at all (the abdominal aorta, waiting for D's thoracic aorta; the occipital and intercavernous sinuses and the basilar plexus, whose receiving vessels have no ID); 15 files read in full across the three batches (the anterior communicating, basilar, internal carotid, M1, external carotid, maxillary and vertebral arteries; the cavernous sinus, retromandibular vein, superior vena cava, coronary sinus, left superior pulmonary, hepatic portal and hepatic veins, azygos vein). **Two fixes:** `anterior_communicating_artery` loses its `branchOf: anterior_cerebral_artery_left` (the writer added it only to meet the brief's parent rule); `retromandibular_vein_left`'s link to its anterior division is `continuesAs`, not `tributaryOf`.
- **Questions:** the writers' 38 merged as QUESTIONS 193 (default as written).
- **For EH:** the thoracic aorta must `continuesAs: abdominal_aorta`; the subclavian artery must be `branchOf: aortic_arch`, and nothing in D may give the basilar, coronary sinus, subclavian vein, brachiocephalic vein or superior vena cava a second parent. The brief's parent rule is softened (a vessel joining two others, or ending in one with no ID, has no parent).
- **Goldens (approved by the user and written; `npm run check` passes, 1,189 tests):** `tiers` 151 entries (80 arteries, 68 veins, and the heart, `left_atrium` and `right_atrium`, whose great vessels now include the superior vena cava, the coronary sinus and the left pulmonary veins); `panels` 148 (the wave's vessels). `urls`, `search`, `tree`, `regions` unchanged. The STATUS edge table regenerated.

### EF notes
- **Pilot, batch P** (44 items: abdomen and pelvis, 23 full, 21 brief): one `content-writer`, **74,060 tokens**, 6 tool uses, about 2 minutes (about 1,700 tokens an item, far cheaper than the main session would be). All 44 validate. Every file read in full: parents, continuation direction and territory follow the brief; the three wrong low-confidence seeds (abdominal aorta, median sacral artery, superior mesenteric vein) were caught. No fix needed to any file.
- **Brief amended** (`docs/batches/EE/BRIEF.md`): links another batch already wrote (grep for `continuesAs: <id>` before writing a parent; the continuations the pilot wrote, which the thoracic aorta, splenic vein, femoral artery and femoral vein must match); divisions and trunks written as TA trunks; common variants written as the textbook form without a question.
- **Questions:** the writer's 13 merged as QUESTIONS 192 (each written as the standard form; default as written).
- **Batch sizes:** the cost is low enough that C (51 items, 30 full) and D (49, 37 full) stay as they are.
- **Goldens (approved and written, 2026-12-17; `npm run check` passes):** `tiers` 51 entries (30 arteries, 21 veins: the 44 pilot vessels and the vessels they link to, e.g. `femoral_artery_left`, `hepatic_portal_vein`, `inferior_vena_cava_thoracic_part`, `splenic_vein`); `panels` 44 entries (the pilot's 28 arteries and 16 veins: Latin subtitle, `written: true`, summary). No bone, muscle, organ, lymph or heart entry changes; `urls`, `search`, `tree`, `regions` unchanged. The STATUS edge table regenerated.

### EE notes
- **Seeds** (`src/systems/cardiovascular/mapping/seed-links.ts`, `npm run vessel-seeds`, about 15 s → `assets/build/vessel-link-seeds.json`, `REPORT-vessel-seeds.md`). The plan named `scripts/vessels/seed-links.ts`; it lives in the system's mapping folder instead, because it names the vessel layers and kinds (the registry isolation rule), as the other mapping scripts do. For the 337 left and midline vessels: the parent (the source parent, crossed ones moved to their own side, against the centreline ends that touch another vessel within the two radii + 4 mm): **252 high, 38 medium, 21 low, 26 none**; continuation candidates (end meets end, not the source parent, a source child or a sibling) for 159; chambers within 10 mm of an end for 15 (the coronary vessels left out: they run on the chambers); named structures (a structure's whole name, or the WORDS table) for 83; contact (≥ 15 % of the centreline within the radius + 3 mm; lymph nodes left out) for 309; neither for 19. Six vessels have no centreline (the pulmonary trunk is a mesh; two left lobar arteries, the anterior communicating artery, the basilar plexus and the left cavernous sinus are too short or not curves), so their seeds are the source's only. Not in `npm run check`: a one-off aid, re-run only if the centrelines change.
- **Heart content** (`content/heart/`, 21 files, all full): the heart and its 20 parts, `reviewed: false`. Latin `null` for the three "inferior" parts (QUESTIONS 191). The heart layer's `contentPending` is removed (its content is complete); the panels are still the placeholder's Summary until EJ.
- **Examples for the brief** (written here, so the items exclude them): `splenic_artery` (full), `superior_gluteal_artery_left` (brief), `renal_vein_left` (full), `basilic_vein_left` (brief, `continuesAs`).
- **Brief and items** (`docs/batches/EE/BRIEF.md`, `items.json`): 332 items in 7 batches by located-in home: P (pilot, EF) abdomen and pelvis 44 (23 full, 21 brief); A head arteries of the internal carotid and vertebral trees 44 (7 / 37); B the other head arteries and the head veins 53 (5 / 48); C thoracic, neck and back veins with the neck and back arteries 51 (30 / 21); D thoracic arteries 49 (37 / 12); E left upper limb 38 (3 / 35); F left lower limb 53 (4 / 49). Waves after the pilot: A, B, C then D, E, F. C and D are heavy in full entries: split them if the pilot's full entries cost much more than its brief ones. Each item carries its seed. The continuation rule (an artery continues away from the heart, a vein towards it; veins uniting continue as the vein formed; a division is branching) and the territory rule (direct supply, small unnamed branches included; a territory reached only through a branch with its own ID left out) are the brief's.
- **Held:** `descending_branch_of_lateral_circumflex_femoral_artery`, a right-thigh curve mapped as midline (QUESTIONS 190).
- **Goldens (approved by the user and written, 2026-12-16; `npm run check` passes, 1,189 tests):** `panels` 25 entries (the heart and its 20 parts: subtitle the Latin, `written: true`, the summary; the 4 example vessels likewise); `tiers` 8 entries (the 4 examples, and `coeliac_trunk`, `posterior_division_of_internal_iliac_artery_left`, `axillary_vein_left`, `inferior_vena_cava_abdominal_part`, which gain them). `urls`, `search`, `tree` and `regions` unchanged. The STATUS edge table regenerated.

### EDA notes
- **Goldens approved and written (2026-12-16):** `tiers` 219 entries, `panels` 202 (organs, membranes, lymph, heart only). `assets/build/REPORT-colours.md` regenerated: its touching pairs follow the adjacency file (250 → 200, all pass). `npm run check` passes.

- **The fix** (`scripts/lib/adjacency.ts`): `measureWay` drops a hit beyond `distance` (three-mesh-bvh 0.9.18 ignores `maxThreshold`), and every pair is measured both ways, kept if either passes (until now only a pair of two sources was). The report's method sentence says so (`scripts/adjacency/compute.ts`). Tests (`tests/adjacency.test.ts`): a 60 mm box inside a 120 mm box's bounds, 30 mm from its walls, is no neighbour; a 600 mm source passes from a small target's side; both fail on the old code, as does the 3 mm pair's `ways` (now both).
- **Re-measured:** organs and membranes 820 → 834 pairs (222 gone, 236 new), lymphatic 851 → 589 (265 gone, 3 new), heart 133 → 140 (23 gone, 30 new), as ED's trial. Every changed pair, by structure: `assets/build/REPORT-adjacency-fix.md` (written once, for the review). The organs' two hand overrides still apply.
- **Sanity checks:** every organs check found (the lungs ↔ ribs now from the ribs' side); the heart's as before (right ventricle ↔ sternum still missing, 187). Lymph: spleen ↔ stomach and ↔ left kidney found; **spleen ↔ diaphragm and thymus ↔ sternum now missing**, and the stomach loses the diaphragm (QUESTIONS 189, default no overrides).
- **Colour vision:** every touching pair of the per-structure organs still passes; the test's floor for the number held is now ≥ 200 (exactly 200).
- **Goldens (listed for the user, not yet written):** `tiers` 219 entries (organs 91, lymph 109, heart 14, membranes 5; 594 members removed, 328 added; tier 1 changes for 4 only: both inferior parathyroids lose the trachea, the left thymic lobe loses the left upper lobe, the spleen gains the left suprarenal gland); `panels` 202 entries (organs 89, lymph 110, membranes 3: the "Lies against" sections). `urls`, `search`, `tree`, `regions` and `located-in.json` unchanged; no bone, muscle, ligament or cartilage entry changes (the adjacency types ship with their own systems).

### ED notes

- **Edge types** (`src/systems/cardiovascular/edges.ts`): the spec's nine, every one `shipsWithOwnSystem` (an artery that supplies a muscle never changes the muscles' chunks; M23 decides the panels on existing kinds). **Two inverse names changed:** the spec's "gives off" (`branch_of`) and "receives" (`tributary_of`) are the organs' inverses of `branches_from` and `drains_into`, and step names must be unique (`edgeTypeIndex` throws), so they are **"has branch"** and **"has tributary"**. `drains_blood_from`'s label is "drains".
- **The heart's parts** come from the ID table (system `sources`, `content.ts`) as `part_of_heart` with meta `group`: a leaflet's valve, a papillary muscle's atrioventricular valve (left ventricle → mitral, right → tricuspid), or `chambers` (`heartGroupOf`, `groups.ts`; QUESTIONS 186). The heart kind has `parentOf` (`maxParts` 20, nested selection as the thymus's), the heart part kind `partTypes` (chamber, papillary muscle, valve leaflet). 20 extra outline meshes on the heart layer, hidden until used; selecting the heart draws up to 17. EL's draw-call measurement should include a selected heart.
- **Generic: the `same` filter** (`TierStep` `filter.same: { type, meta }`, `src/graph/query.ts`): keeps only what has a `type` edge whose meta equals the structure's own. A heart part's tier 1 is `follow part_of_heart` (the heart, with its parts) → `same` group → its vessels. Tested in `tests/graphQuery.test.ts`.
- **Tiers** (`tiers.ts`): heart t1 "Show great vessels" (what arises from or opens into it or its parts), t2 "Show neighbours" (+ coronary vessels: supplied by / drained by, + `heart_adjacent_to`, its own parts excluded); heart part t1 "Show connections" (its group, its vessels), t2 + `heart_adjacent_to`; artery t1 "Show branches" (`branch_of`, `arises_from` too, so the aorta's "parent" is its chamber; branches; continuation both ways), t2 "Show territory" (one transitive walk over `has branch` + `continues_as`, then `supplies` from the tree and from itself); vein t1 "Show tributaries" (with `opens_into`), t2 "Show drainage area" (walk over `has tributary` + `continuation of`). Continuation follows the blood: an artery continues away from the heart, a vein towards it.
- **Schemas and checks** (`schema.ts`): heart (`parts` = the table's, `functions`), heart part (`partType`, `valve` = the table's, `functions`), artery (`entry`, `branchOf?`, `continuesAs?`, `arisesFrom?`, `supplies` (may be empty), `functions?`), vein (`tributaryOf?`, `continuesAs?`, `opensInto?`, `drains`). `entry` must be `full` exactly for a `major` row. Targets: a branch of an artery, a tributary of a vein, a continuation of the same kind, a chamber for `arisesFrom`/`opensInto` (never with `branchOf`/`tributaryOf`), any non-vessel structure for `supplies`/`drains` (the heart's parts included), never itself, the other side or twice. Layer checks: `branchOf`/`continuesAs` and `tributaryOf`/`continuesAs` never loop. Kinds stay `contentPending: "M22"`; panels, tree and search are still the placeholders (EJ).
- **Adjacency:** the cardiovascular content half measures the heart layer against every registered layer (the vessels included): 17 sources, 133 pairs (`assets/build/adjacency-heart.json`, `REPORT-adjacency-heart.md`, overrides `content/heart/adjacency-overrides.json`, empty). Sanity checks found: the four chambers ↔ pleura and lungs, the ventricles ↔ diaphragm, left atrium ↔ oesophagus, left ↔ right ventricle; missing: right ventricle ↔ sternum or costal cartilages (QUESTIONS 187). The organs' and lymph files are byte-identical.
- **Found: the adjacency threshold is not applied (QUESTIONS 188).** The user chose (a), in its own session: **EDA**, added before EE. three-mesh-bvh 0.9.18's `closestPointToPoint` ignores `maxThreshold`, so `measureWay` counts every source vertex inside the target's bounding box grown by 4 mm. Measured with the check fixed: organs 820 → 534 pairs, lymph 851 → 584, heart 133 → 97; three sanity checks then fail because the share is the larger structure's (lung ↔ ribs, spleen ↔ kidney, thymus ↔ sternum); with every pair measured both ways, 834 / 589 / 140 (the lung and kidney checks come back). Not fixed here: it changes the organs' and lymphatic structures' tiers and panels. The heart is measured the same way as the others until the user decides.
- **Goldens (approved by the user, written):** `tiers` changes for the 21 heart IDs only (the heart and its 20 parts; the vessels' tiers stay empty until their content). `regions` changes for three no-mesh heart parts, which inherit from their tier-1 neighbours and now have some: the anterior mitral leaflet and the left ventricle's anterior papillary muscle gain `mediastinum` and `pleural_cavity_left`, the anterior tricuspid leaflet `mediastinum`; the heart lists of `mediastinum`, `pleural_cavity_left` and `thorax` gain them. The heart's own regions are unchanged. `located-in.json`, `REPORT-regions.md` and the STATUS edge table regenerated. `panels`, `urls`, `search` and `tree` are identical. `npm run check` passes (1,187 tests).
- **Tests:** `tests/cardiovascularTiers.test.ts` (14: the types and names, the compiled edges with groups, the measured pairs, every tier rule on an in-memory tree of 9 arteries and 7 veins, the schemas, every check, the loop check); `tests/registry.test.ts` (the heart has nested parts).
