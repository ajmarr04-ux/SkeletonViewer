# Handoff — written 2026-12-01 at the end of M15 CJ

## Next session
CK (routine): M15 wrap-up (plan step 9): `npm run check`; all six goldens unchanged; `git diff 85c43d3` empty for the header's paths; parity against the committed files once more; the full Playwright run in the background with a log grep (both projects); the container parity table (bench, perf-load, main chunk) against M14 CB; `CLAUDE.md`, `README.md`, `STATUS.md`; merge to `main`; `/m15/` checked by the user. `current` goes to `null` (the platform phase ends).
Done when: exit criteria ticked; `/m15/` live.

## State
- Last commit: M15 CJ (`docs/ADDING-A-SYSTEM.md`, `tests/docsPaths.test.ts`)
- `npm run check`: pass (915 tests); goldens unchanged
- Open fan-out work: none

## Waiting on the user
- **Checkpoint CJ:** the user reads `docs/ADDING-A-SYSTEM.md`. Apply any changes they ask for before (or at the start of) CK.
- QUESTIONS 140: still open (default taken in CH).

## Things the next session must know
- `tests/docsPaths.test.ts` checks backticked paths with a slash in `docs/ADDING-A-SYSTEM.md`; add other docs to its `DOCS` list if wanted.
- The edge type table in `STATUS.md` §5 is generated (`npm run docs:tables`).
- `.claude/agents/` still holds `mesh-auditor.md` and `verifier.md` (WORKFLOW_NEW §8 says delete them; listed in STATUS §14).
- QUESTIONS: the next is 141. Kill stale `vite preview` servers before Playwright.
