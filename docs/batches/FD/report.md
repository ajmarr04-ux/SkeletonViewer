# M26 FD: the mapping of the brain, spinal cord, eye and ear (report back)

**All four proposals approved by the user on 2026-12-24.** The IDs are in `content/neuraxis-ids.json`; nothing is built or shown in the app yet.

## Counts

329 source objects: 325 used, 4 left out (the interpeduncular fossa, a space; two empty guide curves). They make **345 IDs**, 319 with a mesh.

| Kind | IDs | What |
| --- | ---: | --- |
| `brain_division` | 23 | the six lobes and the lentiform nucleus a side, midbrain, pons, medulla, cerebellum, spinal cord, eyes, ears |
| `brain_part` | 243 | gyri and sulci, nuclei, tracts, ventricles, cerebellar lobules |
| `spinal_cord_part` | 30 | grey matter, white matter, tracts |
| `meninx` | 3 | falx, tentorium, spinal dura |
| `eye_part` | 32 | 16 a side, the tear apparatus included |
| `ear_part` | 14 | 7 a side, three of them the semicircular canals with no mesh of their own |

## The joins

Each half has its own wall at the midline. The trial cuts 0.2 mm off each half there, which removes the wall, and closes the two rims on the midline. Nothing further out moves.

| Structure | Wall removed (cm²) | Wall left | Volume, halves → joined (cm³) | Open edges |
| --- | ---: | ---: | --- | ---: |
| Midbrain | 5.7 | 0 | 7.61 → 7.64 | 4 |
| Pons | 8.8 | 0 | 20.12 → 20.16 | 6 |
| Medulla oblongata | 9.7 | 0 | 9.64 → 9.69 | 16 |
| Optic chiasm | 0.7 | 0 | 0.55 → 0.55 | 0 |

The few open edges are pinholes, which the build's hole filling closes (FG checks). Joined, a faint crease stays on the front of the pons and midbrain.

![Whole](join-whole.png)
![Pons cut](join-cut-pons.png)
![Midbrain cut](join-cut-midbrain.png)
![Medulla cut](join-cut-medulla.png)
![Optic chiasm](join-chiasm.png)

The tentorium's halves don't quite meet (a gap of about 1 mm at the front, `tentorium.png`): one ID, the halves as they are. The central canal's two pieces also make one ID (`cord.png`).

## Meshes that aren't what their name says

- **"Lentiform nucleus" is the internal capsule** (`lentiform.png`): it lies between the thalamus and caudate on one side and the globus pallidus and putamen on the other, and shares 1 % of its volume with those two, which together *are* the lentiform nucleus.
- **"Posterior segment of eyeball" is the choroid, "Anterior segment" the ciliary body** (`eye.png`): a shell between sclera and retina, and the ring in front of it.
- **"Vestibule" includes the three semicircular canals** (`ear.png`).
- **"Paracentral sulcus" is the middle frontal sulcus** (`frontal.png`): it lies on the outer face, at the front.

![Lentiform](lentiform.png)
![Eye](eye.png)
![Ear](ear.png)

The left zonular fibres are broken in the source: one fibre at a point, against a ring of 97 on the right (`eye-more.png`).

## The lobe table

Coloured in `lobes.png`. A reason is given where the source has no lobe or a different one.

![Lobes](lobes.png)

