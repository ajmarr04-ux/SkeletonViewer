# Handoff — written 2026-12-08 at the M19 handover

## Next session
**M19 session DI** (routine): bench preparation (plan `docs/PLAN-milestone-19.md`, step 1, decisions 1–3). Add a `DEVICE=organs` link list to `scripts/bench-container.ts` (PC: every layer solid and uncapped via a budget override, with a section, with a muscle at tier 2 + antagonists + a section; iPhone: every layer at low in `reg=thorax`, with a section, "Thorax in section"); check that a budget override works on a `?bench` link and add one generically if not; compute the Thorax total at low from `regionTriangles` (must be under 450 k); run the links in the container for reference; write the user's instructions with the full `/m19/` links in the DI notes. Then the user runs the bench gate. Trigger: "begin session di".

## State
- `m18` frozen at `9de3f6c`, `current` 19; README rows 18 (live) and 19 (in progress); the M19 plan written.
- `/m19/` deploys from `main` after each merge, so the bench links work once DI's branch is merged (or on the live site for links that need no new code).

## Things the next session must know
- The governor's budgets are `DESKTOP_BUDGET` / `PHONE_BUDGET` in `src/scene/budget.ts`; `?debug&budget=<n>` overrides it.
- In the container a section roughly halves the frame rate; only real devices decide (decision 5).
- QUESTIONS 158 (holes left open in the organs, seen in a cut) is the user's input to the stencil decision; the next question is 159.
