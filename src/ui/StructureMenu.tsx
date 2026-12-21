import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { kindOfId, layerOfId } from "../content/index";
import { displayName } from "../content/names";
import {
  clickObject,
  hideStructure,
  showAllHidden,
  showOnlyThis,
  showRelatedOf,
  stepHideUndo,
  tierBlockedReason,
  turnOffLayerOf,
} from "../state/selection";
import { menuItems, menuStep, placeMenu, type MenuItem, type MenuItemKey, type MenuTarget } from "../state/structureMenu";
import { useViewer } from "../state/store";
import { layerLabel, tierWording, type LayerId } from "../systems/registry";

/** What the menu needs about its structure, from the registry and the selection rules. */
function targetOf(id: string): MenuTarget {
  const kind = kindOfId(id);
  const layer = layerOfId(id);
  return {
    id,
    layerLabel: layer === null ? "" : layerLabel(layer as LayerId),
    relatedLabel: kind === null ? null : (tierWording(kind, "t1")?.button.text ?? null),
    relatedBlocked: tierBlockedReason(id, 1),
  };
}

function run(key: MenuItemKey, id: string | null): void {
  const st = useViewer.getState();
  switch (key) {
    case "select":
      if (id !== null) clickObject(id);
      return;
    case "hide":
      if (id !== null) hideStructure(id);
      return;
    case "only":
      if (id !== null) showOnlyThis(id);
      return;
    case "related":
      if (id !== null) showRelatedOf(id);
      return;
    case "layerOff":
      if (id !== null) turnOffLayerOf(id);
      return;
    case "showAll":
      showAllHidden();
      return;
    case "undo":
      stepHideUndo("undo");
      return;
    case "reset":
      st.requestCamera({ kind: "reset" });
  }
}

/**
 * The structure menu (SPEC-quick-hide.md §2): opened by a right click, Ctrl + click, a long press or Shift+F10
 * (`CameraRig.tsx`), at the point it was opened, kept inside the viewport. Its title is the structure's display
 * name (or "View" on empty space); `role="menu"` with every item a `menuitem`, the arrow keys, Home and End,
 * Enter or a click to run one, Esc to close. Focus goes to the first item and returns to where it was on close.
 * Closes on a press elsewhere, a scroll, an orbit (the rig closes it) and after an item runs.
 */
export function StructureMenu() {
  const menu = useViewer((s) => s.structureMenu);
  const hidden = useViewer((s) => s.hidden.size);
  const canUndo = useViewer((s) => s.hideUndo.past.length > 0);
  const close = useViewer((s) => s.closeStructureMenu);
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const id = menu?.id ?? null;
  const items: MenuItem[] = menu ? menuItems(id === null ? null : targetOf(id), hidden, canUndo) : [];

  // Place it once its size is known; focus its first item, and remember what had the focus.
  useLayoutEffect(() => {
    if (!menu) {
      setPos(null);
      return;
    }
    const el = box.current;
    if (!el) return;
    if (back.current === null) back.current = document.activeElement as HTMLElement | null;
    const r = el.getBoundingClientRect();
    setPos(placeMenu({ x: menu.x, y: menu.y }, { w: r.width, h: r.height }, { w: window.innerWidth, h: window.innerHeight }));
    el.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
  }, [menu]);

  const finish = (refocus: boolean) => {
    close();
    const to = back.current;
    back.current = null;
    if (refocus && to && to.isConnected) to.focus({ preventScroll: true });
  };

  // A press outside or a scroll (the wheel) closes it.
  useEffect(() => {
    if (!menu) return;
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) finish(false);
    };
    document.addEventListener("pointerdown", outside, { capture: true });
    document.addEventListener("wheel", outside, { capture: true, passive: true });
    return () => {
      document.removeEventListener("pointerdown", outside, { capture: true });
      document.removeEventListener("wheel", outside, { capture: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu]);

  if (!menu) return null;
  const title = id === null ? "View" : displayName(id);
  const choose = (item: MenuItem) => {
    if (item.disabled) return;
    finish(true);
    run(item.key, id);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" || (e.key === "F10" && e.shiftKey) || e.key === "ContextMenu") {
      e.preventDefault();
      e.stopPropagation();
      finish(true);
      return;
    }
    if (e.key === "Tab") {
      // A menu is left with Esc or an item; Tab closes it too, focus going back where it was.
      e.preventDefault();
      finish(true);
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const list = [...(box.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const next = menuStep(list.length, list.indexOf(document.activeElement as HTMLElement), e.key as "ArrowDown");
    list[next]?.focus();
  };

  return (
    <div
      ref={box}
      className="structure-menu"
      data-testid="structure-menu"
      data-id={id ?? ""}
      style={pos ? { left: pos.left, top: pos.top } : { left: menu.x, top: menu.y, opacity: 0 }}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="structure-menu-title" id="structure-menu-title">
        {title}
      </div>
      <div role="menu" aria-labelledby="structure-menu-title" className="structure-menu-items">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="menu-item structure-menu-item"
            data-item={item.key}
            aria-disabled={item.disabled ? true : undefined}
            title={item.disabled}
            onClick={() => choose(item)}
          >
            <span className="structure-menu-label">{item.label}</span>
            {item.disabled ? (
              <span className="structure-menu-hint">{item.disabled}</span>
            ) : item.hint ? (
              <span className="structure-menu-hint" aria-hidden="true">
                {item.hint}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}
