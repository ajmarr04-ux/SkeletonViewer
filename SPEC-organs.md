# Anatomy Viewer — Organs Spec (M16–M19)

This phase adds the **first non-musculoskeletal system: the organs** (respiratory, digestive, urinary and endocrine). It also adds **cross-sections**, which become useful once there are organs to cut through. It is the first real test of the platform: the organs must go in by following `docs/ADDING-A-SYSTEM.md`, with no edits to app code outside `src/systems/**`. The only exceptions are the platform extensions this spec names (§4.4, §5, §8).

It extends `SPEC (2).md`, `SPEC-musculoskeletal.md` and `SPEC-platform.md`, and wins over them where they conflict. `STATUS.md` is the reference for every field, file and command named here. Work by `docs/WORKFLOW_NEW.md`.

**Scope decisions already made by the user:**
- **Neutral body.** The source is male only. Reproductive organs are left out.
- **The heart goes with the vessels spec.** The source keeps it in collection 5 with the vessels, so it isn't in scope here.
- **Spleen, thymus and tonsils are lymphoid** (collection 6). They go with the lymphatic system, not here.

---

## 1. Goals and non-goals

### Goals
1. An **Organs** system with two layers, **Organs** and **Membranes** (§3), built from Z-Anatomy collection 8 by the existing pipeline.
2. **Organs made of parts** use the existing nested selection: a lung made of lobes, the liver of segments, the colon and the pharynx of their parts.
3. **Organ relationships** as new edge types: parts, airway and duct branching, drainage, continuity along the gut and airway, membranes covering organs, and **neighbours computed from the geometry**, including neighbouring bones and muscles.
4. **Body regions that understand cavities:** new fine regions for the chest and abdominal cavities, and a rule that keeps organs out of "wall" regions and muscles out of "cavity" regions.
5. **Cross-sections:** a cutting plane through every layer, with filled cut faces.
6. **A curve stage in the pipeline:** the 44 curve objects in collection 8 are rebuilt with M15's spike rules at 8 sides. The vessels and nerves specs reuse the same stage.

### Non-goals
- Heart, vessels, nerves, lymphoid organs, skin, reproductive organs.
- Blood supply, drainage and innervation of organs. These come with the vessels and nerves specs, as edges from those systems.
- Any change to musculoskeletal content, tiers or panels. Their goldens must not change (§2).

---

## 2. Hard rules

1. **The platform contract.** Everything organ-specific lives in `src/systems/organs/**`, `content/organs/`, `content/membranes/` and the organs' `build.json` files. `tests/registryIsolation.test.ts` must keep its empty file allowlist.
2. **Platform extensions are generic.** The region `admits` rule (§5.2), the curve build stage (§4.4), the adjacency script (§6.3) and cross-sections (§8) know nothing about organs. Each is proven on the existing layers or the fixture as well.
3. **The musculoskeletal goldens don't change.** Every existing ID's entry in `tiers`, `panels`, `urls`, `search`, `tree` and `regions` stays identical. New IDs' entries are written only with the user's approval (`npm run golden`). The one expected difference is search: musculoskeletal queries may now also find organs. Any such change to an existing query's top 10 is listed for the user's approval.
4. **No regression** in frame rate, draw calls, load times or main-chunk size with the organ layers Off. Main chunk growth is at most +15 kB gzipped over M15's 494.5 kB.
5. **No invented anatomy** (CLAUDE.md ground rules). Neighbour edges come from measured geometry, never from memory.
6. **Subagents: none planned.** Collection 8 has 121 geometry objects, so mapping and content stay under `WORKFLOW_NEW.md`'s threshold. Use them only if the final ID count passes 150, and pilot first.

---

## 3. Systems, layers and kinds

**System `organs`** ("Organs"), with two layers:

| Layer | Code | Holds | Default | Why separate |
| --- | --- | --- | --- | --- |
| `organs` | pick an unused letter in M17 | Organs, organ parts, ducts and airways, endocrine glands | Off | The main layer |
| `membranes` | pick an unused letter in M17 | Pleura, greater and lesser omentum, mesocolon | Off | They wrap the organs (the pleura alone is 112k triangles). As their own layer, Ghost shows the organs through them and Off removes them. |

