# Anatomy Viewer — Nervous System and Sense Organs Spec (M24–M27)

This phase adds the **nervous system and sense organs** from Z-Anatomy collection 7:
- **in M24–M25:** the cranial nerves, the spinal and plexus nerves, and the sympathetic trunk;
- **in M26–M27:** the brain, the spinal cord and meninges, the eye and the ear.

It extends `SPEC (2).md`, `SPEC-musculoskeletal.md`, `SPEC-platform.md`, `SPEC-organs.md`, `SPEC-circulatory.md` and `SPEC-quick-hide.md`, and **wins over them where they conflict**. The references:
- `STATUS.md` for every field, file and command;
- `docs/HANDOVER-M23.md` ("HANDOVER §n") for the measurements;
- `docs/HANDOVER-M19.md` §6 for the first survey of collection 7;
- `docs/ADDING-A-SYSTEM.md` for the steps;
- `docs/WORKFLOW_NEW.md` for how to work.

**Facts vs this spec.** This spec was written from the user's summary of HANDOVER-M23, without access to the repository. Where it assumes something about the M20–M23 build that HANDOVER-M23 §1 says differently, **HANDOVER-M23 wins on facts**. List each mismatch in the M24 plan's first session and carry on with the intent of this spec.

**Settled by earlier phases (not reopened):**
- Nerves are built like the vessels:
  - the curve stage, with per-LOD settings;
  - region chunking;
  - centreline membership;
  - thin-structure picking and labels;
  - tree-walk keys;
  - cross-system panel sections.
- The brain's wholes and parts follow the organs (including drawn parents that also have parts, M16 QUESTIONS 150).
- Its depth control follows the muscles' depth peel.
- Nerves get **written** links. A thin tube touches almost everything along its course, so measured neighbours aren't used for nerves (as for vessels).
- Never move or re-pose a structure. Never invent landmarks, standard IDs or relationships: uncertain items go to `content/QUESTIONS.md` (the next is **197**). Goldens change only with the user's approval; the earlier standing approval covered only the cardiovascular system. Every milestone ends with a hosted `/m<N>/`. New content is `reviewed: false`.

---

## 0. Decisions needing the user's approval

Each one has a recommendation. Until the user answers, **the recommendation is the default**, so work isn't blocked, but nothing that depends on one is merged before its checkpoint.

