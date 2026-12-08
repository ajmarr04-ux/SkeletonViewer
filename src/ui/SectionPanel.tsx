import { useId } from "react";
import { regionInfo } from "../regions/index";
import { chooseSectionMode, flipSectionSide, setSectionAt, setSectionLock } from "../state/selection";
import { SECTION_MODES, sectionValueText, type SectionMode } from "../state/section";
import { useViewer } from "../state/store";

/** The slider's step (1 %); the keys `,` and `.` move 2 % (decision 4). */
const SLIDER_STEP = 0.01;

const MODE_LABEL: Record<SectionMode, string> = {
  t: "Transverse",
  s: "Sagittal",
  c: "Coronal",
  v: "Match view",
};

/**
 * The Section control (SPEC-organs.md §8.1, M18 plan decision 4): the modes as a radio group (Off, Transverse,
 * Sagittal, Coronal, Match view), the position slider through the bounds, Flip, and Lock to region. Generic: knows
 * no layer. The slider says its own position (`aria-valuetext`, "42 % from the top") and hushes the announcer, so a
 * drag isn't read out step by step; the mode, Flip and the lock are announced by the composer.
 */
export function SectionPanel() {
  const section = useViewer((s) => s.section);
  const lock = useViewer((s) => s.sectionLock);
  const reg = useViewer((s) => s.reg);
  const id = useId();
  const off = section === null;
  const regionName = reg !== null ? regionInfo(reg)?.name : undefined;
  return (
    <div className="settings section-panel" data-testid="section-panel">
      <fieldset>
        <legend>Section</legend>
        {[null, ...SECTION_MODES].map((m) => (
          <label key={m ?? "off"}>
            <input
              type="radio"
              name={`${id}-mode`}
              value={m ?? "off"}
              data-testid={`section-mode-${m ?? "off"}`}
              checked={(section?.mode ?? null) === m}
              onChange={() => chooseSectionMode(m)}
            />
            {m === null ? "Off" : MODE_LABEL[m]}
          </label>
        ))}
      </fieldset>
      {section?.mode === "v" && (
        <button type="button" className="menu-item" data-testid="section-match" title="Turn the plane to face the camera as it is now" onClick={() => chooseSectionMode("v")}>
          Face the camera again
        </button>
      )}
      <div className="ghost-opacity section-position">
        <label htmlFor={`${id}-at`}>Position</label>
        <input
          id={`${id}-at`}
          type="range"
          data-testid="section-at"
          min={0}
          max={1}
          step={SLIDER_STEP}
          value={section?.at ?? 0.5}
          disabled={off}
          aria-valuetext={section ? sectionValueText(section) : "Off"}
          onChange={(e) => {
            useViewer.getState().hush();
            setSectionAt(Number(e.currentTarget.value));
          }}
        />
        <output htmlFor={`${id}-at`} data-testid="section-at-text">
          {section ? sectionValueText(section) : "Off"}
        </output>
      </div>
      <button
        type="button"
        className="menu-item"
        data-testid="section-flip"
        aria-pressed={section?.flip ?? false}
        disabled={off}
        title="Remove the other side (Shift+C)"
        aria-keyshortcuts="Shift+C"
        onClick={flipSectionSide}
      >
        Flip
      </button>
      <label>
        <input type="checkbox" data-testid="section-lock" checked={reg !== null && lock} disabled={off || reg === null} aria-describedby={reg === null ? `${id}-lock-note` : undefined} onChange={(e) => setSectionLock(e.currentTarget.checked)} />
        {regionName ? `Lock to ${regionName}` : "Lock to region"}
      </label>
      {reg === null && (
        <p className="muted" id={`${id}-lock-note`}>
          Focus a body region to cut through it alone.
        </p>
      )}
    </div>
  );
}
