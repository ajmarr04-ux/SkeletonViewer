# Handoff: written 2026-12-21 at the end of M22 QH-1

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186, 180.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking, until the end of the cardiovascular work (the exact wording is in the plan's "Nothing else changes"). Count and list them in the session notes, and stop for the user if any other system's entry changes. Quick hide changes no golden.

## Next session
**QH-2** (routine, Quick hide): the structure menu (`SPEC-quick-hide.md` §2):
- right click, Ctrl + click on a Mac, a 500 ms long press within 10 px on touch, `Shift+F10` or the Menu key;
- items on a structure: Select, Hide, Show only this, Show related, Turn off the layer, Show all hidden (N);
- items on empty space: Show all hidden, Undo hide, Reset view.
The menu uses ARIA `role="menu"`.
Done when: e2e on mouse, touch and keyboard pass (a right-drag still pans, a one-finger drag still orbits); axe-core passes on the menu.
Building blocks from QH-1: `pressIntent` (`src/camera/input.ts`, returns null for the right button today: QH-2's "menu"), `shiftClickObject`/`hideStructure`, `stepHideUndo`, `showAllHidden` (`src/state/selection.ts`), and the canvas's `contextmenu` handler in `CameraRig.tsx`, which already prevents the browser's menu.
After it: QH-3 (the hidden list, `hz=`, docs), then EK and EL.

## State
- QH-1: Shift + click hides, the undo/redo stack (50 steps, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y), the 5 s toast with Undo, the spec's messages. No golden changed. `npm run check` passes.
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
