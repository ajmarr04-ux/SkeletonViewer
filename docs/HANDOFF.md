# Handoff: written 2026-12-10 at the end of M20 DT (golden checkpoint)

## Next session
First: if the user approved the DT goldens, write them (`npm run golden -- --write --force`) and run `npm run check`.
Then DU (routine): the lymphatic content. The full entries first (the spleen, the thymus and its lobes, the tonsils: lymphoid organs, full only), then the `content-writer` pilot batch of lymph nodes (brief entries), checked in full, the brief fixed (`SPEC-circulatory.md` §6.2; plan `docs/PLAN-milestone-20.md`).
Done when: `validate-content` passes; the pilot's tokens are recorded.

## State
- DT done (see the plan's DT notes):
  - generic `toRegion` edges, tested on the fixture (`sits_in`);
  - the lymphatic edge types, schemas, tiers, panels (Inconstant badge), search and tree;
  - `adjacency-lymph.json` (851 pairs; spleen ↔ stomach found; QUESTIONS 155 closed).
- `npm run check` passes except the six tests that read the goldens (golden tiers and panels, graphShip ×3, graphTiers). A dump showed only lymph IDs differ: 163 tiers and 164 panels entries. Fixture e2e: 14 passed; the app's layers and smoke e2e passed.
- Main chunk 508.8 kB (cap 519.7).
- QUESTIONS: 1–161, the next is 162. 160 is open, with its default.

## Waiting on the user
- Approval of the new IDs' golden entries (tiers and panels for the lymph IDs; nothing else changes).
- QUESTIONS 160 (default: separate IDs). Nothing is blocked on it.

## Things the next session must know
- Content goes in `content/lymph/` (the layer's `folder`). Front matter:
  - a node: `entry: brief|full`, `group` = the ID table's group, `drainsFrom` (structure IDs or body region keys, same side), `inconstant: true` only where the ID table has it;
  - a lymphoid organ: `functions`, plus `parts`/`parent`/`partType` exactly as `content/lymph-ids.json`.
- Remove `contentPending` from `src/systems/lymphatic/lymph_nodes/content.ts` once every file is written (DV).
- Writing content changes the lymph IDs' panel goldens again (written in DV with the user's approval). Existing IDs' entries must not change.
- The stomach doesn't list the spleen: `lymph_adjacent_to` ships only with the lymphatic system. Showing it from the organs is a planned golden change, not for M20.
