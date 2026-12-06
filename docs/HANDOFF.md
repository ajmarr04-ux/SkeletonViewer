# Handoff — written 2026-12-06 at the M18 handover

## Next session
**M18 session DD** (design): the section state with no rendering: the pure model (modes, the plane from bounds, position, flip, lock to region, Match view), the store slice, the `cut=` URL, the keys (`C`, `Shift+C`, `,`, `.`) and the announcements. Plan `docs/PLAN-milestone-18.md`, step 1, decisions 1–5. Trigger: "begin session dd". If the user changed any plan decision, edit the plan first.

## State
- M17 merged as `179c62e` (ajmarr04-ux/SkeletonViewer#38) and live; frozen in `deploy/pages.json`, `current` 18. README rows 17 and 18 updated.
- The branch `claude/keen-clarke-32a10a` was reset to `origin/main` at the handover.
- `npm run check` passes.

## Things the next session must know
- Sections must change nothing while Off: goldens identical, bench and draw calls as M17. The section is outside the isolation history (replace, never push).
- `C`, `,` and `.` are free in `keyAction` (`src/camera/input.ts`).
- Every manifest row has `nonManifoldEdges` (for `REPORT-sections.md`, DG).
- The M16 organ shots page (`src/systems/organs/mapping/shots/page.tsx`) already uses three.js local clipping.
- Label e2e tests that check which labels show must wait for `window.__viewer.labelsAnchored()` (needs `?debug`).
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- QUESTIONS: the next is 158.
