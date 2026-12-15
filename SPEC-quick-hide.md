# Add-on spec: Quick hide and the structure menu

A small add-on, slotted into the **current milestone** as its own sessions. It ships in that milestone's `/m<N>/` snapshot. It doesn't change the milestone's own plan: add a "Quick hide" session group to `docs/PLAN-milestone-<N>.md`, run it between that milestone's sessions, and keep it on its own commits.

Expected size: 2–3 sessions, all routine (Sonnet is fine). No subagents. Work by `docs/WORKFLOW_NEW.md`.

## Why
Hiding exists today (STATUS §9): select a structure, then press `X` or click Hide in its panel; `Shift+X` shows everything; a chip shows "N hidden · Show all"; `hid=` keeps the first 100 IDs in the URL. To "dig around", users need to hide things **without selecting them first**, quickly undo mistakes, and bring back one structure at a time.

## Rules
- **Generic.** Nothing here names a layer or kind; it works the same for bones, muscles, organs and every future system. The registry isolation allowlist stays empty.
- **No golden changes.** URLs, panels, tiers, search, tree and regions stay identical. If one changes, it's a bug.
- **Existing gestures keep working exactly.** Shift + left-drag and right-drag still pan (STATUS §9; `classifyWheel`/tap rules in `src/camera/input.ts`). A gesture counts as a click only under the existing rule (≤ 5 px of movement and ≤ 500 ms); anything more is a drag, as now.

---

## 1. Shift+click to hide (desktop)
- Shift + a left click (not a drag) on a solid structure hides it at once.
- **What gets hidden follows the selection rule** (`resolveClick`): clicking a muscle part hides the whole muscle, unless that muscle is already selected, in which case it hides just the part. Organs with parts (lungs, liver, colon) work the same way.
- Ghosts and hidden structures aren't pickable (as now), so a Shift+click goes through to the first solid structure behind them.
- If the hidden structure was the selection or in the focus set, the selection steps back, exactly as `X` does today.
- Shift+click on empty space does nothing.

## 2. The structure menu (right-click, Ctrl+click on a Mac, long press on touch)
- **Mouse:** a right click (not a drag) on a structure opens a small menu at the pointer. Right-drag still pans. Always prevent the browser's own menu on the canvas.
- **Touch:** a long press of **500 ms** with **≤ 10 px** of movement opens the same menu (as a popover near the finger, or the bottom sheet's style on phones). It must not start an orbit or leave inertia behind.
- **Keyboard:** `Shift+F10` or the Menu key opens it for the selected structure (or the Tab cursor's), anchored to the structure's label position or the panel title.

**Items on a structure** (the menu's title is the structure's display name, e.g. "Femur (left)"):

| Item | Does | Notes |
| --- | --- | --- |
| Select | Same as a plain click | |
| Hide | Same as Shift+click | Shows the shortcut |
| Show only this | Selects it at tier 0 with others **hidden** (the existing ghost/hide mode) | No long `hid=` list; Back undoes it like any isolation |
| Show related | Selects it and goes to tier 1 | Disabled with the existing reason when the kind has no tier 1 |
| Turn off the *Muscles* layer | Sets its layer Off | The layer's label from the registry |
| Show all hidden (N) | Same as `Shift+X` | Only when N > 0 |

**Items on empty space:** Show all hidden (N), Undo hide, Reset view.

- ARIA `role="menu"`, arrow keys, `Enter`, `Esc` closes and returns focus, focus ring visible, passes axe-core.
- Closes on scroll, orbit, or a click elsewhere.

## 3. Undo and redo
- **What counts as a hide action:** Shift+click, `X`, menu Hide, Show all hidden, and unhiding one structure from the list (§4). Each is one undo step, however many IDs it changes.
- `Ctrl+Z` / `Cmd+Z` undoes the last hide action; `Ctrl+Shift+Z` / `Cmd+Shift+Z` (and `Ctrl+Y`) redoes.
- The stack lives in the store, is capped at **50** steps, and isn't in the URL. Turning a layer Off, isolation and region changes are **not** hide actions; they keep their own Back behaviour.
- After each hide action, a toast: **"Hidden: Femur (left) · Undo"** (or "3 structures shown · Undo"), with an Undo button, for 5 s. It is announced once and not stacked: a new toast replaces the old.
- Keys work when focus is on the canvas or the page body. They must not fire while typing in search.

## 4. The hidden list
- The existing "N hidden · Show all" chip becomes a button that opens a list of the hidden structures, newest first, grouped by layer.
- Each row has the display name and a "Show" button that unhides just that one (one undo step). The list also has "Show all".
- Hovering a row highlights where the structure is (the hover outline, drawn even though it's hidden), so the user can see what they'd bring back. If that's not cheap, skip the highlight and record why.
- Keyboard and screen reader friendly, like the menu.

## 5. URL
- Keep `hid=` and its current form, so every existing URL works (goldens).
- **Optional, only if it stays small:** raise the 100-ID cap with a compact encoding (e.g. ID-index ranks in base 36, behind a new parameter such as `hz=`), parsed alongside `hid=`. If done, old links still open and new links prefer the compact form only when the list is over 100. Skip it if it adds more than about 1 kB to the main chunk.

## 6. Announcements
One message per action, using the kinds' nouns (`announce.ts`):
- "Hidden: Femur, left. 3 hidden."
- "Shown again: Femur, left. 2 hidden."
- "Undo: Femur, left shown again." / "Redo: Femur, left hidden."
- "Showing only Femur, left."
- The menu opening is announced by its role and title only.

## 7. Tests
- **Unit:** the undo stack (cap, redo cleared by a new action, multi-ID steps), what Shift+click resolves to (part vs whole), the click-vs-drag rule with Shift and the right button.
- **E2E** (background run, logged and grepped):
  - Shift+click hides a bone, and Shift+drag still pans.
  - A right click opens the menu, and a right-drag still pans.
  - A long press opens the menu on a touch emulation, and a one-finger drag still orbits.
  - "Show only this", then Back.
  - Undo and redo by keys and by the toast.
  - The hidden list unhides one structure.
  - `Shift+F10` opens the menu.
  - axe-core on the menu, the toast and the list.
- **Regression:** the existing keyboard and touch specs pass unchanged; the goldens match.

## 8. Docs
- Add the new gestures and keys to STATUS §9 (keyboard and behaviour), and to `?help` if the app has one.
- Note in STATUS §14 anything skipped (the row highlight, the compact URL).
- Record in the current milestone plan how many sessions it took.
