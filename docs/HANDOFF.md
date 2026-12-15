# Handoff: written 2026-12-15 at the end of M22 ED

## Waiting on the user (first thing next session)
1. Nothing blocking. Smaller, with defaults: QUESTIONS 186 (a heart part's tier 1 group), 187 (right ventricle ↔ sternum not found), 180 (heart colour, EL).

## Next session
**EDA** (design, added after ED): fix the adjacency measurement, the user's answer to QUESTIONS 188 (a). In `scripts/lib/adjacency.ts`, `measureWay` must drop a hit with `hit.distance > distance` (three-mesh-bvh 0.9.18 ignores `maxThreshold`), and every pair is measured both ways, kept if either passes (today only source↔source pairs are). Then `npm run adjacency`, re-read the three reports' sanity checks (QUESTIONS 154, 155, 187 may change), `npm run regions` if needed, and list every changed golden entry for the user before writing.
Done when: a test in `tests/adjacency.test.ts` fails on the old code (a vertex inside the padded box, beyond 4 mm); the three files are rewritten; the golden changes are listed and approved; `npm run check` passes.
Expected from ED's trial: organs 820 → 834 pairs (222 gone, 236 new), lymph 851 → 589, heart 133 → 140; thymus ↔ sternum and spleen ↔ diaphragm stay missing.
After EDA: **EE** (link seeds, the brief and items, the heart's 21 entries).

## State
- ED: edge types, schemas, checks, tiers, the heart's adjacency (see the plan's ED notes). Goldens approved and written (tiers: 21 heart IDs; regions: 3 no-mesh heart parts). `npm run check` passes.
- QUESTIONS: 1–188, the next is 189.

## Things the next session must know
- The front matter fields are in `src/systems/cardiovascular/schema.ts`: artery `branchOf?`, `continuesAs?`, `arisesFrom?` (a chamber), `supplies` (may be empty); vein `tributaryOf?`, `continuesAs?`, `opensInto?`, `drains`; `entry` is `full` exactly for a `major` row. Continuation follows the blood (an artery away from the heart, a vein towards it): the brief must say so.
- The inverse names are "has branch" and "has tributary" (the organs own "gives off" and "receives").
- A heart part's `part_of_heart` comes from the ID table with its group; the heart files declare no edges.
- Run `bash scripts/setup-blender.sh` first.
