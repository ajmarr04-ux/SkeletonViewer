# Handoff: written 2026-12-09 at the end of M20 DQ

## Next session
DR (design): generic cavity precedence (`SPEC-circulatory.md` §5.1) and the new `admits` (every region but `perineum` admits `lymphatic` and `cardiovascular`); `cavity: true` on the 7 cavity regions.
Done when: `golden/regions.json` unchanged; precedence tested (plan `docs/PLAN-milestone-20.md`).

## State
- DQ done: brief entries are generic (`src/content/entryLength.ts`, `bodyWords: { full, brief }`, `entry` front matter, `fullOnly` panel sections), proven on the fixture's levers. See the plan's DQ notes.
- `npm run check`: pass (1,068 tests); the fixture e2e panel test passes.
- Goldens: none changed. QUESTIONS: 1–159; the next is 160.
- `deploy/pages.json`: `current` 20; `m19` frozen at `f269971`.

## Waiting on the user
none

## Things the next session must know
- The lymph node kind (DT) uses `bodyWords: { full: { min: 40, max: 80 }, brief: { min: 12, max: 35 } }`, `entry: entryField` in its schema, and Functions marked `fullOnly`.
- Region membership's goldens are the contract: cavity precedence must leave every existing ID's regions identical.
