// The hide undo/redo stack (SPEC-quick-hide.md §3): pure. A step is one hide
// action, however many IDs it changes: the IDs it hid and the IDs it showed,
// and the structure it names (null for a step over several, such as Show all).
// Steps are differences, not snapshots, so undoing still does the right thing
// after something else changed the hidden set (browser Back, a layer Off): an ID
// is only put back the way the step found it. Not in the URL; capped at 50.

export type HideStep = {
  /** IDs the action hid (that were not hidden before). */
  hid: readonly string[];
  /** IDs the action showed again (that were hidden before). */
  shown: readonly string[];
  /** The structure the action names ("Femur (left)"), or null when it is a count ("3 structures"). */
  subject: string | null;
};

export type HideUndo = { past: readonly HideStep[]; future: readonly HideStep[] };

export const HIDE_UNDO_CAP = 50;
export const EMPTY_HIDE_UNDO: HideUndo = { past: [], future: [] };

/** The step from one hidden set to the next, or null when nothing changed. */
export function hideStep(before: ReadonlySet<string>, after: ReadonlySet<string>, subject: string | null): HideStep | null {
  const hid = [...after].filter((id) => !before.has(id));
  const shown = [...before].filter((id) => !after.has(id));
  return hid.length === 0 && shown.length === 0 ? null : { hid, shown, subject };
}

/** A new action: on top of the past (the oldest dropped past the cap), the redo steps cleared. */
export function pushHideStep(u: HideUndo, step: HideStep): HideUndo {
  const past = [...u.past, step];
  return { past: past.length > HIDE_UNDO_CAP ? past.slice(past.length - HIDE_UNDO_CAP) : past, future: [] };
}

/** A step applied forwards (redo) or backwards (undo) to a hidden set. */
export function applyHideStep(hidden: ReadonlySet<string>, step: HideStep, direction: "redo" | "undo"): Set<string> {
  const next = new Set(hidden);
  const [add, remove] = direction === "redo" ? [step.hid, step.shown] : [step.shown, step.hid];
  for (const id of remove) next.delete(id);
  for (const id of add) next.add(id);
  return next;
}

/** Undo the last step: the step and the stack after it, or null when there is nothing to undo. */
export function undoHide(u: HideUndo): { step: HideStep; undo: HideUndo } | null {
  const step = u.past[u.past.length - 1];
  return step ? { step, undo: { past: u.past.slice(0, -1), future: [...u.future, step] } } : null;
}

/** Redo the last undone step, or null when there is nothing to redo. */
export function redoHide(u: HideUndo): { step: HideStep; undo: HideUndo } | null {
  const step = u.future[u.future.length - 1];
  return step ? { step, undo: { past: [...u.past, step], future: u.future.slice(0, -1) } } : null;
}
