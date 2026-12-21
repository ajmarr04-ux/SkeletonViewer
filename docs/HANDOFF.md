# Handoff: written 2026-12-21 at the end of M22 EL

## Waiting on the user
- **The M22 merge:** the PR from `claude/keen-clarke-32a10a` to `main`, its merge and the `/m22/` hosted copy. Only when the user asks.
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186 (180 is settled at `#d2603c` unless the user picks another colour).

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking, until the end of the cardiovascular work (the exact wording is in the plan's "Nothing else changes"). M23's supply sections on *existing* panels still need the user's approval.

## Next session
**The M23 handover** (CLAUDE.md "Milestone handover"), once M22 is merged and the user confirms `/m22/` is live:
1. Freeze `m22` in `deploy/pages.json` at the merge commit; `current` → 23.
2. Tick "Hosted copy is live" in `docs/PLAN-milestone-22.md` and update README's row.
3. Write `docs/PLAN-milestone-23.md` from `SPEC-circulatory.md` §11 M23 (supply on existing panels, polish).

## State
- M22 sessions ED to EL done, with Quick hide (QH-1 to QH-3). Every exit criterion ticked except the hosted copy.
- EL: the worst case is 17 draw calls (the aorta at tier 2, every layer On, a section; `tests/e2e/worstcase.spec.ts`). A selected whole's other parts are now one multi-outline draw call (the heart was 27 draw calls, now 12).
- Main chunk 514.8 kB gzipped (≤ 519.7 kB).
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- `{` / `}` move the Tab cursor when there is one, else the selection (EK notes).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded (`tests/scene-isolation.test.ts` checks the ranges; the EL notes describe the screenshots).
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
