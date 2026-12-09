# Anatomy Viewer — Lymphatic and Cardiovascular Spec (M20–M23)

This phase adds two systems:
- **Lymphatic** (collection 6): lymph nodes, spleen, thymus, tonsils.
- **Cardiovascular** (collection 5): the heart, the arteries and the veins.

The nervous system, brain, eye and ear come in the next spec.

This spec extends `SPEC (2).md`, `SPEC-musculoskeletal.md`, `SPEC-platform.md` and `SPEC-organs.md`, and wins over them where they conflict. The references:
- `STATUS.md` for every field, file and command;
- `docs/HANDOVER-M19.md` ("HANDOVER §n") for the measurements this spec relies on;
- `docs/ADDING-A-SYSTEM.md` for the steps;
- `docs/WORKFLOW_NEW.md` for how to work.

**Decisions already made by the user:**
- **Order:** lymphatic first (small: it proves a third system and gives the stomach its spleen neighbour), then the heart and vessels.
- **Vessel selection:** HANDOVER §6 **rule B**, by name and not by radius (599 curves), plus an explicit keep-list.
- **Male-genital vessels** are excluded, as the male organs were.
- **Vessels and nerves get written links** (supplies, drains, branches) instead of measured "lies against" neighbours.
- **The heart is one structure made of its parts**, selected like the lungs. Its gaps (two missing leaflets, no pericardium, open chambers) are reported, not hidden.
- **Short entries for minor structures** (§6.1): lymph nodes and minor vessels get brief content; major structures get full entries.
- **Budgets:** the desktop budget is 2.0M (M19 DJ). Every M19 bench ran at the display's rate on the PC and the iPhone, so the ceiling is unmeasured; this spec measures it (M21 gate).

---

## 1. Goals and non-goals

### Goals
1. **Lymphatic system**: lymph nodes, spleen, thymus and palatine tonsils, with measured neighbours (closing QUESTIONS 155: stomach ↔ spleen).
2. **Cardiovascular system**, in three layers:
   - the heart as parts;
   - arteries;
   - veins (with the dural sinuses and plexuses);
   - all wired by written branching, continuation, drainage and supply links.
3. **The first real region-chunked layers**: arteries and veins load only the coarse regions in view.
4. **Thin-structure interaction**: tubes 1–5 mm wide must be easy to click and label, on a phone too.
5. **Region membership that works for structures running through walls, limbs and cavities** (closes QUESTIONS 140).
6. **Blood supply and drainage shown on the structures they serve.** Organ, muscle and bone panels gain "Blood supply" and "Venous drainage" sections, approved as a golden change (M23).
7. **Brief content entries**, generic, for any kind.

### Non-goals
- Nerves, brain, spinal cord, eye, ear (next spec).
- Lymphatic vessels and the thoracic duct (not in the source; HANDOVER §6).
- The pericardium and the two missing valve leaflets (not in the source).
- Blood-flow animation, pressure or any physiology.
- Reproductive vessels.

---

## 2. Hard rules

1. **The platform contract.**
   - Everything system-specific lives in `src/systems/lymphatic/**` and `src/systems/cardiovascular/**`, their content folders and their `build.json` files.
   - The registry isolation allowlist stays empty.
   - Platform extensions (§5, §6.1, §7) are generic and tested on an existing layer or the fixture as well.
2. **Goldens.**
   - Existing IDs' entries don't change in M20–M22.
   - The **one planned change** is M23's supply and drainage sections on existing panels. It is listed entry by entry for the user's approval.
   - Any other change to an existing entry is a bug.
   - New IDs' entries are written with the user's approval, as before.
3. **No regression** with the new layers Off: frame rate, draw calls, load times.
4. **Main chunk:** the new ceiling is **+15 kB gzipped over M19's 504.7 kB** (519.7 kB). The ID index grows with every ID. If it would pass the ceiling, compact the index format first (generic, with a test) rather than raising the ceiling.
5. **No invented anatomy** (CLAUDE.md ground rules):
   - Supply and drainage links are seeded from names by script and confirmed per item.
   - Anything uncertain goes to QUESTIONS (the next is 160).
   - Measured neighbours come from geometry only.
