# Handoff: written 2026-12-21 at the end of M22 QH-3

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186, 180.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking, until the end of the cardiovascular work (the exact wording is in the plan's "Nothing else changes"). Count and list them in the session notes, and stop for the user if any other system's entry changes.

## Next session
**EK** (design): thin-structure interaction (`SPEC-circulatory.md` §8; plan row EK).
- Centreline picking tolerance for the vessels (and the organs' ducts), hover brightening, `labelAnchor: "centreline"`.
- `{` / `}` walk the branching tree (plan decision 7; `[` / `]` keep jumping layers).
- Section caps on the aorta and the venae cavae.
Done when: unit and e2e tests, the organs' ducts included; draw calls unchanged.
After it: EL (heart colour QUESTIONS 180, the colour-vision test, the worst-case draw-call measurement, wrap-up and `/m22/`).

## State
- Quick hide is done in three sessions (QH-1 to QH-3): Shift + click, undo/redo and its toast, the structure menu, the hidden list. `hz=` skipped (STATUS §14). No golden changed; `npm run check` passes.
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- The "N hidden" chip (`hidden-chip`) now opens the hidden list; Show all is inside it (`show-all-hidden`). A test that wants Show all clicks the chip first, or presses `Shift+X`.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
