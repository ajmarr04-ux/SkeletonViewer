# Handoff — written 2026-11-29 at the end of M15 CI

## Next session
CJ (routine): `docs/ADDING-A-SYSTEM.md`, a short numbered list of what to write for a new system, each step naming the fixture file that does it for `demo` (plan step 8, decision 7).
Done when: the doc is written; `tests/docsPaths.test.ts` (every backticked repo path in the doc exists) passes; **checkpoint: the user reads it**.

## State
- Last commit: M15 CI (`STATUS.md` rewritten, `scripts/docs/tables.ts`, `npm run docs:tables -- --check` in `npm run check`)
- `npm run check`: pass (912 tests); `npm run golden`: unchanged
- Open fan-out work: none

## Waiting on the user
- QUESTIONS 140: still open (default taken in CH; numbers unaffected).

## Things the next session must know
- `STATUS.md` §3 is the checklist CJ turns into steps; §4 is the descriptor reference to point at. Keep the doc short and reuse §3's order.
- The edge type table in `STATUS.md` §5 is generated: never edit between its markers; any change to edge counts needs `npm run docs:tables`.
- `compileGraph` now returns `where` alongside `edges`; rule `where` strings are `<owner> rule <fn name>`.
- Fixture files to cite: `tests/fixtures/systems/{registry,registry.content,vite}.ts`, `demo/{system,edges,content}.ts`, `demo/widgets/{layer,content,compile,generate,membership}.ts`, `build.json`, `content/`.
- QUESTIONS: the next is 141. Kill stale `vite preview` servers before Playwright.
