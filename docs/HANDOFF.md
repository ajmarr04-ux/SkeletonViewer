# Handoff: written 2026-12-15 at the end of M21 EC (Milestone 21 done)

## Waiting on the user (first thing next session)
1. **Merge the budget change to `main`** (this branch: the 3.0 M desktop budget and the bench figures). Then `m21` is frozen at that merge commit when M22 begins.
2. Older, with defaults: QUESTIONS 180 (the heart back at `#803020` now that the swatch ring exists; ask); plan decisions 1–6.

## Next session
M22 (the cardiovascular relationships, content and interaction, `SPEC-circulatory.md` §11 M22). Its handover: confirm the last M21 merge is deployed, freeze `m21` in `deploy/pages.json` at that merge commit (from `git log origin/main`), set `current` to 22, tick and update README's M21 row, and write `docs/PLAN-milestone-22.md`. **The plan must include a "Quick hide" session group for `SPEC-quick-hide.md`** (the user's request, 2026-12-15: incorporate it into M22): 2–3 routine sessions, no subagents, run between M22's own sessions on their own commits, shipping in `/m22/`. Its rules: generic (no layer or kind named, allowlist stays empty), no golden changes, existing gestures unchanged. Record in the plan how many sessions it took.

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
