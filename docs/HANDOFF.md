# Handoff: written 2026-12-10 at the end of M20 DU

## Next session
DV (routine): the two remaining lymph-node batches with `content-writer` (A: thorax and abdomen, 43; B: pelvis and lower limb, 28; at most 3 at once, both can run together), checked; synonyms; mirror; remove `contentPending`; new goldens (the user's approval); full checks; `/m20/` (plan `docs/PLAN-milestone-20.md`).
Done when: goldens approved; exit criteria ticked.

## State
- DU done (see the plan's DU notes):
  - the lymphoid organs and two example nodes written by hand;
  - pilot batch P (32 nodes, 58,921 tokens), read in full and fixed;
  - the brief fixed for DV;
  - the mirror now swaps sided region keys.
- `npm run check`: fails only on the six tests that read the goldens (golden tiers and panels, graphShip ×3, graphTiers). A dump showed only lymph IDs differ: 72 panels and 30 tiers entries. Written in DV with approval, after the rest of the content.
- Open fan-out work: DV batches A and B: `docs/batches/DU/items.json` (`batch` A, B), brief `docs/batches/DU/BRIEF.md`.
- QUESTIONS: 1–165, the next is 166.

## Waiting on the user
- QUESTIONS 160 and 162–165 have defaults; nothing is blocked on them.

## Things the next session must know
- Dispatch: "Brief: docs/batches/DU/BRIEF.md. Your batch: docs/batches/DU/items.json, entries with batch A (or B). Write doubts to docs/batches/DU/questions-<letter>.md."
- After the batches: `npm run content:mirror`, then `validate-content`. Read the sub-group files (iliac, inguinal, lacunar) closely: the pilot's one real error was a sub-group.
- Synonyms (`content/synonyms.json`) for the lymph IDs ("Virchow's node", "tonsils", "jugulodigastric/tonsillar node" …) are DV's.
- Remove `contentPending` from `src/systems/lymphatic/lymph_nodes/content.ts` once every file is written (the warning then goes).
- Existing IDs' golden entries must not change; dump and compare before asking for approval.
