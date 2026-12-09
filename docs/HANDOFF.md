# Handoff: written 2026-12-09, M20 DN–DO done, DP waiting for the user

## Next: the user's approval of the organ palette (M20 DP)
The organs now have natural per-structure colours (`docs/PLAN-milestone-20.md`: the palette table, the nudges, DN and DO notes). Nothing ships until the user approves the palette and the screenshots in `assets/audit/organ-colours/`.

Once the user approves:
1. Update STATUS §10 (colour) and `docs/ADDING-A-SYSTEM.md` with the per-structure option: `colour.mode`, `settingLabel`, `LayerContent.colours`, the table format, the touching rule and `colours:report`.
2. Apply any changes the user asks for: edit `content/organs/colours.json`, then run `npm run colours:report` and `npx tsx scripts/colours/shots.ts` (after `npx vite build`).
3. Tick DP, merge, and check `/m20/`.

The membrane proposal (omenta in fatty yellow) is not built. It needs the user's yes.

## State
- `deploy/pages.json`: `current` 20; `m19` is frozen at `f269971`, the #42 merge.
- The branch `claude/keen-clarke-32a10a` was restarted from that merge. It carries the handover commit and the colour work. There's no PR yet: it waits for the approval.
- Main chunk: 505.9 kB (M19: 504.7 kB). The colour table is only in the organs' lazy content chunk.
- Goldens: none changed.
- QUESTIONS: 1–159; the next is 160.
- The lymphatic sessions need a spec first (`docs/HANDOVER-M19.md`).