The organ systems (respiratory, digestive, urinary, endocrine) are **groups in the tree and presets, not layers**. Layers need distinct colours, and the palette has no room for four more (STATUS §10).

**Kinds** (final list confirmed in M16, after mapping):

| Kind | Layer | Examples | Notes |
| --- | --- | --- | --- |
| `organ` | organs | stomach, kidney, trachea, liver, lung, colon, pharynx | May be a **parent with no mesh** (lung, liver, colon, pharynx), drawn as its parts, like the 58 muscle parents |
| `organ_part` | organs | lung lobes, liver segments I–VIII, ascending colon, nasopharynx, renal pelvis, taeniae coli | `parentOf` nested selection from `organ`; `partType` e.g. `lobe`, `segment`, `portion`, `layer` |
| `duct` | organs | main, lobar and segmental bronchi, bile duct, pancreatic duct, ureter | Label "Duct or airway" |
| `gland` | organs | thyroid, parathyroids, suprarenals, pineal, adeno- and neurohypophysis | |
| `membrane` | membranes | pleura, greater omentum, lesser omentum, mesocolon | |

**IDs with no mesh**, so the gut and airway read as complete. They have content and a "No 3D model" note, like the wisdom teeth:
- `ileum`, `rectum` and `anal_canal`, which are missing from the source (REPORT-body-systems).
- Whole-organ parents with no mesh of their own: the lungs, liver, colon and pharynx.

**Excluded, with reasons in the mapping:**
- Male genital organs.
- The urethra (its shape is male; see §12).
- Lettering meshes (`.g`) and anchor marks (`.j`).
- Anything in collection 8 that turns out to belong to another system, such as vessels. Those are recorded for that system's spec.

---

## 4. Source, mapping and geometry (M16)

### 4.1 Audit
REPORT-body-systems §8 is the audit. M16 adds only what the mapping needs, by script, with no fan-out:
- For each overlapping pair, the overlap: how far apart the surfaces are, and whether one encloses the other. That covers `Liver` against its 8 segments, and `Stomach` against `Mucosa of stomach`.
- Which objects are curves, and what they are.
- Side by name and by x for every object (lobes and segments are single objects; paired glands are split).

Write the results to `assets/audit/REPORT-organs.md`.

### 4.2 Whole-versus-part policies
These are the defaults, written as tables in the mapping script. **Report back** with screenshots before building content.

| Case | Default | If the check fails |
| --- | --- | --- |
| **Liver** = whole mesh + 8 segment meshes, overlapping | Segments are `organ_part`s of a no-mesh `liver`, and the whole `Liver` mesh is excluded | If the segments leave visible gaps or misshape the surface, use the whole mesh as `liver`, keep the segments as excluded, and add a QUESTIONS entry |
| **Stomach** + `Mucosa of stomach` | If the mucosa lies fully inside the wall (no coincident surface), keep it as an `organ_part` (`partType: layer`) of the stomach. Cross-sections will show it. | If the surfaces coincide (z-fighting), exclude the mucosa |
| **Lungs**: 5 lobes, no whole lung | `lung_left` and `lung_right` are no-mesh `organ` parents; each lobe is an `organ_part` | — |
| **Colon** by part, plus 3 taeniae | No-mesh `colon` parent; each part, and each taenia, is an `organ_part` | — |
| **Pharynx**: 3 parts | No-mesh `pharynx` parent with 3 parts | — |
| **Kidney** + **renal pelvis** | `kidney_<side>` is an `organ`; the renal pelvis is its part, if it is a separate mesh | — |
| **Bronchial tree** | Each bronchus is a `duct`, linked by `branches_from` (§6.1) | — |

### 4.3 IDs
`src/systems/organs/mapping/generate_organ_ids.py` (copying `generate_soft_ids.py`) writes `content/organ-ids.json` and `assets/mapping/organ-to-id.json`, with `map`, `merged`, `missing`, `missingNoId` and `excluded`. Use the existing ID conventions: snake_case, `_left`/`_right`, or no side for single organs. Segment codes become words, for example `liver_segment_iv`, `superior_segmental_bronchus_right_lung`.

### 4.4 The curve build stage (generic)
Turn `scripts/blender/rebuild_curves.py`'s rules into a stage of `build_layer.py`, configured in `build.json`:

```json
"curves": { "sides": 8, "maxAngle": 10, "cap": 10000, "fillCaps": true }
```

