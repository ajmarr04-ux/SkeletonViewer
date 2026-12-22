# Handoff: written 2026-12-22 after M23 EPA

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking. It does **not** cover lymphatic IDs (the lymphoid organs' tier 2 was approved on its own and is done).

## Next session
**EQ** (routine), the last of M23: `docs/HANDOVER-M23.md` for the nervous system spec, in the shape of `docs/HANDOVER-M19.md` (outcome, platform changes, performance, adjacency, regions, groundwork for the nerves from collection 7 with `assets/audit/curve-spike.json`, open items, recommendation). Then the wrap-up: `npm run check` in a fresh clone, the full Playwright run with both projects, the exit criteria, `/m23/`. A PR only when the user asks.

## State
- EPA done: a lymphoid organ's tier 2 shows the vessels that supply or drain it (goldens: the spleen and thymus); the main chunk is 517.8 kB, under its 519.7 kB ceiling, and `npm run check` now measures it.
- EM, EN, EO, EP done; the outline patches on cut faces are fixed.
- QUESTIONS: 1–196, the next is 197.

## Things the next session must know
- **The main chunk has 1.9 kB left.** `npm run check-main-chunk` fails over the ceiling. The handover should ask the next spec for its own ceiling: a system the size of the vessels adds more than that in IDs alone. What is left to pack is listed in `STATUS.md` §14.
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- A layer whose panels read another system's `shipsWithOwnSystem` type gets those edges in its chunk (EM).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
