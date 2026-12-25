// Pure helpers for the URL query string (spec §7, "URL state").
// No React or three.js here, so Vitest covers them directly.

import { DEFAULT_MODES, isLayerId, LAYER_IDS, layerByCode, layerDescriptor, REGISTRY, type LayerId } from "../systems/registry";
import type { LayerMode as RegistryLayerMode } from "../systems/types";
import { formatSection, parseSection, type Section } from "./section";

export type Vec3 = [number, number, number];
/**
 * A camera pose. `target` is the orbit pivot; `position` is where the camera
 * orbits (target + distance × direction). `offset` is the focal offset in
 * metres along the view's right and up axes: the eye sits that far from
 * `position`, so panning and zooming don't move the pivot. Absent means zero.
 */
export type CameraState = { position: Vec3; target: Vec3; offset?: [number, number] };

/** Anything further than this from the origin (metres) is treated as garbage. */
const MAX_COORD_M = 100;
/** Metres are written with 4 decimals: 0.1 mm. */
const DECIMALS = 4;

/**
 * Parse `px,py,pz,tx,ty,tz[,ox,oy]` (the offset is optional, so Milestone 2
 * links still work). Returns null for anything malformed or out of range.
 */
export function parseCam(value: string | null | undefined): CameraState | null {
  if (!value) return null;
  const parts = value.split(",");
  if (parts.length !== 6 && parts.length !== 8) return null;
  const n = parts.map((p) => (p.trim() === "" ? NaN : Number(p)));
  if (n.some((x) => !Number.isFinite(x) || Math.abs(x) > MAX_COORD_M)) return null;
  const [px, py, pz, tx, ty, tz] = n as [number, number, number, number, number, number];
  // The camera must not sit on its own target.
  if (Math.hypot(px - tx, py - ty, pz - tz) < 1e-6) return null;
  const cam: CameraState = { position: [px, py, pz], target: [tx, ty, tz] };
  if (n.length === 8 && (n[6] !== 0 || n[7] !== 0)) cam.offset = [n[6]!, n[7]!];
  return cam;
}

function fmt(x: number): string {
  const s = x.toFixed(DECIMALS).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
}

export function formatCam(cam: CameraState): string {
  const values = [...cam.position, ...cam.target];
  const o = cam.offset;
  if (o && (fmt(o[0]) !== "0" || fmt(o[1]) !== "0")) values.push(...o);
  return values.map(fmt).join(",");
}

/** Split a query string into raw `key[=value]` pieces, keeping them verbatim. */
function pieces(search: string): string[] {
  return search.replace(/^\?/, "").split("&").filter((p) => p !== "");
}

function keyOf(piece: string): string {
  const i = piece.indexOf("=");
  return decodeURIComponent(i < 0 ? piece : piece.slice(0, i));
}

/** Ghost mode for objects outside the isolation (spec §6): `ghost=0` in the URL means hide. */
export type GhostMode = "ghost" | "hide";

/**
 * Layers (musculoskeletal spec §6.1, M7 plan decision 1) come from the
 * registry (M11): its order is the Layers panel's and the URL's.
 */
export type Layer = LayerId;
export type LayerMode = RegistryLayerMode;
export type LayerModes = Record<Layer, LayerMode>;
/**
 * The depth stop of each layer with a depth control (spec §6.2; any layer whose
 * descriptor has `depth` since M26 FF). Only the layers peeled are listed: a
 * layer left out is at 0 = all. The muscles: 1 = hide superficial, 2 = hide
 * superficial + intermediate (deep only).
 */
export type LayerDepths = Readonly<Partial<Record<Layer, number>>>;
export type LayerSetting = { layers: LayerModes; depths: LayerDepths };

export const NO_DEPTHS: LayerDepths = {};
export const DEFAULT_LAYER_SETTING: LayerSetting = { layers: DEFAULT_MODES, depths: NO_DEPTHS };

/** `depths` with one layer's stop set (0 takes the layer out). */
export function withDepth(depths: LayerDepths, layer: Layer, stop: number): LayerDepths {
  const { [layer]: _, ...rest } = depths;
  return (stop === 0 ? rest : { ...rest, [layer]: stop }) as LayerDepths;
}

export const sameDepths = (a: LayerDepths, b: LayerDepths): boolean => a === b || LAYER_IDS.every((l) => (a[l] ?? 0) === (b[l] ?? 0));

const MODES: readonly string[] = ["on", "ghost", "off"];