- Curve objects are rebuilt this way. Mesh objects go through the existing steps.
- It is generic: the vessels and nerves layers will use the same block. Add it to `buildSchema.ts` and `buildConfigErrors`.
- **Parity:** the four existing layers have no curves, so `npm run models:parity` must still pass against the committed files.

### 4.5 Build
Two `build.json` files, one per layer, both `"chunking": "single"`.

| File | High (target) | Low (target) |
| --- | --- | --- |
| organs | 250,000 | 75,000 |
| membranes | 60,000 | 18,000 |

- The source totals about 494k triangles of mesh plus 221k of curve (about 55k after the curve stage), and the pleura and greater omentum alone are 190k. The budgets above come from that.
- Weight decimation so that small structures (parathyroids, segmental bronchi, pineal) keep their detail, and the omentum and pleura lose the most.
- AO per object, as for the soft tissue.
- `check-models` covers both files.
- If the audit shows these targets cost visible quality, propose new ones in the M16 report.

---

## 5. Body regions (M16)

### 5.1 The problem
The 35 fine regions were fitted round bones (STATUS §11). The chest has only `thoracic_wall`, and the abdomen has only `abdominal_wall` and `posterior_abdominal_wall`. By vertex share, every lung lobe would land in `thoracic_wall`, and some in `shoulder_left` (QUESTIONS 140).

### 5.2 `admits`: a generic rule
Add an optional `admits: string[]` (system IDs) to each fine region in `content/regions/regions.json`. Membership (`npm run regions`) only considers structures whose layer's system is listed. When the field is missing, a region admits every system, as today.

| Regions | `admits` |
| --- | --- |
| The walls and limbs: `thoracic_wall`, `abdominal_wall`, `posterior_abdominal_wall`, `back_*`, every upper and lower limb region | `["musculoskeletal"]` (later specs add vessels and nerves) |
| **New cavity regions** (§5.3) | `["organs"]` |
| Head, neck, pelvis and perineum regions | every system (field left out) |

This leaves every existing structure's membership unchanged (rule 2.3: `golden/regions.json` must match), and keeps organs out of the walls and shoulders.

### 5.3 New fine regions
| Coarse | New fine regions |
| --- | --- |
| Thorax | `mediastinum`, `pleural_cavity_left`, `pleural_cavity_right` |
| Abdomen | `abdominal_cavity_upper`, `abdominal_cavity_lower`, `retroperitoneum` |
| Pelvis and perineum | `pelvic_cavity` |

- Volumes are fitted round anchor structures (`fit`, as now). The cavity regions use anchor **organs**, for example the lung lobes for the pleural cavities, and the kidneys and suprarenals for the retroperitoneum. That needs `regions:volumes` to accept anchors from any layer. Check it with `?debug&regions`.
- Region focus on a cavity region shows only organs. Focus on the coarse region (Thorax) shows the walls and the organs together. That's the intended flow: the coarse region for context, the fine one for the organs alone.
- The body map in the picker gets the new regions.
- QUESTIONS 140 (the shoulder box takes thoracic vessels in) stays open for the vessels spec. `admits` already keeps organs out of the shoulder.
- **User checkpoint:** the region list and a screenshot of the new volumes, before membership is written.

---

## 6. Relationships (M17)

### 6.1 Edge types (`src/systems/organs/edges.ts`)
| ID | Label (inverse) | Symmetric | Derived | Authored from |
| --- | --- | --- | --- | --- |
| `part_of_organ` | part of organ (has organ part) | no | no | `parent` / `parts` in organ front matter |
| `branches_from` | branches from (gives off) | no | no | `branchesFrom` in duct front matter |
| `drains_into` | drains into (receives) | no | no | `drainsInto` (bile duct → duodenum, ureter → bladder, pancreatic duct → duodenum) |
| `continuous_with` | continuous with | yes | no | `continuousWith` (pharynx ↔ oesophagus ↔ stomach ↔ duodenum ↔ jejunum ↔ ileum ↔ caecum…; larynx side: trachea ↔ main bronchi) |
| `covers` | covers (covered by) | no | no | `covers` in membrane front matter |
| `adjacent_to` | lies against | yes | **yes** | computed from geometry (§6.3) |

