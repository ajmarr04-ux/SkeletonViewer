# Handoff: written 2026-12-16 at the end of M22 EE

## Waiting on the user (first thing next session)
1. **Approve the goldens** (not yet written): `panels` 25 entries (the heart and its 20 parts, and the 4 example vessels: Latin subtitle, `written: true`, the summary); `tiers` 8 entries (the 4 examples; `coeliac_trunk`, `posterior_division_of_internal_iliac_artery_left`, `axillary_vein_left`, `inferior_vena_cava_abdominal_part` gain them). On approval: `npm run golden -- --write --force`, then `npm run check`.
2. QUESTIONS 190 (the right-thigh artery mapped as midline; held out of the batches), 191 (Latin of the "inferior" heart parts), and still 189, 186, 187, 180 with their defaults.

## Next session
**EF** (routine): the vessel pilot, batch P (44 items: abdomen and pelvis, 23 full, 21 brief), one `content-writer`, with `docs/batches/EE/BRIEF.md` and `items.json`. Check every file in full against the brief (parents, continuation direction, territory rule), fix the brief, record the tokens in the plan's EF notes, merge `questions-P.md` into QUESTIONS (from 192).
Done when: the pilot validates; the brief is amended; the changed goldens are listed for the user.

## State
- EE: seeds (`npm run vessel-seeds`), the 21 heart files, 4 example vessel files, the brief and the items (plan's EE notes). The heart layer's `contentPending` is gone; the arteries' and veins' stay until EI.
- `npm run check`: tsc and every later step pass; Vitest fails only on the goldens awaiting approval (`golden` tiers and panels, and `graphTiers` / `graphShip`, which compare with `tiers.json`). `tests/graph.test.ts` now lets a system with any layer `contentPending` have empty authored types (the heart is written, the vessels not).
- QUESTIONS: 1–191, the next is 192.

## Things the next session must know
- The seed script lives in `src/systems/cardiovascular/mapping/` (not `scripts/vessels/`: it names layers and kinds).
- Batches after the pilot: A, B, C, then D, E, F (at most 3 at once). C and D are heavy in full entries; split them if the pilot says so.
- The right side is mirrored in EI (`content:mirror`); the writers write left and midline only.
- Run `bash scripts/setup-blender.sh` first.