6. **Subagents**: use them only for the content fan-outs in §6.2, under WORKFLOW_NEW's cost rules:
   - 30–50 items per batch, at most 3 at once;
   - pilot one batch first;
   - record the tokens.

   Mapping is done by scripts in the main session.

---

## 3. Systems, layers and kinds

| System | Layer | Code | Kinds | Default | Chunking |
| --- | --- | --- | --- | --- | --- |
| `lymphatic` | `lymph_nodes` ("Lymphatic") | new letter | `lymph_node`, `lymphoid_organ` | Off | single |
| `cardiovascular` | `heart` ("Heart") | new letter | `heart`, `heart_part` | Off | single |
| `cardiovascular` | `arteries` ("Arteries") | new letter | `artery` | Off | **region** |
| `cardiovascular` | `veins` ("Veins") | new letter | `vein` | Off | **region** |

### Kinds
- **`lymph_node`**: one ID per node group, as the source has them (about 100 groups, sided). Bracketed (inconstant) names keep their ID; the panel shows an "Inconstant" badge.
- **`lymphoid_organ`**:
  - the spleen;
  - the thymus, as a no-mesh parent with its two lobes as parts (`parentOf`, nested selection, `partType: lobe`);
  - the palatine tonsils.
- **`heart`**: one no-mesh parent, `heart`, drawn as its parts.
- **`heart_part`**: the 4 chambers, 4 papillary muscles and 10 valve leaflets in the source.
  - `partType`: `chamber`, `papillary_muscle`, `leaflet`.
  - Each leaflet records its valve (`valve: mitral | tricuspid | aortic | pulmonary`). The tree groups leaflets by valve.
  - The misfiled "Posterior leaflet of left atrioventricular valve" goes to the mitral valve (QUESTIONS entry).
  - **No-mesh IDs for the missing parts:** the anterior leaflets of the mitral and tricuspid valves, and the missing left-ventricle papillary muscle. Each has content and a "No 3D model" note.