All IDs are new. Labels must not collide with the musculoskeletal labels (tier steps follow labels).

### 6.2 Tier rules
| Kind | Tier 1 — "Show connections" | Tier 2 — "Show neighbours" |
| --- | --- | --- |
| `organ` | its parts + everything `continuous_with`, `drains_into` (both ways), `branches_from` (both ways) | + `adjacent_to` its parts and itself (every layer that is On or Ghost) + the membranes that cover it |
| `organ_part` | its organ's other parts + its own connections (a segmental bronchus serving a lobe arrives through `branches_from` on the bronchus side) | + its `adjacent_to` |
| `duct` | what it branches from, what it gives off (one level), what it drains into | + its whole branching tree (transitive both ways) + `adjacent_to` |
| `gland` | its `adjacent_to` within the organs layer | + `adjacent_to` on every layer |
| `membrane` | what it covers | + the covered organs' `adjacent_to` |

- The final wording goes in each rule's `wording`.
- If a rule needs a step the engine doesn't have (for example "transitive"), add the step to the generic engine (`src/graph/query.ts`) with a unit test, and write a reason in the plan (platform rule: escape hatches need a reason).

### 6.3 Neighbours from geometry: `npm run adjacency`
A generic script, `scripts/adjacency/compute.ts` (with its lib in `scripts/lib/`). It works for any source layer, not just organs.
- For each structure in the **source layers** (the organs layers; set per system in its content half), sample the high-LOD vertices. Then find every structure **in every layer** whose surface lies within **4 mm** of at least **5 %** of those samples (three-mesh-bvh closest point). Both numbers are tunable.
- Write `assets/build/adjacency-organs.json` (edges plus the measured share and minimum distance) and `REPORT-adjacency.md`.
- Add an overrides file (`content/organs/adjacency-overrides.json`), with a one-line reason per entry, like the region overrides.
- Feed the edges in as a system content `source`, like `located_in`.
- **Never** add these edges to musculoskeletal panels or tiers (rule 2.3). They appear on organ panels and organ tiers only. A bone's or muscle's panel shows no organ neighbours in this phase.
- **Sanity checks** in the report: lungs ↔ diaphragm and ribs, kidney ↔ psoas major and quadratus lumborum, liver ↔ diaphragm, stomach ↔ spleen (absent: lymphoid, not built yet), thyroid ↔ trachea. Any expected neighbour that is missing gets a QUESTIONS entry, not an override invented from memory.

---

## 7. Content and UI (M17)

### 7.1 Content
Folders `content/organs/` and `content/membranes/`, with schemas in the layers' `content.ts`. Shared fields are as for every kind: `id`, `name`, `latin`, `commonName`, `side`, `kind`, `clinicalNote`, `reviewed: false`.

| Kind | Extra front matter | Body |
| --- | --- | --- |
| organ | `organSystem` (respiratory, digestive, urinary, endocrine), `parts`, `continuousWith`, `drainsInto`, `functions` | 40–80 |
| organ_part | `partType`, `parent`, `continuousWith?`, `functions` | 20–60 |
| duct | `organSystem`, `branchesFrom`, `drainsInto?`, `continuousWith?`, `functions` | 20–60 |
| gland | `organSystem: endocrine`, `hormones` (a list of names), `functions` | 40–80 |
| membrane | `covers`, `functions` | 40–80 |

- Write the left and midline files; the right side comes from `content:mirror`. Most organs are midline or single, so expect few mirrored files.
- The main session writes the content serially, in sessions of about 40 files.
- Add synonyms: windpipe, gullet, food pipe, large intestine, small intestine, gall bladder, adrenal gland, pituitary gland.

### 7.2 Descriptors
- **Panel sections:** Parts / Part of · Organ system · Continuous with · Branches from / Gives off · Drains into / Receives · Covers / Covered by · Lies against (grouped by layer) · Hormones · Functions · Clinical note.
- **Tree:** an Organs root grouped by organ system → organ → parts. Use an existing builder if one fits (`regionCompartment` keyed on `organSystem`); otherwise add a generic `byField` builder, with a test.
- **Presets:** Organs (organs On, membranes Off); Respiratory, Digestive, Urinary and Endocrine (organs On, isolated as a group); Thorax in section (organs, bones and muscles Ghost, a coronal cut). The last one is added in M18.
- **Search:** fields `name`, `common`, `synonyms`, `latin`. Add the first kind's noun ("organ") as a generic word, as for the other layers.
- **Labels:** organs take label priority over muscles when the organs layer is the focus layer.

