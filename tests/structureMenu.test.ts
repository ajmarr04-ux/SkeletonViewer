// Quick hide, QH-2 (SPEC-quick-hide.md §2): the structure menu's items, their
// order and disabled reasons, the arrow keys' walk, where the menu is placed,
// the keys that open it, and the long-press limits.
import { describe, expect, it } from "vitest";
import { keyAction } from "../src/camera/input";
import { LONG_PRESS_MS, LONG_PRESS_PX, menuItems, menuStep, NO_TIER_REASON, NOTHING_TO_UNDO_REASON, placeMenu, type MenuTarget } from "../src/state/structureMenu";
import { showOnlyAnnouncement } from "../src/content/announce";

const femur: MenuTarget = { id: "femur_left", layerLabel: "Bones", relatedLabel: "Show related", relatedBlocked: null };
const keys = (items: { key: string }[]) => items.map((i) => i.key);

describe("the structure menu's items", () => {
  it("on a structure: Select, Hide (with its shortcut), Show only this, Show related, Turn off its layer; Show all hidden only while some are", () => {
    const items = menuItems(femur, 0, false);
    expect(keys(items)).toEqual(["select", "hide", "only", "related", "layerOff"]);
    expect(items.find((i) => i.key === "hide")!.hint).toBe("Shift+click");
    expect(items.find((i) => i.key === "layerOff")!.label).toBe("Turn off the Bones layer");
    expect(items.every((i) => i.disabled === undefined)).toBe(true);
    const some = menuItems(femur, 3, true);
    expect(keys(some)).toEqual(["select", "hide", "only", "related", "layerOff", "showAll"]);
    expect(some.at(-1)!.label).toBe("Show all hidden (3)");
  });

  it("Show related takes the kind's tier-1 wording, and is disabled with the selection rules' reason or when the kind has none", () => {
    const muscle: MenuTarget = { id: "biceps_brachii_left", layerLabel: "Muscles", relatedLabel: "Show attachments", relatedBlocked: "Loading content…" };
    const related = menuItems(muscle, 0, false).find((i) => i.key === "related")!;
    expect([related.label, related.disabled]).toEqual(["Show attachments", "Loading content…"]);
    const none = menuItems({ ...femur, relatedLabel: null }, 0, false).find((i) => i.key === "related")!;
    expect([none.label, none.disabled]).toEqual(["Show related", NO_TIER_REASON]);
  });

  it("on empty space: Show all hidden (N) while N > 0, Undo hide (disabled with nothing to undo), Reset view", () => {
    expect(keys(menuItems(null, 0, false))).toEqual(["undo", "reset"]);
    expect(menuItems(null, 0, false)[0]!.disabled).toBe(NOTHING_TO_UNDO_REASON);
    const items = menuItems(null, 2, true);
    expect(keys(items)).toEqual(["showAll", "undo", "reset"]);
    expect(items[1]!.disabled).toBeUndefined();
  });

  it("the arrow keys wrap, Home and End go to the ends (disabled items take focus too)", () => {
    expect(menuStep(5, 0, "ArrowDown")).toBe(1);
    expect(menuStep(5, 4, "ArrowDown")).toBe(0);
    expect(menuStep(5, 0, "ArrowUp")).toBe(4);
    expect(menuStep(5, -1, "ArrowDown")).toBe(0);
    expect(menuStep(5, 2, "Home")).toBe(0);
    expect(menuStep(5, 2, "End")).toBe(4);
    expect(menuStep(0, 0, "ArrowDown")).toBe(-1);
  });

  it("is placed at the point, kept inside the viewport (8 px), and above the point when it would run off the bottom", () => {
    const view = { w: 1000, h: 800 };
    const size = { w: 240, h: 300 };
    expect(placeMenu({ x: 100, y: 100 }, size, view)).toEqual({ left: 100, top: 100 });
    expect(placeMenu({ x: 900, y: 100 }, size, view)).toEqual({ left: 752, top: 100 });
    expect(placeMenu({ x: 100, y: 700 }, size, view)).toEqual({ left: 100, top: 400 });
    expect(placeMenu({ x: 2, y: 2 }, size, view)).toEqual({ left: 8, top: 2 });
    // Taller than the view: as high as it fits.
    expect(placeMenu({ x: 100, y: 500 }, { w: 240, h: 900 }, view).top).toBe(8);
  });
});

describe("opening it", () => {
  it("Shift + F10 and the Menu key open it; F10 alone and with Ctrl don't", () => {
    expect(keyAction({ key: "F10", shiftKey: true })).toEqual({ kind: "menu" });
    expect(keyAction({ key: "ContextMenu", shiftKey: false })).toEqual({ kind: "menu" });
    expect(keyAction({ key: "F10", shiftKey: false })).toBeNull();
    expect(keyAction({ key: "F10", shiftKey: true, ctrlKey: true })).toBeNull();
  });
  it("a long press is 500 ms within 10 px", () => {
    expect([LONG_PRESS_MS, LONG_PRESS_PX]).toEqual([500, 10]);
  });
  it("Show only this says so", () => {
    expect(showOnlyAnnouncement("femur_left")).toBe("Showing only Femur, left.");
  });
});
