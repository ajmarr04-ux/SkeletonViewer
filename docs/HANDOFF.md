# Handoff — written 2026-12-03 in M16 session CR (paused at its checkpoint)

## Next step
**CR's checkpoint:** the user approves the region list, anchors and screenshots (plan "CR" notes; `assets/audit/organs/regions/`). Possible changes they may ask for: `admits: ["musculoskeletal"]` on `perineum` (keeps the bladder and sigmoid out; changes no existing structure). After approval (and any change: re-run the scratch measurements' equivalent, `npm run regions` into a copy, and confirm existing structures unchanged), tick CR. Then **CS** ("begin session cs"): `npm run regions` for real, the report, the Thorax low-total check, `docs:tables`, and the golden checkpoint for the new region entries.

## State
- Committed: the seven cavity regions, `region-volumes.json`, the body map's inside views and the picker switch, tests, the regenerated fixture membership, screenshots.
- `npm run check`: fails only on `regions:membership -- --check` (stale) and `validate-content` (region list differs; the 7 cavities contain no structure). Both are fixed by CS writing membership. Everything else passes (tsc, 962 Vitest tests, both check-models, volumes, attachments, docs tables).
- `located-in.json` and `REPORT-regions.md` are the committed CQ versions (deliberately). The preview of CS's membership: every existing structure's regions identical; 4 not placed (ileum, caecum, rectum, anal canal).
- Playwright not run in CQ or CR (`layers-debug.spec.ts` updated in CQ, untested): run it in CS or CT.

## Things the next session must know
- The Vite **dev** server fails on `virtual:skeleton-graph` ("Failed to resolve import …/content/cartilage"; looks pre-existing). Screenshots were taken from `npx vite build` + `npx vite preview`.
- `?debug` panel and toolbar were hidden with an injected style for the screenshots.
- QUESTIONS: the next is 154 (none added in CR).
