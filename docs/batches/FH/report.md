# M26 FH checkpoint: reaching the buried parts (D4) and the natural colours (D2)

Both wait for the user's approval. Nothing is written about the brain until then.

## 1. The depth control

| Setting | Takes away |
| --- | --- |
| All | nothing |
| Hide meninges | the falx, the tentorium, the spinal dura |
| Hide meninges + outer surfaces | the cortex, the cerebellum's lobules; the white of the eye, the cornea and the anterior chamber; the cord's surface |
| Hide meninges, surfaces + white matter | the hemispheres' white matter, the corpus callosum, internal capsule and optic tracts; the midbrain, pons and medulla; the cord's tracts; the choroid, ciliary body, iris, lens and its fibres |

What stays: the nuclei, the ventricles, the hippocampus and small deep bundles (fornix, commissures, striae); the cord's grey matter and central canal; the retina and vitreous body; the tear glands and ducts, and the ear.

![The brain](peel-brain.jpg)
![The cervical cord](peel-cord.jpg)
![The left eye](peel-eye.jpg)

**Where this differs from the spec's default (§7.1):**
- The midbrain, pons and medulla go with the white matter; the spec named no setting for them, so their nuclei would never have shown.
- The vitreous body stays with the retina it fills. The choroid goes, as it covers the retina.
- The anterior chamber goes with the cornea, so the iris shows.
- The fornix, commissures and striae stay with the deep structures: at the third setting the hemispheres would still cover them.

## 2. "Peel to see"

A buried structure's panel says what it is in ("Inside: Midbrain") or "Covered by other structures", with a **Peel to see** button that picks the depth setting that uncovers it.

- 190 structures are buried (98 % or more of the lines of sight from them end on another structure). 123 get the button. The other 67 are outer surfaces: folds and lobules pressed against their neighbours, which no peel can open.
- **The sweep:** a browser test selects all 190 in turn. Each is drawn solid with what covers it ghosted.
- The sweep found a fault, now fixed: selecting a part of the eye or cord kept its other parts solid, so the sclera hid the lens. This layer now ghosts them.
- **29 of the 123 stay 90 % or more hidden at their best setting,** behind structures of the same setting: among them the lens (seen through the pupil), internal capsule, fornix, choroid plexus, central canal and several cord tracts. For these the button helps only a little; selecting them, which ghosts the rest, is what shows them whole.

## 3. Sections

**Coronal, through the basal ganglia:**
![Coronal section](section-basal-ganglia.jpg)
**Transverse, cervical cord:**
![Cord section](section-cord.jpg)
**Sagittal, left eye:**
![Eye section](section-eye.jpg)

**The brain's section is hard to read.** The deep parts are clear, but in the outer half patches of cortex and white matter show through each other, because a cut face is drawn at the depth of the surface behind it and the source's folds nearly coincide (QUESTIONS 230). The vitreous body and retina do the same, and the cord's cut looks into gaps between its tracts (225). A proper fix is a different way of drawing cut faces; one was tried in FE and smeared them. So today the depth control and "Peel to see" are the reliable way in, and sections a help beside them.

## 4. Colours

![Colours](colours.jpg)

31 colours by tissue (`content/neuraxis/colours.json`, a reason for each). Settings has Natural and Uniform, as for the organs.

- Any two touching structures of different tissue differ by ΔE 8 and by 6 in lightness; a test measures it.
- **Solid, not see-through:** the ventricles, lens, vitreous body and cornea. The spec asked for translucent; the app draws a layer's solids opaque, so they are pale instead.
- The dura and the deep nuclei came out darker than in life, because seven tissues that all touch need seven steps of lightness.
- The cord's tracts have three off-whites (ascending, descending, and the cord's own fibres), so that a section can be read.

## 5. The right retina

It is about 1 mm larger than the left in the source and lies in the same place as the choroid, so the two show through each other. The left is fine. Proposed: use the left retina's mirror image (QUESTIONS 229), as was done for the zonular fibres.
