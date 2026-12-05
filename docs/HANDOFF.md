# Handoff — written 2026-12-05 at the end of M17 session CY

## Next session
**Session CZ** ("begin session cz", plan step 6, routine): the digestive system's content, 42 files in `content/organs/`, then `npm run content:mirror`, `npm run validate-content`, `npm run regions` (the ileum, rectum and anal canal get a region once their `continuousWith` is written), a few panels read in `npx vite build` + `npx vite preview`, `npm run golden` (differences on organ IDs only; a musculoskeletal difference stops the session).

## State
- CY done: 42 respiratory files (36 by hand, 6 mirrored), `handWrittenTwins` for asymmetric twins, QUESTIONS 156.
- `npm run check` is green **except the golden comparisons** (decision 2): `golden.test.ts` tiers/panels/tree/regions, `graphTiers` all-On and `graphShip` two load orders, all on organ IDs. They stay red until the user approves at DA's checkpoint; never `golden --write --force` without that approval.
- No musculoskeletal search change so far.

## Things the next session must know
- The pharynx, its three parts, the epiglottis and the nasal mucosa are already written (CY); the laryngopharynx is `continuousWith` the oesophagus, so the oesophagus file should say the same back.
- An asymmetric left/right pair goes in `handWrittenTwins` (`src/systems/organs/organs/content.ts`); a right-side ID with no twin is simply written by hand.
- `organSystem` must equal the ID row's `group`; a duct may only branch from a duct or an organ.
- Drafting calls go in the CY-style note in QUESTIONS; the next question is 157.
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- `docs:tables -- --check` fails after any content change that alters edge counts: re-run `npm run docs:tables`.
