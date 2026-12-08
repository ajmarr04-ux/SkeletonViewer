# Handoff: written 2026-12-08 at the end of M19 (DJ skipped by the user)

## Next: the M20 handover
M19 is finished: DI, DK, DL and DM are done. The user skipped DJ along with the device bench, so the desktop budget stays 1.5 M and there's no stencil capping (the reasons are in the plan's DJ notes). The handover (CLAUDE.md, "Milestone handover") needs three things first:

1. **M19 merged to `main`.** The branch `claude/keen-clarke-32a10a` holds sessions DI to DM; `origin/main` is still at M18's merge (`9de3f6c`). Freeze `m19` in `deploy/pages.json` at **the merge commit** of that PR (from `git log origin/main`), and set `current` to 20.
2. **`/m19/` confirmed live** by the user (or the Deploy run checked). Then tick "Hosted copy is live" in `docs/PLAN-milestone-19.md` and set README row 19 to "Live (frozen at …)".
3. **A spec for M20.** `SPEC-organs.md` ends at M19 and no later spec is in the repo. The organs spec's scope notes point to vessels and nerves as a later spec (the M15 curve spike measured them; the curve stage exists). Write `docs/PLAN-milestone-20.md` from that spec's §11 phase, and add README row 20.

## State
- QUESTIONS: 1–159; the next is 160.
- Still open from M19, for whichever milestone takes them:
  - the device bench (the six links are in the M19 DI notes; `DEVICE=m19 npm run bench-container`);
  - QUESTIONS 158 (holes in cuts) and 159 (a group preset that does nothing);
  - the content review (every organ file is `reviewed: false`).
- Before any merge, run `npm run check` in a fresh clone (DM did this, and it passes).
