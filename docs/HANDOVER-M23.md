# Handover after M23: for whoever writes the next spec

Written 2026-12-22 at the end of the lymphatic and cardiovascular phase (M20–M23, `SPEC-circulatory.md`). The next spec covers the **nervous system and sense organs** (collection 7): nerves, brain, spinal cord, eye and ear. It is the last body system the source holds; what stays outside is in §6.

`STATUS.md` describes the build as it stands; this file doesn't repeat it and points to its sections. Every number was read from a committed file or measured in this session, and says which when it matters. "Unmeasured" means nobody measured it; "estimate" means arithmetic on measured figures. `docs/HANDOVER-M19.md` §6 has the first survey of collection 7, and it still holds; §6 here adds to it.

---

## 1. M20–M23 outcome

The app now has **2,045 structures in four systems, 1,963 with a mesh, in ten layers**. Before the lymphatic system, M20 gave the organs and membranes natural colours, at the user's request.

### Where the build differs from `SPEC-circulatory.md`

STATUS §13 has the full table. The ones that matter to the next spec, and who decided:

| Spec says | What was built | Who decided |
| --- | --- | --- |
| Arteries `#734164`, veins `#1450af`, a dark red heart | Arteries `#b40404`, veins `#2a66fc`, heart `#d2603c`, none with a dim | User (QUESTIONS 180, 183) |
| Low curve LOD at 6 sides / 20° | 6 sides / 30° | Session M21 EA: 20° left the low LOD at 44–47 % of high |
| Centreline samples in the manifest | In a file beside it, shipped as a lazy chunk | Sessions M21 DW, M22 EK |
| Mediastinum: nothing said | Refitted round the heart and great vessels | User (QUESTIONS 181, 185) |
| "Every tube's end capped" | The heart's shells stay open; four vessel meshes closed with flat ends | User (QUESTIONS 182, 196) |
| "Blood supply" / "Venous drainage" on organ, muscle and bone panels | Also on ligaments | User (QUESTIONS 195) |
| Lymphoid organs' tier 2 includes their vessels | Left out in M22, added in M23 EPA | User |
| Main chunk ≤ 519.7 kB | Over it from M22 to M23 EP (523.2 kB) through a measuring error; 517.8 kB now, with a check | Session M23 EPA |

### Final counts

From `content/{lymph,vessel}-ids.json`:

| Layer | Kind | With a mesh | No mesh |
| --- | --- | ---: | ---: |
| lymph_nodes | `lymph_node` | 158 | 0 |
| lymph_nodes | `lymphoid_organ` | 5 | 1 (the thymus, drawn as its lobes) |
| heart | `heart` | 0 | 1 (drawn as its parts) |
| heart | `heart_part` | 17 | 3 (missing from the source) |
| arteries | `artery` | 393 | 2 |
| veins | `vein` | 215 | 0 |
| **total** | | **788** | **7** |

All 795 have a content file, every one `reviewed: false`.

### Triangles

From `assets/build/located-in.json` (`triangles`):

| Layer | High | Low |
| --- | ---: | ---: |
| bones | 499,981 | 149,913 |
| muscles | 799,750 | 229,800 |
| ligaments | 119,938 | 39,934 |
| cartilage | 79,965 | 29,976 |
| organs | 249,974 | 75,230 |
| membranes | 60,000 | 17,996 |
| lymph_nodes | 69,902 | 24,920 |
| heart | 59,990 | 19,991 |
| arteries | 510,086 | 180,974 |
| veins | 270,000 | 89,998 |
| **every layer** | **2,719,586** | **858,732** |

`public/models/` is 16.7 MB at high and 6.9 MB at low, the attachment patches included.

---

## 2. Platform changes in this phase

All generic: they name no layer or kind outside `src/systems/**`. A nerve layer gets most of what a vessel layer has from its descriptors alone.