### 7.3 Colours
- Organs: `#bea5a5`, from `tests/fixtures/future-colours.json`, with `dim` 0.4.
- **Adopt the rule that future-colours.json depends on:** colour-by-region pauses while any non-musculoskeletal layer is drawn. Put it in `drawnColourMode`, keyed on the system rather than the layer name.
- Membranes: a new colour, chosen in M17 with the registry-driven colour-vision test. Start from a pale cream (for example `#e3d6b4`) and move by the smallest step that passes. Record the result in future-colours.json for the later systems.
- Ducts may use an `organs` shade (`shades.duct`), if it passes the test.

---

## 8. Cross-sections (M18, generic)

A cutting plane through every layer, built into the platform so later systems get it for free.

### 8.1 Behaviour
- **Toolbar "Section"** (also in "More"): Off · Transverse · Sagittal · Coronal · **Match view**, which takes a plane facing the camera.
- A **slider** moves the plane through the bounds of the current body region, or of the whole body. There are also a **Flip** button (which side is removed), and a **Lock to region** toggle (on by default when a region is focused).
- **Filled cuts:** the inside of every cut structure shows as a flat cap in a darker shade of its layer's colour, so solid organs read as solid.
  - **v1:** render back faces in the cap colour. That's cheap, and correct for closed meshes.
  - **Optional, decided after the M18 bench:** stencil capping, for clean caps on open or non-manifold meshes.
  - List the structures that show holes in the cut (non-manifold, per the build reports) in `REPORT-sections.md`.
- Clipping applies to the solid, ghost, outline and patch batches. A label whose anchor is clipped away is hidden.
- **Picking** ignores hits on the removed side.
- Sections combine with layers, isolation, regions, depth peel and Hide. They apply last.
- URL `cut=<t|s|c|v>:<0–1>[:f]`, and for "Match view" the plane is stored too. It's part of the shared state, and Back doesn't step through section moves.
- **Keyboard:** `C` cycles the section modes; `,` and `.` move the plane; `Shift+C` flips it. The slider is labelled and announced: "Section: transverse, 42 % from the top."
- Screenshots include the cut; the legend shows "Section" with the plane's axis.

### 8.2 Implementation notes
- three.js local clipping (`renderer.localClippingEnabled`, `material.clippingPlanes`) on every batch material, the ghost materials included. Cap rendering runs through the shared material (`src/scene/material.ts`), which needs a back-face branch.
- The triplanar role patterns (`src/scene/patterns.ts`) must still line up on cut faces.
- Bench with a section on, on the PC and the iPhone (M19).

---

## 9. Budgets and performance

| | Desktop | Phone |
| --- | --- | --- |
| Musculoskeletal, all on | 1.50 M (unchanged) | 450 k (low, unchanged) |
| Organs + membranes | 310 k high | 93 k low |
| **Everything on** | **1.81 M** | **543 k** |

- **Desktop:** propose raising the governor's desktop budget to **2.0 M**. **Gate in M19:** the user benches the PC with every layer solid (1.81 M). If the median stays at the display's frame rate, raise the budget. If not, keep 1.5 M and let the governor cap the heaviest layers to low.
- **Phone:** unchanged. Turning on organs over a full musculoskeletal view triggers the governor (cap to low, then the region prompt), as designed. A cavity or coarse region must fit: Thorax, with everything at low, must stay under 450k. Check this with the region report's triangle totals.
- Draw calls: two more batches (organs, membranes) plus outlines. Everything on, with a muscle at tier 2 and a section on, must stay under 20.
- Lazy chunks only: the organs' content, search, tree and adjacency edges load when an organ layer is first On, or on the first search keystroke.

---

## 10. Validation and tests

