import { useLayoutEffect, useMemo, useRef, useState } from "react";

/** Space kept between the colour key and the toolbar (CSS px). */
const LEGEND_GAP_PX = 8;
import { useGraphVersion } from "../content/appGraph";
import { viewOf } from "../scene/isolation";
import { usePatchBatch } from "../scene/layerRegistry";
import { parseHex, REGIONS, regionColour, toLab } from "../scene/regionColours";
import { keyStrip } from "../content/structureColours";
import { softContentOf } from "../content/softContentLoader";
import { markColour, PATTERN_OF, PATTERN_SWATCH_CSS, PATTERN_SWATCH_SIZE_CSS, patternPath, type Pattern } from "../scene/patterns";
import { TINT_COLOURS, TINT_NAMES, TINT_ROLES, type TintRole } from "../scene/tints";
import { hasMesh, isMuscleKind, isolateGroup } from "../state/selection";
import { useViewer, type ViewerState } from "../state/store";
import { type Layer } from "../state/url";
import { EAGER_LAYER, LAYER_IDS, LAZY_LAYERS, layerDescriptor, pausesRegionColours, type LazyLayerId } from "../systems/registry";
import { capColour } from "../scene/material";
import { SECTION_WORDS } from "../state/section";
import { needsRing, SWATCH_RING } from "./swatchRing";

const lightness = (hex: string) => toLab(parseHex(hex))[0];

/**
 * A layer's colour-key entry: its descriptor's colour, named by `keyLabel` or its label. A per-structure layer drawn
 * in its Natural colours (M20 DN) shows "<name>: natural colours" with a strip of them once its content has loaded.
 */
const layerKey = (l: Layer, uniform: ReadonlySet<string>): { name: string; colour: string; strip?: string[] } => {
  const d = layerDescriptor(l);
  const name = d.colour.keyLabel ?? d.label;
  if (d.colour.mode !== "per-structure" || uniform.has(l) || !(LAZY_LAYERS as readonly string[]).includes(l)) return { name, colour: d.colour.material };
  const colours = softContentOf(l as LazyLayerId)?.colours;
  if (!colours) return { name, colour: d.colour.material };
  const strip = keyStrip(Object.values(colours), lightness);
  return { name: `${name}: natural colours`, colour: strip[0] ?? d.colour.material, strip };
};

let cache: { key: unknown[]; out: string } | null = null;

/**
 * The tints on screen now, as "origin,insertion,…" (a string, so the selector
 * is stable). Only a muscle or part at tier 1 or 2 has any; the view is
 * computed only then, and once per change of what it depends on.
 */
export function tintsInUse(s: Pick<ViewerState, "sel" | "tier" | "antagonists" | "layers" | "hidden" | "ghostMode" | "grp" | "joint" | "muscleDepth">, version: number, failed: boolean): string {
  if (s.sel === null || s.tier === 0 || !isMuscleKind(s.sel)) return "";
  const key = [s.sel, s.tier, s.antagonists, s.layers, s.hidden, s.ghostMode, s.muscleDepth, version, failed];
  if (cache && cache.key.length === key.length && cache.key.every((k, i) => k === key[i])) return cache.out;
  const v = viewOf(s, hasMesh);
  const used = new Set<TintRole>([...v.tints.values(), ...v.patches.values()]);
  const out = TINT_ROLES.filter((r) => used.has(r)).join(",");
  cache = { key, out };
  return out;
}

/** One colour-key chip: a layer or a tint (with its pattern, M14 BX); a per-structure layer's a strip of its colours (M20 DN). */
export type KeyItem = { key: string; name: string; colour: string; pattern: Pattern; strip?: readonly string[] };

type KeyState = Parameters<typeof tintsInUse>[0] & Pick<ViewerState, "layers" | "section" | "uniformColours">;

/**
 * The Section row (M18 plan decision 10): the plane's name, its swatch the cut face's colour on the eager layer
 * (each layer's caps are its own colour darkened; the swatch stands for them all).
 */
export const sectionKeyItem = (mode: keyof typeof SECTION_WORDS): KeyItem => {
  const name = SECTION_WORDS[mode].name;
  return { key: "section", name: `Section: ${name}`, colour: capColour(layerDescriptor(EAGER_LAYER).colour.material), pattern: "none" };
};

/** The colour key's chips: the layers when more than one is showing, then the tints in use, then the section. The legend and the screenshot both draw these. */
export function keyItems(s: KeyState, version: number, failed: boolean): KeyItem[] {
  const shown = LAYER_IDS.filter((l) => s.layers[l] !== "off");
  const tints = tintsInUse(s, version, failed);
  return [
    ...(shown.length > 1 ? shown.map((l) => ({ key: `layer-${l}`, ...layerKey(l, s.uniformColours), pattern: "none" as const })) : []),
    ...((tints ? tints.split(",") : []) as TintRole[]).map((r) => ({ key: `tint-${r}`, name: TINT_NAMES[r], colour: TINT_COLOURS[r], pattern: PATTERN_OF[r] })),
    ...(s.section ? [sectionKeyItem(s.section.mode)] : []),
  ];
}

