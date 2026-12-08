# Handoff — written 2026-12-08 at the end of M19 session DL

## Next session
**M19 session DJ** (design), once the user's bench figures are in: record them in the plan's DJ notes and the pending M19 row of `STATUS.md` §12, decide the desktop budget (decision 4: 2.0 M if PC link 1 holds ≥ 71.3 fps median and its 5th percentile is ≥ 90 % of that) and stencil capping (decision 5, with QUESTIONS 158). Trigger: "begin session dj" with the figures.

**The user bench gate is still open:** merge this branch to `main` first (the PC links need DI's `?bench&budget=`), then run the six links in the plan's DI notes ("Instructions for the user").

If the figures can't come before the end of the milestone, DM (wrap-up) can run first and DJ follow as a small session after it; say so in the plan.

## State
- DI, DK and DL done; DJ and DM left.
- `STATUS.md` describes the organs phase (the M16–M18 notes are folded in); `docs/ADDING-A-SYSTEM.md` has 19 steps with every finding.
- QUESTIONS: 1–159; the next is 160.

## Things the next session must know
- If DJ raises `DESKTOP_BUDGET` to 2.0 M, `tests/budget.test.ts` ("everything on is over the desktop budget: the governor caps") and `tests/e2e/budget.spec.ts` change with it, and STATUS §7 (the every-layer row), §11 (the governor row) and §3 (the budget sentence) say 1.5 M.
- The section keys (`C`, `,`, `.`) act only with the canvas focused (M18 design).
