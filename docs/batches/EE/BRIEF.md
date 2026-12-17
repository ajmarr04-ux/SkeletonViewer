# Brief: M22 EF–EI, artery and vein content (full and brief entries)

You are drafting content files for the Skeleton Viewer, an anatomy atlas. Each batch writes one Markdown file per artery or vein, for **left-side and midline structures only**. The main agent mirrors the right side afterwards, so never write a `_right` file.

## Read first
1. `SPEC-circulatory.md` §6.1 and §6.2 (brief and full entries; the artery and vein rows of the front matter table).
2. The four finished examples. **Copy their style, field order and quoting exactly:**
   - `content/arteries/splenic_artery.md` (a full artery, midline)
   - `content/arteries/superior_gluteal_artery_left.md` (a brief artery)
   - `content/veins/renal_vein_left.md` (a full vein)
   - `content/veins/basilic_vein_left.md` (a brief vein that continues as another vein)
3. Your items: `docs/batches/EE/items.json`, `items` filtered to your `batch` letter. Each item gives `id`, `name`, `kind`, `side`, `entry` (full or brief), `circuit`, `home` (its body region), the `file` to write, `majorWhy` for a full entry, and a `seed` (below).

## The file format
```
---
id: <id from items.json>
kind: <artery | vein, from items.json>
name: <name from items.json, exactly>
latin: "<TA2 or TA98 Latin: Arteria …, Vena …, Ramus …>"
commonName: null
side: <left | midline, from items.json>
entry: <full | brief, from items.json>
branchOf: <artery ID>            # artery: the artery it branches from (or leave the line out)
arisesFrom: <chamber ID>         # artery: only for a vessel that leaves a chamber of the heart
tributaryOf: <vein ID>           # vein: the vein it opens into the side of (or leave the line out)
opensInto: <chamber ID>          # vein: only for a vessel that opens into a chamber of the heart
continuesAs: <same-kind ID>      # see "Continuation" below (or leave the line out)
supplies: [<structure IDs>]      # artery; may be []
drains: [<structure IDs>]        # vein; may be []
functions:                       # full entries only: 1 to 3 items
  - <what it supplies or drains, in a short phrase>
clinicalNote: "<one sentence>"   # or null
reviewed: false
---
<summary: 40 to 80 words for a full entry, 12 to 35 for a brief one>
```
Put only the lines that apply, in this order: an artery has `branchOf` or `arisesFrom` (never both), then `continuesAs` if any, then `supplies`; a vein has `tributaryOf` or `opensInto` (never both), then `continuesAs` if any, then `drains`.

### The seed: start from it, never copy it
Each item's `seed` comes from `npm run vessel-seeds` (the method: the header of `src/systems/cardiovascular/mapping/seed-links.ts`). It is a set of suggestions from the source file and the geometry, and it is often wrong. **Confirm every link from standard anatomy before you write it.**
- `parent` with `parentConfidence`: the suggested `branchOf` / `tributaryOf`. `high`: the source file and the geometry agree. `medium`: the source file only. `low`: the geometry only (`parentWhy` says why). `null`: no suggestion. A wrong source parent is common for vessels that are really continuations or unions (the femoral artery, the portal vein).
- `continuation`: vessels whose end meets this vessel's end: a possible `continuesAs`, or a terminal division. Often a neighbour that merely ends nearby.
- `children`: vessels that touch this one: its likely branches or tributaries. Use them for the summary text only (no field lists children; the app derives them).
- `chambers`: a chamber of the heart within 10 mm of an end: a possible `arisesFrom` / `opensInto`.
- `named`: structures the vessel's name names ("splenic" → `spleen`). Usually right, but check: a name can name a structure the vessel runs past rather than supplies.
- `contact`: structures the vessel lies along in the model. **Lying along is not supplying.** Use a contact only when standard anatomy says the vessel (or its small unnamed branches) supplies or drains it.