| Area | What was added | Milestone |
| --- | --- | --- |
| Colour | Per-structure natural colours; the rules beyond the pair rule (the legend's 3:1, section caps, structures that touch) | M20 DN–DP |
| Content | Brief entries (`entry: brief`) beside full ones | M20 DQ |
| Regions | Cavity precedence (`cavity`, `yieldsToCavity`); `plannedSystems`; membership by centreline for curves | M20 DR, M21 EB |
| Graph | Edges whose target is a body region (`toRegion`) | M20 DT |
| Build | Curve settings per LOD; centreline samples; real layers chunked by body region, with a first-build bootstrap | M21 DW, DZ |
| Tree | The `byRegion` builder: home region, then trunk | M22 EJ |
| Thin structures | Picking within a tolerance of the centreline, hover lift, labels on the centreline, `{` / `}` to walk the branching tree | M22 EK |
| Outlines | A whole's many parts outlined in one draw call | M22 EL |
| Hiding | Shift + click, undo and redo, the structure menu, the hidden list | M22 QH |
| Panels | One system's edges shown on another system's panels (`edgeTypeShipLayers`) | M23 EM |
| Sidebar | A row's identity is separate from its ID, so a layer and a structure may share one | M23 EN |
| Sections | An outline can no longer show in patches on a cut face | M23 EO |
| Index | The ID index packed in columns; `npm run check-main-chunk` | M23 EPA |

**`docs/ADDING-A-SYSTEM.md`** was brought up to date in M23 EP and names which existing system to copy for what. For nerves, copy the **vessels**; for the brain, copy the **organs** (meshes, wholes and parts) and the **muscles** (depth).

**A bug worth knowing about:** until M22 EDA the adjacency measurement ignored its 4 mm limit (QUESTIONS 188). Neighbour counts quoted before that, those in `docs/HANDOVER-M19.md` §4 among them, are too loose. The current files are right.

**Goldens** (the saved snapshots of expected behaviour). Entries of older systems that changed, each approved by the user:
- the "Lies against" neighbours of organs and membranes, when the adjacency bug was fixed (M22 EDA);
- 210 panels that gained blood supply or venous drainage (M23 EM);
- the spleen's and thymus's tier 2 (M23 EPA).

---

## 3. Performance

- **The user's devices** (M21 EC; median / 5th percentile fps):

  | View | Device | fps | Draw calls | Triangles |
  | --- | --- | --- | ---: | ---: |
  | Every layer solid, high, with and without a section | PC (75 Hz) | 75.2 / 74.1 | 10 | 2,719,542 |
  | Left upper limb, every layer, low | iPhone (60 Hz) | 58.8 / 58.8 | 7 | 72,047 |
  | Thorax with the heart and great vessels, low | iPhone | 58.8 / 58.8 | 4 | 91,580 |

  Every view ran at the display's rate, so neither device's ceiling is known. **Nothing has been benched since M21**; M22 and M23 added interaction and panels, and 44 triangles.
- **Budgets:** 3.0 M triangles on desktop, 450 k on a phone. Desktop has **280 k left** with every layer On at high.
- **Phone, everything at low, by region:**

  | Region | Triangles |
  | --- | ---: |
  | Head | 260,192 |
  | Thorax | 245,344 |
  | Abdomen | 164,263 |
  | Neck | 109,509 |
  | Left lower limb | 77,287 |
  | Left upper limb | 72,047 |

  The head is already the heaviest region, and it is where the brain, eyes and ears go.
- **Draw calls, worst case** (container, M23 EP; budget under 20): 10 with every layer and a section, 15 with a muscle at tier 2 and antagonists, 15 with the aorta at tier 2, 12 with the heart selected. Each new layer adds at least one, and more with ghosts and outlines.
- **Main chunk: 517.8 kB** of 519.7 kB. In the new format an ID costs about 4.7 bytes gzipped, plus about 1 for its regions.
- **Holes in a cut:** 82 structures have non-manifold edges, 50 of them open edges (`assets/build/REPORT-sections.md`). The arteries, veins, lymph nodes and membranes have none.

---

## 4. Adjacency

| Source | Pairs |
| --- | ---: |
| Organs and membranes | 834 |
| Lymph nodes and lymphoid organs | 589 |
| Heart parts | 140 |

- **The vessels have no measured neighbours.** `docs/HANDOVER-M19.md` §4 warned that a thin tube touches nearly everything along its course. Written links (`supplies`, `drains_blood_from`) replaced them, and that worked: they fill 210 panels of other systems.
- **For nerves, do the same.** Use a written `innervates` edge and no measured neighbours.
- **For the brain,** measured neighbours would mostly restate the nesting in §6. Whether they add anything is unmeasured.

---

## 5. Regions

The volumes, cavity precedence and centreline placement carry over. The spec has to settle:

1. **`admits`.** The head, neck and pelvis regions already take every system. The walls, back, limbs and cavities each list theirs, so "nervous" must be added: name it in `plannedSystems` first, as M20 DR did.
2. **The perineum takes only the musculoskeletal system** (the user's choice, M16 CS). The pudendal nerve ends there, and would be placed in the pelvis or not at all.
3. **There is no region for the vertebral canal.** The spinal cord, dura and cauda equina would fall by share into the neck, thoracic, lumbar and sacral back regions. Whether that reads well is unmeasured. A canal cavity, fitted round the vertebrae, is the alternative.
4. **The cranium is one region.** Focusing it shows the skull and the whole brain together. A cranial cavity would separate them, as the pleural cavities separate the lungs from the chest wall. Phones gain too: they could open the brain without the skull and scalp.

---

## 6. Groundwork for the nervous system

**Measured in this session:** two read-only Blender runs over collection 7 (336 meshes with triangles; about 15 s each), and one text match of the muscles' `innervation` against the nerve names. The scripts were scratch files. *Inside* means that most of three rays from a sampled vertex cross the outer mesh an odd number of times; up to 150 vertices per structure for the cerebrum, 60 for the rest.

### Size

| | Objects | Source triangles | At high |
| --- | ---: | ---: | ---: |
| Nerve curves | 249 (246 nerves, the central canal, 2 ciliary body curves) | 1,148,092 | 302,608 at 8 sides / 10° |
| Meshes | 336 (one is lettering) | 1,260,276 | about 330 k, the target proposed in M19 |

- **Low LOD for the nerves: unmeasured.** The vessels' setting (6 sides / 30°) gave 33–35 % of high, which would be about 100–105 k (estimate).
- **With every layer On at high** the total becomes about 3.35 M (estimate), over the 3.0 M desktop budget.
- **One object is out of scale:** the right eye's zonular fibres have 68,288 triangles, the left eye's 704. The two sides need the same treatment, or they will look different.

### Nerves

- **126 distinct names for 249 curves**, nearly all as left and right pairs, so about 125 files to write.
- **Naming is cleaner than the vessels'.** Only 3 curves have no side suffix: the central canal and the cauda equina (both midline), and one curve of the common plantar digital branches of the medial plantar nerve, which has to be sided by position, as one thigh artery was (QUESTIONS 190). One name is bracketed: the communicating branch of the median nerve with the ulnar nerve.
- **Groups drawn as one curve:** the intercostal nerves, the sympathetic trunk and nerves, the roots of the brachial plexus, and the anterior and posterior roots of the spinal nerves. Each is one selectable structure unless the spec splits it.
- **Missing from the source** (no object of that name among the curves or meshes):
  - the phrenic nerve;
  - the recurrent and superior laryngeal nerves;
  - the inferior gluteal, inferior rectal and perineal nerves;
  - the occipital and great auricular nerves, and the ansa cervicalis;
  - the subcostal and splanchnic nerves;
  - the supraorbital, infraorbital, nasociliary and lacrimal nerves.

  Several matter clinically, so the panels of what they serve will show a gap. Decide whether they get no-mesh IDs, as the missing heart parts did.

### Innervation

270 left and midline muscle files; 216 have an `innervation` text.

| Match | Muscles |
| --- | ---: |
| At least one nerve matched exactly (after removing brackets and "the") | 116 |
| Every nerve in the text matched | 75 |

- That is 117 links to 31 nerves, the facial nerve the most frequent (22 muscles). M19's looser match gave 136 muscles and 144 links.
- **Misses a small table would fix:** the facial nerve's branches ("buccal branches", "zygomatic", "temporal branches"), "tibial part of the sciatic nerve", "posterior interosseous nerve" (the source adds "of forearm"), "superior / inferior division" of the oculomotor nerve, and the nerves to mylohyoid and quadratus femoris.
- **Misses no table can fix:** the posterior rami of the spinal nerves (22 mentions) and the nerves listed as missing above.
- The text should stay. The link is a new `innervates` edge written on the nerve, with the muscle's panel showing its inverse, exactly as "Blood supply" does. Keep the text and the links from contradicting each other with a validation rule.

### The brain: how it nests

M19 knew only that the boxes overlap. Measured now:

| Inner | Outer | Result |
| --- | --- | --- |
| 128 cortex patches (gyri, sulci, insula) | the hemisphere's white matter | **Shells lying on it.** On average 45 % of a patch's vertices are within 1 mm of the white matter's surface and 25 % inside it. Every patch touches it (at least 20 % of its vertices); none is buried |
| Caudate, putamen, lentiform nucleus, hippocampus, lateral ventricle | white matter | Partly inside: 29–43 % of their vertices (left side) |
| Globus pallidus, thalamus, amygdaloid body | white matter | Hardly inside: 4–9 % |
| 32 brainstem nuclei | midbrain, pons, medulla | **Buried:** 28 of 32 at least 90 % inside |
| 29 spinal tracts and grey-matter parts | the cord's white matter | **Buried:** 26 of 29 at least 90 % inside. The nuclei of the accessory nerve lie outside |
| 9 parts of the left eye | the sclera | **Buried:** 8 of 9 at least 90 % inside |

What this means:
- **The cortex behaves like a surface layer.** It can be clicked directly, and the white matter shows when it is hidden. There is no conflict like the liver's, where the whole and its segments were the same surface.
- **The brainstem, cord and eye do conflict.** A click always hits the outer structure, so the inner ones are reachable only by the tree, search, a section, or hiding the outer one.
- **The muscles' depth peel fits this**: cortex, then white matter and brainstem, then nuclei. Today only the muscles use it, through one depth file (`DEPTH_FILE`), so a second depth layer means generic work.
- **Sections need closed meshes.** The two white matter hemispheres are closed, and so are 86 of the 128 cortex patches. M19 found none of the 20 cord tracts closed, and 5 of the 31 cerebellar lobules. Cutting the cord and the cerebellum will show holes unless the build closes them. `holeMaxEdges` can do that per layer, as it did for the vessels.
- **The white matter's volume is not the whole hemisphere,** since the deep nuclei lie partly in and partly out of it. Overlapping solids show whichever cap is drawn from the nearer face, so look at a coronal section before content is written.

### Sense organs

- **Eye:** cornea, sclera, iris, lens, retina, vitreous body, chambers, zonular fibres and the lacrimal apparatus, on both sides. "Anterior chamber" and "posterior segment" are spaces, not tissue.
- **Ear:** the auditory tube, tympanic membrane, cochlea and vestibule. **The semicircular canals have no geometry**, only empty anchors.
- The ear ossicles are already bones.

### Naming

The cortex uses an atlas parcellation's names ("Lat_Fis-post", "Sulcus interm_prim-Jensen", names ending in `*`). Every one needs a display name and a check against the standard terms. Do this as a table in the mapping script, with QUESTIONS for the doubtful ones.

### Colour

The nerves' proposed `#dc9600` fails: the solid arteries against ghosted nerves come out at ΔE 2.1 under deuteranopia, where the rule is 8 (QUESTIONS 184). A search of the whole grid found only a muted grey-purple (`#5a4e60`) and blues. The options are a pale yellow with a stronger dim, a different ghost opacity for nerves, or a new hue. **This needs the user**, who has overruled the proposals for vessels before. The brain needs its own colours too, and a click-through picture early.

### Outside collection 7

Collection 9 holds body-surface patches, hair, nails and the parts of the auricle, not a skin. The source has no skin, no lymphatic vessels and no female genital organs, and the male ones are excluded.

---

## 7. Open items

**QUESTIONS since 160:**

| Numbers | Area | State |
| --- | --- | --- |
| 160–168 | Lymph node mapping and content | defaults in use |
| 169–179 | Vessel and heart mapping | settled at mapping |
| 180–183, 185, 188, 190, 195, 196 | Colours, regions, open shells, the adjacency fix, supply panels | answered or fixed |
| **184** | The nerves' colour | **for the next spec** |
| 186, 187, 189, 191–194 | A heart part's group, textbook neighbours not measured, the heart parts' Latin, the writers' choices | open, defaults in use |

Also open from before: 156–159.

**Known problems** (STATUS §14): the 50 structures with holes in a cut, the liver's seams, the stomach's window, `hid=` keeping only the first 100 hidden structures.

**Waiting on the user:**
- **The content review.** No text in the app has been checked by a person; all 2,045 files are drafts from standard references.
- A screen-reader pass: announcements are tested only as text.
- Confirming that `/m23/` is live once it is merged.

---

## 8. Recommendation

- **Two halves, nerves first.** The nerves reuse the vessels' pipeline, thin-structure interaction, chunking and cross-system panels nearly unchanged, and the muscles already name them. Then the brain, cord, eye and ear, which need the depth and section work.
- **A likely shape, four milestones:**
  1. the nerves' mapping, geometry, regions and colour;
  2. their branching, `innervates` links and content;
  3. the mapping, geometry and visibility rule for brain, cord, eye and ear;
  4. their content, panels and polish.
- **Bench before fixing the budget.** The estimate of 3.35 M is over the desktop's 3.0 M. The PC held its display rate at 2.72 M, so it may well take more, but nobody knows. If it can't, the governor already lowers the heaviest layers on its own.
- **Give the head a phone budget.** At low it already draws 260 k of the phone's 450 k. That leaves about 190 k for the brain, eyes, ears and cranial nerves together, before any headroom.
- **Set a new main-chunk ceiling.** About 580 new IDs cost roughly 3–4 kB (estimate), and the descriptors, tiers and panels of the vessels' milestones cost more than their IDs did. 517.8 + 15 = **about 533 kB** is in line with the last phase's allowance. STATUS §14 lists what could still be packed.
- **Decide visibility before content.** Settle the depth rule for the brain, and look at a coronal section, before anyone writes about nuclei nobody can click.
- **Ask the user early about** the nerves' colour, which missing nerves get an entry without a model, a cranial cavity region, and the perineum.
- **Content volume is moderate:** about 125 nerve files and, at about 190 left and midline structures, the brain, cord and sense organs (estimate). `content-writer` batches cost 1,600–1,700 tokens an entry for the vessels, with one pilot batch first. Every batch needed a full read and some fixes.