| Lobe | Patch | Reason |
| --- | --- | --- |
| frontal | Anterior ramus of lateral sulcus |  |
| frontal | Ascending ramus of lateral sulcus |  |
| frontal | Central sulcus | the border of the frontal and parietal lobes; either would do |
| frontal | Frontomarginal gyrus and sulcus |  |
| frontal | Inferior frontal sulcus |  |
| frontal | Inferior part of precentral sulcus |  |
| frontal | Lateral orbital sulcus |  |
| frontal | Middle frontal gyrus |  |
| frontal | Middle frontal sulcus |  |
| frontal | Olfactory sulcus |  |
| frontal | Opercular part of inferior frontal gyrus |  |
| frontal | Orbital gyri |  |
| frontal | Orbital part of inferior frontal gyrus |  |
| frontal | Orbital sulci |  |
| frontal | Paracentral lobule and sulcus |  |
| frontal | Precentral gyrus |  |
| frontal | Straight gyrus |  |
| frontal | Subcentral gyrus and sulci | the source files it under the insula, but it is the fold on the outer face that joins the precentral and postcentral gyri below the central sulcus; frontal and parietal both claim it |
| frontal | Superior frontal gyrus |  |
| frontal | Superior frontal sulcus |  |
| frontal | Superior part of precentral sulcus |  |
| frontal | Transverse frontopolar gyri and sulci |  |
| frontal | Triangular part of inferior frontal gyrus |  |
| parietal | Angular gyrus |  |
| parietal | Intermediate sulcus of Jensen | between the supramarginal and angular gyri |
| parietal | Intraparietal sulcus |  |
| parietal | Postcentral gyrus |  |
| parietal | Postcentral sulcus |  |
| parietal | Posterior ramus of lateral sulcus | the border of the parietal and temporal lobes; either would do |
| parietal | Precuneus |  |
| parietal | Subparietal sulcus | the lower border of the precuneus |
| parietal | Superior parietal lobule |  |
| parietal | Supramarginal gyrus |  |
| temporal | Collateral sulcus | runs mostly along the underside of the temporal lobe |
| temporal | Inferior temporal gyrus |  |
| temporal | Inferior temporal sulcus |  |
| temporal | Lateral occipitotemporal gyrus |  |
| temporal | Lateral part of superior temporal gyrus |  |
| temporal | Middle temporal gyrus |  |
| temporal | Occipitotemporal sulcus |  |
| temporal | Superior temporal sulcus |  |
| temporal | Temporal plane |  |
| temporal | Temporal pole |  |
| temporal | Transverse temporal gyri |  |
| occipital | Anterior occipital sulcus | the border of the occipital and temporal lobes; either would do |
| occipital | Calcarine sulcus |  |
| occipital | Cuneus |  |
| occipital | Inferior occipital gyrus and sulcus |  |
| occipital | Lingual gyrus |  |
| occipital | Middle occipital and lunate sulci |  |
| occipital | Middle occipital gyrus |  |
| occipital | Occipital pole |  |
| occipital | Parieto-occipital sulcus | the border of the parietal and occipital lobes; either would do |
| occipital | Posterior transverse collateral sulcus | at the back of the collateral sulcus, under the occipital lobe |
| occipital | Superior occipital gyrus |  |
| occipital | Transverse occipital sulcus |  |
| insular | Circular sulcus of insula | the groove round the insula |
| limbic | Marginal branch of cingulate sulcus |  |
| limbic | Middle anterior part of cingulate gyrus and sulcus |  |
| limbic | Middle posterior part of cingulate gyrus and sulcus |  |
| limbic | Parahippocampal gyrus | the source files it under the temporal lobe; Terminologia Anatomica lists the parahippocampal gyrus in the limbic lobe |
| limbic | Posterodorsal part of cingulate gyrus |  |
| limbic | Posteroventral part of cingulate gyrus |  |

## What the source lacks

