# Curve rebuild spike: report (M15 CG + CH)

`SPEC-platform.md` §9.2, M15 plan step 6, decision 5. **Measure only:** nothing here ships, nothing is in `public/`, and there is no descriptor and no layer. The numbers are for the next spec's budgets.

- **Measurements:** `scripts/blender/rebuild_curves.py` (CG), committed output `assets/audit/curve-spike.json` (one row per curve, totals, file sizes). The CG notes in `docs/PLAN-milestone-15.md` have the command and the source facts.
- **Screenshots:** `scripts/curve-spike/shots.ts` (CH): `npx tsx scripts/curve-spike/shots.ts [packed_dir] [out_dir]`, about 2 minutes. It needs the packed region files in `.cache/curve-spike/packed/`; re-create them with CG's command (about 5 minutes) if the container is new. Output: `assets/audit/curve-spike/<view>-<setting>.png` and `shots.json`.

## The rules as built

- **Source.** Collections `5: Cardiovascular system` and `7: Nervous system & Sense organs` of the pinned `Startup.blend`: 903 Bezier curves with a round bevel. Every one is at `bevel_resolution` 4 (12 sides) and `resolution_u` 12, with no taper or bevel objects. Per-point radii vary, and the rebuild keeps them.
- **Sides.** `bevel_resolution` r gives 2(r + 2) sides, so 6, 8 and 12 sides are r = 1, 2 and 4. The 12-sided setting matches the source's cross-section and differs only in length resolution, end caps and the cap.
- **Adaptive length.** Each Bezier segment's turn is summed over 32 chords. A spline's `resolution_u` is max over its segments of ceil(turn / 10°), at least 1 and at most the source's 12. Straight runs get 1 segment.
- **Cap: 10,000 triangles per object.** Over the cap, the angle limit is relaxed (15, 20, 30, 45, 60, 90, 180°), then sides are reduced. No object is over the cap at any setting. It catches 10 / 20 / 32 objects (6 / 8 / 12 sides): the central retinal arteries (207,360 → 9,408 triangles), intercostal vessels and nerves, coronary and intrarenal vessels, some cerebral arteries, the facial and vagus nerves and the sympathetic trunks (`capped: true` rows).
- **Ends are closed** (`use_fill_caps`), which costs 2.3–3.2 % (each row also has `trisOpen`). Subdivision is turned off on the 8 pelvic arteries that carry it; the cauda equina's Mirror stays.
- **Classes** come from the source name (`CLASS_RULES`): collection 5 `vein|vena|venous|sinus` → vein, then `arter|aort|trunk|arch|anastomosis|branch` → artery; collection 7 `nerve|plexus|trunk|cord|cauda equina|chorda tympani|roots` → nerve. The remaining 6 curves are "other".
- **Region.** An object belongs to `upper_limb_left` if at least 15 % of its evaluated vertices fall inside that region's five boxes (`assets/build/region-volumes.json`), the same rule as M13 membership. That gives 136 objects: 51 arteries, 32 veins and 53 nerves.
- **Packing.** `gltfpack -cc -kn -kv -vp 14`, the same flags as the build. In the packed files, overall bounds agree with the source within 0.1 mm per class and setting.

## Triangles: every curve, measured

| | Objects | Source | 6 sides | 8 sides | 12 sides |
| --- | ---: | ---: | ---: | ---: | ---: |
| **All curves, 5 + 7** | 903 | 4,802,524 | **930,552** | **1,190,284** | **1,665,276** |
| 5 Cardiovascular | 654 | 3,654,432 | 698,132 | 887,676 | 1,257,092 |
| 7 Nervous & sense organs | 249 | 1,148,092 | 232,420 | 302,608 | 408,184 |
| Arteries | 423 | 2,466,432 | 458,276 | 578,384 | 818,600 |
| Veins | 228 | 1,159,776 | 233,696 | 301,068 | 429,596 |
| Nerves | 246 | 1,147,516 | 232,364 | 302,532 | 408,068 |
| Other | 6 | 28,800 | 6,216 | 8,300 | 9,012 |
| Of the source | | 100 % | 19.4 % | 24.8 % | 34.7 % |
| Non-curve meshes of 5 and 7 (not rebuilt) | 520 | 1,449,612 | same | same | same |

Most of the saving comes from adaptive length, not from fewer sides. At the same 12 sides as the source, the rebuild keeps 35 % of the triangles.

The non-curve meshes are counted at source size. They are 189,336 triangles in collection 5 (the heart and others) and 1,260,276 in collection 7 (brain, eye, ear), and they are a separate problem for the next spec.

## The left upper limb: files packed

