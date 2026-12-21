// The structure menu's items (SPEC-quick-hide.md §2): pure, so the rules are
// tested without a page. Generic: the caller passes the layer's label, the
// kind's tier-1 wording and the reason tier 1 is blocked, all from the registry
// and the selection rules; nothing here names a layer or kind.

export type MenuItemKey = "select" | "hide" | "only" | "related" | "layerOff" | "showAll" | "undo" | "reset";

export type MenuItem = {
  key: MenuItemKey;
  label: string;
  /** A shortcut shown after the label ("Shift+click"). */
  hint?: string;
  /** Why the item can't be used now; the item stays in the list, disabled. */
  disabled?: string;
};

/** The structure a menu was opened on, as the menu needs it. */
export type MenuTarget = {
  id: string;
  /** The layer's label from the registry ("Muscles"). */
  layerLabel: string;
  /** The kind's tier-1 button text ("Show related", "Show attachments"), or null if the kind has no tier 1. */
  relatedLabel: string | null;
  /** Why tier 1 can't be shown now ("Loading content…"), or null. */
  relatedBlocked: string | null;
};

export const NO_TIER_REASON = "Not available for this structure";
export const NOTHING_TO_UNDO_REASON = "Nothing to undo";

/**
 * The items, in the spec's order. On a structure: Select, Hide (Shift+click), Show only this, Show related
 * (disabled with its reason), Turn off the <layer> layer, and Show all hidden (N) while N > 0. On empty space
 * (`target` null): Show all hidden (N) while N > 0, Undo hide (disabled with nothing to undo), Reset view.
 */
export function menuItems(target: MenuTarget | null, hiddenCount: number, canUndo: boolean): MenuItem[] {
  const showAll: MenuItem[] = hiddenCount > 0 ? [{ key: "showAll", label: `Show all hidden (${hiddenCount})`, hint: "Shift+X" }] : [];
  if (target === null)
    return [
      ...showAll,
      { key: "undo", label: "Undo hide", hint: "Ctrl+Z", ...(canUndo ? {} : { disabled: NOTHING_TO_UNDO_REASON }) },
      { key: "reset", label: "Reset view", hint: "H" },
    ];
  const blocked = target.relatedLabel === null ? NO_TIER_REASON : target.relatedBlocked;
  return [
    { key: "select", label: "Select" },
    { key: "hide", label: "Hide", hint: "Shift+click" },
    { key: "only", label: "Show only this" },
    { key: "related", label: target.relatedLabel ?? "Show related", ...(blocked === null ? {} : { disabled: blocked }) },
    { key: "layerOff", label: `Turn off the ${target.layerLabel} layer` },
    ...showAll,
  ];
}

/** The next enabled-or-not item for the arrow keys, Home and End (every item takes focus, as a disabled menu item may). */
export function menuStep(count: number, at: number, key: "ArrowDown" | "ArrowUp" | "Home" | "End"): number {
  if (count === 0) return -1;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return (at + (key === "ArrowDown" ? 1 : -1) + count) % count;
}

/** A long press (touch): held this long … */
export const LONG_PRESS_MS = 500;
/** … within this many px of where it began. */
export const LONG_PRESS_PX = 10;

/** Where a menu of this size goes so it stays inside the viewport (a margin of 8 px), opening down and right of the point. */
export function placeMenu(at: { x: number; y: number }, size: { w: number; h: number }, view: { w: number; h: number }, margin = 8): { left: number; top: number } {
  const left = Math.max(margin, Math.min(at.x, view.w - size.w - margin));
  const top = at.y + size.h + margin <= view.h ? at.y : Math.max(margin, at.y - size.h);
  return { left, top: Math.min(top, Math.max(margin, view.h - size.h - margin)) };
}
