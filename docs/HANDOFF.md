# Handoff: written 2026-12-17 at the end of M22 EF

## Waiting on the user (first thing next session)
1. **Approve the goldens** (not yet written): `tiers` 51 entries (30 arteries, 21 veins: the 44 pilot vessels and the vessels they link to), `panels` 44 (the pilot vessels). Only artery and vein entries change. On approval: `npm run golden -- --write --force`, then `npm run check`.
2. QUESTIONS 190 (the right-thigh artery mapped as midline; held out of the batches), and with defaults 192 (the pilot's choices), 191, 189, 187, 186, 180.

## Next session
**EG** (routine): the first wave, batches A, B and C (`docs/batches/EE/items.json`; 44 + 53 + 51 items), three `content-writer`s at once with the amended `docs/batches/EE/BRIEF.md` (the EF dispatch prompt in the plan's EF notes pattern: brief, batch letter, files, `questions-<batch>.md`, the summary format). Verify: validate, read at least 2 files per batch in full (more for full entries), check the cross-batch continuations (the brief's "Links another batch already wrote"), merge the questions from 193, record the tokens, list the goldens.
Done when: A–C validate; goldens listed for the user.

## State
- EF: the pilot's 44 files (`content/arteries/`, `content/veins/`), the brief amended, QUESTIONS 192. `validate-content` and tsc pass; Vitest fails only on the goldens awaiting approval (`golden`, `graphTiers`, `graphShip`).
- QUESTIONS: 1–192, the next is 193.

## Things the next session must know
- Batches run in parallel can't see each other's continuations until they finish: after the wave, grep every `continuesAs:` target and check its own file has no `branchOf` / `tributaryOf` for the same link (the femoral artery is in batch F, wave EH).
- After EG: D, E, F (EH), then the mirror, synonyms and `contentPending` removed (EI). `descending_branch_of_lateral_circumflex_femoral_artery` stays held until QUESTIONS 190 is answered.
- Run `bash scripts/setup-blender.sh` first.
