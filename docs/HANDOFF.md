# Handoff — written 2026-12-01 at the end of M15 CK

## Next session
None planned: **M15 ends the platform phase** (`SPEC-platform.md` §11). The next step is the user's:
1. Merge `claude/keen-clarke-32a10a` into `main` (a PR, when the user asks for one), so Deploy builds `/m15/`.
2. The user confirms `https://ajmarr04-ux.github.io/SkeletonViewer/m15/` is live.
3. Then the handover (`CLAUDE.md` "Milestone handover"): freeze `"m15": "<merge commit SHA>"` in `deploy/pages.json`, set `"current": null` (no new spec yet), tick "Hosted copy is live" in `docs/PLAN-milestone-15.md`, set README row 15 to Live (frozen at the SHA).
Don't set `current` to `null` before `/m15/` is live: `scripts/build-pages.sh` builds `/m<current>/` from the branch head.

## State
- Last commit: M15 CK (wrap-up: parity again, full e2e, container parity table, docs)
- `npm run check`: pass (915 tests); all six goldens unchanged since `85c43d3`
- `models:parity` against the committed files: OK (rebuild in `.cache/parity/ck`, container-local)
- Full e2e: 201/205 with two workers; the 4 timing failures pass alone
- Open fan-out work: none

## Waiting on the user
- The merge and the `/m15/` check (above).
- QUESTIONS 140: still open (refit the body-region volumes before vessels or organs get membership).

## Things the next session must know
- A new system starts from `docs/ADDING-A-SYSTEM.md` and `STATUS.md` §3–§5.
- `bench-container.ts` takes its directory relative to the working directory; to bench another build, run it from that build's folder.
- QUESTIONS: the next is 141. Kill stale `vite preview` servers before Playwright.
