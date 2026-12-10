# Handoff: written 2026-12-10 at the end of M20 DR

## Next session
DS (design): the lymphatic audit and mapping (`src/systems/lymphatic/mapping/generate_lymph_ids.py` → `content/lymph-ids.json`, `assets/mapping/lymph-to-id.json`), `build.json` and the build (`SPEC-circulatory.md` §3, §4.1; `docs/HANDOVER-M19.md` §6).
Done when: 164 meshes mapped, every exclusion with a reason; models under budget; `check-models` passes (plan `docs/PLAN-milestone-20.md`).

## State
- DR done: cavity precedence (`cavityPrecedence`, `cavityMask` in `src/regions/membership.ts`); `cavity: true` on the 7 cavities and `yieldsToCavity: true` on the 27 walls, back, perineum and limb regions; every `admits` list but the perineum's gained `lymphatic` and `cardiovascular`, allowed by `plannedSystems` in `content/regions/regions.json`. See the plan's DR notes.
- `npm run check`: pass (1,080 tests).
- Goldens: none changed. `located-in.json` changed only its `sourceHash`. QUESTIONS: 1–159; the next is 160.
- `deploy/pages.json`: `current` 20; `m19` frozen at `f269971`.

## Waiting on the user
- Optional: the DR decision to mark the regions that yield (`yieldsToCavity`) rather than treat every non-cavity region as a wall or limb (the plan's DR notes say why). Nothing is blocked on it.

## Things the next session must know
- When the lymphatic system is registered (DT), take `lymphatic` out of `plannedSystems` in `content/regions/regions.json`, or `regions:volumes` fails. `cardiovascular` stays until M21.
- The lymph node kind (DT) uses `bodyWords: { full: { min: 40, max: 80 }, brief: { min: 12, max: 35 } }`, `entry: entryField` in its schema, and Functions marked `fullOnly`.
