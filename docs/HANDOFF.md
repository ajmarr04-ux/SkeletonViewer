# Handoff: written 2026-12-22 after the M23 handover

## Waiting on the user
- **The next spec** (nervous system and sense organs), from `docs/HANDOVER-M23.md`.
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186; for the next spec, 184 (the nerves' colour).

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking. It ends with this phase; a new system needs its own.

## Next session
**M24 planning, once the user has added the nervous system spec.** The lymphatic and cardiovascular phase is done: M23 is merged (#48), confirmed live and frozen at `bc06f3e`, with `"current": null` in `deploy/pages.json`, as after M15.
1. Read the spec against `docs/HANDOVER-M23.md` (§6 groundwork, §8 recommendation) and ask the user about any conflict.
2. Set `current` to 24, write `docs/PLAN-milestone-24.md`, add the README row, and name the spec in `CLAUDE.md` (which earlier specs it wins over) and `STATUS.md`.
3. Then follow `docs/ADDING-A-SYSTEM.md`.

## State
- EM to EQ done; every exit criterion of `docs/PLAN-milestone-23.md` is ticked.
- Main chunk 517.8 kB of 519.7 (`npm run check-main-chunk`).
- QUESTIONS: 1–196, the next is 197.

## Things the next session must know
- **A panel change needs the e2e run, not only the goldens.** EM's new sections broke two section lists in `tests/e2e/attached.spec.ts`, and only EQ's full run found it. Search `tests/e2e/` for the headings when a panel changes.
- The main chunk has 1.9 kB left, so the next spec must set its own ceiling (`docs/HANDOVER-M23.md` §8).
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
