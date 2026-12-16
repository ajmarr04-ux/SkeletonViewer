# Handoff: written 2026-12-16 at the end of M22 EE

## Waiting on the user (first thing next session)
1. QUESTIONS 190 (the right-thigh artery mapped as midline; held out of the batches), 191 (Latin of the "inferior" heart parts), and still 189, 186, 187, 180 with their defaults.

## Next session
**EF** (routine): the vessel pilot, batch P (44 items: abdomen and pelvis, 23 full, 21 brief), one `content-writer`, with `docs/batches/EE/BRIEF.md` and `items.json`. Check every file in full against the brief (parents, continuation direction, territory rule), fix the brief, record the tokens in the plan's EF notes, merge `questions-P.md` into QUESTIONS (from 192).
Done when: the pilot validates; the brief is amended; the changed goldens are listed for the user.

## State
- EE: seeds (`npm run vessel-seeds`), the 21 heart files, 4 example vessel files, the brief and the items (plan's EE notes). The heart layer's `contentPending` is gone; the arteries' and veins' stay until EI.
- Goldens approved and written (panels 25, tiers 8); `npm run check` passes (1,189 tests).
- QUESTIONS: 1–191, the next is 192.

## Things the next session must know
- The seed script lives in `src/systems/cardiovascular/mapping/` (not `scripts/vessels/`: it names layers and kinds).
- Batches after the pilot: A, B, C, then D, E, F (at most 3 at once). C and D are heavy in full entries; split them if the pilot says so.
- The right side is mirrored in EI (`content:mirror`); the writers write left and midline only.
- Run `bash scripts/setup-blender.sh` first.
