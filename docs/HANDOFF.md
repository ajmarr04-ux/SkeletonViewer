# Handoff — written 2026-12-01 after the M15 handover

## Next session
None planned. **The platform phase is over** (M11–M15). `deploy/pages.json` has `"current": null`; `m1`–`m15` are frozen and live. The next milestone needs a new spec from the user; a new system then follows `docs/ADDING-A-SYSTEM.md` and `STATUS.md` §3–§5, and its handover sets `current` to the new milestone number.

## State
- Last commit: M15 handover (`m15` frozen at `c978fb8`, the merge of #35; `current: null`)
- `npm run check`: pass; all six goldens unchanged since M14
- Open fan-out work: none

## Waiting on the user
- A new spec, whenever wanted.
- QUESTIONS 140: still open (refit the body-region volumes before vessels or organs get membership). The content review of QUESTIONS 1–140 and the per-browser bench table (M5 step 12) stay open, any time.

## Things the next session must know
- Before any milestone merge, run `npm run check` in a fresh clone (with `node_modules` symlinked): git-ignored files in the container hid M15's deploy failure (#35).
- `bench-container.ts` takes its directory relative to the working directory; to bench another build, run it from that build's folder.
- QUESTIONS: the next is 141. Kill stale `vite preview` servers before Playwright.
