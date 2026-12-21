import { useEffect, useState } from "react";
import { undoHideAction } from "../state/selection";
import { useViewer } from "../state/store";

const SHOW_MS = 2500;
/** A hide action's toast stays longer, for its Undo button (SPEC-quick-hide §3). */
const UNDO_SHOW_MS = 5000;

/**
 * A short message above the toolbar ("Link copied"), for 2.5 s. The text is
 * announced through the live region by `showToast`, so this is `aria-hidden`
 * and the screen reader hears it once. A hide action's toast ("Hidden: Femur
 * (left) · Undo") has an Undo button and stays 5 s; it isn't hidden from
 * assistive technology (its button must be reachable), and isn't a live region
 * either: the action announces its own message once. A new toast replaces the old.
 */
export function Toast() {
  const toast = useViewer((s) => s.toast);
  const [shown, setShown] = useState<{ text: string; undo: boolean } | null>(null);
  useEffect(() => {
    if (!toast) return;
    setShown({ text: toast.text, undo: toast.undo === true });
    const t = window.setTimeout(() => setShown(null), toast.undo ? UNDO_SHOW_MS : SHOW_MS);
    return () => window.clearTimeout(t);
  }, [toast]);
  if (shown === null) return null;
  if (!shown.undo)
    return (
      <div className="toast" aria-hidden="true" data-testid="toast">
        {shown.text}
      </div>
    );
  return (
    <div className="toast toast-undo" data-testid="toast" role="group" aria-label={shown.text}>
      <span data-testid="toast-text">{shown.text}</span>
      <span aria-hidden="true"> · </span>
      <button
        type="button"
        className="toast-action"
        data-testid="toast-undo"
        onClick={() => {
          setShown(null);
          undoHideAction();
        }}
      >
        Undo
      </button>
    </div>
  );
}