/**
 * The user format `b:on,c:off,l:off,m:ghost:2` has a colon in it; M6's debug
 * view uses `layers=all` or `m,l,c,a` (no colon) and keeps that meaning.
 */
export function isUserLayersValue(value: string | null | undefined): boolean {
  return typeof value === "string" && value.includes(":");
}

/**
 * Parse the user format. Missing layers keep their default, unknown codes and
 * modes are ignored, and the entry of a layer with a depth control may
 * carry its depth (`m:on:2`).
 * Null when the value isn't the user format or has no valid entry.
 */
export function parseLayers(value: string | null | undefined): LayerSetting | null {
  if (!isUserLayersValue(value)) return null;
  const layers: LayerModes = { ...DEFAULT_MODES };
  let depths = NO_DEPTHS;
  let any = false;
  for (const piece of value!.split(",")) {
    const [code = "", mode = "", extra] = piece.trim().toLowerCase().split(":");
    const layer = layerByCode(code) ?? (isLayerId(code) ? code : undefined);
    if (!layer || !MODES.includes(mode)) continue;
    layers[layer] = mode as LayerMode;
    any = true;
    const spec = layerDescriptor(layer).depth;
    if (spec && extra !== undefined) {
      const d = Number(extra);
      const stop = Number.isInteger(d) && d > 0 && d < spec.stops.length ? d : spec.legacy?.[d];
      if (stop !== undefined) depths = withDepth(depths, layer, stop);
    }
  }
  return any ? { layers, depths } : null;
}

export function isDefaultLayers(s: LayerSetting): boolean {
  return sameDepths(s.depths, NO_DEPTHS) && LAYER_IDS.every((l) => s.layers[l] === DEFAULT_MODES[l]);
}

/**
 * Every layer in panel order, each depth on its layer's entry when it isn't 0.
 * A system's layers are written together: always the eager layer's system, any
 * other only when one of its layers differs from its default (M16 CQ) or is peeled, so
 * registering a system leaves every URL written before it unchanged.
 */
export function formatLayers(s: LayerSetting): string {
  const eager = REGISTRY.find((l) => l.models.eager)!.system;
  const written = new Set(REGISTRY.filter((l) => l.system === eager || s.layers[l.id] !== DEFAULT_MODES[l.id] || (s.depths[l.id] ?? 0) !== 0).map((l) => l.system));
  return REGISTRY.filter((l) => written.has(l.system))
    .map((l) => `${l.code}:${s.layers[l.id]}${s.depths[l.id] ? `:${s.depths[l.id]}` : ""}`)
    .join(",");
}

/** At most this many hidden structures are kept in the URL (spec §5.5); the rest are dropped with a toast. */
export const HIDDEN_URL_CAP = 100;
const ID_PATTERN = /^[a-z0-9_]+$/;
/** Region keys are snake_case, as IDs are. */
const KEY_PATTERN = ID_PATTERN;

/** `hid=a,b,c`: well-formed IDs, no repeats, capped. `dropped` counts what the cap cut off. */
export function parseHidden(value: string | null | undefined, isId: (id: string) => boolean = () => true): { ids: string[]; dropped: number } {
  if (!value) return { ids: [], dropped: 0 };
  const seen = new Set<string>();
  for (const raw of value.split(",")) {
    const id = raw.trim();
    if (ID_PATTERN.test(id) && isId(id)) seen.add(id);
  }
  const all = [...seen];
  return { ids: all.slice(0, HIDDEN_URL_CAP), dropped: Math.max(0, all.length - HIDDEN_URL_CAP) };
}

export type UrlState = {
  cam: CameraState | null;
  /** Selected object (a stable ID), or null for the full skeleton. */
  sel: string | null;
  /** Isolation tier, 0 to 2. Always 0 when nothing is selected. */
  tier: 0 | 1 | 2;
  /** Isolated group (Milestone 5, a hierarchy node key), or null. Never set together with `sel`. */
  grp: string | null;
  ghost: GhostMode;
  /** Colour-by-region (plan decision 8): `color=region` in the URL; null when the URL doesn't say. */
  color: "region" | null;
  /** Layers in the user format (M7), or null when the URL doesn't say (or uses the M6 debug format). */
  layers: LayerSetting | null;
  /** Hidden structures (`hid=`, spec §5.5), capped at `HIDDEN_URL_CAP`. */
  hid: string[];
  /** Antagonists shown (`ant=1`, M9 plan decision 7). Only with a selection at tier 2 (a muscle's: the view checks the kind). */
  ant: boolean;
  /** Body region in focus (`reg=`, M13 plan decision 7), or null. Combines with `sel` or `grp`. */
  reg: string | null;
  /** The cross-section (`cut=`, M18 plan decision 2), or null when Off. Not history: Back keeps it. */
  cut: Section | null;
  /** The section locked to the focused region (default); `cutlock=0` only with a section and a region. */
  cutLock: boolean;
};

