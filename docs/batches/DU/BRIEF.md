# Brief: M20 DU/DV, lymph node content (brief entries)

You are drafting content files for the Skeleton Viewer, an anatomy atlas. Each batch writes one Markdown file per lymph node group, for **left-side and midline structures only**. The main agent mirrors the right side afterwards, so never write a `_right` file.

## Read first
1. `SPEC-circulatory.md` §6.1 and §6.2 (brief entries; the lymph node row of the front matter table).
2. The two finished examples. **Copy their style, field order and quoting exactly:**
   - `content/lymph/parasternal_nodes_left.md` (a node on one side)
   - `content/lymph/subpyloric_nodes.md` (a midline node, inconstant)
3. Your items: `docs/batches/DU/items.json`, filtered to your `batch` letter. Each item gives `id`, `name`, `side`, `group`, `inconstant` (only when true) and the `file` to write.

## The file format
```
---
id: <id from items.json>
kind: lymph_node
name: <name from items.json, exactly>
latin: "<TA2 Latin form: Nodi lymphoidei … for a group, Nodus lymphoideus … for a single node>"
commonName: null
side: <left | midline, from items.json>
entry: brief
group: <group from items.json, exactly>
drainsFrom: [<structure IDs and/or body region keys>]
inconstant: true          # ONLY if items.json has it; otherwise leave the line out
clinicalNote: "<one sentence>"   # or null
reviewed: false
---
<summary: 12 to 35 words>
```

### Field rules (`npm run validate-content` enforces them)
- `id`, `name`, `side` and `group` must equal `items.json` exactly. `inconstant: true` exactly when the item has it.
- **Summary:** 12 to 35 words, counted by the validator. Plain sentences, like the examples: where the nodes lie (the vessel or structure they sit along), then what they drain, and where useful which nodes they send lymph on to. A sentence fragment opening ("Small nodes along…") is the house style. If the node is inconstant, say so ("An inconstant node…").
- **`drainsFrom`** (at least one, at most about six): what sends lymph to this node, as IDs that exist. Three kinds of target:
  1. **A structure with an ID**: an organ, gland, muscle or bone. Look IDs up by name:
     `grep -i '"name": "submandibular' content/organ-ids.json content/soft-ids.json content/ids.json content/lymph-ids.json`
     Organs and glands are in `content/organ-ids.json` (for example `thyroid_gland`, `tongue`, `parotid_gland_left`, `submandibular_gland_left`, `sublingual_gland_left`, `oropharynx`, `nasopharynx`, `trachea`, `oesophagus`), muscles in `content/soft-ids.json`, bones in `content/ids.json`.
  2. **An upstream lymph node group**, when standard anatomy says this group receives the efferents of another (the apical axillary nodes receive from the central and other axillary groups; the deep cervical nodes receive from the submandibular nodes). Use its ID from `content/lymph-ids.json`.
  3. **A body region key**, for a territory with no ID of its own (skin, scalp, lips, the breast, the limb as a whole). The keys:
     - head and neck: `cranium` (scalp, skull), `face`, `orbit`, `ear`, `oral_cavity`, `anterior_neck`, `posterior_neck`; coarse `head`, `neck`;
     - trunk: `thoracic_wall` (includes the breast), `mediastinum`, `abdominal_wall`, `back_thoracic`, `back_lumbar`, `back_sacral`; coarse `thorax`, `abdomen`, `back`;
     - upper limb (side suffix): `shoulder_left`, `arm_left`, `elbow_left`, `forearm_left`, `wrist_hand_left`; coarse `upper_limb_left`.
     Use the most specific region that covers the territory. Use a coarse one only when the node drains the whole area (the lateral axillary nodes: most of the upper limb → `upper_limb_left`).
- **Sides:** a `_left` node names only `_left` or midline targets, never `_right`. A **midline** node may name both sides (`parotid_gland_left`, `parotid_gland_right`) when it really drains both.
- No target twice; never the node itself.
- **Subgroups.** Some IDs are TA2 subgroups of a larger group (the pilot's lateral superior and anterior inferior jugular nodes were subgroups of the deep cervical chain, not superficial nodes). In your batches: the medial, intermediate and lateral common and external iliac nodes; the proximal and intermediate deep inguinal nodes; the medial, intermediate and lateral lacunar nodes; the superomedial, superolateral and inferior superficial inguinal nodes. Read the name against TA2 first: say where the subgroup lies within its parent group, and give the parent group's drainage only as far as it is standard for the subgroup.
- **Chains.** When your summary says a group sends lymph on to another group in your batch, list the sending group in the receiving group's `drainsFrom` too, so the chain reads both ways.
- An organ with no ID (the larynx; the prostate, uterus, ovaries and the rest of the reproductive system, which the model leaves out) is named in the text only, or by its region (`pelvic_cavity`, `perineum`, `pelvis`). Abdomen and pelvis regions: `abdominal_cavity_upper`, `abdominal_cavity_lower`, `retroperitoneum`, `pelvic_cavity`, `pelvis`, `perineum`, `abdominal_wall`, `posterior_abdominal_wall`; lower limb (side suffix): `hip_gluteal_left`, `thigh_left`, `knee_left`, `leg_left`, `ankle_foot_left`, coarse `lower_limb_left`.
- Keep the summary well under 35 words: the validator counts every word, and 33–35 is easy to overshoot when you edit.
- Don't name a structure that has no ID: name its region instead, or leave it out. Don't put a structure in `drainsFrom` just because it lies near the node. Every target must be something standard anatomy says drains to this group.
- **`latin`:** TA2 form. If you aren't sure of the exact Latin, write `null` (unquoted) and add a line to your questions file.
- **`clinicalNote`:** one short sentence of real clinical relevance (an enlarged node as a sign of a named cancer or infection), or `null`. Most small groups get `null`. Never invent a sign.
- `reviewed: false`, `commonName: null`.
- Leave out `functions` (brief entries don't list them).

## Writing standards
- British spelling (oesophagus, tumour), as the examples do.
- Name the territory in the summary even when `drainsFrom` gives only its region ("the skin of the lateral forearm" in the text; `forearm_left` in the list).
- No hedging words ("may", "possibly") about anatomy that is standard. If a fact isn't standard, leave it out and ask.

## Rules
1. Edit **only** the files listed for your batch. Never edit shared files: `package.json`, lock files, anything in `src/`, `scripts/`, the ID files, `content/QUESTIONS.md`, `CLAUDE.md`, `docs/HANDOFF.md`, plans, specs, or the example files.
2. **Never invent anatomy.** If unsure of a drainage link, a Latin name or a clinical note, leave it out and write the doubt to `docs/batches/DU/questions-<batch>.md` (one line per doubt: `id: question`).
3. Don't run `git commit`, `git push`, `npm install`, or anything that deploys. Don't run `content:mirror`.
4. Don't spawn subagents.
5. Before you finish, run `npm run validate-content` and fix every error in your files. A warning about lymph files not yet written is expected. Report the result honestly.
6. Return only the summary format below. No file contents, no long explanations.

## Summary format
```
BATCH: <letter>
DONE: <n> — <ids>
SKIPPED: <n> — <id>: <one-line reason>
VALIDATION: pass | fail (<first 3 errors, one line each>)
QUESTIONS: <n> written to questions-<batch>.md
NOTES: <at most 3 lines, only if something affects other batches>
```
