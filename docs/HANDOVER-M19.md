# Handover after M19: for whoever writes the next spec

Written 2026-12-08 at the end of the organs phase (M16–M19, `SPEC-organs.md`). The next spec covers the remaining systems: the **heart and vessels** (collection 5), the **nervous system** with the brain, eye and ear (collection 7), and the **lymphoid organs** (collection 6).

`STATUS.md` describes the build as it stands; this file doesn't repeat it and points to its sections. Every number below was read from a committed file or measured in this session. "Unmeasured" means nobody measured it.

---

## 1. M16–M19 outcome

### Where the build differs from `SPEC-organs.md`

STATUS §13 ("The organs spec") has the full table. This version adds who decided each one.

| Spec says | What was built | Who decided |
| --- | --- | --- |
| The organs as the source has them | The liver is its 8 segments (the whole liver is excluded). The stomach and its mucosa are both kept. | User, M16 CN (defaults of QUESTIONS 141–153) |
| Every organ of the four systems | 9 IDs have no mesh: 4 missing from the source (ileum, caecum, rectum, anal canal) and 5 parents whose meshes are their parts. The larynx is missing with no ID. | Session CM, from the source; user at CN |
| A neutral body | The male genital organs (15 objects) and the urethra (male shape) are excluded | The spec's own rule (§3, §12), applied in CM |
| Ducts in a shade of the organ colour | Ducts are drawn in the organ colour | Session M17 CX: no shade passed the colour-vision test |
| `adjacent_to` from geometry | 4 mm, 5 % of samples, plus 2 pairs added by hand (kidney ↔ quadratus lumborum) | User, QUESTIONS 154 (b) |
| A segmental bronchus reaches its lobe through `branches_from` | It arrives through the lobe's measured neighbours at tier 2 | Session M17 CX: a duct may branch only from a duct or an organ |
| "Thorax in section": organs Ghost | Organs On (a ghost has no cap), bones and muscles Ghost, membranes Off | Session M18 DG (plan decision 11) |
| Stencil caps if the bench justifies them | Not built: back faces are drawn darker on the plane | M19 DJ: the bench showed room, but QUESTIONS 158 is unanswered (default (a)) |
| Desktop budget 2.0 M if the PC holds its frame rate | Raised to 2.0 M | M19 DJ: the PC held 75.2 / 74.6 fps with every layer solid |
| The perineum admits every system | It admits the musculoskeletal system only | User, M16 CS |
| The organs registered in M17 | Registered in M16, with golden approvals in M16 and M17 | User accepted M16 plan decision 1 |

### Final counts (`content/organ-ids.json`)

| Layer | Kind | With a mesh | No mesh |
| --- | --- | ---: | ---: |
| organs | `organ` | 22 | 8 |
| organs | `organ_part` | 28 | 1 |
| organs | `duct` | 38 | 0 |
| organs | `gland` | 10 | 0 |
| membranes | `membrane` | 5 | 0 |
| **total** | | **103** | **9** |

- **No-mesh parents:** `lung_left`, `lung_right`, `pharynx`, `colon`, `liver`. Their meshes are their parts.
- **Missing from the source:** `ileum`, `rectum`, `anal_canal` and the part `caecum`.
- **Curves:** 39 IDs are rebuilt from curves by the build's curve stage: the 37 airway, biliary and pancreatic ducts, the oesophagus and the jejunum.

### Whole/part decisions (`assets/mapping/organ-to-id.json`, `policies`, `excluded`)

- **Liver:** `segments`. Eight `organ_part`s (`liver_segment_i` … `_viii`) of a no-mesh `liver`; the whole `Liver` mesh is excluded.
  - Measured in CL: the segments cover the whole surface within 3.2 mm and 96 % of its volume.
  - They show thin seams along the segment planes (QUESTIONS 153, kept).
- **Stomach:** `part`. The mucosa lies a constant 1.00 mm inside the wall, so it is kept as an `organ_part` (`partType: layer`).
  - Both surfaces have a 47 × 50 mm window in the anterior wall, as in the source (QUESTIONS 152, kept).
- **Urethra:** excluded because its shape is male (spec §3, §12).
- **Other calls** (all user-confirmed at CN):
  - The kidneys and the soft palate are drawn parents that also have parts (QUESTIONS 150).
  - The caecum is a no-mesh part of `colon` (145); the taeniae are parts of type `band` (146).
  - One `pleura`, not split by side (147).
  - The epiglottis is kept as an organ, though it is laryngeal cartilage (143).
  - The pharynx has two organ systems (148).

