# Handoff: written 2026-12-08 at the end of M19 DJ

## Next: a new spec
M19 is finished: DI to DM are done, and DJ ran on the user's bench figures (every link at the display's rate). The desktop budget is now **2.0 M**, so every layer On draws 1,809,608 triangles uncapped on desktop. Stencil capping wasn't built, because QUESTIONS 158 is unanswered. The figures and the reasons are in `docs/PLAN-milestone-19.md` (DJ notes) and STATUS §12.

There's no M20 spec. `docs/HANDOVER-M19.md` is the input for whoever writes the next one (heart and vessels, nervous system, lymphoid).

## State
- `main` has M19 up to DM (#40, #41). The DJ commit and `docs/HANDOVER-M19.md` are on `claude/keen-clarke-32a10a` and still need to be merged.
- `deploy/pages.json`: `current` 19, `m19` not frozen (`/m19/` follows `main`). Freeze `m19` at the next milestone's handover, from that merge commit.
- `/m19/` is live (the user ran the bench on it): the plan's box is ticked and README row 19 says "Live".
- QUESTIONS: 1–159; the next is 160. Open: 140, 156–159, and the content review (every organ file is `reviewed: false`).
