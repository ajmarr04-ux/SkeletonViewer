# Handoff: written 2026-12-15 at the end of M22 ED

## Waiting on the user (first thing next session)
1. **The tiers golden (ED).** Only `tests/golden/tiers.json` changes, and only for the 21 heart IDs (the heart and its 20 parts; every vessel's tiers stay empty until its content). Panels, URLs, search, tree and regions are identical. On approval: `npm run golden -- --write --force`, then `npm run check`, commit.
2. **QUESTIONS 188: the adjacency threshold isn't applied** (three-mesh-bvh ignores `maxThreshold`; every vertex inside the target's padded box counts). Options: (a) fix the distance check and measure every pair both ways, in its own session, every changed organ/lymph golden entry listed; (b) the distance check only; (c) leave it. Default (c).
3. Smaller, with defaults: QUESTIONS 186 (a heart part's tier 1 group), 187 (right ventricle ↔ sternum not found), 180 (heart colour, EL).

## Next session
**EE** (design): link seeds (`scripts/vessels/seed-links.ts` → `assets/build/vessel-link-seeds.json`) from `vessel-parents.json` and the centrelines; the writer brief and item lists in `docs/batches/`; the heart's 21 entries written in the main session.
Done when: seeds reported; brief and items committed; heart entries validate.

## State
- ED: edge types, schemas, checks, tiers, the heart's adjacency (see the plan's ED notes). `npm run check`: passes except the tiers golden (waiting on 1).
- QUESTIONS: 1–188, the next is 189.

## Things the next session must know
- The front matter fields are in `src/systems/cardiovascular/schema.ts`: artery `branchOf?`, `continuesAs?`, `arisesFrom?` (a chamber), `supplies` (may be empty); vein `tributaryOf?`, `continuesAs?`, `opensInto?`, `drains`; `entry` is `full` exactly for a `major` row. Continuation follows the blood (an artery away from the heart, a vein towards it): the brief must say so.
- The inverse names are "has branch" and "has tributary" (the organs own "gives off" and "receives").
- A heart part's `part_of_heart` comes from the ID table with its group; the heart files declare no edges.
- Run `bash scripts/setup-blender.sh` first.
