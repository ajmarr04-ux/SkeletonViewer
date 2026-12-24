# Milestone 25 Plan: Nerves: relationships, content, nerve supply (SPEC-nervous M25)

Source of truth: `SPEC-nervous.md` (M24–M27), §11 M25, with §0 (D9), §2, §5, §8.3, §9, §10 and §13. The steps follow `docs/ADDING-A-SYSTEM.md`; note every gap (M27 fixes the doc). The model is M22, which did the same for the vessels (`docs/PLAN-milestone-22.md`).

`SPEC-nervous.md` wins over the earlier specs where they conflict; on facts about the build, `docs/HANDOVER-M23.md` wins over it. `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **208**.

Subagents: `content-writer` batches for the nerves only (EY, EZ), at most 3 at once, after a pilot. Everything else runs in the main session.

## Goal

The nerves made usable: what each one branches from, continues as, emerges from and innervates, with written entries.

- **Relationships (§5.1, §5.2):** five edge types (`nerve_branch_of`, `nerve_continues_as`, `emerges_from`, `innervates`, `ganglion_of`), the front-matter schemas with extractors and cross-file checks, and the tier rules ("Show branches", "Show territory"). The spec's other two types are M26's.
- **Seeds (§5.3):** `innervates` seeded from the muscles' nerve-supply texts and an alias table, with the match report before and after.
- **Content (§5.4):** 156 left and midline files: 44 major nerves in full, 109 others brief, and 3 ganglia brief (main session). The right side is mirrored.
- **Panels, tree, search, presets (§5.5):** the tree by plexus or division, then by trunk; six presets.
- **Nerve supply on the muscles' panels (D9).** **Checkpoint**: a golden change, listed for approval.

**Nothing else changes:**
- Existing goldens stay identical, except D9's. The nerves' own entries change as their descriptors and content arrive. **No standing approval covers this system:** every golden change is shown to the user before it is written.
- No regression with the nerves Off. Draw calls under 20. Main chunk ≤ 533 kB (520.2 today). No geometry changes.

## Where the spec and the build differ

Checked on 2026-12-23. The spec's intent stands; the right-hand column is what M25 will do.

| # | Spec says | The build | What this plan does |
| --- | --- | --- | --- |
| 1 | About 140 left and midline files, 3 batches after a pilot | 156 (153 nerves, 3 ganglia), 44 of them `major` | A pilot of about 33 nerves, then 3 batches of 40 |
| 2 | 116 muscles match a nerve today | That was the source's names alone. With M24's additions (the drawn and text-only nerves) a loose name match finds 132 of the 216 texts. Most of the rest are the cranial nerves written with "(CN VII)" and the like, the posterior interosseous nerve, and the anterior and posterior rami | EX measures both figures properly and reports the muscles still unmatched, by reason |
| 3 | `emergesFrom` names brainstem and cord parts, whose IDs arrive in M26 | A link to an unknown ID fails validation | EW adds a list of expected M26 targets: a file may name one, no edge is made, and the validator counts them until M26 turns them into links |
| 4 | §9: a nerve in a muscle's related set is brightened "when the Nerve supply links appear" at a muscle's tiers | No muscle tier follows another system's links (M23 decided the same for blood supply), and D9 is a panel section only | No tier change for the muscles. Changing it would alter hundreds of golden entries; say so if it's wanted |
| 5 | Seed script `scripts/nerves/seed-innervation.ts` | Everything system-specific lives in the system's folder | `src/systems/nervous/mapping/` |
| 6 | The right side comes from the mirror | The two vagus nerves differ: the source draws the right one down to the stomach (QUESTIONS 198) | The structures are the same nerve; the files mirror unless a sentence describes the model. EX decides, with `handWrittenTwins` if needed |
| 7 | The posterior interosseous alias may need the radial nerve's deep branch | The source has the nerve itself | A plain alias |
| 8 | Labels must not collide | "branch of", "continues as", "gives off", "gives rise to" and "part of" are all taken | The spec's longer labels ("branch of nerve", "continues as nerve", …) |

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m24` at the #49 merge (`52211f6`), `current` 25, this plan | none | the user (`/m24/` live) | `m24` frozen, plan written | **Done** (2026-12-23) |
| EW | design | The five edge types, the front-matter schemas, extractors and cross-file checks, the waiting `emergesFrom` targets, the tier rules and wording, the tree walk (`{` / `}`); kinds stay `contentPending` | none | §5.1, §5.2, §8.3, `src/systems/cardiovascular/` as the model | unit tests on front-matter fixtures; tier tests on synthetic edges; no existing golden changes | **Done** (2026-12-23) |
| EX | design | The `innervates` seeds, `content/nerves/aliases.json` and the match report; the parent seeds; the writers' brief and item lists; one example file per kind and the 3 ganglia | none | EW, §5.3, `assets/mapping/nerve-parents.json` | before/after report; every seed a suggestion with a confidence; examples validate | **Done** (2026-12-23), goldens approved |
| EY | routine | The pilot batch, checked in full, the brief fixed, tokens recorded | 1 content-writer | EX's brief | the pilot validates; brief amended | **Done** (2026-12-24), goldens approved |
| EZ | routine | The wave, then the mirror, synonyms, `contentPending` removed; the nerves' golden entries listed for approval | 3 content-writers | EY's brief | `validate-content` passes, every nerve written; **goldens approved by the user** | **Done** (2026-12-24), goldens approved |
| FA | design | Panels, search fields, the tree by trunk, and the six presets | none | §5.5 | panel, tree and preset tests; the e2e lists updated; **goldens approved by the user** | **Done** (2026-12-24), goldens approved |
| FB | design | "Nerve supply" on the muscles' panels, and a rule that the text and the links don't contradict each other | none | D9, `src/systems/cardiovascular/supply.ts` | **gate: the user approves the listed panel changes** | **Done** (2026-12-24), goldens approved |
| FC | routine | Wrap-up: nerves e2e (tiers, panels, presets), draw calls with a plexus at tier 2, main chunk, `STATUS.md`, fresh-clone check, full Playwright, `/m25/` | none | everything above | exit criteria ticked | **Done** (2026-12-24); merged as #50 (`0fb0223`), `/m25/` live |