- The front of the cingulate gyrus and sulcus, the gyri of the insula, the subcallosal area, the polar plane of the temporal lobe, the pericallosal and suborbital sulci, the anterior transverse collateral sulcus and the transverse temporal sulcus: cortex patches of the same atlas with no mesh, so the white matter shows there.
- Substantia nigra, subthalamic nucleus, claustrum, the trigeminal nuclei and the nuclei of the pons and cerebellum.
- The middle and inferior cerebellar peduncles.
- The cranial dura (but for the falx and tentorium), the arachnoid and the pia; the filum terminale.
- The olfactory bulb and tract: no mesh of their own (the olfactory nerve's curve is in the nerves layer).
- The external ear's auricle (excluded with its cartilage) and the endolymphatic parts of the inner ear; the ear ossicles are bones here.

## The names table

Only rows whose name changes; the other names are the source's own (`content/neuraxis/names.json` has all 188, with their Latin and where each comes from).

| Source name | Shown as | From |
| --- | --- | --- |
| `Orbital part of  inferior frontal gyrus` | Orbital part of inferior frontal gyrus | Destrieux atlas, G_front_inf-Orbital |
| `Orbital gyri (Frontomarginal gyrus and sulcus*)` | Frontomarginal gyrus and sulcus | Destrieux atlas, G_and_S_frontomargin |
| `Straight gyrus (Gyrus rectus)` | Straight gyrus | Destrieux atlas, G_rectus |
| `Transverse frontopolar gyrus and sulcus*` | Transverse frontopolar gyri and sulci | Destrieux atlas, G_and_S_transv_frontopol |
| `Paracentral gyrus and sulcus*` | Paracentral lobule and sulcus | Destrieux atlas, G_and_S_paracentral |
| `Paracentral sulcus` | Middle frontal sulcus | Destrieux atlas, S_front_middle |
| `Precentral sulcus (Superior part)*` | Superior part of precentral sulcus | Destrieux atlas, S_precentral-sup-part |
| `Precentral sulcus (inferior part)*` | Inferior part of precentral sulcus | Destrieux atlas, S_precentral-inf-part |
| `Orbital sulci (H-shaped orbital sulci*)` | Orbital sulci | Destrieux atlas, S_orbital-H_Shaped |
| `Orbital sulci (Lateral Orbital sulcus*)` | Lateral orbital sulcus | Destrieux atlas, S_orbital_lateral |
| `Lat_Fis-ant-Horizont` | Anterior ramus of lateral sulcus | Destrieux atlas, Lat_Fis-ant-Horizont |
| `Lat_Fis-ant-Vertical` | Ascending ramus of lateral sulcus | Destrieux atlas, Lat_Fis-ant-Vertical |
| `Lat_Fis-post` | Posterior ramus of lateral sulcus | Destrieux atlas, Lat_Fis-post |
| `Insula (Subcentral gyrus and ant. and post. sulci*)` | Subcentral gyrus and sulci | Destrieux atlas, G_and_S_subcentral |
| `Sulcus interm_prim-Jensen` | Intermediate sulcus of Jensen | Destrieux atlas, S_interm_prim-Jensen |
| `Superior temporal gyrus (Lateral part)` | Lateral part of superior temporal gyrus | Destrieux atlas, G_temp_sup-Lateral |
| `Medial occipitotemporal gyrus (Parahippocampal*)` | Parahippocampal gyrus | Destrieux atlas, G_oc-temp_med-Parahip |
| `Occipitotemporal sulcus (Lateral part*)` | Occipitotemporal sulcus | Destrieux atlas, S_oc-temp_lat |
| `Posterior transverse collateral sulcus` | Posterior transverse collateral sulcus | Destrieux atlas, S_collat_transv_post |
| `Superior occipital gyri` | Superior occipital gyrus | Destrieux atlas, G_occipital_sup |
| `Lateral occipital gyrus (Middle occipital gyrus*)` | Middle occipital gyrus | Destrieux atlas, G_occipital_middle |
| `Inferior occipital gyrus and sulcus*` | Inferior occipital gyrus and sulcus | Destrieux atlas, G_and_S_occipital_inf |
| `Lunate sulcus` | Middle occipital and lunate sulci | Destrieux atlas, S_oc_middle_and_Lunatus |
| `Anterior occipital sulcus*` | Anterior occipital sulcus | Destrieux atlas, S_occipital_ant |
| `Cingulate gyrus (Posteroventral part*)` | Posteroventral part of cingulate gyrus | Destrieux atlas, G_cingul-Post-ventral |
| `Cingulate gyrus and sulcus (Middle anterior part)` | Middle anterior part of cingulate gyrus and sulcus | Destrieux atlas, G_and_S_cingul-Mid-Ant |
| `Cingulate gyrus and sulcus (Middle posterior part)` | Middle posterior part of cingulate gyrus and sulcus | Destrieux atlas, G_and_S_cingul-Mid-Post |
| `Cingulate gyrus and sulcus (Posterior dorsal part)` | Posterodorsal part of cingulate gyrus | Destrieux atlas, G_cingul-Post-dorsal |
| `Cingulate sulcus (Marginal part*)` | Marginal branch of cingulate sulcus | Destrieux atlas, S_cingul-Marginalis |
| `White matter of telencephalon` | White matter of cerebral hemisphere | Terminologia Anatomica |
| `Lentiform nucleus` | Internal capsule | Terminologia Anatomica |
| `Choroid plexus` | Choroid plexus of lateral ventricle | Terminologia Anatomica |
| `Mamillary body` | Mammillary body | Terminologia Anatomica |
| `Stria medullaris thalami` | Stria medullaris of thalamus | Terminologia Anatomica |
| `Base of peduncle` | Base of cerebral peduncle | Terminologia Anatomica |
| `Central lobule` | Central lobule of cerebellum | Terminologia Anatomica |
| `Pyramis of vermis` | Pyramid of vermis | Terminologia Anatomica |
| `Lateral intermediate substance` | Lateral intermediate substance of spinal cord | Terminologia Anatomica |
| `Nucleus proprius` | Nucleus proprius of spinal cord | Terminologia Anatomica |
| `Spinal reticular process` | Reticular formation of spinal cord | Terminologia Anatomica |
| `Central canal` | Central canal of spinal cord | Terminologia Anatomica |
| `Central canal'` | Central canal of spinal cord | Terminologia Anatomica |
| `Spinal dura` | Spinal dura mater | Terminologia Anatomica |
| `Posterior segment of eyeball` | Choroid | Terminologia Anatomica |
| `Anterior segment of eyeball` | Ciliary body | Terminologia Anatomica |
| `Vestibule` | Vestibule and semicircular canals | Terminologia Anatomica |

## Questions for the user (all approved on 2026-12-24)

1. **The renamed meshes** (internal capsule, choroid, ciliary body, vestibule with the canals, middle frontal sulcus). Proposed: name each for what the mesh shows.
2. **The joins.** Proposed: join the midbrain, pons, medulla and optic chiasm this way.
3. **The left zonular fibres.** Proposed: use the right ring's mirror image. It is geometry we would make, so it needs a yes. Otherwise the left has no mesh.
4. **The lobe table.** Proposed: as above.
