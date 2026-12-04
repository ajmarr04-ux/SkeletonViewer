# Handoff — written 2026-12-04 at the end of M17 session CV

## Next session
**Session CW** ("begin session cw", plan step 3, design): the organs' relationships, authoring side:
- the six edge types in `src/systems/organs/edges.ts` (labels must not collide with the musculoskeletal ones);
- per kind in the layers' `content.ts`: the spec §7.1 schema (replacing `placeholderSchema`), `bodyWords`, the `edges` extractor;
- the system content half: `assets/build/adjacency-organs.json` as a `source` of `adjacent_to` edges (as `located_in`);
- `validate-content` checks targets and kinds; `docs:tables`.
`validate-content` must pass with the content folders empty; the goldens stay unchanged.

## State
- CV done: `npm run adjacency` (script, lib, report with the spec's sanity table, overrides file, `-- --check` in `npm run check`, `tests/adjacency.test.ts` on the fixture's boxes).
- The organs' run: 818 pairs (`assets/build/adjacency-organs.json`, `assets/build/REPORT-adjacency.md`). Every spec sanity pair is found except kidney ↔ quadratus lumborum (QUESTIONS 154; nearest 15–22 mm, default: no edge) and stomach ↔ spleen (QUESTIONS 155; the spleen isn't built).
- `npm run check` passes; goldens unchanged.

## Things the next session must know
- The edge file's pairs are undirected (`a` before `b` in ID order) and hold structures with a mesh only; `ways` gives each measured direction. `adjacent_to` is symmetric (spec §6.1), so CW emits one edge per pair; the wholes (lungs, liver) reach theirs through their parts in the tier rules.
- Pairs reach musculoskeletal structures (bones, muscles, ligaments, cartilage) only as edges: no bone or muscle rule may name `adjacent_to` (decision 7), and the goldens prove it.
- A structure and its own part are never paired (the stomach and its mucosa); sibling parts are.
- Re-run `npm run adjacency` after any model or ID change; `--check` fails otherwise.
- The Vite **dev** server fails on `virtual:skeleton-graph`; use `npx vite build` + `npx vite preview`.
- QUESTIONS: the next is 156.
