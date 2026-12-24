# Milestone 24 Plan: Nerves: mapping, geometry, regions, colour (SPEC-nervous M24)

Source of truth: `SPEC-nervous.md` (M24–M27), §11 M24, with §0, §2–§4, §9, §10 and §13. The groundwork is `docs/HANDOVER-M23.md` §6 and `docs/HANDOVER-M19.md` §6. The steps follow `docs/ADDING-A-SYSTEM.md`; note every gap (M27 fixes the doc).

`SPEC-nervous.md` wins over the earlier specs where they conflict; on facts about the build, `docs/HANDOVER-M23.md` wins over it. `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **197**.

Subagents: none planned. The mapping is a script with judgement tables in the main session.

## Goal

The nerves' geometry, placed and coloured, with no content yet:
- **Mapping (§4.1):** `src/systems/nervous/mapping/generate_nerve_ids.py` → `content/nerve-ids.json`, `assets/mapping/nerve-to-id.json`, `assets/mapping/nerve-parents.json`; the defect table; the missing nerves as no-mesh IDs (D3).
- **Regions (§4.3):** two cavities, `cranial_cavity` and `vertebral_canal` (D5); the perineum opened (D6); the nervous system admitted wherever the cardiovascular system is.
- **Build (§4.2):** the `nerves` layer through the curve stage, chunked by body region, with the low LOD measured (≤ 40 % of high).
- **Colour (§4.4):** the brightness rule per layer pair (ΔL\* ≥ 12), generic, and the nerve colour (D1).
- **Startup code ceiling** 533 kB (D8).

**Nothing else changes:**
- Existing goldens stay identical, except the region memberships that D5 and D6 change, listed for approval. New IDs only add entries, which are also shown before they are written. No standing approval covers this system.
- No regression with the nerves Off. Phone budget 450 k. Draw calls under 20.

## Where the spec and the build differ

Checked on 2026-12-22 against the repo. The spec's intent stands; the right-hand column is what M24–M27 will do.

| # | Spec says | The build | What this plan does |
| --- | --- | --- | --- |
| 1 | D1: a pale yellow near `#e8d27a`, and no special case for ghosted nerves | **These two conflict.** Measured with the app's own pair rule: solid `#e8d27a` passes every pair under normal vision, deuteranopia and protanopia, and its L\* is 84 against 38 (arteries), 48 (veins) and 46 (muscles). Its ghost fails, only at the slider's most opaque setting (0.5; the default is 0.1): muscles 3.7 and dimmed muscles 4.3 under deuteranopia, heart 4.4 under protanopia (the rule is 8). A search of 1,020 yellows (12-step grid) found **none** that passes with its ghosts | §9 says to stop and ask when none passes. EU prepares the options with pictures: a lower ghost limit for nerves (recommended), or accepting the named pairs. **Needs the user**. Settled in EU: a 25 % ghost limit |
| 2 | §4.2: 8 sides / 10° high and 6 / 20° low "are the vessels' settings" | The vessels ship at 6 / **30°** for low; 20° left them at 44–47 % of high (M21 EA) | Start at 30° |
| 3 | §10: M26's bench decides the desktop budget | The nerves alone reach it: 2.72 M + about 0.30 M = **3.02 M**, over the 3.0 M budget in M24, two milestones before the bench | Fit the nerves under 3.0 M by a slightly larger high-LOD angle (about 20 k triangles less). D7 stays in M26 |
| 4 | §4.2: centreline samples go to the manifest | They go to a file beside it, `centrelines-<layer>.json` (M21 DW) | Follow the build |
| 5 | D5: cavity precedence takes the brain out of `cranium` | Precedence only applies to regions marked `yieldsToCavity`, and `cranium` isn't | ES marks it. `posterior_neck` stays unmarked, so a focus on the neck still shows the cervical cord |
| 6 | D5: the new cavities admit nervous and cardiovascular | The pituitary's two lobes and the pineal gland are **organs**, today in `cranium` (the pituitary in `face` too). A cranial cavity without them would leave them out of the brain's own region | Recommend admitting the organs to `cranial_cavity` too; 3 more golden entries. **Asked at the region checkpoint** |
| 7 | D5: "dural sinuses, cerebral arteries" move | 122 arteries and 41 veins are in `cranium` today; those inside the skull will move | Full list at the region checkpoint |
| 8 | §10: if draw calls pass the limit, merge the outline batches first | Done in M22 EL; the worst case of 15 already includes it | M26 needs another remedy if it goes over 20 |
| 9 | §7.3 limits measured neighbours to the neuraxis, bones and ganglia; §7.4 gives the eye's tier 2 the extraocular muscles through them | They can't come from pairs that aren't measured | For M26: also measure the eye against the muscles, or use written links |
| 10 | §3: the cochlear nerve is a ganglion "if it is a mesh" | It is a curve on the left (`Cochlear nerve.l`) and a mesh with no side suffix, presumably the right one | ER maps both to one kind, `nerve`, siding the mesh by position |
| 11 | §5.1: `emerges_from` entries that name brain parts are validated in M26; §11 lists it in M27 | (An inconsistency in the spec) | Validate in M26, as soon as the IDs exist |
| 12 | §5.3: the "posterior interosseous" alias needs the deep branch of the radial nerve | The source has "Posterior interosseous nerve of forearm" itself | A plain alias in M25 |

