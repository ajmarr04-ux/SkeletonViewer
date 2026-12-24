# Brief: M25 EY–EZ, nerve content (full and brief entries)

You are drafting content files for the Skeleton Viewer, an anatomy atlas. Each batch writes one Markdown file per nerve, for **left-side and midline structures only**. The main agent mirrors the right side afterwards, so never write a `_right` file, except the two named in "Twins that differ".

## Read first
1. The four finished nerves. **Copy their style, field order and quoting exactly:**
   - `content/nerves/musculocutaneous_nerve_left.md` (full; a branch that continues as another nerve)
   - `content/nerves/abducens_nerve_left.md` (full; a cranial nerve that emerges from the brainstem)
   - `content/nerves/lateral_antebrachial_cutaneous_nerve_left.md` (brief; skin; another nerve's continuation, so it has no parent field)
   - `content/nerves/ansa_cervicalis_left.md` (brief; emerges from a plexus)
2. Your items: `docs/batches/EX/items.json`, `items` filtered to your `batch` letter. Each gives `id`, `name`, `side`, `entry` (full or brief), `group`, `model`, the `file` to write and a `seed` (below).

## The file format
```
---
id: <id from items.json>
kind: nerve
name: <name from items.json, exactly>
latin: "<TA2 or TA98 Latin: Nervus …, Ramus …, Rami …>"
commonName: null
side: <left | midline, from items.json>
entry: <full | brief, from items.json>
branchOf: [<nerve IDs>]          # or leave the line out
continuesAs: <nerve ID>          # or leave the line out
emergesFrom: [<IDs or keys>]     # or leave the line out
innervates: [<structure IDs, body region keys>]   # always there; may be []
fibreTypes: [motor, sensory, autonomic]           # the ones that apply
functions:                       # full entries only: 1 to 3 items
  - <what it does, in a short phrase>
clinicalNote: "<one sentence>"   # or null
reviewed: false
---
<summary: 40 to 80 words for a full entry, 12 to 35 for a brief one>
```

### The seed: start from it, never copy it
**Confirm every link from standard anatomy before you write it.** The seeds come from `npm run nerve-seeds`.
- `branchOf`, `emergesFrom`, `continuesAs`, with `from`: `high` = the source model's parent, and the two meet; `medium` = the source's parent alone; `table` = the main agent's table of standard anatomy, with the reason in `why`. If you disagree with one, write what is right and add a question.
- `continuationOf`: a nerve that continues as this one. That is this nerve's link: write **no** `branchOf` for it.
- `children`: the nerves that come from this one. For the summary text only (the app derives them).
- `innervates`: the muscles whose own nerve-supply text names this nerve. A plain ID is a clear match. One with `medium` or `low` confidence needs a decision (below).

### Field rules (`npm run validate-content` enforces most of them)
- `id`, `name`, `side` and `entry` equal `items.json` exactly. `commonName: null`, `reviewed: false`.
- **Summary length:** full 40 to 80 words, brief 12 to 35, counted by the validator. Aim for about 28 in a brief entry.
- **Full entries** have `functions` (1 to 3). **Brief entries leave `functions` out.**
- **`branchOf` or `emergesFrom`?** They never stand for each other.
  - `branchOf`: the nerve, trunk, division or cord it leaves. A list, the main one first; two only where two nerves unite to form it (the median nerve from two cords, the sural nerve).
  - `emergesFrom`: the cervical or pharyngeal plexus, the spinal roots, the cauda equina, a ganglion, or a part the app doesn't have yet, by one of five keys without a side: `midbrain`, `pons`, `medulla_oblongata`, `spinal_cord`, `retina`. No other brain part has a key.
  - The brachial, lumbar and sacral plexuses have no ID of their own. A nerve of the lumbar or sacral plexus has `emergesFrom: [anterior_roots_of_spinal_nerves_left, posterior_roots_of_spinal_nerves_left]`; name the plexus and the segments in the text.
  - The three divisions of the trigeminal nerve have both: `branchOf: [trigeminal_nerve_left]` and `emergesFrom: [trigeminal_ganglion_left]`.
- **`continuesAs`** runs away from the brain and spinal cord, and only where one nerve *becomes* another under a new name. A division into named branches is branching. Never a loop.
- **`innervates`:** what the nerve itself supplies, including through small branches with no ID.
  - **Muscles: follow the muscle's own text.** Open the muscle's file: its `innervation` line and your link must agree. Keep every plain seed unless it is wrong; if it is, leave it out and add a question. Never edit a muscle file.
  - To add a muscle the seed doesn't list, its `innervation` line must name this nerve. If it names another nerve, add a question instead.
  - **Muscle parts** (heads, bellies) are listed only when they have an `innervation` line of their own. The seed already does this.
  - **`medium` seeds** are usually right: the nerve named in the text has no ID, and this is the nerve it comes from. **`low` seeds** (the anterior rami, given to the cervical plexus or the roots of the brachial plexus; sensory fibres to the sternocleidomastoid and trapezius): keep one only when standard anatomy says branches of that plexus or root supply the muscle.
  - **Leave out a territory reached only through a branch that has its own ID;** the app collects the whole tree for "Show territory". So a trunk, a cord or a root usually has `innervates: []`.
  - **Muscular branches** the source names as nerves of their own ("Muscular branches of median nerve"): `innervates: []`. The muscles belong to the parent nerve, which their texts name. Say in the summary which muscles they serve.
  - **Skin:** a cutaneous nerve names the body region whose skin it supplies. Head and neck: `face`, `cranium`, `ear`, `orbit`, `oral_cavity`, `anterior_neck`, `posterior_neck`. Trunk: `thoracic_wall`, `abdominal_wall`, `back_thoracic`, `back_lumbar`, `back_sacral`, `perineum`. Limbs, with `_left`: `shoulder`, `arm`, `elbow`, `forearm`, `wrist_hand`, `hip_gluteal`, `thigh`, `knee`, `leg`, `ankle_foot`. One or two, the main ones; three at most, for a plexus or a nerve of the whole trunk wall. A muscular nerve that also carries some skin sensation says so in the text; add the region only if it is a main part of what the nerve does.
  - **Other structures** with IDs a nerve really supplies: organs, glands, ducts, membranes, teeth, the heart's chambers and lymphoid organs. Look IDs up: `grep -i '"name": "parotid' content/organ-ids.json` (organs, glands, membranes), `content/soft-ids.json` (muscles), `content/ids.json` (teeth), `content/vessel-ids.json` (the heart), `content/lymph-ids.json` (thymus, spleen, tonsils). Never a bone, ligament, vessel, lymph node or another nerve. Name the most specific structure; keep to the main ones (about eight at most, muscles apart).
  - **Autonomic supply counts through a relay.** An organ whose supply passes through a ganglion with no ID (the coeliac ganglion) is listed on the nerve that reaches the ganglion.
  - Not in the app, so in the text only: the skin itself, the eye, the inner ear, the reproductive organs.
- **Sides:** a `_left` nerve names only `_left` or midline targets. A midline structure supplied from both sides (the diaphragm, the tongue) is listed; the mirror adds the right nerve.
- **`fibreTypes`:** `autonomic` only when the nerve carries autonomic fibres as a named part of its job (III, VII, IX, X, the chorda tympani, the splanchnic nerves), not for the few every mixed nerve carries. Autonomic supply to an organ's smooth muscle or glands is `autonomic`, never `motor`: `motor` is for voluntary muscle.
- **`latin`:** if you aren't sure of the exact form, write `null` (unquoted) and add a question.
- **`clinicalNote`:** one short sentence of real clinical relevance, or `null`. Most brief entries get `null`. Never invent a sign or a statistic.

## Writing standards
- **Full entries:** what the nerve is and where it comes from (with its spinal segments), its course with one or two landmarks, its main branches, and what it supplies.
- **Brief entries:** one or two plain sentences, a fragment opening being the house style ("A sensory nerve…"). A superlative names its group ("the longest skin nerve in the body", not "the longest in the body"). Say what it comes from and what it supplies.
- **The right side is this file with left and right swapped, word for word.** Never write a sentence that is only true on the left ("on the left it passes…"): the mirror would make it false. Leave the difference out.
- **Describe the body, not the model.** Never mention what is drawn, the source or an ID. (`model: "drawn by this project"` needs nothing from you: the panel shows its own note.)
- Spinal segments as `C5 to C7` in the text. They must agree with the muscles' `innervation` lines.
- British spelling. No hedging ("may", "possibly") about standard anatomy. Write the textbook arrangement for common variants.
- Everyday words first, the term after or in brackets where it helps ("feeling" for sensation, "the skin of…").

## Twins that differ (batch A)
`vagus_nerve` and `recurrent_laryngeal_nerve` run differently on the two sides (the aortic arch and the subclavian artery; the front and back of the oesophagus). Their items have `alsoWrite`: write **both** files by hand, each true for its own side, with the same fields and that side's IDs.

## Rules
1. Edit **only** the files listed for your batch. Never edit shared files: `package.json`, anything in `src/` or `scripts/`, the ID files, the muscles, `content/QUESTIONS.md`, `CLAUDE.md`, plans, specs, the seeds, or the example files.
2. **Never invent anatomy.** If unsure of a parent, a supply link, a Latin name or a clinical note, leave it out and write the doubt to `docs/batches/EX/questions-<batch>.md` (one line per doubt: `id: question`). A seed you rejected goes there too, with the reason.
3. Don't run `git commit`, `git push`, `npm install`, `content:mirror`, or anything that deploys.
4. Don't spawn subagents.
5. Before you finish, run `npm run validate-content` and fix every error in your files. Warnings about nerve files not yet written, and about nerves that emerge from parts not mapped yet, are expected. Report the result honestly.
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
