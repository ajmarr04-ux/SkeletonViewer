# M26 FG: the brain, spinal cord, eye and ear in the app

The layer is registered as **"Brain, spinal cord and senses"** (Off by default, address code `e`), with placeholder panels and one provisional colour, a natural tan (`#cca890`). The real colours are FH's checkpoint (D2).

![The brain in the skull](brain-in-skull.png)
![From the left](brain-left.png)
![The cord from behind](cord-back.png)

## Sizes

| | Structures | High | Low |
| --- | --- | --- | --- |
| Head chunk | 287 | 1.65 MB | 0.90 MB |
| Neck chunk | 3 | 0.03 MB | 0.01 MB |
| Back chunk | 29 | 0.27 MB | 0.13 MB |
| All | 319 | 329,802 triangles, 1.95 MB | 149,909 triangles, 1.04 MB |

- **The phone's head view:** 129,855 triangles of this layer at low (limit 140,000); 421,717 with every layer On (limit 450,000).
- **Everything On at high** is 3,323,380 triangles, over the 3.0 M desktop budget, so the app now draws the muscles at low in that one view. The budget is FJ's decision (D7), after a test on the user's PC.
- **Draw calls:** 12 to 17 in every worst case with the new layer On (limit 20).
- Main chunk 524.3 kB of 533.

## Shading and geometry

- The ambient shading came out right on every structure: none is dark all over. The central canal was turned the right way out by that check.
- The build made FE's repairs, and one more: 18 floating specks, single triangles under 0.02 mm² joined to nothing, are gone from the cerebellum's lobules and the peduncles (QUESTIONS 228).
- The hippocampal commissure's bounds shrink by 3.6 mm: the inner sheet that came off stuck out of its surface.
- Every file matches its manifest within 0.016 mm.
- Left open: the real openings FE listed. Seams of one edge, or a sliver of no area, remain in a few cortex patches.

## Regions

Every brain part is in the cranial cavity and every cord part in the vertebral canal, so those two regions didn't change. The neighbours' boxes also caught many of the new structures ("Posterior neck" showed the pons, "Oral cavity" the sclera), so 157 such places are taken away by hand and the six semicircular canals without a model are placed in the ear (QUESTIONS 227). No existing structure changed region.

## Sections

**Through the middle of the head, every system but the organs:**

![Head in section](everything-on-section.png)

**Transverse through the cervical cord, and sagittal through the cerebellum:**

![Cervical cord](section-cord.png)
![Cerebellum](section-cerebellum.png)

As in FE's pictures, you look into the cord between its tracts and between the cerebellum's lobules (QUESTIONS 225). With one colour for the whole layer the cut faces are hard to tell apart; FH's colours should help.
