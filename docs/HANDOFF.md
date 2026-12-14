# Handoff: written 2026-12-14 during M21 EC (at the bench gate)

## Waiting on the user (first thing next session)
1. **Merge this branch to `main`.** `/m21/` and the live site are built from `main`, still M20 (`2b98cd5`), so the bench links open M20 (no vessels) until the merge. The user decides whether a PR is opened.
2. **The bench gate (§10):** the user runs the four bench links and two load links on the PC and the iPhone (instructions and links in the plan's EC notes) and reports median / 5th pct FPS, draw calls, triangles, LOD, and each layer's "low shown" time.
   - PC 1 and 2 at the display's rate (5th pct ≥ 90 % of it) → `DESKTOP_BUDGET` 3.0 M (`src/scene/budget.ts`), then the governor's tests and `tests/e2e/budget.spec.ts` follow, and STATUS §7/§12 and CLAUDE.md's budget lines. Otherwise it stays 2.0 M.
   - Load: within 3 s (PC) and 5 s (iPhone).
3. Then: tick the bench and hosted-copy exit criteria, add the device rows to STATUS §12, and confirm `/m21/` is live (the user, or the latest Deploy run).
4. Older, with defaults: QUESTIONS 180 (the heart back at `#803020` now that the swatch ring exists; ask); plan decisions 1–6.

## Next session
Finish EC from the figures (above). Then M22 (the cardiovascular relationships, content and interaction), whose first session freezes `m21` in `deploy/pages.json` with the merge commit and sets `current` to 22.

## State
- EA, EB done (see the plan). EC: links ready (`DEVICE=m21` in `scripts/bench-container.ts`, written from the registry); container bench (PC 1 2.1 fps at 2,719,542 triangles uncapped; phone 3 and 4 at 72,047 and 91,580, within the 450k phone budget); no regression against `m20` (bench and `perf-load`); main chunk 515.1 kB (≤ 519.7); allowlist empty.
- Checks: `npm run check` in a fresh clone passes (1,172 tests); Playwright 235 passed.
- Budgets: the desktop budget is still 2.0 M, so with every layer On at high the governor caps the muscles and arteries until the decision.
- QUESTIONS: 1–185, the next is 186.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first.
- A chunked layer's files are `<stem>-<coarse>-<lod>.glb`. Read them through `scripts/lib/layer-models.ts` (`layerNodeNames`, `layerNodePoints`) or `readChunkTable` (`scripts/lib/index-plugin.ts`), never as `<stem>-<lod>.glb`.
- A rebuild of the vessels: `npm run build-models -- --layer arteries --layer veins --write-manifests`, about 4 minutes in the background.