| | Source | 6 sides | 8 sides | 12 sides |
| --- | ---: | ---: | ---: | ---: |
| Triangles: arteries / veins / nerves | 235,296 / 228,384 / 172,800 | 44,016 / 39,160 / 30,960 | 55,612 / 50,168 / 38,864 | 80,916 / 72,808 / 51,672 |
| Triangles, all | 636,480 | 114,136 | 144,644 | 205,396 |
| Packed: arteries / veins / nerves (bytes) | 810,044 / 779,036 / 563,072 | 198,548 / 170,892 / 149,908 | 236,604 / 207,448 / 170,456 | 314,072 / 276,468 / 208,728 |
| **Packed, all** | 2.15 MB | **0.52 MB** | **0.61 MB** | **0.80 MB** |
| Bytes per triangle | 3.38 | 4.55 | 4.25 | 3.89 |
| Of the region: the 22 lung and heart vessels | 132,480 | 23,316 | 31,220 | 47,028 |

## Projected whole-body totals, collections 5 and 7 (curves)

The triangles are measured. The bytes are projected as all-curve triangles × the region's bytes per triangle, using each setting's own ratio. Thinner tubes cost more per triangle because each node's and vertex's overhead is shared over fewer triangles.

| | Source | 6 sides | 8 sides | 12 sides |
| --- | ---: | ---: | ---: | ---: |
| Triangles (measured) | 4,802,524 | 930,552 | 1,190,284 | 1,665,276 |
| Packed bytes (projected) | 16.2 MB | **4.2 MB** | **5.1 MB** | **6.5 MB** |

For scale, the shipped high LOD of the bones is about 500k triangles. The phone budget governor allows 450k triangles in view (M13 BP), and the desktop allows 1.5M. The whole curve set at 8 sides, about 1.19M triangles, would need a low LOD or region chunking on phones. The left upper limb at 8 sides, about 145k triangles, would fit.

## Screenshot pairs

How they're made:
- Each PNG shows the source (left) next to one setting (right), from the same camera.
- The renderer is three.js in Playwright's Chromium (SwiftShader), with the app's own `<Lighting />` (`src/scene/Lighting.tsx`: the key light and `RoomEnvironment`), `FOV_DEG`, and the scene background.
- Every pane loads the **packed** files through the Meshopt decoder, so quantisation is included.
- There is one plain `MeshStandardMaterial` per class. The colours are the proposed future-system colours from `tests/fixtures/future-colours.json` (M14 decision 10): arteries `#734164`, veins `#1450af`, nerves `#dc9600`.
- The images are at deviceScaleFactor 2. The pane label gives the triangles actually drawn.

The 22 left-lung and heart vessels that the shoulder box pulls into the region (QUESTIONS 140) are **left out of the pictures**, matched by `/lung|heart|cardiac|ventric|pulmonary/i` in `scripts/curve-spike/views.ts`. They are still in every number above, and the panes draw 504,000 / 90,820 / 113,424 / 158,368 triangles. The limb view is also cropped laterally of the rib cage, so the intercostal vessels and nerves, which are also in the region, mostly fall outside the frame. Only a few of them show at its left edge.

| View | 6 sides | 8 sides | 12 sides |
| --- | --- | --- | --- |
| Whole left upper limb, anterior | [limb-6](curve-spike/limb-6.png) | [limb-8](curve-spike/limb-8.png) | [limb-12](curve-spike/limb-12.png) |
| Cubital fossa, anterior close-up (15 cm tall) | [cubital-6](curve-spike/cubital-6.png) | [cubital-8](curve-spike/cubital-8.png) | [cubital-12](curve-spike/cubital-12.png) |

![Whole limb, source vs 8 sides](curve-spike/limb-8.png)
![Cubital fossa, source vs 6 sides](curve-spike/cubital-6.png)

What I see (to be confirmed by the user):
- **Whole limb:** I can't tell the settings apart from the source at this scale, even at 6 sides. Silhouettes, branch points and the fine digital vessels all match.
- **Close-up:** smooth normals hide the facets. Even at 6 sides the large veins (cephalic, basilic, median cubital) shade almost like the source, with a slightly flatter edge highlight. The visible difference is in **length**: where the brachial artery and its branches bend, the 10° rule leaves a few longer segments, which show as small kinks. The rule is the same at every number of sides, so the kinks are at the same places in all three settings.
- **Silhouettes and positions** match the source in both views, so the quantisation (`-vp 14`) shows nothing at this scale.

## The user's verdict

**8 sides** (the user, 2026-11-29, after the CH pairs): "a good mix of triangles and quality", for both views. For the next spec, the whole-body curves at 8 sides are 1,190,284 triangles, measured, and about 5.1 MB packed, projected. The left upper limb at 8 sides is 144,644 triangles and 0.61 MB, measured. The other settings: `maxAngle` 10°, cap 10,000 triangles, ends closed.

## For the next spec

- The rebuild can be built: it's one generic Blender step (extract the evaluated curve at r sides and adaptive length), and it fits beside `build_layer.py` as a curve-specific stage that `build.json` can configure (`sides`, `maxAngle`, `cap`, `fillCaps`).
- Region membership for vessels and nerves needs the girdle and trunk volumes refitted first (QUESTIONS 140).
- The non-curve meshes in collection 7 (1.26M triangles: brain, eye, ear) cost more than all the curves together at 8 sides, so they need their own decimation plan.