Not checked: the spec's "about a fifth of the muscle nerve-supply links have no target" (§0 D3). M25's seeding report measures it.

## The user's decisions (D1–D9)

The spec's recommendations are the defaults until the user answers. In M24 the checkpoints are D1 (EU), D3 (ER), D5 and D6 (ES). D8 is taken as recommended. D2 and D4 are M26, D7 is M26, D9 is M25.

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m23` at the #48 merge (`bc06f3e`), `current` 24, add the spec, this plan with the mismatch list | none | the user (`/m23/` live; the spec) | `m23` frozen, plan written | **Done** (2026-12-22) |
| ER | design | Nerve mapping script: names, sides, defect table, ganglia, missing nerves, `nerve-parents.json`, `major.json` (QUESTIONS from 197) | none | §3, §4.1, HANDOVER-M23 §6 | every nerve curve and peripheral mesh mapped or excluded with a reason; tests like `tests/vessel-ids.test.ts`; **report-back: counts, defects, the missing list (D3)** | **Done** (2026-12-22); D3 answered: 21 of the 28 missing nerves drawn by us, 7 text only |
| ERD | design | The user's request: draw the missing nerves (QUESTIONS 204) | none | ER | 21 nerves on both sides, clear of the solids, buildable; pictures for the user | **Done** (2026-12-22) |
| ES | design | The two cavities, the perineum, `admits` for the nervous system (`plannedSystems`), and the list of every existing ID that moves | none | §4.3, D5, D6 | volumes fitted by rule, screenshot in `?debug&regions`; **gate: the user approves the regions and the golden list** | **Done**, approved 2026-12-22 |
| ET | routine | Register the nervous system with the `nerves` layer (placeholder kinds, provisional colour), the 533 kB ceiling, build it chunked, tune both LODs | none | ER, ES, §4.2, D8 | `check-models` passes; low ≤ 40 % of high; everything at high ≤ 3.0 M; the new IDs' goldens shown to the user | **Done (2026-12-22)** |
| EU | design | The brightness rule per layer pair (generic), the nerve colour search, the screenshots with simulated colour blindness | none | ET, §4.4, §9, D1 | the test holds the rule; **gate: the user picks the colour and the ghost option** | **Done (2026-12-22):** the user chose `#e8d27a` with a 25 % ghost limit |
| EV | routine | Wrap-up: nerves e2e (region chunks, picking, sections), draw calls, main chunk, `STATUS.md`, fresh-clone check, full Playwright, `/m24/` | none | everything above | exit criteria ticked | **Done** 2026-12-22 ; merged as #49 (`52211f6`), `/m24/` live |

