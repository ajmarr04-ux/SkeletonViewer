# Handoff — written 2026-11-28 at the close of M14

## Next session
M15 planning (design): write `docs/PLAN-milestone-15.md` from `SPEC-platform.md` §11 (M15: `build.json`, the Python build reading per-layer config, the curve spike, the `STATUS.md` platform rewrite, `docs/ADDING-A-SYSTEM.md`), set `deploy/pages.json` `"current": 15`, and add an M15 row to `README.md`.

## State
- M14 is done and frozen: `m14` at `85c43d3` (the merge of PR #32), `"current": null`
- `npm run check`: pass (823 tests, 1 skipped)
- Open fan-out work: none

## Things the next session must know
- **CA's shader is 15–25 % slower in the container with no pattern drawn** (SwiftShader; table in the M14 CB notes). The user's device check approved the look; no device frame rates were taken on the surface-locked version. If M15 benches on devices, include link 3 (M14 BZ notes) with the iPhone's Low Power Mode off.
- The allowlist's six M15 entries (the Python build and mapping scripts) are M15's to remove.
- Kill stale `vite preview` servers before a Playwright run (`pkill -f "vite preview"`).
- Main chunk 494,550 B (budget 500.1 kB, 5.5 kB left).
- QUESTIONS: the next is 140.
