# Handoff: written 2026-12-17 at the end of M22 EH

## Waiting on the user (first thing next session)
1. **Approve the goldens** (not yet written): `tiers` 155 entries (111 arteries, 41 veins, the heart, `left_ventricle`, `right_ventricle`), `panels` 140 (the wave's vessels). Only cardiovascular entries change. On approval: `npm run golden -- --write --force`, then `npm run check`.
2. **A standing approval for EI's goldens, if wanted.** Golden changes wait for the user because `CLAUDE.md` forbids `--write --force` without approval, the M22 plan lists every changed entry for approval, and the goldens are the only check that a behaviour change was meant (an agent free to rewrite them would also write a bug into them). A line in the plan such as "In EI, golden changes confined to cardiovascular IDs because of new vessel content may be written without asking, still listed in the notes; any other system's change waits" would let EI finish without the stop.
3. QUESTIONS 190 (the right-thigh artery mapped as midline; held), and with defaults 194 (wave 2's choices), 193, 192, 191, 189, 187, 186, 180.

## Next session
**EI** (routine): `npm run content:mirror` for the right side (check the twins whose anatomy differs: the aortic arch's branches on the right come from the brachiocephalic trunk, the right pulmonary artery, the azygos side; write those by hand as `handWrittenTwins` where needed), synonyms (aorta, vena cava, jugular, carotid, saphenous, portal vein), `contentPending` removed from the vessel layers (the arteries' only once QUESTIONS 190 is answered or decided), goldens listed.
Done when: every vessel written both sides; `validate-content` passes; goldens listed for the user.

## State
- EH: wave 2's 140 files (one written in verification), three fixes, QUESTIONS 194. `validate-content` and tsc pass; Vitest fails only on the goldens awaiting approval.
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- `descending_branch_of_lateral_circumflex_femoral_artery` (unsuffixed) stays held until QUESTIONS 190 is answered.
- Run `bash scripts/setup-blender.sh` first.
