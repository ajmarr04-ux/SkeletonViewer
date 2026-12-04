# Handoff — written 2026-12-04 at the end of M17 session CX

## Next session
**Session CY** ("begin session cy", plan step 5, routine): the respiratory system's content, 30 files (organ 4, part 6, duct 20) in `content/organs/`, then `npm run content:mirror`, `npm run validate-content`, a few panels read in `npx vite build` + `npx vite preview`, `npm run golden` (differences on organ IDs only; a musculoskeletal difference stops the session).

## State
- CX done: real tiers, panels, tree, presets and search for the organs and membranes; `part_of_organ` from the ID table; no duct shade (reason in `src/systems/organs/organs/layer.ts`).
- `npm run check` is green **except the golden comparisons** (decision 2): `golden.test.ts` tiers/panels/tree/regions, `graphTiers` all-On and `graphShip` two load orders, all on organ IDs. They stay red until the user approves at DA's checkpoint; never `golden --write --force` without that approval.
- No musculoskeletal search change so far.

## Things the next session must know
- Panels show every section while unwritten; a relationship written in a file says "Not written yet" until that file exists.
- Tier 1 = every written relationship both ways; a duct's tier 2 walks up `branches_from` and down `gives off` separately. A duct may only branch from a duct or an organ (so a segmental bronchus names its lobar bronchus, never a lobe). The spec writes trachea ↔ main bronchi as `continuousWith`.
- `organSystem` must equal the ID row's `group` (the pharynx and its parts: `[respiratory, digestive]`).
- The ileum, rectum and anal canal get a region only once their `continuousWith` is written (CZ); re-run `npm run regions` then.
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- QUESTIONS: the next is 156.
