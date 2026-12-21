// Quick hide, QH-1 (SPEC-quick-hide.md §1, §3, §6): the undo stack (cap, redo
// cleared by a new action, steps over several IDs, steps as differences), what
// a Shift + click hides (part vs whole), the click-vs-drag rule with Shift and
// the other buttons, the undo keys, and the messages.
import { describe, expect, it } from "vitest";
import { hiddenAnnouncement, hideUndoAnnouncement, shownAgainAnnouncement } from "../src/content/announce";
import { DRAG_THRESHOLD_PX, INITIAL_TAP_STATE, keyAction, pressIntent, tapStep, TAP_MAX_MS, type TapState } from "../src/camera/input";
import { applyHideStep, EMPTY_HIDE_UNDO, HIDE_UNDO_CAP, hideStep, pushHideStep, redoHide, undoHide, type HideUndo } from "../src/state/hideUndo";
import { resolveClick, type ParentOf } from "../src/state/isolation";

const set = (...ids: string[]) => new Set(ids);

describe("the hide undo stack", () => {
  it("a step is the difference between two hidden sets, null when nothing changed", () => {
    expect(hideStep(set("a"), set("a", "b", "c"), "x")).toEqual({ hid: ["b", "c"], shown: [], subject: "x" });
    expect(hideStep(set("a", "b"), set(), null)).toEqual({ hid: [], shown: ["a", "b"], subject: null });
    expect(hideStep(set("a"), set("a"), "a")).toBeNull();
  });

  it("undo, then redo, puts a step over several IDs back and forth in one step", () => {
    let u: HideUndo = EMPTY_HIDE_UNDO;
    let hidden: Set<string> = set();
    const act = (after: Set<string>, subject: string | null) => {
      u = pushHideStep(u, hideStep(hidden, after, subject)!);
      hidden = after;
    };
    act(set("p1", "p2", "p3"), "muscle"); // a muscle's three parts: one step
    act(set("p1", "p2", "p3", "bone"), "bone");
    let r = undoHide(u)!;
    expect(r.step.subject).toBe("bone");
    hidden = applyHideStep(hidden, r.step, "undo");
    u = r.undo;
    expect([...hidden].sort()).toEqual(["p1", "p2", "p3"]);
    r = undoHide(u)!;
    hidden = applyHideStep(hidden, r.step, "undo");
    u = r.undo;
    expect(hidden.size).toBe(0);
    expect(undoHide(u)).toBeNull();
    r = redoHide(u)!;
    hidden = applyHideStep(hidden, r.step, "redo");
    u = r.undo;
    expect([...hidden].sort()).toEqual(["p1", "p2", "p3"]);
    expect(u.past).toHaveLength(1);
    expect(u.future).toHaveLength(1);
  });

  it("a new action clears the redo steps", () => {
    let u = pushHideStep(EMPTY_HIDE_UNDO, { hid: ["a"], shown: [], subject: "a" });
    u = undoHide(u)!.undo;
    expect(u.future).toHaveLength(1);
    u = pushHideStep(u, { hid: ["b"], shown: [], subject: "b" });
    expect(u.future).toEqual([]);
    expect(redoHide(u)).toBeNull();
  });

  it("is capped at 50 steps: the oldest go first", () => {
    let u = EMPTY_HIDE_UNDO;
    for (let i = 0; i < HIDE_UNDO_CAP + 7; i++) u = pushHideStep(u, { hid: [`s${i}`], shown: [], subject: `s${i}` });
    expect(HIDE_UNDO_CAP).toBe(50);
    expect(u.past).toHaveLength(50);
    expect(u.past[0]!.subject).toBe("s7");
    expect(u.past[49]!.subject).toBe(`s${HIDE_UNDO_CAP + 6}`);
  });

  it("show all, undone, hides again only what it showed; an ID changed meanwhile keeps its state", () => {
    const step = hideStep(set("a", "b"), set(), null)!;
    // Meanwhile "c" was hidden by something else (browser Back): undo leaves it hidden.
    expect([...applyHideStep(set("c"), step, "undo")].sort()).toEqual(["a", "b", "c"]);
    // A hide step undone when its ID is already shown again: nothing to take away.
    expect([...applyHideStep(set(), { hid: ["a"], shown: [], subject: "a" }, "undo")]).toEqual([]);
  });
});