- The existing checks, extended through the registry: `validate-content`, `check-models`, `regions:membership -- --check`, `docs:tables -- --check`, the goldens, the colour-vision test and the registry isolation test.
- **New:**
  - `adjacency -- --check`: the committed file matches a fresh run.
  - Region `admits` unit tests. A fixture region admits only the demo system, and existing memberships are unchanged.
  - Curve-stage tests on a synthetic curve (fixture generator): triangle count by sides, the cap, closed ends.
  - Section tests: picking respects the plane; the URL round-trips; a capped cut is visible on a closed mesh (pixel check under `?debug`).
  - E2E (in the background, logged and grepped, per WORKFLOW_NEW): organs On → click a lobe → lung selected → click again → lobe → Show connections → Show neighbours (diaphragm and ribs appear, if bones and muscles are On) → Back ×3. Section: transverse through the abdomen → click the cut liver → liver segment selected.
- Goldens: approve new IDs' entries; existing IDs unchanged (rule 2.3).

---

## 11. Milestones

Each milestone gets its `/m<N>/` snapshot and the handover in CLAUDE.md (set `current` first).

### M16 — Mapping, geometry and regions
- [ ] Organ audit additions (§4.1) and `REPORT-organs.md`.
- [ ] Mapping script, ID table and mapping file; whole/part policies (§4.2).
- [ ] **Report back:** counts per kind, the liver and stomach decisions with screenshots, the exclusions.
- [ ] Generic curve stage in `build_layer.py`; parity with the committed files; fixture curve test.
- [ ] Both layers built, within budget, passing `check-models`; manifests committed.
- [ ] Region `admits` and the 7 new fine regions with volumes. **User checkpoint** on the list and the volumes.
- [ ] Organs' `located_in`; `golden/regions.json` unchanged for existing IDs.

### M17 — Descriptors, relationships and content
- [ ] System, edges, both layers' runtime and authoring halves, registry lines.
- [ ] Generic `npm run adjacency`, its report and its sanity checks.
- [ ] All content written and validated; synonyms.
- [ ] Panels, tree, presets, search, labels; colours (membranes colour chosen and tested; the colour-by-region pause rule).
- [ ] New goldens approved; existing goldens unchanged.

### M18 — Cross-sections
- [ ] Section modes, slider, flip, lock to region, URL, keyboard, announcements.
- [ ] Clipping on every batch; back-face caps; picking; labels; screenshots; legend.
- [ ] `REPORT-sections.md` (structures with holes in the cut).
- [ ] The "Thorax in section" preset.

### M19 — Polish and measurement
- [ ] **User bench gate:** PC with everything solid (decides the 2.0 M budget); iPhone with Thorax at low; a section on, on both. Use Low Power Mode off on the iPhone if possible (STATUS §12).
- [ ] Stencil capping, only if the bench and the hole report justify it.
- [ ] axe-core on every new UI state; the keyboard pass extended; announcements for organs and sections.
- [ ] `STATUS.md`: the organs system in §2–§5, sections, the new regions; `ADDING-A-SYSTEM.md` updated with anything this phase found missing (the curve stage, `admits`, adjacency).

---

## 12. Open questions (defaults apply until answered)

| Question | Default |
| --- | --- |
| The urethra is male-shaped (it runs through the prostate and penis). Include it? | **Exclude**; revisit with the reproductive organs |
| Liver: segments or the whole mesh? | Segments, unless the M16 screenshots show gaps (§4.2) |
| Stomach mucosa as a part? | Keep it if it doesn't z-fight (§4.2) |
| Adjacency thresholds | 4 mm, 5 % of samples |
| Should bone and muscle panels list neighbouring organs? | **No** in this phase (goldens). Reconsider in the vessels spec, once more systems need it |
| Desktop budget | 2.0 M if the M19 bench holds the frame rate |
| Membranes default | Off (Ghost via the preset) |

---

## 13. Working rules for Claude Code

Everything in `CLAUDE.md`, `docs/WORKFLOW_NEW.md` and the earlier specs' working rules applies. In addition:

- **Follow `docs/ADDING-A-SYSTEM.md` step by step**, and note in the plan every place it was wrong or incomplete. M19 fixes the doc.
- **Generic first.** When the organs need something the platform lacks (`admits`, the curve stage, adjacency, a tree builder, a tier step, sections), build it generically, test it on existing layers or the fixture, then use it for the organs.
- **Report back after M16's mapping**, with counts and screenshots, before any content.
- **The goldens are the contract.** Any change to an existing ID's entry is a bug until the user approves it.
- Delete `.claude/agents/mesh-auditor.md` and `verifier.md` in M16's first session (STATUS §14).
