# Handoff — written 2026-12-08 at the end of M19 session DK

## Next session
**M19 session DL** (design): the documents (plan `docs/PLAN-milestone-19.md`, step 4, decision 9): `STATUS.md` §2–§5 for the organs system, sections and the new regions (fold in and remove the M16–M18 notes at the top), and `docs/ADDING-A-SYSTEM.md` with every finding from the M16 CT, M17 DC and M18 DH notes (each step naming the fixture file); `tests/docsPaths.test.ts` must pass. Leave STATUS §12's device rows for DJ. Trigger: "begin session dl".

**The user bench gate is still open** (the user can't run it yet): merge this branch to `main` first (the PC links need DI's `?bench&budget=`), then the six links in the plan's DI notes. DJ (budget and stencil) runs once the figures are in.

## State
- DI done: `?bench&budget=`, `DEVICE=m19` bench links, the Thorax at low 172,167 (ticked).
- DK done (before DJ, the order change is in the plan): axe, keyboard and announcement tests for the organs and sections, all passing; no violation found. A muscle part's noun is now "muscle part" (`src/systems/musculoskeletal/muscles/layer.ts`).
- QUESTIONS 159 (new): "Organs" pressed after "Respiratory" changes nothing and says nothing. Default (a) leave it. The next question is 160.

## Things the next session must know
- If DJ raises `DESKTOP_BUDGET` to 2.0 M, `tests/budget.test.ts` ("everything on is over the desktop budget: the governor caps") and `tests/e2e/budget.spec.ts` change with it.
- The section keys (`C`, `,`, `.`) act only with the canvas focused (M18 design).
