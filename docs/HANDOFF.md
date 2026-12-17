# Handoff: written 2026-12-17 at the end of M22 EG (goldens written)

## Waiting on the user
1. **A standing approval for the vessel goldens, if wanted.** Today every golden change waits for the user, because:
   - `CLAUDE.md` says never run `npm run golden -- --write --force` without the user's approval;
   - the M22 plan says "every changed entry is listed for the user's approval";
   - the goldens are the only check that a behaviour change (tiers, panels, URLs, search, tree, regions for all IDs) was meant. If the agent could rewrite them on its own, a bug that changes a bone's tiers would be written into the snapshot and pass.
   A standing approval would be a line in the plan, for example: "In EH and EI, golden changes confined to cardiovascular IDs (and the heart's chambers' great vessels) because of new vessel content may be written without asking; they are still counted and listed in the session notes, and any change to another system's entry still waits for the user." Without it, EH ends with the goldens listed, as before.
2. QUESTIONS 190 (the right-thigh artery mapped as midline; held), and with defaults 193 (wave 1's choices), 192, 191, 189, 187, 186, 180.

## Next session
**EH** (routine): the second wave, batches D, E and F (`docs/batches/EE/items.json`; 49 + 38 + 53 items), three `content-writer`s at once with `docs/batches/EE/BRIEF.md`, dispatched as in EG. Verify as in EG (the plan's EG notes: the continuation-vs-parent check, the no-link list, files read in full); D's links into wave 1 are listed under "For EH" there. Merge the questions from 194, record the tokens, list the goldens.
Done when: D–F validate; goldens listed for the user (or written under a standing approval).

## State
- EG: wave 1's 148 files, two fixes, QUESTIONS 193, the brief's parent rule softened. Goldens approved and written: `npm run check` passes (1,189 tests).
- QUESTIONS: 1–193, the next is 194.

## Things the next session must know
- After EH: EI (the mirror, synonyms, `contentPending` removed, goldens). `descending_branch_of_lateral_circumflex_femoral_artery` stays held until QUESTIONS 190 is answered; EI can't drop `contentPending` for the arteries without its file or a decision.
- Run `bash scripts/setup-blender.sh` first.
