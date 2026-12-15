# Handoff: written 2026-12-15 at the M22 handover

## Waiting on the user (first thing next session)
1. Nothing blocking. Older, with defaults: QUESTIONS 180 (the heart back at `#803020` now that the swatch ring exists; asked in EL, default `#d2603c`).

## Next session
**ED** (design): the cardiovascular edge types, front-matter schemas, extractors and cross-file checks, the heart as an adjacency source, the tier rules and wording (`docs/PLAN-milestone-22.md`). Done: `m21` frozen at `a06759f` in `deploy/pages.json`, `current` 22, README's M21 row frozen and an M22 row, the plan with the Quick hide group (QH-1 to QH-3, between EJ and EK).

## State
- M21 done: every exit criterion ticked (plan `docs/PLAN-milestone-21.md`). The heart, arteries and veins are built and registered with placeholder kinds (content in M22); arteries and veins region-chunked; curve-built structures placed by centreline; the mediastinum refitted.
- EC: the user's bench held the display's rate everywhere (PC 75.2 / 74.1 fps at 2.72 M uncapped, with and without a section; iPhone 58.8 on both links); lazy layers within 0.6 s on the PC, 1.3 s on the iPhone. `DESKTOP_BUDGET` is 3.0 M.
- Checks: `npm run check` passes; Playwright 235 passed before the budget change (budget, vessels, layers, smoke and fixture re-run after it).
- Main chunk 515.1 kB (≤ 519.7). QUESTIONS: 1–185, the next is 186.
- The draw-call worst case (every layer On, a muscle at tier 2 with antagonists, a section, an artery at tier 2) is M22's measurement (spec §10).

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- A chunked layer's files are `<stem>-<coarse>-<lod>.glb`. Read them through `scripts/lib/layer-models.ts` (`layerNodeNames`, `layerNodePoints`) or `readChunkTable` (`scripts/lib/index-plugin.ts`), never as `<stem>-<lod>.glb`.
- A rebuild of the vessels: `npm run build-models -- --layer arteries --layer veins --write-manifests`, about 4 minutes in the background.
