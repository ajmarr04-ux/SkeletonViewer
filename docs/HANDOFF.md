# Handoff — written 2026-12-03 at the end of M16 session CT

## Next step
**Merge the M16 branch (`claude/keen-clarke-32a10a`) into `main`**, then confirm that https://ajmarr04-ux.github.io/SkeletonViewer/m16/ is live. After that, the M17 handover (CLAUDE.md "Milestone handover"):
1. Freeze `"m16"` in `deploy/pages.json` at the merge commit and set `current` to 17.
2. Tick "Hosted copy is live" in `docs/PLAN-milestone-16.md` and update README row 16.
3. Write `docs/PLAN-milestone-17.md` from `SPEC-organs.md` §11 (M17: the organs' content, registry lines, tier rules).

## State
- M16 sessions CL–CT are done, and every exit criterion is ticked except the hosted copy.
- `npm run check` passes in a fresh clone. Playwright passes in both projects (205 tests; CT fixed 4 test expectations that still counted two systems).
- Main chunk: 497.0 kB (budget 509.5). `perf-load` and `bench-container` match M15 with the organs Off. With every layer On, the budget governor caps layers to low (1.24 M triangles).

## Things the next session must know
- The ADDING-A-SYSTEM findings for M19 are collected in the plan's CT notes.
- The Vite **dev** server fails on `virtual:skeleton-graph` ("Failed to resolve import …/content/cartilage"); use `npx vite build` + `npx vite preview`.
- 4 organ structures have no region until M17 (ileum, caecum, rectum, anal canal).
- Spec §5.2 differs by the user's choice: `perineum` admits the musculoskeletal system only.
- `bench-container` from another build's folder: run it from inside that folder (absolute paths fail).
- QUESTIONS: the next is 154.