/** A swatch: the colour, and over it the pattern's marks in the darker shade, at the swatch period (the pattern's look; its size on screen depends on the zoom). */
function Swatch({ item }: { item: KeyItem }) {
  const ring = needsRing(...(item.strip && item.strip.length > 1 ? item.strip : [item.colour])) ? { borderColor: SWATCH_RING } : {};
  if (item.strip && item.strip.length > 1) {
    // Equal vertical bands, dark to light: the strip of a per-structure layer's colours.
    const step = 100 / item.strip.length;
    const bands = item.strip.map((c, i) => `${c} ${(i * step).toFixed(2)}% ${((i + 1) * step).toFixed(2)}%`).join(", ");
    return <span className="legend-swatch legend-swatch-strip" style={{ background: `linear-gradient(to right, ${bands})`, ...ring }} aria-hidden="true" data-strip={item.strip.join(",")} />;
  }
  if (item.pattern === "none") return <span className="legend-swatch" style={{ background: item.colour, ...ring }} aria-hidden="true" />;
  const id = `legend-pattern-${item.pattern}`;
  const s = PATTERN_SWATCH_CSS;
  const z = PATTERN_SWATCH_SIZE_CSS;
  return (
    <svg className="legend-swatch legend-swatch-pattern" width={z} height={z} viewBox={`0 0 ${z} ${z}`} aria-hidden="true" data-pattern={item.pattern} style={{ background: item.colour, ...ring }}>
      <defs>
        <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
          <path d={patternPath(item.pattern, s)} fill={markColour(item.colour)} />
        </pattern>
      </defs>
      <rect width={z} height={z} fill={`url(#${id})`} />
    </svg>
  );
}

/**
 * The colour key (spec §7): the regions in colour-by-region (plan decision 8 of
 * M5; each entry also isolates its region as a group), the layer colours when
 * more than one layer is showing, and the origin, insertion and antagonist
 * chips while they are in use (M9 plan decision 8).
 */
export function Legend() {
  const regions = useViewer((s) => s.colourMode === "region");
  const grp = useViewer((s) => s.grp);
  const version = useGraphVersion();
  const failed = usePatchBatch((p) => p.failed);
  const tints = useViewer((s) => tintsInUse(s, version, failed));
  const layers = useViewer((s) => LAYER_IDS.filter((l) => s.layers[l] !== "off").join(","));
  const tintRoles = (tints ? tints.split(",") : []) as TintRole[];
  const systemPaused = useViewer((s) => pausesRegionColours(s.layers));
  const paused = tintRoles.length > 0 || systemPaused;
  const sectionMode = useViewer((s) => s.section?.mode ?? null);
  const uniform = useViewer((s) => s.uniformColours);
  const items = useMemo(() => keyItems(useViewer.getState(), version, failed), [tints, layers, version, failed, sectionMode, uniform]);
  const shown = regions || items.length > 0;
  const box = useRef<HTMLElement>(null);
  const toolbarLeft = useViewer((s) => s.toolbarLeft);
  const [raised, setRaised] = useState(false);
  // The key sits at the bottom left, level with the toolbar: when the bar reaches it (a wide bar, a narrow window)
  // it rises above the bar, as it always does below 1100 px (M18 DF: the Section button made the bar reach it at 1280 px).
  useLayoutEffect(() => {
    const el = box.current;
    if (!shown || !el) return;
    const check = () => setRaised(el.getBoundingClientRect().right + LEGEND_GAP_PX > useViewer.getState().toolbarLeft);
    check();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [shown, toolbarLeft]);
  if (!shown) return null;
  return (
    <section ref={box} className={raised ? "legend legend-raised" : "legend"} aria-label={regions ? "Colour key: regions" : "Colour key"} data-testid="legend">
      {regions && paused && (
        // Colour-by-region pauses while tints, or another system's layers, are drawn (drawnColourMode, M10 session AL, M16 CQ): say so rather than key colours not on screen.
        <p className="legend-note" data-testid="legend-paused">
          {tintRoles.length > 0 ? "Region colours paused while origins, insertions or antagonists are shown." : "Region colours paused while another body system is shown."}
        </p>
      )}
      {regions && !paused && (
        <>
          <h2 className="legend-title">Regions</h2>
          <ul>
            {REGIONS.map((r) => (
              <li key={r.region}>
                <button
                  type="button"
                  className="legend-item"
                  data-region={r.region}
                  aria-current={grp === r.group ? "true" : undefined}
                  title={`Isolate: ${r.name}`}
                  onClick={() => void isolateGroup(r.group)}
                >
                  <span className="legend-swatch" style={{ background: regionColour(r.region) }} aria-hidden="true" />
                  {r.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {items.length > 0 && (
        <>
          {regions && <h2 className="legend-title">Key</h2>}
          <ul className="legend-key" data-testid="legend-key">
            {items.map((k) => (
              <li key={k.key} className="legend-chip" data-key={k.key}>
                <Swatch item={k} />
                {k.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