ES comes before ET because the build splits the nerves by region: with the cavities and `admits` settled first, the model files are split once.

## Exit criteria (spec §11 M24)

- [x] The handover (`m23` frozen at `bc06f3e`); the list of mismatches between the spec and the build.
- [x] D8: the new startup ceiling, held by `npm run check-main-chunk` (533 kB; 520.2 today).
- [x] Nerve mapping, the defect table, `nerve-parents.json`, the missing-nerve IDs (D3). **Report back.**
- [x] Nerve build, chunked, with the low LOD measured.
- [x] The cranial cavity and vertebral canal regions; the perineum's `admits`. **Region checkpoint** with the golden change list (D5, D6).
- [x] The nerve colour by the extended test. **Colour checkpoint** (D1).
- [x] No regression with the nerves Off; draw calls under 20; registry isolation allowlist empty.
- [x] `npm run check` passes in a fresh clone; the full Playwright run passes.
- [x] **Hosted copy is live and linked below** (frozen at `52211f6`, the #49 merge; confirmed live by the user 2026-12-23): `/m24/`: https://ajmarr04-ux.github.io/SkeletonViewer/m24/

## Decisions made in this plan (say if any should change)

1. **One layer in M24.** `nerves` only; `neuraxis` is registered in M26 when its geometry exists.
2. **No content in M24.** The nerves get placeholder panels (Summary, name search) until M25, as the vessels had in M21.
3. **The cavities are fitted round the skull and the vertebrae, not the brain,** so that mapping the brain in M26 doesn't refit them and move the vessels a second time.
4. **The nerves stay within the 3.0 M desktop budget in M24** (difference 3).
5. **Layer codes:** new letters, chosen in ET so they don't clash with `b c l m o p y h r v` and the fixture's `w`.

## Session notes

(Each session adds its notes here, newest first.)

### EV (2026-12-22): the milestone's end
- **New e2e tests:** picking within the tolerance and hover on the median nerve (source) and the phrenic nerve (drawn); a transverse cut through the sciatic nerve shows its cap and picks it (`thin.spec.ts`); with the nerves Off, no nerve model, content or centreline file is fetched (`nerves.spec.ts`); a nerve selected in the worst case (`worstcase.spec.ts`).
- **Draw calls** (every layer On at low, a section): 11; a muscle at tier 2 with antagonists 16; the aorta at tier 2 16; the heart 13; a nerve 12. All under 20, one more than M23.
- **Fresh clone** (`3c4def2`): `npm ci` and `npm run check` pass: 1,295 tests, 1 skipped by design, main chunk 520.2 kB. The registry allowlist's `files` is empty.
- **Full Playwright run** (both projects, 26.9 min): 283 passed, none failed.
- **Load time** against M23 (`bc06f3e`), same session: no regression (STATUS §12). The muscles layer misses its 3 s desktop budget in this container on both builds (3.78 and 3.90 s, software renderer).
- **Goldens:** none changed. No app code changed in EV.
- **Not measured:** the frame rate on the user's PC and phone with the nerves On.

### EU (2026-12-22): the brightness rule, and the nerve colour's options
- **Brightness rule (generic):** a layer names the layers it must differ from and the least ΔL* (`colour.lightness`); held for every solid, shade and dimmed form under normal vision, deuteranopia and protanopia. `#e8d27a` passes at 12 with room: arteries ≥ 42, veins ≥ 28, muscles ≥ 35, the tendon shade 23.
- **Correction to difference 1 and ET:** the ghost doesn't fail "only at the most opaque setting". The table held three slider positions; `ghostSweep` holds all 46. The nerves' ghost fails from 26 to 50 %, worst at 36 % (ΔE 0.4 against the muscles, protanopia). So accepting "three pairs" would mean accepting half the slider.
- **No colour avoids it:** any light colour fading over a dark background passes through the muscles' mid tone. Of 331 yellows and tans that pass as solids, the best is clear up to 33 %.
- **Ghost limit (generic, 0.25 on the nerves, the user's choice):** `colour.ghostMax`, applied by `ghostOpacityFor` wherever a ghost's opacity is set.
- **Also found:** the bones' ghost has a mild gap against dimmed muscles at 33–49 % (QUESTIONS 207).
- **Pictures:** `docs/batches/EU/` (three visions side by side; simulated from the screenshots with the test's own matrices).

### ET (2026-12-22): the nerves registered and built
- **Registered:** system `nervous`, layer `nerves`, code `n` (decision 5), Off by default, chunked by body region; placeholder kinds `nerve` and `ganglion`; tree by plexus or division; no presets, edges or content until M25. `nervous` is out of `plannedSystems`.
- **Build settings, measured for all 288 curves** (the 42 drawn ones included, which ER's figures left out):

  | High | Curves | | Low | Curves |
  | --- | ---: | --- | --- | ---: |
  | 8 / 10° | 369,316 | | 6 / 30° | 129,776 |
  | 8 / 15° (planned) | 281,732 | | **6 / 45°** | **99,836** |
  | **8 / 18°** | **245,188** | | 6 / 60° | 85,028 |
  | 8 / 20° | 228,548 | | | |

  With nine meshes the layer is **273,992 / 108,994** (low 39.8 % of high), 1.66 / 0.84 MB in 10 chunks per LOD. **Everything at high: 2,993,578**, 6 k under the 3.0 M budget, so M26 can't add a layer without D7's decision. 8 / 15° would have passed the budget.
- **Coarser bends:** at 18° a tube cuts its bends by up to 1.1 mm (the saphenous nerve), inside the build's 1.5 mm tolerance. `tests/centrelines.test.ts` allows a layer over 10° its own `boundsTol`; the others keep 0.1 mm.
- **Nothing that existed moved:** no old structure's regions changed, no old model file changed. The phone's Thorax with every layer is 284,848 (450 k budget).
- **Drawn nerves:** `drawn` ships in the index and the panel says "Drawn for this app…"; the attribution page has a paragraph. The key in `content/nerves/drawn.json` is now `curves` (the generic build may not name a layer).
- **Colour:** provisional `#e8d27a`; three ghost pairs fail and are recorded (QUESTIONS 206). EU settles it.
- **Goldens** (`docs/batches/ET/goldens.md`), approved by the user and written on 2026-12-22: 311 new IDs, and the changes that a new layer makes to existing entries.
- **Main chunk:** 520.0 kB of 533.
- **Browser tests:** all 279 run once (27 min): 275 passed; the 4 failures were tests holding the old counts or last row, and one wrong wait in the new `nerves.spec.ts`. All 4 pass after the fix; no app code changed for them.
- **ADDING-A-SYSTEM gaps (M27):** a coarser `maxAngle` needs the centreline test's tolerance; a generic script may not use a layer's name as a JSON key; `tests/softContent.test.ts` and `tests/centrelines.test.ts` aren't in its list of tests a new layer touches.

### ES (2026-12-22): the cranial cavity, vertebral canal and perineum
- **Two cavities, 24 boxes**, fitted round bones and ligaments (`content/regions/README.md` says how). Checked against the source's brain and cord, which weren't used in the fit: 278 of 286 parts have at least 60 % of their points inside; the other 8 (the poles of the brain) 31 % or more.
- **111 existing structures move**, listed in `docs/batches/ES/changes.md`: 98 into the cranial cavity (2 of them also into the vertebral canal), 11 into the perineum, and the 2 vertebral veins only lose the cranium. No bone, muscle, ligament or cartilage changes. **No vessel changes its home region, so the vessel files aren't split again.**
- **Differences from the spec** (QUESTIONS 205): the cranial cavity admits the organs too; the perineum stops yielding to the pelvic cavity; 9 overrides.
- **`nervous` is in `plannedSystems`.** ET must take it out when it registers the system, or `regions:volumes` fails.
- **Golden:** only `regions.json` differs (`region:cranial_cavity` and `region:vertebral_canal` are new). Approved by the user on 2026-12-22 and written; its changes are exactly the 111 listed.
- The fixture's `located-in.json` was regenerated. The phone's Thorax falls to 244,104 triangles.

### ERD (2026-12-22): the drawn nerves
- **21 nerves on both sides (42 IDs) drawn by us**, 7 left as text (QUESTIONS 204, the user's decision). `src/systems/nervous/mapping/drawn/`: `routes.ts` holds the waypoints, `route.ts` (`npm run draw-nerves`) pushes them clear of the solids and writes `content/nerves/drawn.json` and `assets/audit/REPORT-drawn-nerves.md`. The deepest overlap is 1.7 mm. 15 pictures in `docs/batches/ER/`.
- **IDs:** 297 of the 311 now have a mesh; `drawn: true` on the 42; `nerve-to-id.json` has a `drawn` section and maps each to `drawn:<id>`.
- **Build:** `source.drawn` in `build.json` (optional); `add_drawn_curves` makes them as Blender curves in the open source, and every later step (curve stage, centrelines, bounds) treats them like the source's. Tested in `npm run test:blender`; the first real build is ET's.
- **For ET:** add `"drawn": "content/nerves/drawn.json"` to the nerves' `build.json`; the panel note and the `ATTRIBUTION.md` line ("drawn for this app, not from Z-Anatomy"). The 42 curves add 66,784 triangles at 8 / 10° and 24,900 at 6 / 30°, so everything at high would pass 3.0 M at 8 / 10°: use a coarser high angle (8 / 15° makes the source's curves 230,404).
- **For ES:** the drawn centrelines count when nerves are placed in regions.
- **For M25:** `nerve-parents.json` covers the source's nerves only; the drawn ones' parents are written by hand.

### ER (2026-12-22): the nerve mapping
- **Audit** of the whole of collection 7 (`src/systems/nervous/mapping/audit_nervous.py`, `npm run audit-nervous`, about 60 s in Blender): `assets/audit/nervous.json`, `REPORT-nervous.md`. 585 geometry objects: 246 nerve curves, 9 peripheral meshes, 329 for M26 (brain, cord, eye, ear), 1 lettering mesh. M26 reads the same JSON.
- **Mapping** (`generate_nerve_ids.py`, `npm run nerve-ids`): **311 IDs**, 255 with a mesh (every nerve object, one each, none excluded) and 56 without; 305 nerves, 6 ganglia; 155 left/right pairs and the cauda equina. 44 major left or midline (87 IDs). Groups: cranial 36, cervical plexus 5, brachial plexus 55, thoracic 2, lumbar plexus 14, sacral plexus 31, spinal nerves 7, autonomic 6 (left and midline).
- **Defects** (QUESTIONS 197–200): 2 unsuffixed objects sided right; the right vagus alone has the abdominal branches; 3 misfiled; 4 renamed. Nothing garbled, nothing crossed.
- **Missing** (201–202, D3): the spec's 18 and 10 more. The spec's "about a fifth of links have no target": measured, 22 of 216 left and midline muscle files name one of the spec's, 59 (27 %) one of either list.
- **For ET (LOD settings):** the low LOD at 6 / 30° is 104,876 triangles, 35 % of the high at 8 / 10° (302,532). 6 / 20° is 46 %, over the 40 % limit. High at 8 / 12° is 264,004 and at 8 / 15° 230,404. The nine meshes add 63,230 before decimation.
- **For M25:** the source has "Subclavian nerve" (nerve to subclavius) and "Posterior interosseous nerve of forearm"; the muscles' texts use "posterior interosseous nerve", "nerve to mylohyoid", "upper/lower subscapular nerves", so the alias list needs those. `nerve-parents.json` is a seed only.
- Not registered (ET does that), so no golden and no app file changed.
- **ADDING-A-SYSTEM gap (M27):** it doesn't say that an ID list can be committed before its system is registered.