### Triangles and file sizes

See STATUS §7, "Files".

| File | Nodes | High triangles | Low triangles | High | Low |
| --- | ---: | ---: | ---: | ---: | ---: |
| organs | 98 | 249,974 | 75,230 | 1.28 MB | 0.46 MB |
| membranes | 5 | 60,000 | 17,996 | 0.28 MB | 0.09 MB |
| every layer (6) | 1,175 | 1,809,608 | 542,849 | 10.06 MB | 3.71 MB |

---

## 2. Platform changes in this phase

All of these are generic: they name no layer or kind outside `src/systems/**`. STATUS §3–§4 and §11 describe each one.

| Area | What was added or changed | Milestone |
| --- | --- | --- |
| Regions | `admits` on fine regions, read only by membership; the 7 cavity regions; volumes fitted round any layer's anchors; "Not admitted" / "Not placed" report sections; `inheritAll` repeats until stable | M16 CP, CR; M17 CZ |
| Region picker | Surface / Inside views for regions the eager system isn't admitted to | M16 CR |
| Build | Curve stage in `build_layer.py` (`curves` block in `build.json`, rules in `pipeline_lib.py`, `npm run test:blender`); `holeMaxEdges` per layer | M16 CO |
| Registry | Several ID files (`readSoftIds`, `check-models`); `contentPending`; the `layers=` URL writes another system only when it differs from its default | M16 CQ |
| Graph | `shipsWithOwnSystem`; system `sources` (part-of edges from the ID table); system `rule`s reading a file | M17 CW, CX |
| Tier engine | `transitive` follows; `filter` to a layer; `from: "previous"` | M17 CU, CX |
| Tree | The `byField` builder with `values`, `other` and `sets`; synonym sets in any layer | M17 CU, DA |
| Presets | A `group` (M17 CU); a `region` and a `section` (M18 DG) | M17, M18 |
| Adjacency | `npm run adjacency` for any system with `adjacency` in its content half, with an overrides file | M17 CV |
| Content | `handWrittenTwins`; the soft compiler no longer assumes musculoskeletal fields | M17 CY |
| Panels | `links` with `groupBy: "layer"`; `unwritten: "all-sections"` | M17 CX |
| Labels | Only structures visible at their anchor get a label, anchored on the structure itself | M17 DB, DC |
| Sections | State, URL, clipping on every material, caps, ray clipping for picking and labels, the Section dialog, the hole report | M18 DD–DG |
| Announcements | A kind's `noun` counts it (muscle part now says "muscle part") | M19 DK |
| Bench | `?bench&budget=`; `DEVICE=m19` links in `bench-container` | M19 DI |

**`docs/ADDING-A-SYSTEM.md`:** the findings in the M16 CT, M17 DC and M18 DH notes listed where it was wrong or incomplete.
- Problems found:
  - no curve stage and no `admits`;
  - nothing about the goldens failing once a layer is registered, the side-suffix rule, `handWrittenTwins`, `shipsWithOwnSystem`, system `sources`, adjacency, or section materials;
  - the ~25 tests that list layers;
  - the fixture's e2e changing with every new system.
- **Fixed in M19 DL:** a 19-step rewrite; `tests/docsPaths.test.ts` passes.
- **One limit is recorded rather than fixed:** `PART_TYPES` is one list across systems, so a new part type must not reuse another system's ID.

**Registry isolation allowlist:** `tests/registry-allowlist.json` has `"files": {}`, so no file is excepted. Only the `otherVocabulary` entries remain: the colour mode "bone" and the three.js material name "bone".

**Goldens:** no existing ID's tier, panel or tree contents changed. Four changes to existing entries were listed and approved by the user at M16 CQ / CS:
- `urls.json`: every entry's `state.layers` gained `organs: off, membranes: off`; every `address` and `serialised` was identical.
- `search.json`: the query "pelvis" gained `renal_pelvis_left` and `_right` after the two hip bones.
- `tree.json`: the six level-1 rows' `size` went from 6 to 8, and the two new roots were added at the end.
- `regions.json`: 10 regions gained organ members; their musculoskeletal members were unchanged.

