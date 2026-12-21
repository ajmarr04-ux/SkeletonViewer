# Build report: the arteries and veins (M21 EA)

Hand-written from the build of M21 session EA (`npm run build-models -- --layer arteries --layer veins --write-manifests`) and its manifests (`assets/build/manifest-{arteries,veins}.json`). The settings are in `src/systems/cardiovascular/{arteries,veins}/build.json` (SPEC-circulatory.md §4.4–4.5, §10).

## Settings

- **Curves per LOD** (M21 DW): high 8 sides / 10°, low 6 sides / **30°**. `cap` 10,000, closed ends, `centrelineStep` 5 mm. A curve-built structure isn't decimated: each LOD takes its own rebuild. The few vessel meshes (pulmonary trunk, anterior communicating artery, basilar venous plexus, cavernous sinuses) are decimated to the rest of the LOD's target.
- **`boundsTol`**: high 1.5 mm, low 3.5 mm. That is r × (1 − cos(180°/sides)) for the ascending aorta (r = 14.7 mm, the thickest tube), from the source's 12 sides, with a margin. Every structure passed at both LODs, against the source's bounds within 0.1 mm plus that tolerance.
- **Chunking**: `"region"`, one file per coarse region per LOD, each structure in its home region (`assets/build/located-in.json`). This is the first real layer through DZ's bootstrap: `chunk-homes.ts` exited 3, the region scripts placed the new structures from the raw build (`--from-build`), the files were packed, then `npm run regions` placed them again from the packed chunks.
- Colours (QUESTIONS 183, the user's answer after EA): arteries `#b40404` (red), veins `#2a66fc` (blue), no dim; the arteries' legend swatch has the light ring (`src/ui/swatchRing.ts`). First shipped as `#967ec6` and `#2a66fc`. Codes `r` and `v` (`a` is the attachments overlay's debug code).

## Tuning `maxAngle` (spec §4.4: low ≤ about 40 % of high, never below 6 sides)

Every kept curve rebuilt by the build's rules, measured before the build (the curve triangles alone):

| Setting | Arteries | Veins | Both | Low / high (arteries, veins) |
| --- | ---: | ---: | ---: | --- |
| 8 / 10° (high) | 506,416 | 240,076 | 746,492 | |
| 6 / 20° (the spec's start) | 238,420 | 105,332 | 343,752 | 47.1 %, 43.9 % |
| **6 / 30° (chosen)** | **179,212** | **78,236** | **257,448** | **35.4 %, 32.6 %** |
| 6 / 45° | 141,172 | 60,284 | 201,456 | 27.9 %, 25.1 % |
| 6 / 60° | 121,060 | 50,660 | 171,720 | 23.9 %, 21.1 % |
| 6 / 90° | 103,792 | 44,312 | 148,104 | 20.5 %, 18.5 % |

6 / 30° is the smallest step from the spec's starting point that brings both layers under 40 %.

## Measured totals

| Layer | LOD | Triangles | Of which curve-built | Packed (all chunks) | Raw glTF |
| --- | --- | ---: | ---: | ---: | ---: |
| arteries | high | 510,044 | 509,708 | 3.05 MB | 11.7 MB |
| arteries | low | 180,932 | 180,596 | 1.31 MB | 4.4 MB |
| veins | high | 269,998 | 240,076 | 1.55 MB | 6.2 MB |
| veins | low | 89,998 | 78,236 | 0.66 MB | 2.2 MB |

The arteries' curve triangles grow by 3,292 at high and 1,384 at low after cleanup, from closing the tube ends. Both LODs are under the build.json caps. `check-models` passes: names, the union of the chunks, each structure in its home chunk, bounds drift at most 0.025 mm.

**Budgets (spec §10):**
- Everything at high is now **2,719,542** triangles (the spec's estimate was about 2.68M). The 2.0M desktop budget no longer holds it, so the governor caps the muscles and the arteries to low (drawn 1,820,480).
- The 3.0M budget the spec proposes would hold it uncapped. The user's bench decides in EC (`tests/budget.test.ts`).
- The phone's Thorax with every layer at low is 239,918 (the arteries' members 22,198, the veins' 16,704), under the 450k phone budget.

## Chunks

| Layer | Chunk | Structures | High (kB) | Low (kB) |
| --- | --- | ---: | ---: | ---: |
| arteries | head | 138 | 1613.7 | 690.2 |
| arteries | neck | 16 | 80.6 | 35.0 |
| arteries | thorax | 78 | 427.6 | 188.8 |
| arteries | abdomen | 31 | 123.6 | 59.0 |
| arteries | pelvis_perineum | 16 | 101.7 | 45.0 |
| arteries | back | 2 | 10.7 | 6.0 |
| arteries | upper_limb_left | 25 | 145.9 | 62.3 |
| arteries | upper_limb_right | 25 | 145.9 | 62.4 |
| arteries | lower_limb_left | 31 | 198.8 | 83.0 |
| arteries | lower_limb_right | 31 | 199.1 | 83.1 |
| veins | head | 47 | 319.6 | 147.5 |
| veins | neck | 12 | 60.2 | 25.5 |
| veins | thorax | 59 | 358.8 | 160.1 |
| veins | abdomen | 17 | 110.4 | 48.1 |
| veins | pelvis_perineum | 12 | 77.7 | 32.1 |
| veins | upper_limb_left | 14 | 132.6 | 49.8 |
| veins | upper_limb_right | 14 | 132.8 | 49.8 |
| veins | lower_limb_left | 20 | 178.0 | 72.3 |
| veins | lower_limb_right | 20 | 177.7 | 72.7 |

The head holds half of the arteries' bytes: the cerebral and facial arteries are 138 of the 393.

**The arteries e2e** (`tests/e2e/vessels.spec.ts`):
- The left upper limb at low fetches only `arteries-upper_limb_left-low` (every member of the limb is homed in it): **62.3 kB of 1,314.8 kB**. The bytes fetched equal the file's size, and only the limb's members are drawn.
- The whole body afterwards fetches each of the other chunks once, into the same batch: 393 nodes, bounds as the manifest says.

## Centreline samples

391 arteries and 212 veins, every 5 mm plus the ends: `assets/build/centrelines-{arteries,veins}.json`.

**A fix to the generic sampler (`pipeline_lib.centreline`).** The source has stray one-point splines, which Blender draws nothing for. Some lie far from their vessel: one in the left internal pudendal artery's curve is 51 mm away on the other side of the midline, one in the superficial temporal veins' is 151 mm away. DW wrote them as one-sample splines, and centreline membership (EB) would have placed those vessels by them. They are now skipped (synthetic test `a_spline_of_one_point_has_no_samples`).
- The three committed files were rewritten from the source with the fixed sampler. The only change is the dropped one-sample lists: 16 in the arteries, 2 in the veins, and 2 in the organs' accessory pancreatic duct.
- The organs' models and manifest are unchanged.
- `tests/centrelines.test.ts` now holds every sample inside its structure's high-LOD bounds for all three layers.

## AO and orientation

- **AO** (Cycles, per object, 32 samples, 20 mm): arteries mean 0.69, veins 0.73.
  - The 5th percentile is 0 in both. A curve's splines overlap where branches leave a trunk, so the vertices inside another tube see no sky. Those vertices are hidden inside it.
  - A few small arteries around the orbits draw nearly black. Worth a look in M22's interaction work (a shorter AO distance for thin tubes is the likely fix).
- **Orientation**: no structure was turned by the AO check. Two stay dark by it, the perforating branches of the plantar metatarsal arteries (left and right). They are thin, overlapping splines in the sole, not inward faces.
- **Holes**: the hole report (`assets/build/REPORT-sections.md`) lists 86 structures with non-manifold edges, 78 before. The 8 new ones:
  - the four vessel meshes with open ends, as the source has them: the pulmonary trunk (2 × 23 edges), the basilar venous plexus (12 × 48) and the cavernous sinuses (2 × 48 each). Their holes are larger than `holeMaxEdges` 16, so they were left open. **Since M23 EO** (QUESTIONS 196) `holeMaxEdges` is 48 and all four are closed with end discs; the totals are now 510,086 / 180,974 (arteries) and 270,000 / 89,998 (veins), everything at high 2,719,586.
  - four curves with non-manifold but closed edges, where splines meet: the dorsal digital arteries of the hand and the proper plantar digital arteries, both sides.
