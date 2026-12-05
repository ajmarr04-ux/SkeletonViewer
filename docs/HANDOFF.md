# Handoff — written 2026-12-05 at the end of M17 session CZ

## Next session
**Session DA** ("begin session da", plan step 7, routine, **checkpoint**): the urinary and endocrine systems and the membranes (the last 22 IDs: 17 organs-layer, 5 membranes; mirror where twins match), the synonyms of spec §7.1 (windpipe, gullet, food pipe, large intestine, small intestine, gall bladder, adrenal gland, pituitary gland; don't repeat a `commonName`), then `npm run content:mirror`, `npm run validate-content` (no "content pending" warning left), `npm run docs:tables`, `npm run regions`, a few panels read, `npm run golden`. **Checkpoint (decision 2):** show the user every new golden entry and any musculoskeletal search change (synonyms can bring one), and ask for approval before `golden --write --force`.

## State
- CZ done: 48 digestive files (42 by hand, 6 mirrored); `inheritAll` settles region inheritance chains; nothing is unplaced; QUESTIONS 157 (anal canal region).
- `npm run check` is green **except the golden comparisons**: `golden.test.ts` tiers/panels/tree/regions, `graphTiers` all-On and `graphShip` two load orders, all on organ IDs. Never `golden --write --force` without the user's approval at DA's checkpoint.
- No musculoskeletal search change so far.

## Things the next session must know
- Membranes: `covers` organs or organ parts (at least one). The digestive membranes (greater and lesser omentum, mesocolon, meso-appendix) cover CZ's structures; the pleura covers the lungs (CY).
- Glands (endocrine): `organSystem: [endocrine]`, `hormones` list; their tier 1 is measured neighbours only.
- The ureters drain into the bladder (spec §6.1); kidneys have the renal pelvis as a part (`portion`).
- Drafting calls go in a CY/CZ-style note in QUESTIONS; the next question is 158.
- Golden scan: compare by ID with organ and membrane IDs removed; the tree's `rows:order` with organ rows removed (1,350 rows identical so far).
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