- **`artery`**, **`vein`**: one ID per named curve segment kept by rule B. Mesh vessels go to their layer by name:
  - the pulmonary trunk → arteries;
  - the basilar venous plexus, cavernous sinuses and dural sinuses → veins;
  - the anterior communicating artery → arteries.
  - Pulmonary arteries are arteries and pulmonary veins are veins (the layer is the vessel type, not the blood's oxygen).
- `PART_TYPES` is one list across systems (HANDOVER §2): `lobe` already exists for the lungs, so reuse it; new part types need new IDs.

**Excluded, with reasons in the mapping:**
- the 10 male-genital vessels;
- the 4 garbled-name objects (§4.2);
- the 41 fine-set curves of rule B (kept as a list, for a later "fine vessels" option);
- lettering (`.g` meshes), anchors (`.j`) and labels (`.t`).

---

## 4. Source, mapping and geometry

### 4.1 Lymphatic (M20)
- `src/systems/lymphatic/mapping/generate_lymph_ids.py` → `content/lymph-ids.json`, `assets/mapping/lymph-to-id.json`.
- All 164 meshes are closed (HANDOVER §6).
- **Budget:** high 70k, low 25k, from 128k at source. The nodes are blobs, so decimate them hard. Keep the spleen's and the thymus's shape. The spleen is already coarse (1,330 triangles), so don't decimate it.
- AO per object.

### 4.2 Cardiovascular mapping (M21)
`src/systems/cardiovascular/mapping/generate_vessel_ids.py` → `content/vessel-ids.json`, `assets/mapping/vessel-to-id.json`, with `map`, `missing`, `excluded` and `policies`.

- **Classes:** artery, vein or "other", using the spike's name rules (`CLASS_RULES`). The 3 "other" curves are decided by name, each one a table entry.
- **Sides**, three mappings to `_left` / `_right` (HANDOVER §6):
  1. the `.l` / `.r` suffix;
  2. the `Left …` / `Right …` prefix;
  3. "of left/right <organ>" (as the organs' bronchi do).

  A name with both a prefix and a suffix (`Right testicular artery.r`) takes the suffix. Excluded anyway.
- **Defect table**, each entry with a QUESTIONS number:
  - **garbled names:** `????????`, `?x.l`, `?x.r`, and `Inferior vein of left ventricle (//Posterior '')`. Excluded, unless the geometry identifies them; if it does, name them in the table with the reason.
  - **children parented under the opposite side:** `Anterior cerebral artery.l`, `Obturator artery.l`. Side by name and x, never by parent.
  - **spellings that differ between sides:** (M2) vs (M2-segment), (M3 segment) vs (M3-segment). One canonical name.
  - **vessels with one side only:** `Descending branch of lateral circumflex femoral artery`. Kept on that side; the other side's ID is `missing` with content and a "No 3D model" note.
- **Rule B plus the keep-list:**
  - The script applies rule B and writes the kept list.
  - `content/vessels/keep.json` can add back any excluded curve, with a reason.
  - The default keep-list adds **nothing**. Rule B already keeps the coronaries, the central retinal arteries and the named brain arteries.
- **Branching from the source:** the parent chain in the source is a strong hint for `branch_of` (§5.1).
  - The script writes `assets/mapping/vessel-parents.json`: each kept vessel, its source parent and both sides' parents.
  - Content uses it as a **seed**. It is confirmed per item and never copied blindly (the source has misparented children).

### 4.3 Heart mapping and the report-back (M21)
- Map the 17 meshes per §3.
- **Report back before content**, with screenshots:
  1. the heart from the front and the left;
  2. a coronal section through the chambers, showing the open shells;
  3. the 10 leaflets grouped by valve.

  Also list:
  - the open-edge loops per chamber (are they orifices, or gaps?);
  - the 3 missing parts.

  The user decides whether the open shells are acceptable as they are (default), or whether the chambers' orifices should be capped in the build (`holeMaxEdges` per layer exists). Capping must never close a real orifice.

### 4.4 Curve LODs (generic, M21)
- Extend the `curves` block in `build.json` so it may be set **per LOD**:

  ```json
  "curves": { "high": { "sides": 8, "maxAngle": 10 }, "low": { "sides": 6, "maxAngle": 20 }, "cap": 10000, "fillCaps": true }
  ```

  The old single-block form stays valid; the organs' files must not change (parity).
- **Starting targets:**

  | Layer | High | Low | Notes |
  | --- | --- | --- | --- |
  | arteries | measured at 8 sides / 10° | measured at 6 / 20° | about 0.48M high at source rules; low unmeasured |
  | veins | the same | the same | about 0.26M high |
  | heart | 60k | 20k | from 113k at source. Leaflets are thin: protect them with a `weights` floor |

  Write the measured totals into the M21 report. If a layer's low LOD is over about 40 % of its high, tune `maxAngle` (never below 6 sides).

### 4.5 Region chunking, for real (M21)
- Arteries and veins use `"chunking": "region"`: one file per coarse region per LOD, each structure stored once in its home region (STATUS §11, `split-regions.ts`).
- **What must be true:**
  - the region view of the left upper limb fetches only that limb's chunks (plus any chunk holding one of its members);
  - the whole-body view fetches all of them;
  - the batches stay **one per layer**, with chunks merged into the layer's batch, so draw calls don't grow per chunk;
  - picking, outlines, sections and the governor work across chunks.
- The fixture's chunk tests stay.
- Add e2e tests on the arteries:
  - a region view and the bytes fetched;
  - turning on the whole body afterwards.

---

## 5. Regions (M20 for the rules, M21 for vessels)

QUESTIONS 140 is decided by doing all three of HANDOVER §5's options, in this order:

1. **Cavity precedence (generic, M20).** In membership, when a structure passes the share test in a cavity region **and** a wall or limb region that both admit its system, the cavity wins and the wall or limb is dropped.
   - A region declares itself a cavity with `cavity: true` in `regions.json`; the 7 cavity regions get it.
   - This only affects systems admitted to both, so no existing membership changes. `golden/regions.json` must match for every existing ID.
2. **Centreline membership for curve-built structures (generic, M21).**
   - The build's curve stage writes each curve's centreline samples (every 5 mm, plus the ends) to the layer's manifest.
   - Membership uses those samples instead of mesh vertices for curve-built IDs, so a tube's radius can't spill it into a neighbouring box.
   - **The organs' 39 curve-built ducts switch to centreline samples too.** Their membership may change; list every change for the user's approval as a golden change. Expect few.
3. **Refit `shoulder_{side}`, only if 1 and 2 aren't enough.**
   - After 1 and 2, re-measure the 22 lung and heart vessels HANDOVER §5 names.
   - If any is still in `shoulder_{side}` at ≥ 15 %, trim that box against the pleural cavities (as M16 CR did with the pleural floor) and re-run the bone goldens. They must not change, apart from any approved difference.

**Admits:**
- Every region gains `lymphatic` and `cardiovascular` in `admits`, except `perineum`, which stays musculoskeletal only (user, M16 CS).
- Cavities keep `organs` and add the two new systems.

**Long vessels:** a vessel belongs to every region it reaches by the share rule (the aorta: mediastinum, abdominal cavities, retroperitoneum). A region view shows the part of the trunk that's drawn in its chunks, which is the whole vessel if its home chunk is loaded. That's accepted. Don't cut vessels by region.

---

## 6. Content

### 6.1 Brief entries (generic, M20)
- A kind may allow two body lengths:

  ```ts
  bodyWords: { full: { min: 40, max: 80 }, brief: { min: 12, max: 35 } }
  ```

  Each file declares `entry: brief | full`.
- The old `{ min, max }` form stays valid; existing kinds don't change.
- The panel shows a brief entry's body without the "Functions" list, unless one is given.
- Validation checks the right range.

### 6.2 Who gets which, and how it's written
| Kind | Entry | Written | How |
| --- | --- | --- | --- |
| lymphoid_organ, thymus lobes | full | about 6 | main session |
| lymph_node | **brief** | about 55 (left and midline) | `content-writer`, 2 batches (pilot first) |
| heart, heart_part (incl. no-mesh) | full | about 20 | main session |
| artery, vein: **major** | full | see the rule below | `content-writer` |
| artery, vein: the rest | **brief** | the remainder | `content-writer` |

- **Major vessels**, marked by the mapping script:
  - every vessel that arises from or opens into the heart;
  - every vessel the source parents five or more branches to;
  - every vessel whose name names an organ it supplies;
  - plus `content/vessels/major.json` (additions with reasons).
- **Expect:** about 330 left and midline vessel files. That's about 7–8 batches of 40–50, run in waves of 3 after the pilot.
- Write the right side with `content:mirror`.

**Front matter beyond the shared fields** (`id`, `name`, `latin`, `commonName`, `side`, `kind`, `clinicalNote`, `reviewed: false`, `entry`):

| Kind | Fields |
| --- | --- |
| lymph_node | `group` (cervical, axillary, …), `drainsFrom` (structures and/or region keys), `inconstant` |
| lymphoid_organ | `parts`, `functions` |
| heart_part | `partType`, `valve?`, `functions` |
| artery | `branchOf`, `continuesAs?`, `arisesFrom?` (a chamber), `supplies` (structures), `functions?` |
| vein | `tributaryOf`, `continuesAs?`, `opensInto?` (a chamber), `drains` (structures), `functions?` |

### 6.3 Supply and drainage seeds
- `scripts/vessels/seed-links.ts` matches vessel names against every existing ID's name: the 139 vessels that name an organ (HANDOVER §6), plus muscles and bones named in vessel names ("superior gluteal artery" → gluteus).
- It writes `assets/build/vessel-link-seeds.json` with a confidence per pair.
- The brief and full writers **start from the seed and confirm each link**. Every link written must be a structure the writer can name from standard anatomy. If unsure, leave it out and add a line to the batch's questions file.
- Validation fails on any `supplies` or `drains` target that doesn't exist.

---

## 7. Relationships (M20 lymphatic, M22 cardiovascular)

### 7.1 Edge types
All IDs are new. Labels must not collide with existing labels.

| System | ID | Label (inverse) | Sym. | From |
| --- | --- | --- | --- | --- |
| lymphatic | `part_of_lymphoid_organ` | lobe of (has lobe) | no | `parts` / `parent` |
| lymphatic | `drains_lymph_from` | drains lymph from (lymph drained by) | no | `drainsFrom` (structures or regions) |
| lymphatic | `lymph_adjacent_to` | lies against (lymphoid) | yes | `npm run adjacency` (4 mm, 5 %, as the organs) |
| cardiovascular | `part_of_heart` | part of heart (has heart part) | no | the ID table (system `sources`) |
| cardiovascular | `branch_of` | branch of (gives off) | no | artery `branchOf` |
| cardiovascular | `tributary_of` | tributary of (receives) | no | vein `tributaryOf` |
| cardiovascular | `continues_as` | continues as (continuation of) | no | `continuesAs` |
| cardiovascular | `arises_from` | arises from (gives rise to) | no | artery `arisesFrom` (a chamber) |
| cardiovascular | `opens_into` | opens into (receives blood from) | no | vein `opensInto` (a chamber) |
| cardiovascular | `supplies` | supplies (supplied by) | no | artery `supplies` |
| cardiovascular | `drains_blood_from` | drains (drained by) | no | vein `drains` |
| cardiovascular | `heart_adjacent_to` | lies against (heart) | yes | `npm run adjacency`, heart layer only |

- **Adjacency:** the lymphatic and heart layers are adjacency sources with the existing rule. **Arteries and veins are not** (user decision: written links instead).
- **Edges to region nodes:** `drains_lymph_from` may point to a body region key ("drains the upper limb"), because regions are graph nodes. Add a test that a region-target edge compiles and shows as a link that focuses the region.

### 7.2 Tier rules
| Kind | Tier 1 | Tier 2 |
| --- | --- | --- |
| lymph_node | what it drains (`drains_lymph_from`) | + `lymph_adjacent_to` (every On / Ghost layer) |
| lymphoid_organ | its lobes + `lymph_adjacent_to` within lymphatic and organs | + `lymph_adjacent_to` on every layer + the vessels that supply or drain it (when the cardiovascular layers are On) |
| heart | the vessels that arise from or open into its chambers | + the coronary vessels (`supplies` / `drains_blood_from` the heart or its parts) + `heart_adjacent_to` |
| heart_part | its siblings in the same valve or chamber group + vessels connected to it | + `heart_adjacent_to` |
| artery | the parent it branches from, its direct branches, and continuation both ways | + **the whole downstream tree** (transitive `branch_of` inverse and `continues_as`) + everything it and its tree supply |
| vein | the vein it is a tributary of, its direct tributaries, and continuation both ways | + **the whole upstream tree** (transitive) + everything it and its tree drain |

- Wording: "Show branches" / "Show territory" for arteries; "Show tributaries" / "Show drainage area" for veins.
- The transitive steps exist (M17 CU).
- **Cap check:** the aorta's tier 2 is most of the arterial tree. That's correct, but confirm it renders inside the draw-call budget.

### 7.3 Supply and drainage on existing panels (M23, golden change)
- Organ, muscle and bone kinds gain two panel sections, **"Blood supply"** (inverse `supplies`) and **"Venous drainage"** (inverse `drains_blood_from`). Both are hidden when empty.
- They are **not added to tier rules** for existing kinds in this phase. Only the panels change.
- List every changed `panels.json` entry for the user's approval.

---

## 8. Interaction for thin structures (M22, generic)

1. **Picking tubes.**
   - For curve-built structures, picking adds a screen-space tolerance along the centreline: the nearest centreline within **8 px (mouse) / 20 px (touch)** of the pointer wins, if nothing solid is nearer in depth.
   - Use the centreline samples from §5.2. Test it on the organs' ducts too.
2. **Hover and outline:** the 1.5 px hover outline is hard to see on a 1 mm tube. For curve-built structures, hover also brightens the tube. A tint, not a new draw call.
3. **Labels:** a long vessel's label anchors at the visible centreline sample nearest the middle of its visible run, not at a fixed point. Generic, behind a `labelAnchor: "centreline"` kind option.
4. **Tab cursor:** walking hundreds of vessels one by one is useless. With a vessel focused, `[` and `]` still jump layers, and new keys `{` / `}` walk up and down the branching tree (parent, first child). These must be announced.
5. **Sections:** tubes have closed ends (`fillCaps`), so cut faces cap. Confirm on the aorta and the venae cavae.

---

## 9. Colours (M20, M22)

| Layer | Colour | Source |
| --- | --- | --- |
| lymph_nodes | `#afb4c8` | future-colours.json |
| arteries | `#734164` | future-colours.json |
| veins | `#1450af` | future-colours.json |
| heart | **new**, chosen by the registry-driven colour-vision test | start from a dark muscle red, e.g. `#8c3a3a`, and move by the smallest passing step |

- If no heart colour passes against every layer it can meet, stop and ask the user (options: reuse the organs' colour and move the heart into the organs system, or accept a named pair below ΔE 8). Never silently drop or `neverWith` a pair to make the test pass.
- Colour-by-region already pauses while a non-musculoskeletal layer is drawn (M17).
- Record the heart's colour in future-colours.json's successor (the shipped descriptors are now the record).

---

## 10. Budgets and performance

| Set | Desktop high | Phone low |
| --- | --- | --- |
| Everything at M19 | 1.81M | 543k |
| + lymphatic | 70k | 25k |
| + heart | 60k | 20k |
| + arteries and veins (rule B, 8 sides) | ≈ 0.74M | measured in M21 |
| **Everything on** | **≈ 2.68M** | over the phone budget, as designed |

- **The M21 gate (user bench):**
  - Add bench links for:
    1. every layer solid at high, uncapped (about 2.68M);
    2. the same with a section;
    3. the left upper limb with every layer, on the phone at low;
    4. "Thorax with heart and great vessels" on the phone.
  - If the PC holds the display's rate on 1 and 2, **raise the desktop budget to 3.0M**. Otherwise keep 2.0M and let the governor cap.
  - The phone budget stays 450k. Links 3 and 4 must fit at low; if they don't, reduce the curve LOD (§4.4) before anything else.
- **Draw calls:** 10 layers now, each with a solid and a ghost batch.
  - Measure the worst case in M22: every layer On, a muscle at tier 2 with antagonists, a section, and an artery at tier 2.
  - The budget stays under 20. If that view exceeds it, propose merging the outline batches before asking the user to raise it.
- **Load:** a lazy layer's region chunks must show within 3 s on a real PC and 5 s on the phone (unmeasured so far; measure with `?debug` timings in the M21 bench links).

---

## 11. Milestones

Each milestone gets its `/m<N>/` snapshot. **M20's first session freezes `m19`** in `deploy/pages.json` and sets `current` to 20 (CLAUDE.md handover), after the user confirms `/m19/` is live.

### M20 — Lymphatic, brief entries and region rules
- [ ] The M19 freeze and handover. Delete `.claude/agents/mesh-auditor.md` and `verifier.md` if still present.
- [ ] Generic brief entries (§6.1) with tests; existing kinds unchanged.
- [ ] Generic cavity precedence (§5.1); `golden/regions.json` unchanged.
- [ ] The lymphatic mapping, build, descriptors, edges, adjacency (stomach ↔ spleen found), region-target edges, content (the `content-writer` pilot and batches), panels, tree, search, colour.
- [ ] New goldens approved.

### M21 — Cardiovascular geometry
- [ ] The vessel and heart mapping, with the defect table and QUESTIONS entries; `vessel-parents.json`; `keep.json`; `major.json`.
- [ ] **Heart report-back** (§4.3), with the user's decision on the open shells.
- [ ] Curve LODs per LOD (generic); centreline samples in the manifests; organs' parity.
- [ ] Arteries and veins built and region-chunked; heart built.
- [ ] Centreline membership (generic); the organs' duct changes approved; the shoulder re-measured and refitted only if needed (§5.3).
- [ ] **User bench gate** (§10) and the budget decision.

### M22 — Cardiovascular relationships, content and interaction
- [ ] Edge types, tier rules, the heart's adjacency.
- [ ] Link seeds (§6.3); content written (pilot, then waves); validation; synonyms (aorta, vena cava, jugular, carotid, saphenous, portal vein).
- [ ] Panels, tree (arteries and veins grouped by region, then by trunk; the heart by chambers and valves), search, presets ("Heart", "Heart and great vessels", "Arteries of the upper limb (left/right)", and the same for the lower limb).
- [ ] Thin-structure interaction (§8): picking tolerance, hover brightening, centreline labels, tree-walk keys.
- [ ] Heart colour; colour-vision test.
- [ ] The worst-case draw-call measurement.

### M23 — Supply on existing panels, and polish
- [ ] "Blood supply" and "Venous drainage" sections on organ, muscle and bone panels; the golden change listed and approved.
- [ ] axe-core on every new UI state; keyboard pass (tree walk, picking by keyboard); announcements for the new kinds and links.
- [ ] Sections through the heart and great vessels; the hole report updated.
- [ ] `STATUS.md` and `docs/ADDING-A-SYSTEM.md` updated with what this phase found (chunking, centreline data, brief entries, cross-system panel sections).
- [ ] `docs/HANDOVER-M23.md` for the nervous system spec, with the same shape as HANDOVER-M19.

---

## 12. Open questions (defaults apply until answered)

| Question | Default |
| --- | --- |
| Open heart chambers in a section | Accept as they are; report the loops (§4.3) |
| Cap the chambers' non-orifice gaps in the build? | Only if the M21 report shows gaps that aren't orifices, with the user's approval |
| Keep-list additions beyond rule B | None |
| Lymph nodes with bracketed (inconstant) names | Keep them, with an "Inconstant" badge |
| Vessels cut by region in region views? | No: a vessel is drawn whole when its home chunk loads |
| Heart colour, if none passes | Ask the user; never drop a pair check |
| QUESTIONS 156–159 | Their defaults stand |

---

## 13. Working rules for Claude Code

Everything in `CLAUDE.md`, `docs/WORKFLOW_NEW.md` and the earlier specs applies. In addition:

- **Follow `docs/ADDING-A-SYSTEM.md`** for both systems, and note every gap it has. M23 fixes the doc.
- **Generic first:** brief entries, cavity precedence, centreline data and membership, per-LOD curves, real chunking, thin-structure picking and labels, region-target edges. Each one is built and tested generically, then used.
- **Report back** after the heart mapping (§4.3), and at the M21 bench gate.
- **The goldens are the contract.** The only planned changes to existing entries are §5.2's duct memberships (M21) and §7.3's panel sections (M23), each listed for approval.
- **Content fan-out:** pilot one batch, check it in full, fix the brief, then run waves of at most 3. Record the subagent tokens per wave in the plan. Spot-check at least 3 files per batch against `vessel-link-seeds.json` and standard anatomy.
