# Handoff: written 2026-12-08 at the end of M19 session DM (wrap-up, run before DJ)

## Next session
**M19 session DJ** (design), the milestone's last, once the user's bench figures are in. Trigger: "begin session dj", with the figures. It records them in the plan's DJ notes and in STATUS §12's pending M19 row. It then decides the desktop budget (decision 4: 2.0 M if PC link 1 holds ≥ 71.3 fps median and a 5th percentile ≥ 90 % of that) and stencil capping (decision 5, with QUESTIONS 158), and ticks the last two exit criteria.

**The user bench gate is open:** merge this branch to `main` first (the PC links need DI's `?bench&budget=`), then run the six links in the plan's DI notes ("Instructions for the user"). Confirm `/m19/` is live at the same time.

## State
- DI, DK, DL and DM are done. DM: a fresh-clone `npm run check` passes; Playwright passes 230/230; the main chunk is 504.7 kB; `perf-load` and the container bench match M18; goldens and allowlist unchanged.
- The closing note for the organs phase is in the plan's DM notes.
- QUESTIONS: 1–159; the next is 160.
- After DJ comes the M20 handover (a new spec): freeze `m19` at the merge commit of the milestone's last PR.

## Things DJ must know
- If `DESKTOP_BUDGET` rises to 2.0 M, update these with it:
  - `tests/budget.test.ts` ("everything on is over the desktop budget: the governor caps").
  - `tests/e2e/budget.spec.ts`.
  - STATUS §3, §7 (the every-layer row) and §11 (the governor row), which all say 1.5 M.
  - The container bench's every-layer figure (1,239,658 drawn).
- Stencil capping must be generic and off-switchable. It must pass the M18 pixel check, ≤ 20 draw calls and the main chunk ≤ 509.5 kB.
