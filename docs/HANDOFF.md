# Handoff: written 2026-12-21 at the end of M22 QH-2

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186, 180.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking, until the end of the cardiovascular work (the exact wording is in the plan's "Nothing else changes"). Count and list them in the session notes, and stop for the user if any other system's entry changes. Quick hide changes no golden.

## Next session
**QH-3** (routine, Quick hide): the hidden list (`SPEC-quick-hide.md` §4).
- The "N hidden · Show all" chip becomes a button that opens the list of hidden structures, newest first, grouped by layer.
- Each row has its name and a "Show" button that unhides that one structure (one undo step, "Shown again: …"; `shownAgainAnnouncement` is ready). The list also has Show all.
- Hovering a row highlights where the structure is, or the reason it doesn't is recorded.
- Keyboard and screen-reader friendly, like the menu.
Then the optional compact `hz=` URL (§5; skip it if it adds more than about 1 kB to the main chunk), and the docs (§8): STATUS §9 (QH-1 and QH-2 are already in it), §14 for anything skipped, CLAUDE.md's key-files row for Quick hide, and the plan's session count.
Done when: e2e pass; the URL round trip works; the docs are updated.
After it: EK (thin-structure interaction) and EL (wrap-up, `/m22/`).

## State
- QH-1: Shift + click hides, hide undo/redo, the Undo toast. QH-2: the structure menu (right click, Ctrl + click, a long press, Shift+F10). No golden changed; `npm run check` passes.
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
