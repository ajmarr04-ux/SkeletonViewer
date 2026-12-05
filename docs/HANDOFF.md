# Handoff — written 2026-12-05 at the end of M17 session DC

## Next session
**M17 is done.** Next: the user merges the M17 branch (`claude/keen-clarke-32a10a`) into `main` (a PR when they ask for one; run `npm run check` in a fresh clone first, as DC did). Then the **M18 handover** (CLAUDE.md "Milestone handover"): freeze `m17` in `deploy/pages.json` at the merge commit and set `current` to 18; confirm `/m17/` is live with the user and tick "Hosted copy is live" in `docs/PLAN-milestone-17.md` and the README row; write `docs/PLAN-milestone-18.md` from `SPEC-organs.md` §11 (M18: cross-sections, the "Thorax in section" preset, the section e2e of §10).

## State
- M17 sessions CU–DC done; exit criteria ticked except the hosted copy (on merge).
- `npm run check` passes in a fresh clone; Playwright 209 of 209 after DC's label test update.
- Labels: the topmost visible structure, anchored on the structure itself (DB, DC). Settling after a camera stop is slow under SwiftShader (seconds); about 0.3 s of work with every layer.

## Things the next session must know
- ADDING-A-SYSTEM findings for M19 are collected in the M17 plan's DC notes.
- Label e2e tests that check which labels show must wait for `window.__viewer.labelsAnchored()` (needs `?debug`).
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- QUESTIONS: the next is 158.
