# Handoff — written 2026-11-28 at the end of M15 planning

## Next session
CC (design): the parity tool (`npm run models:parity`, `scripts/lib/parity.ts`, `check-models --models/--manifests`) and the baseline: rebuild all five model files with today's unchanged scripts into `.cache/parity/m14/` and compare with the committed ones.
Done when: parity unit tests pass; the baseline result and timings are in CC's notes in `docs/PLAN-milestone-15.md`; gate only if names, per-node triangles or bounds (≤ 0.01 mm) don't reproduce.

## State
- Last commit: M15 planning (this session)
- `npm run check`: pass (planning touched only docs, `README.md`, `CLAUDE.md`, `deploy/pages.json`)
- Open fan-out work: none

## Waiting on the user
none (decisions 1–9 in the plan stand unless the user changes them; 1, 4 and 5 are the ones worth a look)

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first; the soft build takes about 8 min, the bones about 45 s. Run them in the background with a log.
- Never overwrite `public/models/` or `assets/build/manifest*.json` in M15 (decision 1); redirect every rebuild to `.cache/`.
- The allowlist's six M15 entries go in CE (builds) and CF (mapping).
- Main chunk 494,550 B (budget 500.1 kB). QUESTIONS: the next is 140.
- Kill stale `vite preview` servers before a Playwright run (`pkill -f "vite preview"`).