| # | Decision | Recommendation | Checkpoint |
| --- | --- | --- | --- |
| D1 | **Nerve colour** (`#dc9600` is too close to the arteries for some colour-blind users) | A **new, pale yellow** (start near `#e8d27a`), chosen by the registry colour test with the organs' brightness rule added: **ΔL\* ≥ 12 against the arteries, veins and muscles**. Lightness survives colour blindness and nerves are thin, so brightness is the cue that works. Ghosted nerves keep the standard ghost opacity; don't add a special case. | M24, with screenshots (§9) |
| D2 | **Brain, spinal cord, eye and ear colours** | **Natural per-structure colours** (the organs' mechanism): grey matter grey-pink, white matter off-white, ventricles pale translucent blue, meninges pale tan, sclera white, lens and vitreous near-clear, retina pale orange-pink. Use the touching-pair brightness rule from the organs. | M26, with screenshots |
| D3 | **Missing nerves** (phrenic; recurrent and superior laryngeal; inferior gluteal, inferior rectal, perineal; lesser and greater occipital, great auricular, ansa cervicalis; subcostal, splanchnic; supraorbital, infraorbital, nasociliary, lacrimal) | **Yes, text entries with no model**, like the missing heart parts. Without them, about a fifth of the muscle nerve-supply links have no target; the phrenic → diaphragm link alone matters a lot. Only nerves of textbook level, the list above plus any the M24 mapping finds, each with a QUESTIONS number. | M24 mapping report |
| D4 | **Reaching buried parts** (28 of 32 brainstem nuclei, 26 of 29 spinal cord parts, 8 of 9 parts of each eye are inside something) | All of these together, and no new mechanism beyond the first: **(1) depth peel generalised to more than one layer** (§7.1), with stops for the brain, cord and eye; **(2) sections**; **(3) search and the tree**, where selecting a buried part already isolates it with the rest ghosted; **(4) quick hide**; **(5) "Show only this"**. | M26 visibility checkpoint (§7.3) |
| D5 | **Regions inside the skull and spine** | **Yes**, two new cavity regions: `cranial_cavity` (coarse: head) and `vertebral_canal` (coarse: back), both `cavity: true` and admitting nervous and cardiovascular. **Cavity precedence** then takes the brain out of `cranium`. Some existing vessels (dural sinuses, cerebral arteries) will move from `cranium` to `cranial_cavity`: list them as a golden change. | M24 region checkpoint |
| D6 | **Perineum** (musculoskeletal only today; the pudendal nerve passes through it) | **Admit nervous and cardiovascular**; organs stay out. List the existing vessels that gain `perineum` membership as a golden change. | M24 region checkpoint |
| D7 | **Desktop budget** (2.72M of 3.0M today; this phase brings it to about 3.35M) | **Bench at the full set before fixing it.** If the PC holds its display rate at ~3.35M, raise the budget to **3.5M**; otherwise keep 3.0M and let the governor cap. | M26 bench gate (§10) |
| D8 | **Startup code ceiling** (517.8 of 519.7 kB) | **533 kB**, as suggested. The ID index is the growth; compact its format first if the phase would pass 533. | M24 |
| D9 | **Nerve supply on muscle panels** | A **"Nerve supply"** section on muscle panels, from the inverse of `innervates`, beside the existing free-text innervation (kept, because it holds the spinal segments). A golden change, approved entry by entry, like M23's blood supply. | M25 |

---

## 1. Goals and non-goals

### Goals
1. A **nervous** system with two layers (§3): **Nerves**, and **Brain, spinal cord and senses**.
2. **Nerve geometry** from the 249 curves, through the curve stage at per-LOD settings, region-chunked.
3. **Written links:**
   - branching and continuation;
   - where each nerve emerges from the brain or cord;
   - what each nerve **innervates**: muscles, organs, glands, and body regions for skin areas.

   They are seeded from the 216 muscles' nerve-supply text (116 exact matches today) plus an alias table.
4. **The brain, cord, eye and ear** as wholes and parts, with proper display names for the atlas-style cortex names, closed meshes where the build can close them, and a **generic multi-layer depth peel**.
5. **Regions** for the inside of the skull and the spinal canal; the perineum opened to nerves and vessels.
6. **Nerve supply** shown on muscle panels (D9).

### Non-goals
- Tract-level wiring (which tract connects which nuclei). Tracts are structures with text only.
- Dermatome and myotome maps. Body regions used as innervation targets are the existing regions only.
- Function, signals or animation.
- `passes_through` links to foramina. That needs landmark positions, which come in the **landmarks phase** planned between this spec and the end (backlog). Write such facts in the text only.
- The semicircular canals' geometry (none in the source): no-mesh IDs only.

---

## 2. Hard rules

1. **The platform contract.**
   - System-specific code lives in `src/systems/nervous/**`, its content folders and its `build.json` files.
   - The registry isolation allowlist stays empty.
   - Platform extensions (§5.1, §7.1, §8) are generic and tested on an existing layer or the fixture as well.
2. **Goldens.**
   - Existing IDs' entries don't change, **except** these planned changes, each listed for approval:
     - M24: region memberships from D5 and D6, and centreline membership if any nerve-adjacent rule touches existing curves (it shouldn't);
     - M25: the "Nerve supply" panel section (D9);
     - M26: the muscles' depth file, if the generic peel changes its format. Prefer a format that keeps the muscles' file unchanged.
   - Any other change to an existing entry is a bug.
3. **No regression** with the new layers Off.
4. **Budgets** (§10): desktop by D7; phone **450k** unchanged; draw calls **under 20**; startup code **533 kB** (D8).
5. **No invented anatomy.**
   - Display names for atlas patches come from a written table with a source per row (the atlas convention the names follow); unclear ones go to QUESTIONS.
   - `innervates` links are seeded by script and confirmed per item.
6. **Subagents** only for the content fan-outs in §6, under WORKFLOW_NEW's cost rules:
   - 30–50 items per batch, at most 3 at once;
   - pilot first;
   - record the tokens.

   Mapping, names tables and audits stay in the main session.

---

## 3. Systems, layers and kinds

| System | Layer | Code | Kinds | Default | Chunking | Depth control |
| --- | --- | --- | --- | --- | --- | --- |
| `nervous` | `nerves` ("Nerves") | new letter | `nerve`, `ganglion` | Off | **region** | no |
| `nervous` | `neuraxis` ("Brain, spinal cord and senses") | new letter | `brain_division`, `brain_part`, `spinal_cord_part`, `meninx`, `eye_part`, `ear_part` | Off | **region** (head and back chunks; most of it lands in two) | **yes** (§7.1) |

**Why two layers, not four:**
- Draw calls: the worst case is 15 today, and each layer adds a solid batch, plus a ghost batch when ghosted.
- Colours: per-structure natural colours make one layer enough for the brain and senses.
- Eye and ear are tree groups and presets, as the organ systems are.
- If the M26 worst-case measurement stays at or under 17, a separate "Sense organs" layer may be proposed; the user decides.

### Kinds
- **`nerve`**: one ID per named nerve curve (cranial nerves I–XII and branches, plexus branches, spinal nerves, the sympathetic trunk), sided by the vessels' three rules (suffix, prefix, "of left/right …"). **Missing nerves** (D3) are `nerve` IDs with no mesh.
- **`ganglion`**: the peripheral meshes (spinal ganglia, sympathetic ganglia, trigeminal ganglion and roots, and the cochlear nerve if it is a mesh).
- **`brain_division`**: no-mesh or drawn parents used for **nested selection**. One level, as for the muscles and organs. The default list:
  - frontal, parietal, temporal, occipital, insular and limbic lobes, per side;
  - the cerebellum (drawn parent of its lobules, if it has its own mesh);
  - the midbrain, pons and medulla, as **drawn parents of their nuclei** (the kidney precedent).
- **`brain_part`**: gyri and sulci patches (parts of their lobe), cerebellar lobules (parts of the cerebellum), basal ganglia and other nuclei, the white matter of each hemisphere, commissures and tracts, ventricles and the choroid plexus.
- **`spinal_cord_part`**: white matter tracts, grey matter divisions, the cauda equina and roots.
- **`meninx`**: the falx cerebri, the tentorium cerebelli, the spinal dura, and any other meningeal mesh.
- **`eye_part`**: cornea, sclera, iris, lens, retina, vitreous body, zonular fibres, and the lacrimal apparatus, under a no-mesh `eye_<side>` parent of kind `brain_division`. Rename the kind `nervous_division` if Claude Code prefers, but state the choice once in the plan.
- **`ear_part`**: tympanic membrane, cochlea, vestibule and auditory tube, under a no-mesh `inner_ear_<side>` or `ear_<side>` parent. The **semicircular canals** are no-mesh IDs.

**Joins, not cuts:**
- The source splits the midbrain, pons and medulla into `.l` and `.r` halves. **Join** each pair into one midline structure, as the sternum's three source objects were joined. Check the seam in a screenshot.
- If a join shows a visible seam or gap, keep the halves as parts of a no-mesh parent instead, and record why.

**Excluded, with reasons:** lettering (`.g`), anchors (`.j`), labels (`.t`), the 1,582-triangle title mesh, and any object found to belong to another system.

`PART_TYPES` is one list across systems. Reuse existing IDs where the meaning is the same (`lobe`, `layer`, `portion`); new part types need new IDs.

---

## 4. M24 — Nerves: mapping, geometry, regions, colour

### 4.1 Mapping
`src/systems/nervous/mapping/generate_nerve_ids.py` → `content/nerve-ids.json`, `assets/mapping/nerve-to-id.json`, with `map`, `missing`, `excluded`, `policies`.
- **Selection:** every named nerve curve (126 distinct names, 249 curves). Nerves have no fine-set problem like the vessels' rule B. If the triangle measurement (§4.2) forces a cut, propose one by name, never by radius (source radii aren't anatomical), and ask.
- **Sides:** the vessels' three rules. **Defects:** the vessels' defect-table approach (garbled names, children under the opposite side, spellings that differ by side, one side only), each entry with a QUESTIONS number.
- **Branching seeds:** `assets/mapping/nerve-parents.json` from the source's parent chain, as for the vessels. Confirmed per item, never copied blindly.
- **Missing nerves** (D3): add the listed ones as no-mesh IDs, plus any that the alias work in §5.3 shows are needed for a muscle's nerve supply. Each needs a QUESTIONS number and a reason.
- **Report back** with counts, the defect table and the missing list.

### 4.2 Geometry
- `build.json` with the per-LOD `curves` block:
  - high: 8 sides, 10°;
  - low: 6 sides, 20°.

  These are the vessels' settings. Measure the low LOD (not yet measured).
- Region-chunked.
- Ganglia meshes are decimated with a floor.
- **Targets:** high about 303k, measured; low target **≤ 40 % of high**. Tune `maxAngle` before sides; never below 6 sides.
- Centreline samples go to the manifest; membership uses them (generic, M21).

### 4.3 Regions
- Add `cranial_cavity` and `vertebral_canal` (D5): cavity regions, fitted round anchor structures (the brain parts once mapped; until then the skull's inner surface and the vertebral canal's bones). Use the existing `fit` rules, never typed coordinates.
- `admits`:
  - nervous joins every region that cardiovascular is admitted to;
  - the perineum admits nervous and cardiovascular (D6);
  - the two new cavities admit nervous and cardiovascular.
- **Report** every existing ID whose membership changes (expected: dural sinuses and cerebral vessels into `cranial_cavity`; perineal vessels into `perineum`). That is the M24 golden change for approval.
- **User checkpoint:** the region list, a screenshot of the two new volumes in `?debug&regions`, and the change list.

### 4.4 Colour (D1)
- Pick the nerve colour with the registry-driven colour-vision test, extended with **ΔL\* ≥ 12 against arteries, veins and muscles** (a generic option on the pair rule, named per layer pair in the layer descriptor).
- Start near `#e8d27a`; move by the smallest step that passes.
- **User checkpoint**, with screenshots:
  - the left upper limb with arteries, veins and nerves On, normal vision and simulated deuteranopia and protanopia;
  - the same with muscles On.

---

## 5. M25 — Nerves: relationships, content, nerve supply

### 5.1 Edge types (`src/systems/nervous/edges.ts`)
All IDs are new, and labels must not collide with existing ones.

| ID | Label (inverse) | Sym. | From |
| --- | --- | --- | --- |
| `nerve_branch_of` | branch of nerve (gives off nerve branch) | no | `branchOf` |
| `nerve_continues_as` | continues as nerve (nerve continuation of) | no | `continuesAs` |
| `emerges_from` | emerges from (gives rise to nerve) | no | `emergesFrom`: a brainstem part, a spinal cord part, a plexus (a `nerve`), or a ganglion. Targets in the neuraxis layer resolve once M26's IDs exist; until then, entries that name them are held in the file and validated in M26 |
| `innervates` | innervates (innervated by) | no | `innervates`: muscles, muscle parts, organs, glands, heart parts, skin areas as **body region** nodes (region-target edges exist, M20) |
| `ganglion_of` | ganglion of (has ganglion) | no | `ganglionOf` |
| `part_of_division` | part of (has part, nervous) | no | the ID table (system `sources`) — used in M26 |
| `neuraxis_adjacent_to` | lies against (nervous) | yes | `npm run adjacency` on the **neuraxis layer only** — computed in M26 |

### 5.2 Tier rules (nerves)
| Kind | Tier 1 — "Show branches" | Tier 2 — "Show territory" |
| --- | --- | --- |
| nerve | what it branches from, its direct branches, its continuation both ways, and where it emerges from | + the **whole downstream tree** (transitive) + everything it and its tree innervate (on every On or Ghost layer) |
| ganglion | the nerves it belongs to and the nerves that arise there | + their territories |

These use the same transitive steps as the arteries. Confirm that the brachial and lumbosacral plexus tier 2 views fit the draw-call budget.

### 5.3 Seeding `innervates` from the muscles
- `scripts/nerves/seed-innervation.ts` splits each muscle's `innervation` text (as HANDOVER-M19 §6 did), drops spinal segments, and matches nerve names.
- It adds `content/nerves/aliases.json`: source wording ↔ standard name, each row with a reason (e.g. "posterior rami" → the dorsal rami group; "posterior interosseous" → the deep branch of the radial nerve, if the source models it).
- It writes `assets/build/innervation-seeds.json` with a confidence per pair.
- **Report:** the matches before the aliases (116 today) and after, and the muscles still unmatched, by reason.
- Writers start from the seeds and **confirm each link**; uncertain links go to the batch's questions file.

### 5.4 Content
| Kind | Entry | How |
| --- | --- | --- |
| nerve: **major** (cranial nerves I–XII, the main plexus branches, the sympathetic trunk, every nerve that innervates five or more structures, plus `content/nerves/major.json`) | full | `content-writer` |
| nerve: the rest, including the missing nerves | **brief** | `content-writer` |
| ganglion | brief | main session |

- **Expect:** about 140 left and midline nerve files. That's 3 batches of 40–50 after a pilot.
- **Front matter:** `branchOf`, `continuesAs?`, `emergesFrom?`, `innervates`, `fibreTypes?` (motor, sensory, autonomic: a list), `functions?`. The right side comes from `content:mirror`.

### 5.5 Panels, tree, search, presets
- **Nerve panel:**
  - Branch of / Branches
  - Continues as / Continuation of
  - Emerges from
  - Innervates (grouped by layer)
  - Fibre types
  - Region
  - Clinical note
- **Tree:** by cranial / cervical plexus / brachial plexus / thoracic / lumbar plexus / sacral plexus / autonomic, then by trunk.
- **Synonyms:** sciatic, funny bone (ulnar), vagus, facial, trigeminal.
- **Presets:**
  - "Nerves of the upper limb (left/right)";
  - "Nerves of the lower limb (left/right)";
  - "Cranial nerves";
  - "Neurovascular: upper limb (left)" (arteries, veins and nerves On, muscles Ghost).
- **D9:** the "Nerve supply" section on muscle panels (the inverse of `innervates`, hidden when empty), listed as a golden change.

---

## 6. M26 — Brain, spinal cord, eye and ear: mapping, geometry, visibility

### 6.1 Mapping and names
- `src/systems/nervous/mapping/generate_neuraxis_ids.py` → `content/neuraxis-ids.json`, `assets/mapping/neuraxis-to-id.json`.
- **Display names:** `content/neuraxis/names.json` maps every source name to a proper English name and Latin name. Atlas-style cortex names such as "Lat_Fis-post", "Sulcus interm_prim-Jensen", names ending in `*`, or with a leading space, get one row each, with the source of the name. Unclear rows go to QUESTIONS.
- **Lobe membership** of each gyrus and sulcus patch: a table in the mapping script, from the same atlas convention. A patch on a lobe boundary goes to the lobe that standard atlases give it, and to QUESTIONS if they disagree.
- The **brainstem halves join** (§3), with a screenshot of each seam.
- **Report back** with the counts per kind, the names table, the lobe table and the join screenshots.

### 6.2 Geometry
- **Measure nesting first:** for each pair in a bounding-box containment relation (HANDOVER-M19 §6), measure **surface overlap**, the share of one's vertices inside the other's closed surface. Report which parts are shells over others (cortex patches over the white matter?) and which are truly buried.
- **Close what can be closed:**
  - Many spinal cord and cerebellum meshes are open.
  - Raise `holeMaxEdges` for this layer **only where a hole isn't a real opening**. The ventricles' foramina, the central canal and the cauda equina's spread are real.
  - Report every closed hole and every one left open, with a screenshot of a transverse section through the cervical cord and a sagittal section through the cerebellum.
- **Decimation:** high target **≈ 330k** (HANDOVER-M19 §6's per-group targets as weights). The phone's head region budget is the hard limit:

  | Phone, head region at low | Triangles |
  | --- | --- |
  | Today (every existing layer) | ≈ 260k |
  | Room for the brain, eyes, ears and cranial nerves | ≈ 190k |
  | **Target:** neuraxis low in the head **≤ 140k**, cranial nerves low **≤ 30k** | leaves ≈ 20k margin |

  Protect small structures (nuclei, zonular fibres excepted: decimate those hard) with `weights` floors.
- AO per object. For buried structures, check AO doesn't turn them black, as it did with the ossicles. Use the per-structure scope and `AO_FLOOR`.

### 6.3 The visibility rule (D4): settle before any content
**User checkpoint**, with these pictures:
1. a coronal section of the brain at the level of the basal ganglia;
2. a transverse section of the cervical cord;
3. a sagittal section of the eye;
4. the depth peel at each stop for the brain, the cord and the eye.

The checkpoint decides the depth stops (§7.1) and confirms that search plus isolation reaches every buried part. **No brain content is written before the user approves.**

---

## 7. Generic work in M26

### 7.1 Depth peel for more than one layer
- Today one layer (muscles) has `depth` and one depth file.
- Generalise it:
  - **any** layer may declare `depth: { stops, file }`;
  - the Layers panel shows each layer's own control;
  - the URL keeps the muscles' current form (`m:ghost:2`) and uses the same form for any layer with depth.
- **Goldens:** the muscles' URLs and file must not change.
- **Default stops for the neuraxis layer** (to be confirmed at §6.3's checkpoint):

  | Stop | Hides |
  | --- | --- |
  | All | nothing |
  | 1 | meninges (falx, tentorium, dura) |
  | 2 | + cortex patches and the cerebellar cortex; the sclera and cornea; the cord's outer tracts |
  | 3 | + white matter; the iris, lens and vitreous; the remaining tracts |

  What is left at stop 3: nuclei, ventricles, deep structures, the retina, the grey matter of the cord.
- Every structure gets a depth in `content/neuraxis/depth.json`; parts inherit unless listed (the muscles' rule).

### 7.2 Selecting a buried part
- Selecting a buried part from search, the tree or a link already isolates it with the others ghosted (existing behaviour). Confirm it works for every buried structure, with an e2e sweep over the 60-odd buried IDs.
- When a buried structure is selected and its layer's depth is All, the panel shows **"Inside: Pons. Peel to see"** with a button that sets the lowest depth stop that reveals it.

### 7.3 Adjacency inside the neuraxis
Run `npm run adjacency` on the neuraxis layer with the existing rule (4 mm, 5 %). The pairs are limited to the neuraxis layer, the bones and the nerves' ganglia, because cortex patches touch each other densely. **Report** the pair count; if any structure has more than 20 neighbours, propose a stricter share for this layer.

### 7.4 Tier rules (neuraxis)
| Kind | Tier 1 | Tier 2 |
| --- | --- | --- |
| brain_division | its parts | + `neuraxis_adjacent_to` + the nerves that emerge from it |
| brain_part, spinal_cord_part | its siblings in the same division + `neuraxis_adjacent_to` within the layer | + the nerves that emerge from it + adjacency on every layer |
| meninx | `neuraxis_adjacent_to` | + every layer |
| eye_part, ear_part | its siblings | + the optic, oculomotor, trochlear and abducens nerves for the eye, or the vestibulocochlear and facial nerves for the ear, via `innervates` / `emerges_from` + adjacency (the extraocular muscles) |

---

## 8. M27 — Brain, cord, eye and ear: content, panels, polish

### 8.1 Content
| Kind | Entry | How |
| --- | --- | --- |
| brain_division, major nuclei (basal ganglia, thalamus, hypothalamus, hippocampus, amygdala), the brainstem parts, the cerebellum, eye and ear wholes | full | main session, or one `content-writer` batch |
| gyri, sulci, cerebellar lobules, cranial nerve nuclei, tracts, cord parts, eye and ear parts, the semicircular canals | **brief** | `content-writer`, pilot then 3–4 batches |

- **Expect:** about 190 left and midline files.
- **Front matter:** `parent`, `partType`, `functions?`, and for nuclei `associatedNerve?` (a nerve ID, which becomes an `emerges_from` inverse link only if the nerve file names the nucleus; otherwise text only).

### 8.2 Panels, tree, search, presets
- **Panels:**
  - Part of / Parts
  - Lies against (grouped by layer)
  - Nerves emerging
  - Depth ("Inside: …")
  - Functions
  - Clinical note
- **Tree:**
  - Brain: cerebrum → lobes (per side) → gyri and sulci; deep structures; cerebellum; brainstem.
  - Spinal cord.
  - Meninges.
  - Eye (per side).
  - Ear (per side).
- **Synonyms:** grey matter, white matter, pituitary (already in organs: keep it there, and link it), hippocampus, amygdala, retina, eardrum (tympanic membrane), cochlea.
- **Presets:**
  - "Brain";
  - "Brain in section" (coronal, the neuraxis layer at stop 1, the bones Ghost);
  - "Eye (left/right)";
  - "Ear (left/right)";
  - "Spinal cord in section".

### 8.3 Labels and interaction
- Cortex patches are many and small. Label thinning already caps candidates; check that the brain view at whole-brain zoom shows lobe-level labels (the `brain_division` parents) rather than 126 patch labels. Use `labelPriority`; add a generic "label the parent until zoomed in" rule only if priority alone can't do it, with a test.
- The tree-walk keys (`{` / `}`) work for nerves as for vessels.

### 8.4 Polish
- axe-core on every new UI state; the keyboard pass extended (depth controls per layer, the "Peel to see" button); announcements for the new kinds and links.
- `STATUS.md` and `docs/ADDING-A-SYSTEM.md` updated with what this phase found (multi-layer depth, joins, names tables).
- `docs/HANDOVER-M27.md` for the **landmarks phase**, shaped like the earlier handovers. It should list:
  - every bone landmark name in the content (with `position: null`) and how many can be derived from the meshes;
  - the foramina that nerves and vessels pass through, by name, from the content.

---

## 9. Colours

| Layer | Colour | Decision |
| --- | --- | --- |
| nerves | new pale yellow, near `#e8d27a`, by the test with ΔL\* ≥ 12 against arteries, veins and muscles | D1, M24 checkpoint |
| neuraxis | per-structure natural colours, with the touching-pair rule (ΔE ≥ 8 normal, ΔL\* ≥ 6) on `neuraxis_adjacent_to` pairs | D2, M26 checkpoint |

- If no nerve colour passes, **stop and ask**. Options: accept a named pair below the threshold, or give ghosted nerves a different opacity. Never silently drop a pair check.
- Role tints and patterns don't show on thin tubes. For nerves at a muscle's tiers (when the "Nerve supply" links appear), a nerve in a related set is drawn with the hover brightening (M22) instead of a pattern.

---

## 10. Budgets and performance

| Set | Desktop high | Phone low |
| --- | --- | --- |
| Everything at M23 | 2.72M | over budget; region mode as designed |
| + nerves | ≈ 0.30M | ≤ 40 % of high, measured |
| + neuraxis | ≈ 0.33M | head region ≤ 140k (§6.2) |
| **Everything on** | **≈ 3.35M** | head region with every layer at low **≤ 450k** |

- **M26 bench gate (user):** add bench links for:
  1. every layer solid at high, uncapped (≈ 3.35M);
  2. the same with a section;
  3. "Brain in section" on the phone;
  4. the head region with every layer at low, on the phone;
  5. "Neurovascular: upper limb (left)" on the phone.
- **The budget decision (D7)** follows from links 1 and 2. If links 3–5 miss the display rate on the phone, reduce the neuraxis or nerve low LOD before anything else.
- **Draw calls:** measure the worst case in M26: every layer On, a muscle at tier 2 with antagonists, a nerve at tier 2, the neuraxis ghosted, and a section. It must stay under 20. If it doesn't, first merge the outline batches (generic, proposed in SPEC-circulatory); ask the user only if that isn't enough.
- **Load:** a lazy layer's chunks show within 3 s on the PC and 5 s on the phone, measured with the bench links' `?debug` timings.

---

## 11. Milestones

Each milestone gets its `/m<N>/` snapshot. M24's first session does the CLAUDE.md handover: it freezes `m23` and sets `current` to 24, after the user confirms `/m23/` is live (they have).

### M24 — Nerves: mapping, geometry, regions, colour
- [ ] The handover; a list of mismatches between this spec and HANDOVER-M23.
- [ ] D8: the new startup ceiling; compact the ID index first if needed.
- [ ] Nerve mapping, the defect table, `nerve-parents.json`, the missing-nerve IDs (D3). **Report back.**
- [ ] Nerve build, chunked, with the low LOD measured.
- [ ] The cranial cavity and vertebral canal regions; perineum admits. **Region checkpoint** with the golden change list (D5, D6).
- [ ] The nerve colour by the extended test. **Colour checkpoint** (D1).

### M25 — Nerves: relationships, content, nerve supply
- [ ] Edge types, tier rules (nerves).
- [ ] Innervation seeds and the alias table, with the before/after match report.
- [ ] Content (pilot, then batches); validation; synonyms; panels, tree, presets.
- [ ] D9: "Nerve supply" on muscle panels, a golden change for approval.

### M26 — Brain, cord, eye, ear: mapping, geometry, visibility
- [ ] Mapping, the names table, the lobe table, the brainstem joins. **Report back.**
- [ ] Nesting measured; holes closed where they aren't openings; build; the AO check.
- [ ] Generic multi-layer depth peel; the "Peel to see" button; the buried-part e2e sweep.
- [ ] **Visibility checkpoint** (§6.3) and **colour checkpoint** (D2).
- [ ] Neuraxis adjacency, and its report.
- [ ] **Bench gate** (§10) and the D7 decision; the worst-case draw calls.

### M27 — Brain, cord, eye, ear: content, panels, polish
- [ ] Tier rules (neuraxis); the M25 `emerges_from` entries that waited for neuraxis IDs, validated.
- [ ] Content (pilot, then batches); panels, tree, search, presets; labels at whole-brain zoom.
- [ ] Sections through the brain, cord and eye; the hole report updated.
- [ ] Accessibility, keyboard, announcements.
- [ ] `STATUS.md`, `ADDING-A-SYSTEM.md`; `docs/HANDOVER-M27.md` for the landmarks phase.

---

## 12. Open questions (defaults apply until answered)

| Question | Default |
| --- | --- |
| D1–D9 | Their recommendations (§0) |
| Separate "Sense organs" layer | No, unless the M26 draw-call worst case is ≤ 17 and the user asks |
| Brainstem halves | Joined, unless the seam shows |
| Cortex patches on lobe boundaries | Standard atlas assignment; QUESTIONS if atlases disagree |
| Nerve selection if triangles force a cut | Propose by name; ask |
| Zonular fibres (68k triangles in the source) | Keep, decimated hard |
| Semicircular canals | No-mesh IDs with brief entries |

---

## 13. Working rules for Claude Code

Everything in `CLAUDE.md`, `docs/WORKFLOW_NEW.md` and the earlier specs applies. In addition:

- **Follow `docs/ADDING-A-SYSTEM.md`**, and note every gap. M27 fixes the doc.
- **Generic first:** multi-layer depth, the brightness rule per layer pair, the "Peel to see" button, and any labelling rule. Each one is built and tested generically, then used.
- **Checkpoints are real stops:**
  - M24: the mapping report, regions, colour.
  - M25: the nerve-supply golden change.
  - M26: the mapping report, the visibility rule, colour and the bench gate.

  Prepare the pictures and lists, then wait for the user. Work that doesn't depend on a pending checkpoint may continue.
- **The goldens are the contract.** Only the changes listed in §2.2 are expected, each listed for approval.
- **Content fan-out:** pilot one batch, check it in full, fix the brief, then run waves of at most 3. Record the subagent tokens per wave. Spot-check at least 3 files per batch against the seeds and standard anatomy.