## Exit criteria (spec §11 M25)

- [x] The handover (`m24` frozen at `52211f6`); the list of differences between the spec and the build.
- [x] Edge types and tier rules (nerves).
- [x] Innervation seeds and the alias table, with the before/after match report.
- [x] Content (pilot, then batches); validation; synonyms (sciatic, funny bone, vagus, facial, trigeminal).
- [x] Panels, tree, search, presets ("Nerves of the upper limb (left/right)", "Nerves of the lower limb (left/right)", "Cranial nerves", "Neurovascular: upper limb (left)").
- [x] D9: "Nerve supply" on muscle panels. **Checkpoint**: the golden change approved.
- [x] The brachial and sacral plexus tier 2 views stay under 20 draw calls.
- [x] No regression with the nerves Off; registry isolation allowlist empty; main chunk ≤ 533 kB.
- [x] `npm run check` passes in a fresh clone; the full Playwright run passes.
- [x] **Hosted copy is live and linked below** (frozen at `0fb0223`, the #50 merge; confirmed live by the user 2026-12-24): `/m25/`: https://ajmarr04-ux.github.io/SkeletonViewer/m25/

## Decisions made in this plan (say if any should change)

1. **The kinds stay `contentPending` until EZ,** and the placeholder panels until FA.
2. **A seed is never copied blindly.** A writer confirms each link; a doubtful one is left out and goes in the batch's questions.
3. **The muscles' nerve-supply text stays.** It holds the spinal segments; the links add to it (D9).
4. **Nerve supply goes on muscles and muscle parts,** the spec's list. Organs can be named by `innervates`, so their panels could show it too; FB asks.
5. **The drawn nerves are written like any other.** The note that this project drew them stays on their panels.

## Session notes

(Each session adds its notes here, newest first.)

### FC (2026-12-24): wrap-up
- **Goldens (approved by the user, written first):** FB's last 58 `panels` entries (organs, organ parts, ducts, glands, teeth). A script checked that exactly the 58 listed entries changed, and only by the new section. FC itself changes none.
- **Region presets didn't zoom** when pressed before their layer had loaded: they turn the bones Off, so nothing was drawn to frame and the camera kept the whole body. `chooseRegion` now frames the region's own bounds by default, as the region picker did, and `regionBox` falls back to them. The same holds for the vessels' limb presets and a panel's region links.
- **New e2e:** a nerve's two tiers and a ganglion's, against the approved tier sets (`nerves.spec.ts`); the presets' framing; the widest nerve territories in `worstcase.spec.ts`.
- **Draw calls,** every layer On at low with a section: roots of the brachial plexus at tier 2 14, sciatic nerve 14, all the anterior roots 16. The sacral plexus has no ID, so its largest branch and the anterior roots stand for it. The thoracic aorta gave 18 in one run and 16 in another, the nearest to the limit of 20.
- **Full Playwright run:** 289 of 289 pass in 16.4 min with `--workers 3` (two workers use only half of the container's four cores; the runs before took about 27 min).
- **Fresh clone** (`829ef48`): every step of `npm run check` passes: 1,337 tests, 1 skipped by design; main chunk 521.3 kB of 533.
- **Load against M24, the nerves Off:** (`perf-load`, M25 / M24) desktop skeleton 2.14 / 2.04 s, full detail 5.25 / 5.08 s, muscles on 3.87 / 3.83 s; phone 2.19 / 2.16, 5.63 / 5.24, 4.42 / 4.17 s; a second pair in reverse order: desktop 2.11 / 2.09, 5.18 / 5.20, 3.82 / 3.78 s; phone 2.17 / 2.17, 5.38 / 5.26, 4.05 / 4.09 s. Within run-to-run spread. The muscles' 3 s desktop budget is missed by both builds here, under the software renderer.

### FB (2026-12-24): Nerve supply on the muscles, and the vessels missing from the limb views
- **"Nerve supply"** (`src/systems/nervous/supply.ts`) on 402 muscles and 22 parts, right after Innervation, whose text stays. Every changed entry: `docs/batches/FB/panels-change.md`. Six muscles have none (psoas major, coccygeus, the lateral lumbar intertransversarii): their nerves have no ID (QUESTIONS 208). A part shows only the nerves that name it, as with its vessels. The edges ship with the muscles' chunk, so it fills with the nerves Off.
- **The rule** (`supplyRule.ts`, in `validate-content`): a nerve the text names must list the muscle, and a nerve that lists it must be named; also the wrong side and an unmapped wording. The committed content passed as it was, except wordings of low confidence, which are left to the writer (scalenus anterior, QUESTIONS 210).
- **24 armpit and thigh vessels** put back in the limb views (the user's answer to QUESTIONS 214), and the four artery presets of the limbs now go by region alone, because the tree's limb group lacks the axillary artery. The tree is unchanged.
- **Organs and teeth** (added after the gate, the user's answer to QUESTIONS 215): the same section on 58 more panels (28 teeth; 30 organs, organ parts, ducts and glands), listed at the end of the same file. **Goldens waiting for approval:** those 58 `panels` entries, each differing only by the new section. (Approved by the user and written at the start of FC.)
- **Goldens (approved by the user and written):** `panels` 424 entries, each differing only by the new section; `regions` 39 (the 24 vessels and 15 regions' lists); `tiers`, `tree`, `urls` and `search` unchanged. With them written in a scratch copy, all 1,336 tests pass.

### FA (2026-12-24): panels, search, the tree by trunk, the presets
- **Panels** (`src/systems/nervous/panel.ts`, replacing `placeholder.ts`): spec §5.5's list plus Gives rise to, Ganglia and Functions. Innervates is grouped by layer; the areas of skin come last under "Skin and lining" (`regionsTitle`, generic: `groupBy: "layer"` used to drop region links). The spec's "Region" is **"Shown in body regions"**: the regions are fitted boxes, so the title claims no more than that.
- **Search** reads name, common name, synonyms and Latin, so EZ's synonyms work.
- **Tree** (`byField` with `trunks`, generic): plexus or division, then trunk. The cranial nerves are in order, I to XII. The brachial plexus's roots, trunks, divisions and cords are one row a side, with the median, ulnar, radial and other nerves beside it (as one trunk it would be a list of about 60). The two roots of the posterior femoral cutaneous nerve get the same.
- **Six presets.** The limb ones focus the region without a group, since a leg's nerves come from two plexuses. `applyLayerPreset` now never leaves an empty view: a region without a group clears an isolation left in that region, and a group with nothing in the focused region leaves the region.
- **Regions corrected:** the limb views lacked the sciatic, gluteal and axillary nerves and the cords, which cavity precedence had given to the pelvis and chest. 71 nerves have overrides (QUESTIONS 214). The armpit and thigh vessels had the same gap: fixed in FB.
- **Goldens (approved by the user, written in FB):** `panels` 311 entries (every nerve and ganglion), `tree` 621 (each one's row and ancestors, and the groups), `regions` 87 (71 nerves and 16 regions' nerve lists); `tiers`, `urls` and `search` unchanged. With them written in a scratch copy, every test passes.
- **Checks:** all parts of `npm run check` but the three snapshots; main chunk 521.3 kB of 533; 85 e2e tests in the files this touches.

### EZ (2026-12-24): batches A, B, C
- **Every nerve is written:** 120 files by the three writers (A 36 with the two right-side ones, B 40, C 44), all read one by one, then the mirror (153 right-side files). `contentPending` is gone, so a nerve without a file now fails `validate-content`. 752 `innervates`, 230 branch, 102 `emerges_from` and 6 continuation links; 27 nerves wait for M26's brain, cord and eye parts.
- **Fixed by hand:** nine full entries that didn't name their nerve in the first sentence, the vagus's course at the jugular foramen, and three loose phrases (median, infraorbital, anterior division of the mandibular). No seed was rejected.
- **Cost:** A 83 k tokens, B 80 k, C 82 k; under 2 minutes, in parallel.
- **Synonyms** (22 nerves): "CN VII" and "seventh cranial nerve" for all twelve, funny bone (ulnar), peroneal for fibular, inferior dental, nerve of Bell, upper and lower trunk, and others. Sciatic, vagus, facial and trigeminal are found by name. The nerves' search still reads the name only (`placeholder.ts`), so the synonyms take effect with FA's search fields.
- **Regions of the nerves with no model:** overrides for the lacrimal, nasociliary, supraorbital and infraorbital nerves, the pharyngeal plexus and the right pelvic splanchnic nerves (QUESTIONS 209). QUESTIONS 211–213 hold the writers' doubts.
- **Goldens (approved by the user, written in FA):** `tiers` 275, `panels` 273, `regions` 18 entries; every one is a nerve, a ganglion or a body region's nerve list; `urls`, `search` and `tree` unchanged. With them written in a scratch copy, all 1,314 tests pass.

### EY (2026-12-24): the pilot, batch P
- **31 files, all validated and read one by one:** neck, trunk, lumbar plexus, spinal and autonomic nerves. One wording fixed by hand (the saphenous nerve is the longest *skin* nerve). Every parent is the seed's; one supply seed dropped (scalenus anterior from the cervical plexus).
- **Cost:** 81 k tokens, 1 min 43 s for 31 files, about 2.6 k a file. EZ's three batches should take about 90 to 115 k each.
- **Brief amended:** three skin regions at most for a plexus or trunk-wide nerve; autonomic supply counts through a relay with no ID and is `autonomic`, never `motor`; a superlative names its group.
- **Nerves with no model** take their regions from their neighbours. The cervical plexus now sits in the neck. The pelvic splanchnic nerves would have inherited the neck from the spinal roots, so `content/regions/overrides.json` places them in the pelvic cavity (QUESTIONS 209; 210 holds the batch's other questions).
- **For EZ:** after the mirror, `pelvic_splanchnic_nerves_right` inherits the same three wrong regions: add its three `remove` rows. Check the regions of the other no-model nerves too (infraorbital, supraorbital, lacrimal, nasociliary, pharyngeal plexus).
- **Goldens (approved by the user, written in EZ):** `tiers` 32, `panels` 31, `regions` 9 entries; every one is a nerve, a ganglion or a body region's nerve list. With them written in a scratch copy, all 1,314 tests pass; the other checks pass as they are.

### EX (2026-12-23): seeds, aliases, brief, examples
- **`npm run nerve-seeds`** (`src/systems/nervous/mapping/seed-links.ts`, about 2 s; the text rules in `innervation.ts`, tested) writes `innervation-seeds.json`, `nerve-link-seeds.json` and `REPORT-nerve-seeds.md` in `assets/build/`. It sits with the system's mapping scripts, not in the spec's `scripts/nerves/`.
- **The match report** (216 muscle files with a text; difference 2 answered): 136 by the source's names (63 %), 166 with M24's additions, **213 with `content/nerves/aliases.json`** (99 %). The spec's 116 was a stricter count. 244 links: 217 high, 14 medium, 13 low. Unmatched: psoas major, the lateral lumbar intertransversarii, coccygeus (QUESTIONS 208).
- **Parents:** 66 from the source and touched by an end, 11 from the source alone, 79 from a table of standard anatomy in the script (the source files them under groups).
- **The link follows the muscle's text.** "Muscular branches of …" nerves get no muscles: their parent nerve has them, as the texts say. A muscle part is linked only when it has a text of its own.
- **Subcostal nerve is now major** (seven muscles; the spec's rule is five): 45 full entries, left and midline.
- **Hand-written twins** (difference 6): the vagus and recurrent laryngeal nerves, which run differently on the two sides.
- **Written:** the 3 ganglia; four example nerves (musculocutaneous, abducens, lateral antebrachial cutaneous, ansa cervicalis).
- **Brief and items:** `docs/batches/EX/`. 149 items: P 31 (pilot, EY), A 34 (+ 2 right-side files), B 40, C 44.
- **Generic:** the touch test of the vessels' seeds moved to `scripts/lib/centreline-touch.ts`; the vessels' seeds came out byte-identical.
- **Goldens (approved by the user, written in EY):** `tiers` 9 entries, `panels` 7, all nerves or ganglia: the seven written files, plus the cervical plexus and the lateral cord, which their links reach; `regions` 6: the left cervical plexus has no model, so it takes its regions from its neighbours, today only the ansa cervicalis (face, oral cavity, anterior neck). That is provisional: it settles as EY and EZ write its other nerves. Nothing else changes. `tests/graphShip.test.ts` and `graphTiers.test.ts` read `tiers.json`, so they fail with it (4 tests).

### EW (2026-12-23): edge types, front matter, tiers, tree walk
- **Edge types** (`src/systems/nervous/edges.ts`): the spec's five for M25, with the spec's labels; all ship with the nervous system only.
- **Front matter** (`schema.ts`): a nerve has `entry`, `branchOf?`, `continuesAs?`, `emergesFrom?`, `innervates`, `fibreTypes?`, `functions?`; a ganglion has `ganglionOf`. `entry` is `full` exactly for a `major` row.
- **`branchOf` and `emergesFrom` are lists,** unlike the vessels' single parent: the median and sural nerves are each formed from two. The main one comes first; FA's tree by trunk should follow that one.
- **The two fields never stand for each other** (a check): `emergesFrom` takes the cervical or pharyngeal plexus, the spinal roots, the cauda equina, a ganglion or a waiting key; every other parent is `branchOf`. **For EX's brief:** there is no ID for the brachial plexus as a whole (its roots, trunks, divisions and cords are IDs) nor for the lumbar or sacral plexus, so a nerve such as the femoral emerges from the anterior roots.
- **Origins that wait for M26:** `content/nerves/awaiting.json` holds five keys without a side (midbrain, pons, medulla oblongata, spinal cord, retina). A file may name one; it makes no link and `validate-content` counts them. When M26 creates an ID with such a key, the check fails until the key is removed.
- **What a nerve may innervate:** the spec's muscles, muscle parts, organs, glands, heart parts and body regions, and also teeth, ducts, membranes and lymphoid organs (the inferior alveolar nerve and the teeth; the phrenic nerve and the pleura). Not bones, ligaments, vessels or lymph nodes.
- **Tiers** (`tiers.ts`): as §5.2. A plexus or the roots also show the nerves that emerge from them. No muscle, organ or tooth tier follows a nerve link.
- **Tree walk:** up by continuation, then parent, then origin; a ganglion sits between its nerve and the nerves that arise in it.
- **Generic:** `loopErrors` moved from the vessels to `src/content/loops.ts` and reads lists; `LayerContent.warn` prints a layer's warnings.
- **Goldens:** none changed. Until the content arrives, the nerves' "Show" buttons work but find nothing.

### Handover (2026-12-23)
- `/m24/` confirmed live by the user. `m24` frozen at `52211f6`, `current` 25.
- The figures in differences 1 and 2 come from the ID table and a quick text match, not from the seeding script.
