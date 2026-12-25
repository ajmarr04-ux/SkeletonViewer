# M26 FE: what lies inside what, and which holes are real

Measured on the source's geometry with FD's joins applied. The full tables are in `assets/build/REPORT-neuraxis-geometry.md`, the data in `assets/build/neuraxis-nesting.json`; `npm run neuraxis-nesting` makes both (about a minute and a half, Blender). Nothing is built or shown in the app yet.

## What lies inside what

- **71 of the 319 structures are buried** (at least 90 % inside another): 30 in the brainstem (its nuclei, the olives and the pyramids), 29 in the cord or its dura, and 12 in the eyes.
- **124 of the 128 cortex patches are shells** on the white matter of their hemisphere, sinking less than 0.5 mm into it. The other four: the two temporal poles, where the white matter doesn't reach, and the two hippocampi, 44 % inside it and up against the ventricle.
- **The deep nuclei are inside nothing.** The thalamus, caudate, putamen, globus pallidus and ventricles sit in a hollow of the white matter's mesh, at most 45 % inside it, yet at least 98 % of the lines of sight outward from them are blocked. 189 structures are that hidden (`hidden` in the data), and only 71 of them have a container. **So "Inside: X. Peel to see" can name a container for 71; for the rest FH needs another wording** ("Hidden by the layers above. Peel to see").
- The posteroventral cingulate gyrus is 52 % inside the corpus callosum, and several cerebellar lobules overlap by 10 to 30 %. The source draws them so; nothing is changed.

## Holes

291 open loops in 93 structures: **141 closed, 94 left open, 56 seams** (one edge, or a sliver of no area, with nothing to close).

**Left open, as real openings:** the fourth ventricle (to the aqueduct and the central canal), the central canal, the sclera's front (the cornea sits there), the cochlea and vestibule (to each other), and the spinal dura (both its ends, and each nerve sleeve's). The other ventricles have no opening in the source: once their inner sheets are out, their surfaces are closed. The source has no mesh for the cauda equina in this collection; its roots are nerves.

**Closed:** the cut ends of the cord and its tracts at the atlas, and gaps in the mesh. The largest gaps are the temporal pole's (21 mm across) and the parahippocampal gyrus's (16 and 12 mm), which face the amygdala.

![Cortex gaps](holes-cortex.png)

## Repairs the build must make

1. **Inner sheets.** In 11 structures on the midline the source left single sheets inside the surface, where its mirrored halves meet, and on the cord the whole posterior median septum (19 cm²). Taken out, most of their "holes" are gone: the hippocampal commissure falls from 40 to 6, the third ventricle and the aqueduct to none.
2. **The cord's upper end.** Its container meshes (white matter, horns, intermediate substance) and the tracts inside them all end in one plane, so flat lids there flicker. The containers' lids sit 1 mm or 0.5 mm below their rims instead, and the tracts stand out, as in the source.

   ![The cord's upper end](cord-top.png)
3. **The dura's nerve sleeves** start inside the cord and cover its section with grey patches. Each of the 35 is cut back to the wall of the dural tube; what is outside doesn't move. **This removes source geometry** (3.2 of the sleeves' 7.3 cm³), all of it inside the tube.
4. **Winding.** The cochlea and vestibule face inwards, and a few cortex patches are wound both ways. A section draws its cut faces from the back of the surface, so these must be turned.

`holeMaxEdges` alone can't do this: one number per layer would also close the sclera and the sleeves. FG needs a list of structures whose holes stay open (`REAL_OPENINGS` in `rules.ts`).

## The sections

**Transverse, through the cervical cord:**

![Cervical cord](section-cord.png)
![The part above the cut](section-cord-below.png)

**Sagittal, through the cerebellum:**

![Cerebellum](section-cerebellum.png)

- The cord reads well: horns, columns and tracts each have their own cut face.
- **Between the tracts you look down into the cord** instead of seeing flat white matter. The app draws a cut face at the depth of the surface behind it, so a tract that bends into view past the cut lies in front of the white matter's face. The same shows between the cerebellum's lobules, and it is so in the app today for anything inside something else. Drawing cut faces at the plane's own depth was tried and is wrong: it smears each tract sideways. Doing it properly needs a pass per structure, which the draw-call limit rules out. Left as it is; FH's pictures will show it in the app (QUESTIONS 225).
- The cerebellum's closed holes are too small to change its section. It has **no white matter of its own** in the source, so its lobules are solid blocks up to their overlaps.
- Where the medulla meets the pons their faces coincide, and a thin line there flickers in a section.
