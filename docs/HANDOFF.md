# Handoff: written 2026-12-18 at the end of M22 EH (goldens written)

## Waiting on the user
1. QUESTIONS 190 (the right-thigh artery mapped as midline; held), and with defaults 194 (wave 2's choices), 193, 192, 191, 189, 187, 186, 180.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking, from EI to the end of the cardiovascular work (the exact wording in the plan's "Nothing else changes"). Count and list them in the session notes, and stop for the user if any other system's entry changes.

## Next session
**EI** (routine): `npm run content:mirror` for the right side (check the twins whose anatomy differs: the aortic arch's branches on the right come from the brachiocephalic trunk, the right pulmonary artery, the azygos side; write those by hand as `handWrittenTwins` where needed), synonyms (aorta, vena cava, jugular, carotid, saphenous, portal vein), `contentPending` removed from the vessel layers (the arteries' only once QUESTIONS 190 is answered or decided), goldens written under the standing approval (listed in the notes). A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
Done when: every vessel written both sides; `npm run check` passes.

## State
- EH: wave 2's 140 files (one written in verification), three fixes, QUESTIONS 194. Goldens (tiers 155, panels 140, regions 4) approved and written; `npm run check` passes.
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- `descending_branch_of_lateral_circumflex_femoral_artery` (unsuffixed) stays held until QUESTIONS 190 is answered.
- Run `bash scripts/setup-blender.sh` first.
