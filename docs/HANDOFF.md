# Handoff — written 2026-12-03 at the M16 → M17 handover

## Next session
**Session CU** ("begin session cu", plan step 1, design): the three generic platform extensions M17 needs: a transitive tier step, the `byField` tree builder, and presets that isolate a group. Each is proven on the fixture, and all goldens stay unchanged. CV (adjacency) is independent and could go first instead.

## State
- M16 merged (`a239e9c`, ajmarr04-ux/SkeletonViewer#37) and `/m16/` live; frozen in `deploy/pages.json`, `current` 17.
- `docs/PLAN-milestone-17.md` written: sessions CU–DB, decisions 1–11.
- `npm run check` passes.

## Waiting on the user
- A look at the plan's decisions, mainly 2 (a golden checkpoint per session that changes organ entries), 6 (adjacency) and 10 (labels). Sessions build them as written unless told otherwise.

## Things the next session must know
- The colour-by-region pause and the membranes colour were done in M16 CQ.
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- 4 organ structures have no region until CX re-runs `npm run regions` (ileum, caecum, rectum, anal canal).
- The fixture registry carries the real systems: anything added to the organs can change the fixture e2e too.
- QUESTIONS: the next is 154.
