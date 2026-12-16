# Handoff: written 2026-12-15 at the end of M22 EDA

## Waiting on the user (first thing next session)
1. With defaults: QUESTIONS 189 (spleen ↔ diaphragm, thymus ↔ sternum, stomach ↔ diaphragm not found: no overrides), 186, 187, 180.

## Next session
**EE** (design): link seeds (`scripts/vessels/seed-links.ts` → `assets/build/vessel-link-seeds.json`) from `vessel-parents.json` and the centrelines; the writer brief and item lists in `docs/batches/`; the heart's 21 entries written in the main session.
Done when: seeds reported; brief and items committed; heart entries validate.

## State
- ED: edge types, schemas, checks, tiers, the heart's adjacency (see the plan's ED notes). Goldens approved and written (tiers: 21 heart IDs; regions: 3 no-mesh heart parts). `npm run check` passes.
- EDA: the adjacency fix (plan's EDA notes). Goldens approved and written (tiers 219, panels 202); the colours report regenerated (200 touching pairs). `npm run check` passes.
- QUESTIONS: 1–189, the next is 190.

## Things the next session must know
- The front matter fields are in `src/systems/cardiovascular/schema.ts`: artery `branchOf?`, `continuesAs?`, `arisesFrom?` (a chamber), `supplies` (may be empty); vein `tributaryOf?`, `continuesAs?`, `opensInto?`, `drains`; `entry` is `full` exactly for a `major` row. Continuation follows the blood (an artery away from the heart, a vein towards it): the brief must say so.
- The inverse names are "has branch" and "has tributary" (the organs own "gives off" and "receives").
- A heart part's `part_of_heart` comes from the ID table with its group; the heart files declare no edges.
- Run `bash scripts/setup-blender.sh` first.