The organs' own entries were approved again in M17 DA. Nothing changed in M18 or M19.

---

## 3. The M19 bench gate and performance

- **User's PC and iPhone results** (M19 DJ, `docs/PLAN-milestone-19.md` DJ notes; median / 5th percentile fps; STATUS §12):

  | Link | Device | fps | Draw calls | Triangles |
  | --- | --- | --- | ---: | ---: |
  | 1: every layer solid, high, uncapped | PC (75 Hz) | 75.2 / 74.6 | 6 | 1,809,608 |
  | 2: the same with a section | PC | 75.2 / 74.1 | 6 | 1,809,608 |
  | 3: a muscle at tier 2, antagonists, a section | PC | 75.2 / 74.6 | 11 | 1,713,714 |
  | 1: every layer in the Thorax, low | iPhone (60 Hz) | 58.8 / 58.8 | 6 | 172,167 |
  | 2: the same with a section | iPhone | 58.8 / 58.8 | 6 | 172,167 |
  | 3: "Thorax in section" | iPhone | 58.8 / 58.8 | 3 | 132,239 |

  Every link ran at the display's rate, so the ceiling on either device is **unmeasured**.
- **Desktop budget:** **raised to 2.0 M** (M19 DJ). With every layer On nothing caps on desktop (1,809,608 triangles drawn, 190 k under the budget).
- **Container reference** (SwiftShader software renderer; not a device). Median fps, M19 DI:

  | View | No section | Transverse section |
  | --- | --- | --- |
  | PC 1: every layer solid, uncapped (1,809,608 triangles) | 1.9 | 0.8 |
  | iPhone 1: Thorax at low (172,167 triangles) | 4.7 | 1.2 |
  | iPhone 3: "Thorax in section" | — | 2.2 |

  The Thorax at low is 38 % of the 450 k phone budget.
- **Draw calls, worst case measured:**
  - 13: every layer On, the biceps at tier 2, with or without a section (M18 DE).
  - 11: the bench's flexor carpi radialis view at tier 2 with antagonists and a section (M19 DI).
  - The budget is under 20. A section adds no draw call.
- **Main chunk:** 504.7 kB gzip (`gzip -9` over `index` and its modulepreloads, M19 DM), against a 509.5 kB ceiling.
- **What sections cost** (container, M19 DM, the same session as M18):

  | View | No section | Section | Change |
  | --- | ---: | ---: | ---: |
  | Bones only | 8.0 fps | 4.9 fps | −39 % |
  | The four musculoskeletal layers | 2.6 fps | 1.2 fps | −54 % |

  The solid batches turn double-sided and every fragment runs the clip test. **With stencil capping: unmeasured** (not built). **On devices:** no cost visible at the display's rate (above).
- **Holes in a cut** (`assets/build/REPORT-sections.md`): 73 structures have non-manifold edges, 45 of them open edges.

  | Layer | Structures with open edges |
  | --- | ---: |
  | Bones | 8 |
  | Cartilage | 1 |
  | Ligaments | 4 |
  | Muscles | 24 |
  | Organs | 8 |
  | Membranes | 0 |

  The organs' open holes, with each hole's size in edges:
  - stomach and its mucosa: 78, 36 and 26 each;
  - trachea: 42;
  - both parts of the hypophysis: 56 each;
  - duodenum: 18;
  - left superior lobe: 20;
  - right inferior lobe: 2.

  Whether each one is a real opening or a gap: unmeasured (QUESTIONS 158).

---

## 4. Adjacency results

From `assets/build/adjacency-organs.json` and `REPORT-adjacency.md`.

- **820 pairs**: 103 source structures measured against 1,175 structures; 2.2 s.

  | Source → neighbour | Pairs |
  | --- | ---: |
  | organs → bones | 126 |
  | organs → cartilage | 6 |
  | organs → ligaments | 23 |
  | organs → muscles | 319 |
  | organs → organs | 266 |
  | organs → membranes | 35 |
  | membranes → muscles | 19 |
  | membranes → organs | 25 |
  | membranes → membranes | 1 |