const MANAGED = ["sel", "tier", "ant", "grp", "reg", "cut", "cutlock", "ghost", "color", "hid", "cam"] as const;

/**
 * Read the app's parameters. `isId` says which IDs exist: an unknown `sel` is
 * dropped (and with it the tier). `isGroup` does the same for `grp`, which is
 * ignored when `sel` is set (the two are exclusive), and `isRegion` for `reg`.
 */
export function parseUrlState(
  search: string,
  isId: (id: string) => boolean = () => true,
  isGroup: (key: string) => boolean = () => true,
  isRegion: (key: string) => boolean = () => true,
): UrlState {
  const q = new URLSearchParams(search);
  const rawSel = q.get("sel");
  const sel = rawSel && isId(rawSel) ? rawSel : null;
  const t = Number(q.get("tier"));
  const tier = sel !== null && (t === 1 || t === 2) ? t : 0;
  const rawGrp = q.get("grp");
  const grp = sel === null && rawGrp && isGroup(rawGrp) ? rawGrp : null;
  const ghost: GhostMode = q.get("ghost") === "0" ? "hide" : "ghost";
  const color = q.get("color") === "region" ? "region" : null;
  const layers = parseLayers(q.get("layers"));
  const hid = parseHidden(q.get("hid")).ids;
  const ant = tier === 2 && q.get("ant") === "1";
  const rawReg = q.get("reg");
  const reg = rawReg && KEY_PATTERN.test(rawReg) && isRegion(rawReg) ? rawReg : null;
  const cut = parseSection(q.get("cut"));
  const cutLock = q.get("cutlock") !== "0";
  return { cam: parseCam(q.get("cam")), sel, tier, grp, ghost, color, layers, hid, ant, reg, cut, cutLock };
}

/**
 * Write the given parts of the state into `search`. Parts not given keep their
 * value from `search`; every other parameter is kept verbatim (including bare
 * flags such as `?debug`). The app's own parameters go last, in the order
 * sel, tier, ant (or grp), reg, cut, cutlock, ghost, color, layers, hid, cam, and only when they differ from the defaults.
 * `layers` in M6's debug format (`layers=all`) is kept verbatim unless `state` sets the layers.
 * Returns "" or a string starting with "?".
 */
export function serialiseUrlState(state: Partial<UrlState>, search: string): string {
  const merged = { ...parseUrlState(search), ...state };
  const rawLayers = new URLSearchParams(search).get("layers");
  const ownLayers = state.layers !== undefined || isUserLayersValue(rawLayers);
  const kept = pieces(search).filter((p) => {
    const k = keyOf(p);
    return !(MANAGED as readonly string[]).includes(k) && !(k === "layers" && ownLayers);
  });
  if (merged.sel !== null) {
    kept.push(`sel=${encodeURIComponent(merged.sel)}`);
    if (merged.tier !== 0) kept.push(`tier=${merged.tier}`);
    if (merged.tier === 2 && merged.ant) kept.push("ant=1");
  } else if (merged.grp !== null) kept.push(`grp=${encodeURIComponent(merged.grp).replace(/%3A/g, ":")}`); // `grp=attached:femur_left` (M9)
  if (merged.reg !== null) kept.push(`reg=${merged.reg}`);
  if (merged.cut !== null) {
    kept.push(`cut=${formatSection(merged.cut)}`);
    if (!merged.cutLock && merged.reg !== null) kept.push("cutlock=0");
  }
  if (merged.ghost === "hide") kept.push("ghost=0");
  if (merged.color === "region") kept.push("color=region");
  if (ownLayers && merged.layers && !isDefaultLayers(merged.layers)) kept.push(`layers=${formatLayers(merged.layers)}`);
  if (merged.hid.length > 0) kept.push(`hid=${merged.hid.slice(0, HIDDEN_URL_CAP).join(",")}`);
  if (merged.cam) kept.push(`cam=${formatCam(merged.cam)}`);
  return kept.length ? `?${kept.join("&")}` : "";
}

/** True when a bare or valued flag such as `?debug` or `?debug=1` is set (and not `=0`). */
export function hasFlag(search: string, name: string): boolean {
  const v = new URLSearchParams(search).get(name);
  return v !== null && v !== "0" && v !== "false";
}
