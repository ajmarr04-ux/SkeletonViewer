# Milestone 18 Plan: Cross-sections (Organs spec, M18)

Source of truth: `SPEC-organs.md` §2 (hard rules: sections are a generic platform extension, proven on the existing layers or the fixture, §2.2), §8 (cross-sections), §9 (budgets: draw calls), §10 (tests), §11 (M18) and §13 (working rules). The earlier specs, `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **158**.

## Goal

A **cutting plane through every layer**, built into the platform so later systems get it for free:
- a toolbar **Section** control (also in "More"): Off · Transverse · Sagittal · Coronal · Match view, a slider through the region's or the body's bounds, Flip, Lock to region;
- **clipping on every batch** (solid, ghost, outline, patch), **filled cuts** (v1: back faces drawn in a cap colour, a darker shade of the layer's), triplanar role patterns that still line up on the caps;
- **picking** that ignores the removed side, **labels** hidden when their anchor is clipped, **screenshots** with the cut and a "Section" entry in the legend;
- the URL (`cut=`), the keys (`C`, `,`, `.`, `Shift+C`) and the announcements;
- `REPORT-sections.md`: the structures that show holes in a cut;
- the **"Thorax in section"** preset.

**Nothing else changes.** With the section Off the app is pixel-for-pixel what M17 drew: every golden stays identical (sections aren't in the goldens' URLs, so a URL golden that changes is a bug), the draw calls and the bench match M17, and the main chunk stays at or under 509.5 kB (M17: 499.4 kB). Sections name no layer, kind or system outside `src/systems/**`.

Out of scope (M19): stencil capping (decided after the M19 bench and this milestone's hole report), the device benches with a section on, axe and keyboard passes on the new UI, and the `STATUS.md` and `ADDING-A-SYSTEM.md` rewrites.

## What exists already (M1 to M17)

- **Materials.** One shared solid material per batch (`createBoneMaterial`, `src/scene/material.ts`: AO remap, tint, the pattern GLSL) and a ghost material (`createGhostMaterial`); inverted-hull outlines (`src/scene/outline.ts`, `BackSide`) sharing the batch's buffers; the patch batches (`PatchScene`, `src/layers/LayerScenes.tsx`). No material sets `clippingPlanes` and the renderer doesn't enable local clipping. The M16 organ shots page (`src/systems/organs/mapping/shots/page.tsx`) already clips with three.js local clipping, which shows the mechanism works with our materials.
- **Patterns** (M14 CA) are triplanar in world space from the instance origin (`PATTERN_VERTEX`), so a fragment's pattern depends only on its world position.
- **Picking** is three-mesh-bvh over the batches (`nearestPickable`, `CameraRig.tsx`) plus the screen-space proxies for tiny objects (`pickWithProxies`, `src/scene/pick.ts`).
- **Labels** (M17 DB, DC) test each anchor by a raycast at rest (`firstSolid`, `Labels.tsx`) and re-test whenever the view changes.
- **Regions.** Region focus (`reg=`), volumes with bounds (`assets/build/region-volumes.json`), framing by region.
- **Presets** set modes, a depth and (since M17 CU) isolate a group. They can't set a region or a section yet.
- **Keys.** `C`, `,`, `.` are free (`keyAction`, `src/camera/input.ts`).
- **Non-manifold data.** Every manifest row has `nonManifoldEdges` (`assets/build/manifest*.json`), so the hole report can be generated without Blender.
- **Draw calls.** M17's everything-on view: see the M17 DC notes. A section must add none.

## Progress

Session kinds: **design** = strong model; **routine** = Sonnet is fine. **No subagents** (no batch of 100+ judgement items). Session IDs continue from M17 (DD onwards).

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | design | Freeze `m17`, `current` 18, this plan (step 0) | none | `SPEC-organs.md` §8, §11 | `m17` frozen at `179c62e`, plan written | **Done** (2026-12-06) |
| DD | design | Section state: the pure model (modes, plane from bounds, position, flip, lock, Match view), the store, the URL, the keys and the announcements, with no rendering (step 1) | none | decisions 1–5 | unit tests pass; goldens unchanged; `cut=` round-trips | **Done** (2026-12-06). See "DD" notes |
| DE | design | Rendering: local clipping on every batch material and the back-face caps in the shared material, patterns on the caps, the `?debug` pixel check (step 2) | none | DD, decisions 6–8 | a cut is drawn on bones and the fixture; pixel check passes; draw calls unchanged | **Done** (2026-12-07). See "DE" notes |
| DF | design | Interaction: the toolbar Section control and slider, picking on the kept side, labels with clipped anchors hidden, screenshot and legend (step 3) | none | DD, DE, decisions 9–10 | the section UI works by mouse and keys; pick and label tests pass | **Done** (2026-12-07). See "DF" notes |
| DG | routine | `REPORT-sections.md`, the "Thorax in section" preset (presets gain a region and a section) and the section e2e (step 4) | none | DF, decisions 11–12 | report committed; preset tested on the fixture and the app; liver e2e passes | **Done** (2026-12-08). See "DG" notes |
| DH | routine | Wrap-up: full checks in a fresh clone, Playwright, `perf-load`, bench with a section on, draw calls, main chunk, notes, `/m18/` (step 5) | none | everything above | exit criteria ticked; `/m18/` live | **Done** (2026-12-08); `/m18/` live (frozen at `9de3f6c`). See "DH" notes |

## Exit criteria (spec §11 M18)

- [x] Section modes, slider, flip, lock to region, URL, keyboard, announcements.
- [x] Clipping on every batch; back-face caps; picking; labels; screenshots; legend.
- [x] `REPORT-sections.md` (structures with holes in the cut).
- [x] The "Thorax in section" preset.
- [x] Section tests (spec §10): picking respects the plane; the URL round-trips; a capped cut is visible on a closed mesh (pixel check under `?debug`); the e2e "transverse through the abdomen → click the cut liver → a liver segment is selected".
- [x] Generic: proven on the fixture's widgets as well as the real layers; the registry isolation test passes with no new allowlist entry.
- [x] Everything on, a muscle at tier 2 and a section on: under 20 draw calls (spec §9).
- [x] All goldens unchanged; with the section Off, bench and `perf-load` match M17; main chunk ≤ 509.5 kB.
- [x] **Hosted copy is live and linked below** (an extra requirement for every milestone). `/m18/`: https://ajmarr04-ux.github.io/SkeletonViewer/m18/

## Decisions made in this plan (say if any should change)

1. **The section is view state, outside the isolation history** (spec §8.1: "Back doesn't step through section moves").
   - Store `section: { mode: "t" | "s" | "c" | "v"; at: number; flip: boolean; normal?: [x, y, z] } | null` plus `sectionLock: boolean`; setters in `src/state/selection.ts` replace the URL (`history.replaceState`) and never push.
   - Back and Forward keep the section as it is; a page opened from a URL with `cut=` restores it.
2. **The URL** is `cut=<t|s|c|v>:<at>[:f]`, `at` from 0 to 1 with 3 decimals; Match view adds the plane normal: `cut=v:<at>[:f]:<nx>,<ny>,<nz>` (3 decimals, normalised on parse). It goes after `reg` in the serialised order. A malformed `cut=` is dropped, like any bad parameter. Lock to region is `cutlock=0` only when turned off with a region focused (its default is on).
3. **Planes and positions** (glTF axes: +Y superior, +Z anterior, +X the patient's left):
   - Transverse: normal along Y, `at` 0 = the top of the bounds. Sagittal: along X, 0 = the patient's right. Coronal: along Z, 0 = the front. Match view: the camera's view direction when chosen, through the bounds along that normal, 0 = the side nearest the camera.
   - **The removed side** is the one between 0 and the plane (above, to the right, in front, nearer the camera), so with the default camera the cut face is seen. Flip removes the other side.
   - Each mode opens at 0.5. Changing mode keeps `at`.
   - **Bounds:** the focused region's volume bounds when Lock to region is on and a region is focused; otherwise the whole body's, the union of every fine region's volume (changed in DD from "every layer's manifest bounds": the volumes are fitted round every structure with mesh, are in the index already, and work the same for the fixture; see the DD notes). The plane is world-fixed: it doesn't move with Explode or the camera.
4. **Keys:** `C` cycles Off → Transverse → Sagittal → Coronal → Match view → Off; `Shift+C` flips; `,` and `.` move the plane by 2 % (`Shift` for 10 %). They do nothing while the section is Off, except `C`. Added to `keyAction` (`src/camera/input.ts`).
5. **Announcements** (`src/content/announce.ts`): "Section: transverse, 42 % from the top." / "… from the right" / "… from the front" / Match view "… from the near side"; "Section off."; "Section flipped: transverse, 42 % from the top."; the lock: "Section through the region: …" / "Section through the whole body: …". Folded into the one message per action by the composer, so each key press says its position; the slider (DF) gives its own `aria-valuetext` ("42 % from the top") and hushes the composer while it is dragged.
6. **Clipping** uses three.js local clipping: `localClippingEnabled` on the renderer, and one shared `Plane` object put in `clippingPlanes` of **every** batch material: solid, ghost, outline, patch, the fixture's, and the debug layer view. With the section Off the array is empty, so the shader is M17's exactly (three.js compiles a separate programme only while planes are set).
7. **Caps, v1: back faces in a cap colour, only while a section is on.**
   - Solid materials switch to `DoubleSide` while a section is on (front faces only when Off, so M17's cost and pixels are kept). In the shader, `!gl_FrontFacing` takes the cap branch: the layer's colour darkened (lightness × 0.6, checked against the layer colour and the background in `tests/colourVision.test.ts`), lit flat with the plane's normal turned to the camera, no AO.
   - **Patterns on caps:** the cap fragment is moved along the view ray onto the plane before the pattern and the lighting are computed, so a tinted structure's stripes or dots continue across the cut as they would on a real cut face. Depth stays the back face's (writing `gl_FragDepth` would cost early-z); a structure inside another (the stomach's mucosa, a segment inside the liver) is still drawn in front of the outer cap, as it should be.
   - **Ghosts are clipped without caps** (a transparent back face would read as a darker ghost, not as a cut). Outlines are clipped.
   - Open and non-manifold meshes show holes in v1: that is what `REPORT-sections.md` lists and what M19's stencil decision weighs.
8. **No extra draw calls:** caps come from the same draw call (double-sided), so the section adds none; DE counts them on the everything-on view.
9. **Picking** discards hits on the removed side: the BVH raycast takes the plane and keeps the first intersection on the kept side (a ray through the cap hits the far back face of the cut structure, which is what's seen there, so a click on a cap picks the structure it belongs to). Proxies for tiny objects are kept only if their centre is on the kept side. Hovering and the labels' anchor raycast use the same filter.
10. **Labels:** an anchor on the removed side hides its label (spec §8.1); a section change marks the label view dirty, so anchors are re-tested at rest. Screenshots draw the cut as on screen; the legend (and the screenshot's key) gains a "Section" row naming the plane ("Section: transverse").
11. **The "Thorax in section" preset** (spec §7.2: "organs, bones and muscles Ghost, a coronal cut"), read as **organs On, bones and muscles Ghost, membranes Off, the Thorax region focused, coronal at 0.5, locked to the region**. Generic: `PresetDescriptor` gains optional `region` (a coarse or fine region key) and `section` (`{ mode, at, flip? }`); the preset applies modes, then the group or region, then the section, announced as one action. Pressed only while all of them still hold. Proven on the fixture.
12. **The e2e** (spec §10): organs On, transverse through the abdomen at the liver, click the cut liver: the first click selects the liver (nested selection, M9: a part's organ first) and the second the segment. The liver has no mesh of its own, so the e2e checks the panel and the URL, not `solidNow("liver")`.
13. **`REPORT-sections.md`** is generated by a generic script (`npm run sections:report`, writing `assets/build/REPORT-sections.md`): every structure on every registered layer whose manifest row has `nonManifoldEdges > 0`, by layer, with the count and the high-LOD triangles, plus a note that a cut shows a hole only where it crosses the open edges. `-- --check` joins `npm run check`.

---

## Step 0 (handover): freeze `m17`, plan M18

`deploy/pages.json`: `m17` frozen at `179c62e` (the merge of ajmarr04-ux/SkeletonViewer#38), `current` 18. `/m17/` confirmed live by the user; ticked in the M17 plan, README row 17 updated, row 18 added. This plan.

## Step 1 (DD): section state

Decisions 1–5. A pure module (`src/scene/section.ts` or `src/state/section.ts`): the plane from a mode, `at`, flip and bounds; the cycle; the step; the announcement text. The store slice, the URL parse and serialise (`src/state/url.ts`), the keys, the setters (replace, never push). Unit tests: URL round trip for every mode and the malformed cases; the plane for each mode at 0, 0.5, 1 and flipped; bounds with and without a region and lock; Back keeps the section. Goldens unchanged.

## Step 2 (DE): clipping and caps

Decisions 6–8. The shared plane, `localClippingEnabled`, the clipping planes on every batch material (solid, ghost, outline, patch, fixture, debug), the `DoubleSide` switch, the cap branch in `src/scene/material.ts` with the pattern on the plane. `?debug` hook: `__viewer.sectionPixel(id)` or a pixel probe at a structure's projected centre, used by an e2e that cuts a closed bone (the femur) and checks the cap colour. Draw calls on the everything-on view with and without a section. Before-and-after screenshots for the user (a transverse cut through the thorax and the abdomen with everything solid).

## Step 3 (DF): interaction

Decisions 9–10. The toolbar "Section" control (popover: the five modes as a radio group, the labelled slider, Flip, Lock to region), its place in `toolbarFit` and "More"; picking, hover and the label anchor raycast on the kept side; labels hidden for clipped anchors; the legend row and the screenshot's key. Tests: pick respects the plane (unit on the filter, e2e on a cut bone), labels hide a clipped anchor, the keys and announcements.

## Step 4 (DG): report, preset, e2e

Decisions 11–13. The report script and `--check`; the preset fields in `src/systems/types.ts` and the preset code, proven on the fixture; the "Thorax in section" preset in `src/systems/organs/system.ts`; the liver e2e. QUESTIONS from 158 for anything uncertain (for example a structure whose holes make its cut misleading).

## Step 5 (DH): wrap-up

- **Checks:** `npm run check` in a fresh clone (`node_modules` symlinked); Playwright, both projects, in the background with a log grep; `perf-load` and `bench-container` against M17 (section Off for parity; a section on, with `EVERY=1`, reported); draw calls with everything on, a muscle at tier 2 and a section on; the main-chunk size.
- **Notes:** the ADDING-A-SYSTEM findings (for M19) collected in these notes; a short M18 note in `STATUS.md`.
- **Hosting:** the `/m18/` snapshot and the README link.

---

## Session notes

### Handover (2026-12-06, design)
- M17 merged as `179c62e` (ajmarr04-ux/SkeletonViewer#38); `/m17/` live (the user confirmed). Frozen in `deploy/pages.json`, `current` 18; README rows 17 and 18 updated.
- This plan written from `SPEC-organs.md` §8–§11. The decisions above are the plan's proposals; the user may change any of them before DD.

### DD (2026-12-06, design): section state
- **Pure model** `src/state/section.ts` (no React, three.js or registry): `Section = { mode: "t" | "s" | "c" | "v"; at; flip; dir? }`; `sectionPlane(section, bounds)` gives a three.js-convention plane (kept where `normal · p + constant ≥ 0`). One rule for all four modes: each has a direction from its 0 end into the body (transverse −Y, sagittal +X, coronal −Z, Match view the stored camera direction); the box's corners are projected on it, the plane sits `at` of the way, the side before it is removed, `flip` negates the plane. `keptBy` (for picking and labels in DF), `cycleSection`, `withMode`, `stepSection` (clamped, 3 decimals), `flipSection`, `sameSection`, `parseSection`/`formatSection`, `sectionPhrase`/`sectionValueText`/`sectionAnnouncement`, `sectionBoundsKey`.
- **Bounds (decision 3 changed):** the whole body is the union of the fine regions' volumes, not the manifests' bounds. The region index (`virtual:skeleton-index`'s `regions`) now ships each key's box (fine: the union of its shapes', `shapeBounds` in `src/regions/volume.ts`; coarse: its fine regions' union; then the body's), to 1 mm (`PackedRegions.boxes`, `regionBounds(key | null)` in `src/regions/index.ts`; `RegionInfo` unchanged). Reason: the manifests aren't in the main chunk and the fixture has its own; the volumes are, are fitted round every structure with 12 mm pads, and cover the cavities. The slider's 0 is therefore a centimetre or so above the skull, which reads naturally. The body box runs from below 0.05 m to above 1.6 m (tested).
- **State:** store `section` (null = Off) and `sectionLock` (default true), `setSection(section, lock?)`. Setters in `src/state/selection.ts`: `setSection`, `chooseSectionMode` (Match view reads the camera's direction from the store's `camera`, target − position), `cycleSectionMode`, `stepSectionBy`, `setSectionAt`, `flipSectionSide`, `setSectionLock`, and `sectionPlaneOf(state)` (the plane now: the region's box while locked and focused, else the body's) for DE. Every setter replaces the URL; none pushes. `initSelectionFromUrl` reads `cut=`/`cutlock=`; `onPopState` keeps the store's section and rewrites the entry's `cut=` (as it does the layers).
- **URL:** `cut=` and `cutlock=0` after `reg` (`UrlState.cut`, `cutLock`); `cutlock=0` is written only with a section and a region. Malformed values are dropped. No golden URL has `cut=`; `npm run golden` unchanged.
- **Keys** (`keyAction`): `c` cycles, `Shift+C` flips, `,` / `.` step 2 %, with Shift (`<` / `>` on most layouts, or `,`/`.` with `shiftKey`) 10 %. Handled in `CameraRig`'s `onKeyDown` before `runKey`, so they don't arm the camera's URL write.
- **Announcements:** `sectionAnnouncement` folded into `composeAnnouncement` after the depth stop (store `section`/`sectionLock` in the Announcer's snapshot); nothing said for a page opened with a section (it's the start state).
- **Tests:** `tests/section.test.ts` (21: the plane per mode at 0, 0.5, 1 and flipped, Match view = coronal from the front and an oblique view, the cycle, steps and keys, URL round trip and 14 malformed values, the order and `cutlock`, the announcements and the composer, the region boxes nest in their coarse region and the body, the setters with a stub `window`: replace only, Match view from the camera, the plane through the region or the body, Back keeps the section, a link opens with it). `tests/url.test.ts`: two literals gain `cut: null, cutLock: true`.
- **Checks:** tsc, vitest (1,040 passed, 1 skipped), `validate-content`, `npm run golden` (all unchanged), `npm run check`; Playwright `keyboard.spec` and `viewer.spec` (27 of 27; the new keys). Main chunk (`gzip -9` over `index` and its modulepreloads): **501.1 kB** against M17's 499.4 kB (+1.7 kB: the region boxes and the section module), under 509.5 kB.
- **For DE:** use `sectionPlaneOf(useViewer.getState())` (re-evaluate on `section`, `sectionLock` and `reg` changes) to set the one shared `THREE.Plane`; nothing is drawn yet, so the section does nothing visible until DE.

### DE (2026-12-07, design): clipping and caps
- **One shared plane** (`src/scene/sectionClip.ts`, generic, names no layer): every batch material is registered with `clipWithSection(material, role)` and points its `clippingPlanes` at one array, `SECTION_PLANES`, which holds the one `THREE.Plane` while a section is on and is **empty while Off** (three.js keys its programmes on the plane count, so Off compiles exactly M17's programmes). Roles: `cap` (the solid batches, `createBoneMaterial`: `DoubleSide` only while on), `clip` (the ghosts, the role patches, the fixture's and `?debug&layers=all`'s materials: clipped, no caps), `outline` (the inverted hulls: clipped, and pushed back by polygon offset factor 2, units 8 while on, so a cut structure's hull doesn't fight its cap). `setSectionPlane(plane | null)` moves the plane in place (no recompile while it stays on) and switches sides and offsets only when on/off flips; `sectionPlaneNow()` for DF's picking and labels. `src/scene/Section.tsx` (in the Canvas) turns `localClippingEnabled` on and follows `sectionPlaneOf` on `section`, `sectionLock` and `reg` changes.
- **Caps** (in the shared material, `CAP_FRAGMENT`/`CAP_NORMAL` in `src/scene/material.ts`; compiled only under `DOUBLE_SIDED && NUM_CLIPPING_PLANES > 0`): a back face is the inside of a cut structure. Its fragment is moved along the view ray onto the plane, and the role pattern is computed there (`skvPos`/`skvNrm` in `PATTERN_FRAGMENT`), so stripes and dots continue across the cut (seen on the triceps' antagonist hatch with the biceps at tier 2). Normal = the plane's, turned to the camera; no AO; the colour (layer colour, tint or region colour) × `CAP_SHADE` = 0.4 in linear light, which is L* × 0.65–0.69 on the six layers (the plan said lightness × 0.6). The lighting still uses the back face's position for the view vector, so the cap has a faint specular gradient; harmless. Depth is the back face's (no `gl_FragDepth`).
- **Colours:** `tests/sectionClip.test.ts` (not `colourVision.test.ts`, which is the pair table of surface colours): every layer's cap is ΔE2000 ≥ 8 from its own surface (min 12.3, muscles) and from the background (min 17.0) under normal vision, deuteranopia and protanopia. Two layers' caps side by side are ≥ 7 (min 7.2: bones/ligaments and cartilage/ligaments). Darkening brings the light layers together and no shade from 0.4 to 0.6 reaches 8 for those pairs. Their surfaces, ≥ 8 apart, are always beside the caps, so the rule for caps is 7.
- **Pixel check:** `?debug` hooks `__viewer.section()` (plane and clipped materials by role), `pixel(x, y)` (renders, then reads one pixel), `setSection(cut | null)` and `cutPoint(id)` (the mean of the instance's edge crossings with the plane, `cutCentroid` in `src/state/section.ts`). `tests/e2e/sectionCheck.ts`: `cutThrough` puts the plane through a structure's box centre and frames it, `expectCap` checks the pixel at the cut point is not background and warm, then selects the structure and checks the pixel turns towards the accent. **The structure must be alone behind its cut:** an uncut femur showed the tibia through the hollow and still passed. So the femur test focuses `reg=thigh_left`, where it is the only bone, and a capless build then shows background and fails. Verified by hand by disabling the caps: both `section.spec.ts` (femur, transverse; liver segment VII, coronal, with organs on) and the fixture's "cross-sections are generic (M18 DE)" fail without caps and pass with them.
- **Unchanged while Off:** pixel-identical to DD's build (a worktree at `f231660` served beside it) in three views: bones at high LOD; everything on with the biceps at tier 2 and antagonists (patterns, organs); the femur at tier 1 ghosted. **Draw calls** on `layers=b:on,c:on,l:on,m:on,o:on,p:on&sel=biceps_brachii_left&tier=2`: 13 Off, 13 with `cut=t:0.3`, 13 with `cut=c:0.5` (spec §9: under 20).
- **Tests:** `tests/sectionClip.test.ts` (7: roles, the shared array empty while Off, On/Off sides and offsets, a material made while on, the plane moved in place without recompiling, `cutCentroid`, cap colours); `tests/batch.test.ts` and `tests/patterns.test.ts` stubs gain `normal_fragment_maps`. Playwright `section.spec.ts` (2) and the fixture's section test.
- **Checks:** tsc, vitest (1,047 passed, 1 skipped), `validate-content`, `npm run golden` (all unchanged), `npm run check`; Playwright `section`, `fixture`, `tints`, `smoke`, `layers` (47 of 47). Main chunk (`gzip -9` over `index` and its modulepreloads): **503.1 kB** (+2.0 kB on DD: the clip registry, `Section.tsx` and the cap GLSL), under 509.5 kB.
- **Screenshots for the user** (not committed): transverse cuts at T7 and L1, everything solid, high LOD, the same front-oblique camera with and without the cut.
- **For DF:** picking and labels read `sectionPlaneNow()` with `keptBy`; the cap pixel helpers in `tests/e2e/sectionCheck.ts` can be reused.

### DF (2026-12-07, design): interaction
- **Picking and hover on the kept side** (decision 9): `keptStretch(plane, origin, dir)` in `src/state/section.ts` (pure: the stretch of a ray on the kept side, `{start, end}` or null) and `clipRayToSection(raycaster)` in `src/scene/sectionClip.ts`, which moves the ray's origin to where it enters the kept side and cuts `far` to where it leaves it. The raycast keeps `firstHitOnly`, so its first hit is the first surface seen on the kept side: through a cap it meets the cut structure's far wall (double-sided while on), so a click on a cap picks the structure it belongs to. No hit filtering after the fact, and no extra cost. Used by `surfaceAt` in `CameraRig.tsx`, which serves clicks, taps, hover, zoom towards the cursor and the pan's surface. Tiny-structure proxies are kept only if their box centre is kept (`keptBySection`).
- **Labels** (decision 10): the anchor test's ray (`firstSolid` in `Labels.tsx`) is clipped the same way, so cut-away surfaces hide nothing. A structure's centre and its surface points are tried only on the kept side (`anchorOf`), and the focus's centre fallback applies only if that centre is kept. A label still untested at this pose (moving, or the section just moved) is dropped if its anchor is removed. A change of `section` or `sectionLock` marks the label view dirty, so the anchors are re-tested at rest. A structure cut through keeps its label, anchored on its kept part.
- **The toolbar "Section"** (`src/ui/SectionPanel.tsx`, `SectionIcon`): a dialog popover in the overflow group, so it goes into "More" when the bar is full and always on phones. It holds:
  - the modes as a radio group (Off, Transverse, Sagittal, Coronal, Match view), plus "Face the camera again" while in Match view (a checked radio can't be chosen again);
  - the Position slider (step 1 %, `aria-valuetext` and the visible value "42 % from the top", hushing the composer so a drag isn't read out step by step);
  - Flip (`aria-pressed`, Shift+C);
  - "Lock to <region>" (enabled only with a region focused, with a note otherwise).
  It is generic and names no layer. The keys (DD) are unchanged.
- **Legend and screenshot:** `keyItems` ends with a Section row while a section is on: "Section: transverse", with the eager layer's cap colour as its swatch (`capColour` in `material.ts`; 3:1 against the legend, added to `tests/colourVision.test.ts`). The screenshot's key draws the same rows, and its frame is rendered with the clipped materials, so the cut is in the PNG (e2e: the cap pixel in the PNG matches the screen's).
- **Debug hook** `__viewer.box(id)`: a structure's world box (for the label test).
- **Tests:**
  - `tests/sectionClip.test.ts` (+10: `keptStretch` in every case, `clipRayToSection` and `keptBySection` On and Off, the swatch colour, the key's Section row).
  - `tests/e2e/section.spec.ts` (+6):
    - picking and hover with the upper half cut away, then flipped;
    - labels: cut at the hips, no label for a structure wholly above, labels remain;
    - the toolbar control: modes, slider value text and replace-only URL, Flip, Match view, keys, announcements, the legend row;
    - Lock to region;
    - the phone's "More";
    - the screenshot.
    The femur test also picks the cap. The fixture's section test picks the widget's cap and checks the legend row. `a11y.spec.ts`: the Section popover in the popover sweep, and the panel in Match view, flipped and locked, plus the legend row.
  - **Checked against the bug:** with `clipRayToSection` and `keptBySection` made no-ops, the picking and label tests both fail.
- **Checks:** tsc, vitest (1,057 passed, 1 skipped), `validate-content`, `npm run golden` (unchanged), `npm run check`; the full Playwright suite (219 of 219, app and fixture).
- **The colour key rises above the toolbar when they would meet.** The Section button made the labelled bar wide enough at 1280 px to cover the colour key's bottom row (`polish.spec`: "Lower limbs" not clickable). Reserving the key's width in the fit pushed the bar into "More" whenever the key showed, hiding Colour and Share. Instead the bar's fit is unchanged; the toolbar reports its left edge (store `toolbarLeft`, after every layout) and the key takes `legend-raised` (`bottom: 100px`, desktop only, as below 1100 px already) when its right edge plus 8 px reaches it.
- **A pre-existing test race fixed:** `polish.spec` "copies the URL…" failed from DD on. The app is unchanged: traced on M17's build and DF's, the preset after the tier's framing comes to rest twice (0.83 s with the framing's panel offset, then 1.33 s), and the URL is written at each rest. The test copied between the two; it now shares once the URL has stopped changing.
- **Main chunk:** 504.3 kB (+1.1 kB on DE; under 509.5 kB).
- **Not changed:** the section stays out of the isolation history; Explode still turns picking off.

### DG (2026-12-08, routine): report, preset, e2e
- **`REPORT-sections.md`** (decision 13): `scripts/lib/sections-report.ts` (pure: `sectionHoles`, `renderSectionsReport`) and `scripts/sections/report.ts` (`npm run sections:report`, `-- --check` in `npm run check` after the adjacency check). For every registered layer it reads the committed manifest's `cleanup` rows with `nonManifoldEdges > 0`, sorted by most edges, with the open (boundary) edges, the holes left open and the high-LOD triangles, and names each structure with its side. With `SKV_REGISTRY=fixture` it prints to stdout only (the widgets' manifest has no cleanup records, which the report says). Today: 73 structures with non-manifold edges, 45 of them with open edges (bones 8, cartilage 2, ligaments 19, muscles 32, organs 12, membranes 0). The organs' holes are QUESTIONS 158.
- **Presets with a region and a section** (decision 11): `PresetDescriptor` gains `region?` (a body-region key) and `section?` (`PresetSection`: `{ mode: "t" | "s" | "c", at, flip? }`; Match view has no fixed direction, so it can't be a preset's). The registry's `presetOf(modes, view)` takes a `PresetView` (`grp`, `reg`, `section`, `sectionLock`; a bare string is still the group). A preset with a group, region or section is pressed only while all of them hold (the section's mode, position and side, locked to the region); presets with none match on the modes alone, as before (`presetViewHolds`, `presetIsSpecific`). `applyLayerPreset` sets the modes, then the group, then focuses and frames the region (`chooseRegion`; a preset with both doesn't frame the group), then `setSection(…, true)`, all in one task.
- **One message:** `composeAnnouncement` names a region or section preset ("Thorax in section: organs on, bones and muscles ghosted, the thorax cut coronally.") when two or more of its parts (the modes, the region, the section) changed in the action, and then says neither the region's isolation nor the section. Reaching the same view one step at a time says that last step as itself (`presetAnnouncement` for the message, with the layers still loading).
- **"Thorax in section"** (`src/systems/organs/system.ts`): organs On, bones and muscles Ghost, membranes Off, region `thorax`, coronal at 0.5. It names layers of another system, so `tests/layers.test.ts`' rule "every preset names only layers of its own system" became "names registered layers and turns one of its own system's on", plus a check that every preset's region is a region key and its section in range.
- **Fixture:** a second demo preset, "Springs in section" (bones Ghost, widgets On, `thorax`, `t:0.4:f`, so the optional flip is covered too). `tests/fixture.test.ts`: `presetOf` with each part broken (region, mode, position, side, lock, modes), the one message, the loading suffix, and the step-by-step case. `tests/e2e/fixture.spec.ts`: the button sets the URL (`layers=`, `reg=thorax`, `cut=t:0.4:f`), is pressed and says one message; the springs are drawn and the gears (in the head) aren't; moving the plane un-presses it and is said as itself; pressing again says only the section; a link with the same view is pressed, and with `cutlock=0` it isn't.
- **App e2e** (`tests/e2e/section.spec.ts`, +2):
  - the Thorax preset: its URL, pressed state, one message, a left lung lobe drawn, and Back leaving the region (the section stays) un-presses it;
  - decision 12: organs On, a transverse cut through the middle of liver segment VII, looked at from above. The first click on the cut face selects `liver` (panel `data-id`, `sel=liver`), the second the segment under the cursor (`sel=liver_segment_…`), and the cut stays. The point is the mean of segment VII's cut edges, which falls on segment VI's face, so the test takes the segment `pick` reports there.
- **Keyboard e2e:** the extra preset button is one more Tab stop on the way to the muscles' row, past the two keyboard tests' safety cap of 12 presses; the cap is 16 now.
- **Checks:** tsc, vitest (1,061 passed, 1 skipped), `validate-content`, `npm run check` (goldens unchanged); Playwright `section`, `fixture`, `layers`, `a11y`, `keyboard`, `polish` and `regions` (all pass; the full suite is DH's). Main chunk 504.7 kB (+0.4 kB on DF).

### DH (2026-12-08, routine, wrap-up)
- **`npm run check` in a fresh clone** (`node_modules` symlinked): passes (vitest 1,061 passed, 1 skipped; goldens unchanged; every `--check`).
- **Playwright, both projects** (background, logged): 221 of 222 passed in 17.6 min. The failure was `a11y.spec.ts` "Layers panel loading…": it waits for the muscles' progress bar, and the muscles sometimes finished loading first (the page said "Muscles loaded."; 1 failure in 3 repeats, a race in the test, not new in M18). The test now holds the muscles' file back 3 s (`page.route`) so the loading state is always there; 4 of 4 repeats pass.
- **Main chunk** (`gzip -9` over `index` plus its modulepreloads): **504.7 kB** against M17's 499.4 kB (+5.3 kB: section state and setters, the clip registry and cap GLSL, the Section dialog, the preset fields), under 509.5 kB.
- **`perf-load`** (medians of 3, M17 `179c62e` against M18, both built here today): desktop skeleton 2.19 / 2.25 s, full detail 5.71 / 5.68 s, muscles on 3.90 / 4.04 s; phone 2.11 / 2.19 s, 5.46 / 5.73 s, 4.26 / 4.47 s. The same within the runs' spread (M17's own desktop runs went 2.10–4.13 s); the desktop muscles budget (3 s) fails in both, the known SwiftShader limitation (STATUS §12).
- **`bench-container`** (medians of 3; the container ran slower today than at M17 DC, so the parity pair is M17 and M18 measured now): section Off, bones only 7.3 / 7.3 fps (1 draw call), the four musculoskeletal layers 2.3 / 2.4 fps (4 draw calls); every layer On (M18) 2.9 fps, 6 draw calls. **Section on** (`SECTION=1`, new in `scripts/bench-container.ts`, `cut=t:0.5`): bones only 4.5 fps, the four layers 1.1 fps, every layer On with a muscle at tier 2 1.3 fps. Under SwiftShader a section costs roughly half the frame rate: the solid batches turn double-sided (every back face is shaded) and every fragment runs the clip test. A real GPU is the M19 bench gate's question (spec §11 M19: "a section on, on both").
- **Draw calls (spec §9):** every layer On, a muscle (flexor carpi radialis, left) at tier 2 and a section on: **11**, under 20 (the bench's last link; the section adds no draw call).
- **Generic:** the fixture's widgets are cut, capped and picked (DE, DF), and its "Springs in section" preset works like the organs' (DG); the registry isolation allowlist is unchanged since M17 (no file entry) and the test passes.
- **ADDING-A-SYSTEM findings collected for M19** (DD to DH):
  - Any new batch material must be registered with `clipWithSection(material, role)` (`cap` for solid, `clip` for translucent or overlay, `outline` for hulls), or a section won't cut it; the shared bone material already is, so a layer drawn the usual way needs nothing (DE; the fixture needed nothing).
  - Picking and labels need nothing per system: rays go through `clipRayToSection` (DF).
  - A preset may set another system's layers as context, and carry a `region` and a `section` (DG).
  - The hole report needs nothing beyond the manifest's `cleanup` rows, which the generic build writes (DG); a `generator` layer without them is reported as "not recorded".
  - Regions: a section locked to a region uses the region index's box, so a new region needs nothing for sections (DD).
- **Notes:** a short M18 note at the top of `STATUS.md`, and the `presets` row of its descriptor reference.
- **Hosting:** the README row stays "In progress" until the merge; the `/m18/` snapshot is built from `main` once merged (`deploy/pages.json` `current` is 18), and the "Hosted copy is live" tick waits for the user's confirmation at the M19 handover.

### M19 handover (2026-12-08)
- M18 merged as `9de3f6c` (ajmarr04-ux/SkeletonViewer#39); the Deploy run succeeded and the user confirmed `/m18/` is live. Frozen in `deploy/pages.json`, `current` 19; README rows 18 and 19 updated; `docs/PLAN-milestone-19.md` written.