- **Sanity checks** (spec §6.3): 9 of 11 found by measurement.
  - **Found:** lungs ↔ diaphragm, both lungs ↔ ribs, both kidneys ↔ psoas, liver ↔ diaphragm, thyroid ↔ trachea.
  - **Added by hand:** kidney ↔ quadratus lumborum (15.3 / 22.2 mm in the source: fat and fascia aren't modelled).
  - **Not measurable:** stomach ↔ spleen, because the spleen is lymphoid (QUESTIONS 155). Building collection 6 should produce this pair with no new code.
  - One structure has no neighbour: `pineal_gland`.
- **Overrides:** 2 added, 0 removed.
- **Thin structures (the thresholds):**
  - **What was measured:**
    - The 38 ducts are tubes 1–5 mm across. Of the 272 pairs involving a duct, **211 (78 %) pass only from the duct's side**. Nearly every vertex of a thin tube is within 4 mm of whatever it lies on, while the larger neighbour's share is tiny.
    - Ducts average 8.4 neighbours (maximum 13); organ parts average 13.3.
    - 239 of the 820 pairs have a share under 10 %.
  - **What this suggests for vessels and nerves:**
    - The 4 mm / 5 % rule will accept every muscle, bone and organ a vessel or nerve touches anywhere along its length.
    - With 640+ vessel curves and 246 nerve curves, many of them long and running past dozens of structures, expect thousands of `adjacent_to` pairs. **Unmeasured.**
  - **Options for the spec to choose:**
    - a share of centreline length instead of vertices for curve-built sources;
    - a per-system distance (about 2 mm);
    - requiring both ways for pairs between two thin structures;
    - or no `adjacent_to` for vessels and nerves at all, using written `supplies` / `innervates` edges instead (§6).

---

## 5. Regions now

`content/regions/regions.json` has 8 coarse regions (10 with the limbs per side) and 31 authored fine regions, 42 when the sided ones are expanded. STATUS §11 has the rest.

| Coarse | Fine regions | `admits` |
| --- | --- | --- |
| head | cranium, face, orbit, ear, oral_cavity | every system (left out) |
| neck | anterior_neck, posterior_neck | every system |
| thorax | thoracic_wall | musculoskeletal |
| thorax | mediastinum, pleural_cavity_{side} | organs |
| abdomen | abdominal_wall, posterior_abdominal_wall | musculoskeletal |
| abdomen | abdominal_cavity_upper, abdominal_cavity_lower, retroperitoneum | organs |
| pelvis_perineum | pelvis | every system |
| pelvis_perineum | perineum | musculoskeletal |
| pelvis_perineum | pelvic_cavity | organs |
| back | back_thoracic, back_lumbar, back_sacral | musculoskeletal |
| upper_limb_{side} | shoulder, arm, elbow, forearm, wrist_hand | musculoskeletal |
| lower_limb_{side} | hip_gluteal, thigh, knee, leg, ankle_foot | musculoskeletal |

**QUESTIONS 140 is still open.** CH took its default; the user hasn't answered.
- **The problem:**
  - M15 CG measured 22 left-lung and heart vessels at ≥ 15 % inside `upper_limb_left`, because `shoulder_left`'s box is fitted round the scapula and reaches over the lung.
  - For the organs this was avoided by `admits`: the cavities admit the organs only and the limbs the musculoskeletal system only.
  - Vessels and nerves have to be admitted to the limbs, walls *and* cavities, so the overlap comes back.
- **Re-measured against the M16 volumes: unmeasured.**
- **What refitting would take** (one or more of these):
  1. Refit or trim `shoulder_{side}` (and check the hip and back boxes) against the pleural cavities, as CR did with the pleural floor and abdominal roof.
  2. A precedence rule in membership: when a structure is in a cavity and a wall or limb region that both admit it, the cavity wins. This would be a generic change to `src/regions/membership.ts`.
  3. For curve-built structures, membership by centreline samples instead of mesh vertices, so a vessel's tube radius doesn't spill it into a neighbouring box.
- **Also:** long vessels and nerves will usually belong to several regions (the aorta runs through the thorax and abdomen). The 15 % rule allows that, but the region view will show partial trunks. Whether to cut by region is a spec decision.

---

## 6. Groundwork for the next systems

**How it was measured:** one read-only Blender run in this session over collections 5, 6 and 7 (1,875 objects, 15 s).
- **Per object:** type, parent chain, evaluated triangles, open and non-manifold edges, bounding box, and for curves the bevel radius and chord length.
- **The heart:** a pairwise surface-proximity check of its meshes (the share of one's vertices within 0.5 mm and 2 mm of the other), plus a union of the chambers merged at 0.1 mm.
- **Curve triangles at 8 sides:** from the committed `assets/audit/curve-spike.json` (M15 CG, the same rules as the build's curve stage).
- **The scripts:** the survey script and its JSON were scratch files, not committed. The grouping rules are given below.

**The source's structure:**
- Each of the three collections is flat: no sub-collections. The hierarchy is in **object parents**: `.g` group empties, `.j` anchors and `.t` labels.
- 232 `FONT` objects and 218 zero-triangle meshes are lettering or anchors.
- One 1,582-triangle mesh (`Nervous system & Sense organs.g`) and one 671-triangle mesh (`Lymphoid organs.g`) are lettering.

### Heart (collection 5, under `Heart.g`)

17 meshes, **113,352 triangles**:

| Group | Objects | Triangles | Open edges |
| --- | --- | --- | --- |
| Chambers | left atrium | 5,105 | 121 |
| | right atrium | 22,682 | 238 |
| | left ventricle | 22,252 | 360 |
| | right ventricle | 22,322 | 334 |
| Papillary muscles | LV inferior | 1,560 | 0 |
| | RV anterior | 1,544 | 0 |
| | RV inferior | 1,090 | 0 |
| | RV septal | 844 | 0 |
| Atrioventricular leaflets | right AV: inferior | 9,852 | 0 |
| | right AV: septal | 9,040 | 0 |
| | left AV: posterior | 7,640 | 0 |
| Aortic leaflets | left coronary | 914 | 0 |
| | right coronary | 918 | 0 |
| | non-coronary | 316 | 0 |
| Pulmonary leaflets | anterior | 2,546 | 0 |
| | left | 1,992 | 0 |
| | right | 2,735 | 7 |

- **Every chamber is an open shell.** The open edges are presumably the valve and vessel orifices; not checked loop by loop. The 13 leaflets and papillary muscles are closed, except the pulmonary right leaflet (7 open edges).
- **Missing from the source:** the anterior leaflet of the mitral valve, the anterior leaflet of the tricuspid valve, the LV anterior/posterior papillary pair (only one LV papillary muscle) and the pericardium.
- **Filed in the wrong group:** the "Posterior leaflet of left atrioventricular valve" is parented under `Right atrioventricular valve.g`.
- **The chambers don't tile into a closed heart.**
  - Within 2 mm: left atrium → left ventricle 7 %, atria ↔ each other 4 %, ventricles ↔ each other 3 %.
  - The union of the 4 chambers, papillary muscles and AV leaflets has 1,053 open edges, still **531 after merging at 0.1 mm**.
  - A cut through the heart will show open chambers (the M18 caps need closed meshes).
  - The papillary muscles and leaflets do sit on their chambers: 59–66 % of each RV papillary muscle is within 2 mm of the RV.
- **Curves vs meshes:**
  - **Curves:**
    - the aorta (ascending, arch, thoracic, abdominal);
    - the brachiocephalic trunk;
    - the left and right pulmonary arteries and their branches;
    - the superior and inferior venae cavae;
    - the 4 pulmonary veins;
    - every coronary artery and cardiac vein: RCA, LCA, anterior interventricular, circumflex, coronary sinus, great, middle and inferior LV veins.
  - **Meshes:**
    - the pulmonary trunk (230 triangles, 46 open edges);
    - the valve leaflets;
    - outside the heart: the basilar venous plexus (56,192), the cavernous sinuses (9,728 each) and the anterior communicating artery (106).
- **Source radii are not anatomical:** the coronary arteries are 0.5–0.7 mm in radius (about 2 mm in life), the ascending aorta 14.7 mm.

### Vessels (collection 5 curves)

- **654 curves:** 423 arteries, 228 veins and 3 "other" (by the spike's name rules). At 8 sides that is **887,676 triangles**: arteries 578,384, veins 301,068.
- **Side naming:**

  | Pattern | Curves |
  | --- | ---: |
  | `.l` / `.r` suffix | 514 |
  | "of left/right lung/kidney/ventricle/atrium" | 45 |
  | `Left …` / `Right …` prefix | 37 |
  | other left/right wording | 2 |
  | no side word | 56 (midline trunks, portal system, dural sinuses) |

  So the ID rule needs three mappings to `_left`/`_right`: the suffix, the prefix, and "of left/right <organ>" (as the organs' bronchi already do). Only 16 of the prefixed names have both sides.
- **Source defects** the mapping must handle (QUESTIONS candidates):
  - **Garbled names:** `????????` (under the coronary sinus), `?x.l`, `?x.r`, and `Inferior vein of left ventricle (//Posterior '')`.
  - **Children parented under the opposite side:** `Anterior cerebral artery.l` → `Internal carotid artery.r`, and `Obturator artery.l` → `….r`.
  - **Left and right spelled differently:** `Insular branches of middle cerebral artery (M2)` vs `(M2-segment)`, and `Middle cerebral artery (M3 segment)` vs `(M3-segment)`.
  - **Both prefix and suffix:** `Right testicular artery.r`.
  - **One side only:** `Descending branch of lateral circumflex femoral artery`.
- **"Textbook level" cut options** (curves, triangles at 8 sides):

  | Option | Rule | Curves | Triangles |
  | --- | --- | ---: | ---: |
  | All | every curve | 654 | 887,676 |
  | A | every curve with a real name, minus the 4 garbled ones and the 10 male-genital vessels (penile, testicular), as the organs did | 640 | 851,208 |
  | **B** | A minus the named fine sets: intercostal, intrarenal, lumbar, subcostal, phrenic, septal and marginal arteries and veins (41 curves, 114,320 triangles) | **599** | **736,888** |
  | C0.5 | A minus mean source radius < 0.5 mm | 498 | 507,876 |
  | C0.75 | A minus radius < 0.75 mm | 369 | 321,928 |
  | C1 | A minus radius < 1.0 mm | 276 | 205,656 |
  | D | B minus radius < 0.5 mm | 470 | 432,820 |

- **Proposed rule: B**, by name, plus an explicit keep-list, with a per-layer budget for decimation.
  - A radius rule (C, D) drops the coronary arteries (0.5–0.7 mm in the source), the central retinal arteries and most named brain arteries, because the source radii aren't anatomical.
  - Even B is about 0.74 M triangles at 8 sides, half the desktop budget. The layer needs 6 sides (about 0.7 of the 8-sided count) or region chunking, which today only the fixture uses.
  - Radius quartiles (mm): 10 % 0.34, 25 % 0.51, median 0.85, 75 % 1.4, 90 % 2.5.

### Nervous system (collection 7)

336 meshes with triangles, **1,260,276 triangles**; plus 249 curves (246 nerves), 302,532 triangles at 8 sides.
- **Grouped by parent chain and name** (the rules are in the notes below the table). "Closed" counts meshes with no open edges. The decimation targets are a proposal for the high LOD.

| Group | Objects | Triangles | Closed | Largest | Proposed high target |
| --- | ---: | ---: | ---: | --- | ---: |
| Cerebral white matter | 2 | 270,576 | 2 | White matter of telencephalon, 135,288 per side | 40 k |
| Eye | 32 | 171,338 | 22 | Zonular fibres.r, 68,288 | 30 k |
| Spinal cord white matter (tracts) | 20 | 170,078 | 0 | Lateral fasciculus proprius, 20,200 | 30 k |
| Cerebellum | 31 | 140,417 | 5 | Biventral lobule, 8,902 | 40 k |
| Cerebrum gyri and sulci | 126 | 111,026 | 84 | Superior frontal gyrus, 3,735 | 60 k (many small patches; floor per object) |
| Ventricles and meninges | 13 | 85,969 | 4 | Spinal dura, 35,002 | 20 k |
| Peripheral meshes (sympathetic ganglia, spinal ganglia, trigeminal roots, cochlear nerve) | 9 | 63,230 | 9 | Ganglia of sympathetic trunk, 25,344 per side | 10 k |
| Basal ganglia and nuclei (brainstem nuclei included) | 59 | 62,512 | 58 | Globus pallidus, 5,276 | 30 k |
| Spinal cord grey matter | 9 | 60,952 | 2 | Lateral intermediate substance, 13,332 | 12 k |
| Brainstem (medulla, pons, midbrain; split .l/.r in the source) | 8 | 44,802 | 4 | Pons, 10,171 per side | 25 k |
| Brain tracts and commissures | 18 | 41,474 | 13 | Hippocampal commissure, 9,864 | 15 k |
| Ear (cochlea, vestibule, tympanic membrane, auditory tube) | 8 | 36,320 | 4 | Vestibule, 8,580 | 15 k |
| **Meshes** | 335 | 1,258,694 | | | **≈ 330 k** |
| Nerve curves at 8 sides | 246 | 302,532 | | | 6 sides or budget |

- **How the groups were made:**
  - eye, ear, cerebellum, spinal cord and peripheral by parent group;
  - ventricles and meninges by parent group or name;
  - white matter, tracts, nuclei and brainstem by name pattern;
  - the rest of the telencephalon as gyri and sulci.
- **Naming:** 284 of the meshes and 246 of the curves use the `.l`/`.r` suffix. The cortex is in Destrieux-style patches with odd names ("Lat_Fis-post", "Sulcus interm_prim-Jensen", names ending in `*`, one with a leading space); a naming pass is needed.
- **Overlap and nesting** (bounding-box containment within 1 mm, the smallest container; **surface overlap unmeasured**):
  - 68 gyrus and sulcus patches lie inside the white matter's box. It is unknown whether the cortex patches are shells over the white matter or the white matter fills the hemisphere under them; this matters most for selection, labels and sections.
  - 26 nuclei lie inside the brainstem parts: the cranial nerve nuclei in the midbrain, pons and medulla.
  - 10 basal nuclei lie inside the lateral ventricles' boxes, and 10 inside the optic tracts' (the geniculate bodies).
  - The spinal tracts and grey matter interleave (13 boxes inside each other), and 14 tracts lie inside the spinal dura.
  - Hidden structures like these are only reachable through the tree or search, or after peeling. The muscles' depth peel is the existing pattern; a brain "depth" or a section is how they would be seen.

### Lymphoid (collection 6)

164 meshes, **128,353 triangles**.

| Structure | Objects | Triangles |
| --- | ---: | ---: |
| Lymph nodes, abdominal | 32 | 23,520 |
| Lymph nodes, thoracic | 16 | 21,336 |
| Lymph nodes, pelvic | 28 | 20,496 |
| Lymph nodes, neck | 24 | 15,456 |
| Lymph nodes, upper limb | 20 | 14,784 |
| Lymph nodes, head | 18 | 8,400 |
| Lymph nodes, lower limb | 20 | 6,384 |
| Thymus (left and right lobes) | 2 | 15,640 (9,188 + 6,452) |
| Spleen | 1 | 1,330 (58 × 95 × 70 mm) |
| Palatine tonsils | 2 | 336 (168 each) |
| Lettering mesh | 1 | 671 |

- **Lymph nodes:** 158 meshes, 110,376 triangles, all closed. 19 of them are bracketed (inconstant) names.
- **The spleen is very coarse.**
- **No lymphatic vessels:** no curves, and no object named vessel, duct, trunk or cistern. The thoracic duct isn't in collection 6.

### Links into existing edge types

- **Innervation:** 270 left and midline muscle files; 216 have an `innervation` string.
  - Splitting each string on `;`, `,`, "and" and "or", dropping spinal segments, and matching against the 438 nerve names in collection 7 (side and brackets removed): **136 muscles match at least one nerve, 144 links in all, to 30 distinct nerves.** The most frequent are the facial (24), median (12) and ulnar (11) nerves.
  - Misses are mostly branch names the source lacks or words differently: posterior rami (16), buccal and zygomatic branches, posterior interosseous, subcostal, recurrent laryngeal. A curated table would raise the count; a rough estimate is 180–200 muscles. **Unmeasured.**
  - The edge would be a new `innervated_by` type between systems, needing `shipsWithOwnSystem`. Today `innervation` is free text.
- **Supply:** 139 of the 676 collection-5 objects with geometry (654 curves, 22 meshes) name an organ they supply or drain.

  | Supplied or drained | Vessels |
  | --- | ---: |
  | lungs | 50 |
  | heart | 17 |
  | stomach | 16 |
  | colon | 15 |
  | kidney | 12 |
  | diaphragm (a muscle) | 7 |
  | liver | 4 |
  | thyroid | 4 |
  | sigmoid colon | 4 |
  | spleen | 2 |
  | suprarenal | 2 |
  | others | 6 |

  A `supplies` / `drains` edge type could be seeded from names, but each link needs checking.
- **Adjacency:** the spleen would add the stomach ↔ spleen pair (QUESTIONS 155) with no new code.

---

## 7. Open items

**QUESTIONS since 141**, by area:

| Numbers | Area | State |
| --- | --- | --- |
| 141–153 | Organ mapping (M16 CM, CN) | 13 entries, all answered ("default stands") |
| 154–155 | Adjacency (M17 CV) | 154 answered (b); 155 has nothing to do until the spleen exists |
| 156 | Respiratory content (two left basal bronchi) | open, default (a) |
| 157 | Digestive (the anal canal's region) | open, default (a) |
| 158 | Sections (holes in a cut) | open, default (a) |
| 159 | Accessibility (a preset that changes nothing says nothing) | open, default (a) |

Also open: **140** (regions fitted round bones), from M15.

**Known bugs added in M16–M19** (STATUS §14):
- Holes visible in a cut on 45 structures.
- The liver's segment seams.
- The stomach's anterior window.
- The section keys work only with the canvas focused.
- The group-preset no-op (159).
- **Fixed:**
  - the soft compiler's crash on organ front matter (M17 CY);
  - the M19 deploy's CI timeout in `tests/organContent.test.ts` (ajmarr04-ux/SkeletonViewer#41).

**Waiting on the user:**
- QUESTIONS 140 and 156–159.
- The content review: all 1,250 files are `reviewed: false`, the 112 organ files included.
- Confirming that `/m19/` is live, so the M19 plan's last box can be ticked. Since there's no M20 handover, `m19` isn't frozen in `deploy/pages.json`, and `/m19/` follows `main`.

---

## 8. Recommendation

- **Two specs, lymphoid first:**
  1. **Lymphoid + heart + vessels**, about 4 milestones. Lymphoid is small (164 meshes, 128 k triangles, no curves) and makes a cheap first milestone: it proves a third system and closes QUESTIONS 155.
  2. **Nervous system**, two halves: the peripheral nerves first (curves through the same stage as the vessels, plus the `innervated_by` links), then the CNS, eye and ear.
- **Settle the triangle budget first.** Every layer today is 1.81 M at high, against the 2.0 M desktop budget (M19 DJ). Adding vessel rule B at 8 sides (0.74 M), nerves (0.30 M) and brain meshes at the proposed targets (≈ 0.33 M) gives about 3.2 M. The PC's headroom above 1.81 M is unmeasured (it ran at its 75 Hz cap): bench a heavier view before the spec fixes budgets. Plan region chunking for real layers (only the fixture is chunked today) and 6-sided curves.
- **Choose the vessel cut by name, not by radius.** Rule B plus a keep-list; the source radii aren't anatomical. Exclude the male-genital vessels, as the organs did.
- **Regions are the biggest structural risk.** Vessels and nerves run through walls, limbs and cavities. Decide QUESTIONS 140 in the spec: trim the shoulder boxes, add cavity precedence, or use centreline membership for curves.
- **Adjacency for thin structures needs a new rule, or none.** 78 % of today's duct pairs pass from the thin side alone. Prefer written `supplies`, `drains` and `innervated_by` edges, which the content already half-names (136 muscles, 139 vessel names).
- **The heart isn't closed, and the source lacks two valve leaflets and the pericardium.** Sections through it will show open chambers. Decide in the spec whether the heart is one structure or its 17 parts, and how to report the gaps (as the liver's report-back did).
- **The brain's nesting** (cortex over white matter, nuclei inside the brainstem, tracts in the cord) needs a selection and visibility rule before content is written. A depth peel like the muscles', or relying on sections, are the candidates. Measure the surface overlap first; only box containment is known.
- **Source cleanup is real work.**
  - Vessels: garbled names, children under the opposite side, spellings that differ between sides.
  - Brain: patch names in an atlas-parcellation style.
  - Make each a mapping-table entry with a QUESTIONS number, as M16 CM did.
- **Content volume:** about 640 vessels, 250 nerves, about 330 CNS and sense-organ meshes and 160 lymph nodes, roughly 1,000 files after mirroring. That is the first fan-out since M8. Budget the content-writer batches by the WORKFLOW_NEW §3 cost rules.
- **Watch the main chunk.** The ID index grows with every ID (about 9.5 kB gzip for 1,250 IDs); about 2,300 more IDs could add 15–20 kB (unmeasured). The current ceiling leaves 4.8 kB, so the next spec must set a new ceiling.
