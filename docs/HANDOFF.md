# Handoff — written 2026-12-04 at the end of M17 session CW

## Next session
**Session CX** ("begin session cx", plan step 4, design): the organs' runtime descriptors:
- tier rules and their wording per kind (spec §6.2; the transitive step for the duct tree exists since CU);
- panel sections (spec §7.2: Parts / Part of, Organ system, Continuous with, Branches from / Gives off, Drains into / Receives, Covers / Covered by, Lies against grouped by layer, Hormones, Functions, Clinical note);
- the tree by organ system (`byField` on `group`), the presets (Organs, Respiratory, Digestive, Urinary, Endocrine; preset `group` exists since CU), search fields, label priorities, the duct shade (decision 11);
- `npm run regions` again (decision 9).
CX ends green **except for golden differences, all on organ IDs** (decision 2); a musculoskeletal difference stops the session. List any musculoskeletal search change for DA's checkpoint.

## State
- CW done: six edge types, the full schemas, extractors and checks per kind, `adjacent_to` from the measured file (820 pairs, incl. the two QUESTIONS 154 overrides), shipped in the organs chunks only.
- `npm run check` passes (995 tests); goldens unchanged; main chunk unchanged; musculoskeletal chunks byte-identical.

## Things the next session must know
- Step names are edge IDs and inverse labels: `part_of_organ` / `has organ part`, `branches_from` / `gives off`, `drains_into` / `receives`, `continuous_with`, `covers` / `covered by`, `adjacent_to`.
- `part_of_organ` edges exist only once content files exist; the tier engine's parts expansion uses the ID table, so tiers can rely on that.
- The organ part types are a constant in `src/systems/organs/schema.ts` (`ORGAN_PART_TYPES`); move them to the kind's `partTypes` if the panel needs them.
- No content files exist yet; `contentPending` stays on both layers until DA.
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- QUESTIONS: the next is 156.