describe("Shift + click", () => {
  // A muscle with two parts, and a bone.
  const parentOf: ParentOf = (id) => (id.startsWith("part_") ? "muscle" : null);
  it("hides what a click would select: a part's whole muscle, or the part once its muscle (or a sibling) is selected", () => {
    expect(resolveClick("part_a", null, parentOf)).toBe("muscle");
    expect(resolveClick("part_a", "bone", parentOf)).toBe("muscle");
    expect(resolveClick("part_a", "muscle", parentOf)).toBe("part_a");
    expect(resolveClick("part_a", "part_b", parentOf)).toBe("part_a");
    expect(resolveClick("bone", "muscle", parentOf)).toBe("bone");
  });

  it("only a click hides: Shift + the left button hides, the left button alone selects, the right button (or Ctrl + left) opens the menu (QH-2), the middle does nothing", () => {
    expect(pressIntent({ pointerType: "mouse", button: 0, shiftKey: true })).toBe("hide");
    expect(pressIntent({ pointerType: "mouse", button: 0, shiftKey: false })).toBe("select");
    expect(pressIntent({ pointerType: "mouse", button: 2, shiftKey: true })).toBe("menu");
    expect(pressIntent({ pointerType: "mouse", button: 0, shiftKey: false, ctrlKey: true })).toBe("menu");
    expect(pressIntent({ pointerType: "mouse", button: 1, shiftKey: false })).toBeNull();
    // Touch and pen select; Shift on them changes nothing.
    expect(pressIntent({ pointerType: "touch", button: 0, shiftKey: true })).toBe("select");
  });

  it("the click-vs-drag rule is unchanged: ≤ 5 px and ≤ 500 ms is a click, more is a drag (so Shift + drag still pans)", () => {
    const press = (dx: number, ms: number) => {
      let s: TapState = INITIAL_TAP_STATE;
      s = tapStep(s, { type: "down", id: 1, x: 100, y: 100, t: 0 }).state;
      s = tapStep(s, { type: "move", id: 1, x: 100 + dx, y: 100, t: ms / 2 }).state;
      return tapStep(s, { type: "up", id: 1, x: 100 + dx, y: 100, t: ms }).tap ?? null;
    };
    expect(press(DRAG_THRESHOLD_PX, 100)).not.toBeNull();
    expect(press(DRAG_THRESHOLD_PX + 3, 100)).toBeNull();
    expect(press(0, TAP_MAX_MS + 50)).toBeNull();
  });
});

describe("the undo keys", () => {
  it("Ctrl or Cmd + Z undoes; with Shift, or Ctrl + Y, redoes; other Ctrl keys stay the browser's", () => {
    expect(keyAction({ key: "z", shiftKey: false, ctrlKey: true })).toEqual({ kind: "hideUndo", direction: "undo" });
    expect(keyAction({ key: "z", shiftKey: false, metaKey: true })).toEqual({ kind: "hideUndo", direction: "undo" });
    expect(keyAction({ key: "Z", shiftKey: true, ctrlKey: true })).toEqual({ kind: "hideUndo", direction: "redo" });
    expect(keyAction({ key: "z", shiftKey: true, metaKey: true })).toEqual({ kind: "hideUndo", direction: "redo" });
    expect(keyAction({ key: "y", shiftKey: false, ctrlKey: true })).toEqual({ kind: "hideUndo", direction: "redo" });
    expect(keyAction({ key: "y", shiftKey: false, metaKey: true })).toBeNull();
    expect(keyAction({ key: "z", shiftKey: false, ctrlKey: true, altKey: true })).toBeNull();
    expect(keyAction({ key: "c", shiftKey: false, ctrlKey: true })).toBeNull();
    // Z alone is not a key of the app's.
    expect(keyAction({ key: "z", shiftKey: false })).toBeNull();
    // X and Shift + X are unchanged.
    expect(keyAction({ key: "x", shiftKey: false })).toEqual({ kind: "hide" });
    expect(keyAction({ key: "X", shiftKey: true })).toEqual({ kind: "showAll" });
  });
});

describe("the messages (spec §6)", () => {
  it("one per action, the structure by its spoken name, a step over several by its count", () => {
    expect(hiddenAnnouncement("femur_left", 3)).toBe("Hidden: Femur, left. 3 hidden.");
    expect(shownAgainAnnouncement("femur_left", 2)).toBe("Shown again: Femur, left. 2 hidden.");
    expect(hideUndoAnnouncement("undo", "femur_left", 1, true)).toBe("Undo: Femur, left shown again.");
    expect(hideUndoAnnouncement("redo", "femur_left", 1, true)).toBe("Redo: Femur, left hidden.");
    expect(hideUndoAnnouncement("undo", null, 3, false)).toBe("Undo: 3 structures hidden again.");
    expect(hideUndoAnnouncement("redo", null, 3, false)).toBe("Redo: 3 structures shown again.");
  });
});