### Field rules (`npm run validate-content` enforces most of them)
- `id`, `name`, `kind`, `side` and `entry` must equal `items.json` exactly. `commonName: null`, `reviewed: false`.
- **Summary length:** full 40 to 80 words, brief 12 to 35, counted by the validator. Keep a brief entry well under 35: it is easy to overshoot when you edit.
- **Full entries** have `functions` (1 to 3 short items). **Brief entries leave `functions` out.**
- **Parents.** `branchOf` names an artery, `tributaryOf` a vein, both IDs from `content/vessel-ids.json`. Every artery has a `branchOf`, an `arisesFrom` or is another artery's `continuesAs` target; every vein has a `tributaryOf`, an `opensInto`, a `continuesAs`, or ends in something with no vein ID (say so in the text and leave the fields out, as the hepatic portal vein ends in the liver). A vessel that only joins two others (the anterior communicating artery, the intercavernous sinuses) or ends in one with no ID (the occipital sinus in the confluence) has **no** parent: never pick one side to fill the field.
- **Chambers.** `arisesFrom` and `opensInto` name a chamber: `left_atrium`, `left_ventricle`, `right_atrium`, `right_ventricle`. Only the vessels that leave or enter a chamber have them (the pulmonary trunk and ascending aorta; the venae cavae, the coronary sinus and the pulmonary veins). The coronary arteries arise from the aortic sinuses: `branchOf: ascending_aorta`.
- **Continuation follows the blood** (the main agent's rule, plan decision 2):
  - an **artery** continues *away from the heart*: write `continuesAs` on the nearer artery, naming the farther one (`external_iliac_artery_left` → `continuesAs: femoral_artery_left`). The farther one then has **no** `branchOf` for that link.
  - a **vein** continues *towards the heart*: write `continuesAs` on the farther vein, naming the nearer one (`basilic_vein_left` → `continuesAs: axillary_vein_left`).
  - Use `continuesAs` where standard anatomy says one vessel *becomes* another under a new name (often at a landmark: the subclavian artery becomes the axillary at the first rib), and for **veins that unite to form another** (each brachiocephalic vein → `continuesAs: superior_vena_cava`).
  - A **division into named branches** is branching, not continuation: the common iliac artery's two terminal branches each have `branchOf: common_iliac_artery_left`, and the common iliac has no `continuesAs`.
  - Never `continuesAs` the vessel it branches from or is a tributary of; never a loop.
  - **Links another batch already wrote** (found in the pilot, EF). Before you write a `branchOf` or `tributaryOf`, check whether another file already names your vessel as its continuation: `grep -rl "continuesAs: <your id>" content/arteries content/veins`. If one does, that is your vessel's link: write no `branchOf` / `tributaryOf` for it (the femoral artery is the external iliac's continuation; the superior anorectal artery the inferior mesenteric's). Likewise, if your vessel continues as one already written, write its `continuesAs` to match (the thoracic aorta → `abdominal_aorta`; the splenic vein → `hepatic_portal_vein`, as the superior mesenteric vein does; the femoral vein → `external_iliac_vein_left`).
- **`supplies` / `drains`:** structures with IDs, never vessels and never body region keys. What the vessel itself supplies or drains, including through its small branches or tributaries that have no ID of their own. **Leave out a territory reached only through a branch or tributary that has its own ID** (the app collects the whole tree for "Show territory" / "Show drainage area"). So a trunk may have `supplies: []` (the aortic arch: everything it supplies goes through named branches).
  - Look IDs up by name: `grep -i '"name": "gluteus' content/ids.json content/soft-ids.json content/organ-ids.json`. Bones are in `content/ids.json`, muscles, ligaments and cartilage in `content/soft-ids.json`, organs, glands and membranes in `content/organ-ids.json`, the heart's chambers in `content/vessel-ids.json`.
  - Name the most specific structure that has an ID: a lobe of the lung (`superior_lobe_lung_left`) rather than `lung_left`; a muscle part's parent muscle is fine when the vessel supplies the whole muscle.
  - Leave out lymph nodes, and structures the model doesn't have (the brain, the eye, the skin, the reproductive organs): name them in the text only.
  - About one to six targets. A brief entry can have one or two, or none.
- **Sides:** a `_left` vessel names only `_left` or midline targets, never `_right`. A midline vessel may name both sides when it really supplies both.
- No target twice; never the vessel itself.
- **Divisions and trunks** the source names as vessels of their own (the anterior and posterior divisions of the internal iliac artery): write them as the TA term (`Truncus anterior …`) and say so in the text; no question needed.
- **`latin`:** TA2 or TA98 form ("Arteria glutea superior", "Vena basilica", "Ramus profundus arteriae …"). If you aren't sure of the exact Latin, write `null` (unquoted) and add a line to your questions file.
- **`clinicalNote`:** one short sentence of real clinical relevance, or `null`. Most brief entries get `null`. Never invent a sign or a statistic.

## Writing standards
- **Full entries** (40–80 words), as `splenic_artery.md`: what the vessel is and where it begins, its course with one or two landmarks, its main branches or tributaries by name, and where it ends.
- **Brief entries** (12–35 words), as `superior_gluteal_artery_left.md`: one or two plain sentences, a fragment opening being the house style ("A superficial vein rising from…"): where it comes from, its course, what it supplies or drains or where it ends.
- Name the territory in the text even when `supplies` / `drains` can't list it (the skin of the forearm, the brain).
- British spelling (oesophagus, haemorrhage, anaesthesia), as the examples do.
- No hedging ("may", "possibly") about standard anatomy. If a fact isn't standard, leave it out and ask.
- **Common variants:** write the standard textbook origin or ending (the inferior mesenteric vein into the splenic vein; the medial circumflex femoral artery from the deep femoral artery) and don't hedge in the text. Add a question only if the seed and the standard disagree.
- A vessel the source names oddly (a "branch" that is really a group of branches, a segment name such as "M2 segment"): describe it as standard anatomy does and say in your questions file what was odd.

## Rules
1. Edit **only** the files listed for your batch. Never edit shared files: `package.json`, lock files, anything in `src/`, `scripts/`, the ID files, `content/QUESTIONS.md`, `CLAUDE.md`, `docs/HANDOFF.md`, plans, specs, the seeds, or the example files.
2. **Never invent anatomy.** If unsure of a parent, a continuation, a supply or drainage link, a Latin name or a clinical note, leave it out and write the doubt to `docs/batches/EE/questions-<batch>.md` (one line per doubt: `id: question`).
3. Don't run `git commit`, `git push`, `npm install`, or anything that deploys. Don't run `content:mirror`.
4. Don't spawn subagents.
5. Before you finish, run `npm run validate-content` and fix every error in your files. Warnings about artery and vein files not yet written are expected. Report the result honestly.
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
