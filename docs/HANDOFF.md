# Handoff: written 2026-12-20 at the end of M22 EJ

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186, 180.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking, until the end of the cardiovascular work (the exact wording is in the plan's "Nothing else changes"). Count and list them in the session notes, and stop for the user if any other system's entry changes.

## Next session
**QH-1** (routine, Quick hide): Shift+click to hide, the hide undo/redo stack (Ctrl+Z / Ctrl+Shift+Z, 50 steps), its toast and announcements (`SPEC-quick-hide.md`). It is generic: it names no layer or kind, has its own commits, and changes no golden (if it would, stop and ask).
Done when: unit and e2e tests pass; no golden changes; existing gestures are unchanged.
After it: QH-2, QH-3, then EK (thin-structure interaction) and EL (wrap-up, `/m22/`).

## State
- EJ: the cardiovascular panels, search, trees (the heart by chambers and valves; the vessels by region, then trunk, using the new `byRegion` builder) and the six presets are done. Goldens written (panels 631, tree 1,441, all cardiovascular). `npm run check` passes.
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
