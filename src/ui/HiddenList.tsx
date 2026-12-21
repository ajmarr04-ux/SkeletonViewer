import { useEffect, useMemo, useRef } from "react";
import { displayName } from "../content/names";
import { softEntry } from "../content/softRegistry";
import { hiddenRows } from "../state/hiddenList";
import { layerOfId, showAllHidden, showHiddenOne } from "../state/selection";
import { useViewer } from "../state/store";
import { layerLabel, type LayerId } from "../systems/registry";

const lookups = {
  parentOf: (id: string) => softEntry(id)?.parent ?? null,
  partsOf: (id: string) => softEntry(id)?.parts,
  layerOf: (id: string) => layerOfId(id),
};

const canvasFocus = () => document.querySelector<HTMLElement>("canvas")?.focus();

/**
 * The hidden list (SPEC-quick-hide.md §4), opened from the "N hidden" chip: Show all, then the hidden structures
 * newest first, grouped by layer, each with a "Show" button (one undo step). A row under the pointer or keyboard
 * focus gets the hover outline on its structure, though hidden (store `listHover`). When a row goes, focus moves to
 * the row that takes its place, or to Show all.
 */
export function HiddenList({ close }: { close?: () => void }) {
  const hidden = useViewer((s) => s.hidden);
  const setListHover = useViewer((s) => s.setListHover);
  const groups = useMemo(() => hiddenRows(hidden, lookups), [hidden]);
  const root = useRef<HTMLDivElement>(null);
  const refocus = useRef<number | null>(null);
  useEffect(() => () => useViewer.getState().setListHover(null), []);
  useEffect(() => {
    const at = refocus.current;
    if (at === null) return;
    refocus.current = null;
    const buttons = [...(root.current?.querySelectorAll<HTMLButtonElement>("[data-testid=hidden-row-show]") ?? [])];
    (buttons[Math.min(at, buttons.length - 1)] ?? root.current?.querySelector<HTMLButtonElement>("[data-testid=show-all-hidden]"))?.focus();
  }, [groups]);
  const count = groups.reduce((n, g) => n + g.rows.length, 0);
  let index = 0;
  return (
    <div ref={root} className="hidden-list" data-testid="hidden-list">
      <button
        type="button"
        className="menu-item hidden-list-all"
        data-testid="show-all-hidden"
        aria-keyshortcuts="Shift+X"
        onClick={() => {
          close?.();
          showAllHidden();
          canvasFocus();
        }}
      >
        {`Show all (${hidden.size})`}
      </button>
      {groups.map((g) => {
        const label = g.layer ? layerLabel(g.layer as LayerId) : "Other";
        const headingId = `hidden-list-${g.layer || "other"}`;
        return (
          <section key={g.layer} className="hidden-list-group" aria-labelledby={headingId}>
            <h3 id={headingId} className="hidden-list-heading">{`${label} (${g.rows.length})`}</h3>
            <ul>
              {g.rows.map((row) => {
                const at = index++;
                const name = displayName(row.id);
                return (
                  <li
                    key={row.id}
                    className="hidden-list-row"
                    data-testid="hidden-row"
                    data-id={row.id}
                    onPointerEnter={() => setListHover(row.id)}
                    onPointerLeave={() => setListHover(null)}
                  >
                    <span className="hidden-list-name">{name}</span>
                    <button
                      type="button"
                      className="hidden-list-show"
                      data-testid="hidden-row-show"
                      aria-label={`Show ${name}`}
                      onFocus={() => setListHover(row.id)}
                      onBlur={() => setListHover(null)}
                      onClick={() => {
                        refocus.current = at;
                        showHiddenOne(row.id, row.targets);
                        // The last row: the chip and its list go, so focus goes to the canvas, not the page.
                        if (count === 1) canvasFocus();
                      }}
                    >
                      Show
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {count === 0 && <p className="hidden-list-empty">Nothing is hidden.</p>}
    </div>
  );
}
