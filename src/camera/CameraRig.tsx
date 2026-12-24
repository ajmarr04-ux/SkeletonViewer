import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { clippedMaterials, clipRayToSection, keptBySection, sectionPlaneNow, type ClipRole } from "../scene/sectionClip";
import { cutCentroid, cutInsidePoints, parseSection, type Plane as SectionPlane } from "../state/section";
import CameraControls from "camera-controls";
import {
  Box3,
  Color,
  Matrix4,
  Quaternion,
  Raycaster,
  Sphere,
  Spherical,
  Vector2,
  Vector3,
  Vector4,
  type PerspectiveCamera,
} from "three";
import { ensureBoundsTrees, instanceWorldBounds, type BatchedSkeleton } from "../scene/batchSkeleton";
import { patternOfAlpha, type Pattern } from "../scene/patterns";
import { nearestPickable, nearestTube, preferTube, PROXY_RADIUS_PX, pickWithProxies, tinyObjects, TUBE_HIT_PX, type Proxy, type RealHit, type ScreenSample } from "../scene/pick";
import { centrelineIds, centrelineOf } from "../scene/centrelines";
import ids from "../../content/ids.json";
import { displayName } from "../content/names";
import { clickObject, cycleSectionMode, drawnIds, expandRegion, flipSectionSide, stepSectionBy, focusRegion, goBack, leaveRegion, hasMesh, hideSelected, hideStructure, layerOfId, parentOf, selectObject, setSection, shiftClickObject, showAllHidden, showRelated, stepHideUndo } from "../state/selection";
import { isolationView, isPickableIn, shownIn, viewOf } from "../scene/isolation";
import { resolveClick } from "../state/isolation";
import { LONG_PRESS_MS, LONG_PRESS_PX } from "../state/structureMenu";
import { memberSet, membersOf, regionBounds } from "../regions/index";
import { useLayerBatches } from "../scene/layerRegistry";
import { softEntries } from "../content/softRegistry";
import { type Layer } from "../state/url";
import { EAGER_LAYER, LAYER_IDS, LAZY_LAYERS, layerLabel, NESTED_LAYER, treeWalkSteps, type KindId } from "../systems/registry";
import { walkAnnouncement, walkTarget } from "../state/treeWalk";
import { appGraph, structureLoaded } from "../content/appGraph";
import { isKnownId, kindOfId } from "../content/index";
import { focusLayerOf } from "../scene/labels";
import { drawnModes } from "../scene/budget";

/** Everything that covers the canvas for framing: the info panel, the breadcrumb and the sidebar. */
function framingInset() {
  const st = useViewer.getState();
  return st.sidebarLeft > 0 ? { ...st.panelInset, left: st.sidebarLeft } : st.panelInset;
}

/**
 * The box around a body region (M13 plan decision 8): its drawn members
 * (every layer showing), joined with `extra` (the region's volume, from the
 * picker). Undefined outside a region or with nothing to frame.
 */
function regionBox(boxOf: (id: string) => Box | undefined, extra: Box | null = null): Box | undefined {
  const st = useViewer.getState();
  if (st.reg === null) return undefined;
  const view = viewOf(st, hasMesh);
  const boxes: Box[] = [];
  for (const id of membersOf(st.reg)) {
    const layer = layerOfId(id);
    if (layer === null || shownIn(view, layer, id) === "hidden") continue;
    const b = boxOf(id);
    if (b) boxes.push(b);
  }
  if (extra) boxes.push(extra);
  // Nothing drawn there yet (a preset's layers still loading, the bones Off): the region's own bounds (M25 FC).
  return boxes.length ? unionBoxes(boxes) : regionBounds(st.reg);
}

/** The box around everything solid in the current isolation (tiers 1 and 2: the focus and its related bones). */
function isolationBox(boxOf: (id: string) => Box | undefined, sel: string | null, tier: 0 | 1 | 2, grp: string | null = null): Box | undefined {
  // The related set follows the layers showing (M9 plan decision 3).
  // Inside a body region, only what is drawn of the isolation there (M13 plan decision 7).
  const st = useViewer.getState();
  const view = isolationView(sel, tier, "ghost", hasMesh, grp, undefined, undefined, st.layers, memberSet(st.reg));
  if (!view.solid) return undefined;
  const boxes = [...view.solid].map((id) => boxOf(id)).filter((b): b is Box => b !== undefined);
  return boxes.length ? unionBoxes(boxes) : undefined;
}
import { BENCH_DURATION_MS, BENCH_WARMUP_MS, benchAzimuth, labelCandidates, labelLayoutMs, labelsAnchored, summariseFrames, summariseTimes } from "../scene/bench";
import type { Lod } from "../scene/lod";
import { useViewer, type CameraCommand } from "../state/store";
import { parseUrlState, serialiseUrlState, type CameraState, type Vec3 } from "../state/url";
import {
  INITIAL_TAP_STATE,
  NO_WHEEL_MEMORY,
  classifyWheel,
  cursorStops,
  focusLayerFirst,
  layerJump,
  keyAction,
  pressIntent,
  tabCursor,
  tapStep,
  zoomFactor,
  type KeyAction,
  type PointerSample,
} from "./input";
import {
  MAX_POLAR,
  MIN_POLAR,
  boxCentre,
  boxRadius,
  cameraLimits,
  centreOn,
  clampCamera,
  clampDollyFactor,
  clipPlanes,
  defaultView,
  depthOf,
  directionFromAngles,
  PRESET_ANGLES,
  type Preset,
  dollyPose,
  eyeOf,
  frameBeside,
  frameFrom,
  framedHeightFraction,
  length,
  offsetOf,
  panPose,
  panelOffset,
  pointOnTargetPlane,
  presetView,
  repivot,
  sameCamera,
  scale,
  sub,
  unionBoxes,
  viewDirection,
  worldPerPixel,
  type Box,
} from "./math";

CameraControls.install({ THREE: { Vector2, Vector3, Vector4, Quaternion, Matrix4, Spherical, Box3, Sphere, Raycaster } });

const { ACTION } = CameraControls;

/** Damping (spec §6): every move eases; reduced motion makes every move a cut. */
export const SMOOTH_TIME = 0.12;
export const DRAGGING_SMOOTH_TIME = 0.06;

/** World-space boxes for the skeleton and each of its bones. */
export type SkeletonGeometry = { box: Box; boneBoxes: Map<string, Box>; radii: number[]; radiusOf: Map<string, number> };

const toBox = (b: Box3): Box => ({ min: b.min.toArray(), max: b.max.toArray() });

/**
 * Each instance's world box: its geometry's local box through the instance
 * matrix. gltfpack's matrices are scale and translation only, so this is the
 * exact box, not a loose one.
 */
export function skeletonGeometry(s: BatchedSkeleton): SkeletonGeometry {
  const boneBoxes = new Map<string, Box>();
  const m = new Matrix4();
  const b = new Box3();
  s.boneIds.forEach((id, instanceId) => {
    s.mesh.getBoundingBoxAt(s.mesh.getGeometryIdAt(instanceId), b);
    s.mesh.getMatrixAt(instanceId, m);
    boneBoxes.set(id, toBox(b.applyMatrix4(m)));
  });
  const boxes = [...boneBoxes.values()];
  const radiusOf = new Map([...boneBoxes].map(([id, box]) => [id, boxRadius(box)] as const));
  return { box: unionBoxes(boxes), boneBoxes, radii: boxes.map(boxRadius), radiusOf };
}

const v = (a: Vec3) => new Vector3(a[0], a[1], a[2]);
const arr = (x: Vector3): Vec3 => [x.x, x.y, x.z];

/** Hooks for the Playwright tests, only with `?debug`. */
export type ViewerDebugApi = {
  /** Camera pose now (not rounded), with the focal offset. */
  camera: () => CameraState;
  /** Where the eye really is. */
  eye: () => Vec3;
  /** A bone's box centre and where it is on screen, in client pixels. */
  bone: (id: string) => { centre: Vec3; client: { x: number; y: number } } | null;
  /** Where a world point is on screen, in client pixels. */
  project: (p: Vec3) => { x: number; y: number };
  /** A curve-built structure's centreline samples, per spline (M22 EK), or null before its layer's are loaded. */
  centreline: (id: string) => Vec3[][] | null;
  /** Where a structure's label is anchored now (its leader's end, client px; M22 EK), or null when it has none. */
  labelAnchor: (id: string) => { x: number; y: number } | null;
  /** What a click (or a tap, with `touch`) at these client pixels would pick. */
  pick: (x: number, y: number, touch?: boolean) => string | null;
  command: (c: CameraCommand) => void;
  select: (id: string) => void;
  /** As a click on the structure would (a muscle's part selects the muscle first, spec §5.1). */
  click: (id: string) => void;
  /** Step back one isolation level (as Esc). */
  back: () => void;
  /** Focus on a body region (M13; no UI until BN), and leave it. */
  focusRegion: (key: string) => void;
  leaveRegion: () => void;
  /**
   * Frame a bone without selecting it (instant, as `F` would): from a preset
   * direction, or the current one. For the all-objects e2e test.
   */
  frameBone: (id: string | string[], from?: Preset) => boolean;
  state: () => { sel: string | null; tier: number; grp: string | null; reg: string | null; hovered: string | null; cursor: string | null };
  /** A bone's box centre where it is drawn now (moves with Explode; `bone` gives the rest position). */
  boneNow: (id: string) => Vec3 | null;
  /** A bone's instance colour in the solid batch (linear RGB), for the colour-by-region tests. */
  instanceColour: (id: string) => [number, number, number] | null;
  /** The role pattern on a structure's instance in the solid batch (M14 BX), or null if not loaded. */
  instancePattern: (id: string) => Pattern | null;
  /**
   * A lazy structure's colour as its batch draws it, lighting and AO aside (the material times the instance colour,
   * sRGB hex): in the solid batch, or with `ghost` the ghost batch (M20 DN). Null if not loaded.
   */
  drawnColour: (id: string, ghost?: boolean) => string | null;
  /** Is the structure drawn in its layer's solid batch right now (batch on and instance visible)? Null if not loaded. */
  solidNow: (id: string) => boolean | null;
  /** How many candidates the last label layout was given, after thinning (M13 plan decision 12). */
  labelCandidates: () => number;
  /** Did the last label layout run the anchor visibility test (M17 DB)? False while moving or before the raycasting trees are built. */
  labelsAnchored: () => boolean;
  /** The label layout durations (ms) recorded since the last call (outside `?bench`, capped at 2,000), then emptied: the at-rest cost (M17 DB). */
  drainLabelTimes: () => number[];
  /** The section plane in force (null = Off) and how many materials are clipped, by role (M18 DE). */
  section: () => { plane: SectionPlane | null; clipped: Record<ClipRole, number> };
  /** Render a frame now and read the pixel at these client coordinates (sRGB, 0–255): the cap pixel check (M18 DE). */
  pixel: (x: number, y: number) => [number, number, number];
  /** Set the section from its URL form (`"t:0.4"`), or turn it off (M18 DE; the UI comes in DF). */
  setSection: (cut: string | null) => void;
  /** A point on a structure's cut face (the mean of its edges' crossings with the plane, world), or null (M18 DE). */
  cutPoint: (id: string) => Vec3 | null;
  /** Up to `count` (default 1) points inside a structure's cut, best first, hollow and open sections included (`cutInsidePoints`, M23 EO: a heart chamber's wall). */
  cutInside: (id: string, count?: number) => Vec3[];
  /** A structure's world box at rest (bones and loaded layers), or null (M18 DF: which labels a cut removes). */
  box: (id: string) => Box | null;
};
declare global {
  interface Window {
    __viewer?: ViewerDebugApi;
  }
}

type Props = {
  skeleton: BatchedSkeleton | null;
  debug: boolean;
  /** `?bench`: the LOD to run the orbit at, once it is the final one on screen; null otherwise. */
  bench?: Lod | null;
};

/** Mouse buttons (PointerEvent.button) that pan: middle and right. Shift + left pans too. */
const PAN_BUTTONS = new Set([1, 2]);

/**
 * The camera (spec §6), built on camera-controls, with a fixed orbit pivot
 * (backlog 1): camera-controls' target is the pivot, and only rotation goes
 * through camera-controls' own input. Pan (right, middle or Shift + left drag,
 * two-finger drag, Shift + arrows) and zoom toward the cursor (wheel, pinch,
 * + / -) move the eye with a focal offset, worked out by the pure functions in
 * `math.ts`, so the pivot stays where it is. Selecting a bone moves the pivot
 * to it without moving the picture; double-click / double-tap and `F` bring
 * it to the middle. Also: clicks and taps (select, empty click = back),
 * hover, hit proxies for tiny objects, damping, presets, reset, the keyboard
 * map and the `cam=` URL parameter.
 */
export function CameraRig({ skeleton, debug, bench = null }: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  const reducedMotion = useViewer((s) => s.reducedMotion);
  const geometry = useMemo(() => (skeleton ? skeletonGeometry(skeleton) : null), [skeleton]);
  // M7: the soft-tissue layers' solid batches, for picking, hit proxies and framing (plan decision 11).
  const tissue = useLayerBatches();
  const layerGeoms = useMemo(
    () =>
      LAZY_LAYERS.flatMap((layer) => {
        const b = tissue[layer];
        return b ? [{ layer: layer as Layer, batch: b.solid, geometry: skeletonGeometry(b.solid) }] : [];
      }),
    [tissue],
  );
  const tiny = useMemo(() => {
    const out = geometry ? tinyObjects(geometry.radiusOf) : new Set<string>();
    for (const g of layerGeoms) for (const id of tinyObjects(g.geometry.radiusOf)) out.add(id);
    return out;
  }, [geometry, layerGeoms]);
  const aspect = size.width / Math.max(1, size.height);
  const heightFraction = framedHeightFraction(size.height);
  const limits = useMemo(
    () => (geometry ? cameraLimits(geometry.box, geometry.radii, camera.fov, aspect, heightFraction) : null),
    [geometry, camera.fov, aspect, heightFraction],
  );

  const controlsRef = useRef<CameraControls | null>(null);
  // Everything the event handlers need, read fresh each time.
  const live = useRef({ skeleton, geometry, layerGeoms, tiny, limits, aspect, heightFraction, reducedMotion, size });
  live.current = { skeleton, geometry, layerGeoms, tiny, limits, aspect, heightFraction, reducedMotion, size };
  /** URL writes start with the first move the user (or a command) makes. */
  const armed = useRef(false);
  const framed = useRef(false);
  /** Depth of the last point zoomed toward (for the near plane); Infinity after a reset. */
  const focusDepth = useRef(Infinity);
  /** Latest mouse position over the canvas for hover, picked once per frame. */
  const hoverAt = useRef<{ x: number; y: number } | null>(null);
  const userMoving = useRef(false);
  /** Box lookup across layers, set by the input effect. */
  const boxOfRef = useRef<(id: string) => Box | undefined>((id) => geometry?.boneBoxes.get(id));
  const pickRef = useRef<(x: number, y: number, touch: boolean, needBvh?: boolean) => string | null>(() => null);

  // --- create the controls and wire up every input --------------------------
  useEffect(() => {
    const el = gl.domElement;
    const controls = new CameraControls(camera, el);
    controlsRef.current = controls;
    controls.dollyToCursor = false;
    controls.minPolarAngle = MIN_POLAR;
    controls.maxPolarAngle = MAX_POLAR;
    // camera-controls only rotates; pan and zoom are handled below.
    controls.mouseButtons.left = ACTION.ROTATE;
    controls.mouseButtons.right = ACTION.NONE;
    controls.mouseButtons.middle = ACTION.NONE;
    controls.mouseButtons.wheel = ACTION.NONE;
    controls.touches.one = ACTION.TOUCH_ROTATE;
    controls.touches.two = ACTION.NONE;
    controls.touches.three = ACTION.NONE;

    el.tabIndex = 0;
    el.setAttribute("role", "img");
    el.setAttribute(
      "aria-label",
      "3D skeleton. Click a bone to select it, Escape to go back. Arrow keys orbit, Shift and arrows pan, plus and minus zoom, H resets the view, F frames the selection, R and E show its related structures and its wider group, X hides it, Shift and a click hides a structure without selecting it, Shift X shows everything hidden, Control Z undoes a hide (Control Shift Z redoes it), and a right click, a long press or Shift F10 opens a menu of actions for a structure. Tab moves through the visible structures, left and right square brackets jump to the previous or next layer, and Enter selects one (a muscle, then its parts); X hides the one Tab is on; Escape then Tab leaves the view.",
    );
    el.style.touchAction = "none";

    const animate = () => !live.current.reducedMotion;
    /** The pose camera-controls is heading for (end = true) or showing now. */
    const pose = (end = true): CameraState => {
      const o = controls.getFocalOffset(new Vector3(), end);
      const cam: CameraState = {
        position: arr(controls.getPosition(new Vector3(), end)),
        target: arr(controls.getTarget(new Vector3(), end)),
      };
      return o.x === 0 && o.y === 0 ? cam : { ...cam, offset: [o.x, -o.y] };
    };
    const go = (cam: CameraState, transition = animate()) => {
      armed.current = true;
      controls.normalizeRotations();
      const [ox, oy] = offsetOf(cam);
      void controls.setLookAt(...cam.position, ...cam.target, transition);
      void controls.setFocalOffset(ox, -oy, 0, transition);
    };
    const clamped = (cam: CameraState) => {
      const lim = live.current.limits;
      return lim ? clampCamera(cam, lim) : cam;
    };
    const pivotDepth = () => length(sub(pose().position, pose().target));

    // A camera at the pose camera-controls is heading for, with this camera's
    // projection (view offset included), for rays that match the settled view.
    const probe = camera.clone();
    const placeProbe = (cam: CameraState) => {
      probe.copy(camera);
      probe.position.copy(v(eyeOf(cam)));
      probe.lookAt(v(sub(eyeOf(cam), viewDirection(cam))));
      probe.updateMatrixWorld();
      return probe;
    };
    const ndc = (clientX: number, clientY: number) => {
      const r = el.getBoundingClientRect();
      return new Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    };

    const raycaster = new Raycaster();
    (raycaster as Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true;
    /** A box by ID: a bone's, else a loaded soft-tissue structure's. */
    const boxOf = (id: string): Box | undefined => {
      const b = live.current.geometry?.boneBoxes.get(id);
      if (b) return b;
      for (const g of live.current.layerGeoms) {
        const x = g.geometry.boneBoxes.get(id);
        if (x) return x;
      }
      return undefined;
    };
    boxOfRef.current = boxOf;
    /**
     * The solid batches drawn now, bones and every soft-tissue layer (M7 plan
     * decision 11): ghosts and switched-off batches are never pickable.
     * `needBvh`: only those whose raycasting trees are built (hover, zoom, pan).
     */
    const pickable = (needBvh: boolean): BatchedSkeleton[] => {
      const out: BatchedSkeleton[] = [];
      const sk = live.current.skeleton;
      for (const b of [...(sk ? [sk] : []), ...live.current.layerGeoms.map((g) => g.batch)]) {
        if (!b.mesh.visible) continue;
        const ready = !!b.mesh.boundsTrees && b.mesh.boundsTrees.every(Boolean);
        if (needBvh && !ready) continue;
        if (!ready) ensureBoundsTrees(b.mesh); // normally already built in an idle callback
        out.push(b);
      }
      return out;
    };
    /** Nearest solid surface under a client point, across layers, seen from `cam` (default: what is on screen). */
    const surfaceAt = (clientX: number, clientY: number, cam: PerspectiveCamera = camera, needBvh = false) => {
      const batches = pickable(needBvh);
      if (batches.length === 0) return null;
      raycaster.setFromCamera(ndc(clientX, clientY), cam);
      raycaster.far = Infinity;
      // M18 plan decision 9: only the kept side of a section is hit.
      if (!clipRayToSection(raycaster)) return null;
      const hits = raycaster.intersectObjects(
        batches.map((b) => b.mesh),
        false,
      );
      const view = viewOf(useViewer.getState(), hasMesh);
      const named = hits.flatMap((hit) => {
        const id = hit.batchId === undefined ? undefined : batches.find((x) => x.mesh === hit.object)?.boneIds[hit.batchId];
        const layer = id === undefined ? null : layerOfId(id);
        return id !== undefined && layer !== null ? [{ id, layer, distance: hit.distance, point: arr(hit.point) }] : [];
      });
      const best = nearestPickable(named, (layer, id) => isPickableIn(view, layer as Layer, id));
      return best ? { id: best.id, point: best.point } : null;
    };

    // --- zoom toward the cursor (wheel, pinch, + / -) ---------------------------
    const dollyAt = (clientX: number, clientY: number, factor: number) => {
      const lim = live.current.limits;
      if (!lim) return;
      const cam = pose();
      const p = placeProbe(cam);
      // Toward the bone under the cursor (once the BVH is built), else the pivot's plane.
      const surface = surfaceAt(clientX, clientY, p, true);
      let point = surface?.point;
      if (!point) {
        raycaster.setFromCamera(ndc(clientX, clientY), p);
        point = pointOnTargetPlane({ position: eyeOf(cam), target: sub(eyeOf(cam), scale(viewDirection(cam), length(sub(cam.position, cam.target)))) }, arr(raycaster.ray.direction));
      }
      const f = clampDollyFactor(cam, point, factor, lim);
      if (Math.abs(f - 1) < 1e-9) return;
      const next = clamped(dollyPose(cam, point, f));
      focusDepth.current = depthOf(next, point);
      go(next);
    };
    const centreClient = () => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };

    // --- pan: the picture follows the pointer at the depth of what was grabbed ---
    /** World size of one CSS pixel at the depth of the bone under the pointer (or the pivot's). */
    const grabScale = (clientX: number, clientY: number) => {
      const cam = pose();
      const surface = surfaceAt(clientX, clientY, placeProbe(cam), true);
      const depth = surface ? depthOf(cam, surface.point) : length(sub(cam.position, cam.target));
      return worldPerPixel(Math.max(depth, live.current.limits?.minDistance ?? 0), camera.fov, el.clientHeight);
    };
    const panBy = (dxPx: number, dyPx: number, k: number) => {
      if (dxPx === 0 && dyPx === 0) return;
      go(clamped(panPose(pose(), dxPx, dyPx, k)));
    };
    const dragging = (on: boolean) => {
      userMoving.current = on;
      const reduced = live.current.reducedMotion;
      controls.smoothTime = reduced ? 0 : on ? DRAGGING_SMOOTH_TIME : SMOOTH_TIME;
    };

    // Mouse pan drags (right, middle, Shift + left) and two-finger touch (pan + pinch).
    let mousePan: { id: number; x: number; y: number; k: number } | null = null;
    const touches = new Map<number, { x: number; y: number }>();
    let twoFinger: { k: number; mid: { x: number; y: number }; spread: number } | null = null;
    const midSpread = () => {
      const [a, b] = [...touches.values()];
      return { mid: { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 }, spread: Math.hypot(a!.x - b!.x, a!.y - b!.y) };
    };
    const onPointerDownCapture = (e: PointerEvent) => {
      if (e.target !== el) return;
      if (e.pointerType === "mouse") {
        // Shift + left-drag pans: decide per press, before camera-controls sees it.
        controls.mouseButtons.left = e.shiftKey ? ACTION.NONE : ACTION.ROTATE;
        if (PAN_BUTTONS.has(e.button) || (e.button === 0 && e.shiftKey)) {
          mousePan = { id: e.pointerId, x: e.clientX, y: e.clientY, k: grabScale(e.clientX, e.clientY) };
          armed.current = true;
          dragging(true);
        }
        return;
      }
      if (e.pointerType === "touch") {
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touches.size === 2) {
          const { mid, spread } = midSpread();
          twoFinger = { k: grabScale(mid.x, mid.y), mid, spread };
          armed.current = true;
          dragging(true);
        } else twoFinger = null;
      }
    };
    const onWindowPointerMove = (e: PointerEvent) => {
      if (mousePan && e.pointerId === mousePan.id) {
        panBy(e.clientX - mousePan.x, e.clientY - mousePan.y, mousePan.k);
        mousePan.x = e.clientX;
        mousePan.y = e.clientY;
        return;
      }
      if (!touches.has(e.pointerId)) return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!twoFinger || touches.size !== 2) return;
      const { mid, spread } = midSpread();
      // Pinch toward the fingers' midpoint, then follow the midpoint.
      if (twoFinger.spread > 0 && spread > 0) dollyAt(twoFinger.mid.x, twoFinger.mid.y, twoFinger.spread / spread);
      twoFinger.k *= twoFinger.spread > 0 && spread > 0 ? twoFinger.spread / spread : 1;
      panBy(mid.x - twoFinger.mid.x, mid.y - twoFinger.mid.y, twoFinger.k);
      twoFinger.mid = mid;
      twoFinger.spread = spread;
    };
    const onWindowPointerEnd = (e: PointerEvent) => {
      if (mousePan && e.pointerId === mousePan.id) {
        mousePan = null;
        dragging(false);
      }
      if (touches.delete(e.pointerId)) {
        if (twoFinger) dragging(false);
        twoFinger = null;
      }
    };
    const parent = el.parentElement ?? el;
    parent.addEventListener("pointerdown", onPointerDownCapture, { capture: true });
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    // Right-drag pans, so no context menu over the canvas.
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    el.addEventListener("contextmenu", onContextMenu);
    controls.addEventListener("controlstart", () => {
      armed.current = true;
      userMoving.current = true;
      // An orbit closes the structure menu (SPEC-quick-hide §2).
      useViewer.getState().closeStructureMenu();
    });
    controls.addEventListener("controlend", () => {
      userMoving.current = false;
    });

    // Wheel: zoom toward the cursor for a wheel or a pinch, pan for a two-finger drag.
    let wheelMemory = NO_WHEEL_MEMORY;
    let wheelPan: { k: number; at: number } | null = null;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
      const { kind, memory } = classifyWheel(
        { deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode, ctrlKey: e.ctrlKey, timeStamp: e.timeStamp, wheelDeltaY: legacy },
        wheelMemory,
      );
      wheelMemory = memory;
      if (kind === "pan") {
        // A trackpad scroll moves the picture the other way to a drag (as in Milestone 2).
        if (!wheelPan || e.timeStamp - wheelPan.at > 120) wheelPan = { k: grabScale(e.clientX, e.clientY), at: e.timeStamp };
        wheelPan.at = e.timeStamp;
        armed.current = true;
        panBy(-e.deltaX, -e.deltaY, wheelPan.k);
      } else {
        dollyAt(e.clientX, e.clientY, zoomFactor(kind, e));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });

    // Safari on macOS sends trackpad pinches as gesture events, not wheel events.
    type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };
    let gestureScale = 1;
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      gestureScale = (e as GestureEvent).scale || 1;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const g = e as GestureEvent;
      if (!g.scale) return;
      dollyAt(g.clientX, g.clientY, gestureScale / g.scale);
      gestureScale = g.scale;
    };
    el.addEventListener("gesturestart", onGestureStart);
    el.addEventListener("gesturechange", onGestureChange);

    // Keyboard: while the canvas (or nothing in particular) has focus.
    const runKey = (a: KeyAction) => {
      armed.current = true;
      switch (a.kind) {
        case "orbit":
          void controls.rotate(a.azimuth, a.polar, animate());
          break;
        case "pan": {
          // As in Milestone 2: 2% of the distance per press.
          const d = pivotDepth();
          const [ox, oy] = offsetOf(pose());
          go(clamped({ ...pose(), offset: [ox + a.x * d, oy - a.y * d] }));
          break;
        }
        case "dolly": {
          const c = centreClient();
          dollyAt(c.x, c.y, a.factor);
          break;
        }
        case "reset":
          runCommand({ kind: "reset" });
          break;
        case "frame":
          runCommand({ kind: "frame" });
          break;
        case "hide": {
          // The Tab cursor's structure if there is one, else the selection (M10 plan decision 5).
          const cur = cursorNow();
          if (cur === null) {
            hideSelected();
            break;
          }
          const list = visibleIds();
          resumeAfter = list[list.indexOf(cur) + 1] ?? null;
          clearCursor();
          hideStructure(cur);
          break;
        }
        case "hideUndo":
          stepHideUndo(a.direction);
          break;
        case "menu": {
          // Shift + F10 or the Menu key (SPEC-quick-hide §2): on the Tab cursor's structure, else the selection,
          // at its centre on screen (the canvas's centre when it is out of view); with neither, the view's menu.
          const id = cursorNow() ?? useViewer.getState().sel;
          const r = el.getBoundingClientRect();
          const at = id === null ? null : onScreen(id);
          const p = at && at.inView ? at : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          useViewer.getState().openStructureMenu(id, p.x, p.y);
          break;
        }
        case "showAll":
          showAllHidden();
          break;
        case "tier":
          if (a.tier === 1 && useViewer.getState().tier === 0) showRelated();
          else if (a.tier === 2 && useViewer.getState().tier === 1) expandRegion();
          break;
        case "section":
          break; // not a camera move: handled in onKeyDown
      }
    };
    // --- Tab through the visible objects (spec §10, plan decision 6) ---------------
    /** After Escape clears the cursor, the next Tab leaves the canvas instead of starting again. */
    let passThrough = false;
    /** After `X` hid the cursor's structure, the stop the next Tab goes to. */
    let resumeAfter: string | null = null;
    /** The structure outlined for the cursor: itself, or a muscle's first solid part. */
    let cursorHover: string | null = null;
    const cursorNow = () => useViewer.getState().keyCursor?.id ?? null;
    const clearCursor = () => {
      const st = useViewer.getState();
      if (!st.keyCursor) return;
      if (st.hovered === cursorHover) st.setHovered(null);
      cursorHover = null;
      st.setKeyCursor(null);
    };
    /** Drawn solid in this view and loaded. */
    const solidHere = (view: ReturnType<typeof viewOf>, layer: Layer, id: string) =>
      isPickableIn(view, layer, id) && live.current.layerGeoms.some((g) => g.geometry.boneBoxes.has(id));
    /**
     * The Tab cursor's stops (M10 plan decision 5): every solid structure of
     * the layers that show, in the panel's layer order (bones in anatomical
     * order, the others in table order); a muscle is one stop until it is
     * selected, then its parts are (`cursorStops`).
     */
    const visibleIds = () => {
      const st = useViewer.getState();
      const view = viewOf(st, hasMesh);
      const present = live.current.geometry?.boneBoxes;
      const bones = (ids as { id: string }[]).map((e) => e.id).filter((id) => hasMesh(id) && present?.has(id) && isPickableIn(view, EAGER_LAYER, id));
      const soft = live.current.layerGeoms.length ? softEntries().filter((e) => e.mesh && solidHere(view, e.layer, e.id)) : [];
      const rank = (l: Layer) => LAYER_IDS.indexOf(l);
      const ordered = soft.map((e, i) => ({ e, i })).sort((a, b) => rank(a.e.layer) - rank(b.e.layer) || a.i - b.i);
      const solid = [...bones, ...ordered.map((x) => x.e.id)];
      // M13 plan decision 12: in a body region, the focus layer's members first.
      const first = st.reg === null ? null : (focusLayerOf(st.sel === null ? null : layerOfId(st.sel), drawnModes(st.layers, st.budgetHeld)) as Layer);
      return cursorStops(focusLayerFirst(solid, layerOfId, first), st.sel, parentOf);
    };
    /** Where a structure's box centre is on screen (client px), and whether it is in view. */
    const onScreen = (id: string) => {
      // A muscle stop: the box round its drawn parts.
      const boxes = drawnIds(id).map((i) => boxOf(i)).filter((b): b is Box => b !== undefined);
      const box = boxes.length > 0 ? unionBoxes(boxes) : undefined;
      if (!box) return null;
      camera.updateMatrixWorld();
      const p = v(boxCentre(box)).project(camera);
      const r = el.getBoundingClientRect();
      const inView = p.z > -1 && p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
      return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height, inView };
    };
    const spokenName = (id: string) => displayName(id).replace(/ \((left|right)\)$/, ", $1");
    const moveCursor = (id: string, list: string[], namingLayer = false, said?: (place: string) => string) => {
      const st = useViewer.getState();
      const at = onScreen(id);
      st.setKeyCursor({ id, x: at?.x ?? 0, y: at?.y ?? 0 });
      // A muscle has no mesh of its own: its first solid part is outlined, as a pointer over it would.
      const view = viewOf(st, hasMesh);
      cursorHover = hasMesh(id) ? id : (drawnIds(id).find((p) => isPickableIn(view, layerOfId(p) ?? NESTED_LAYER, p)) ?? null);
      st.setHovered(cursorHover);
      const off = at && !at.inView ? " Off screen: press F to frame it." : "";
      const layer = namingLayer ? layerOfId(id) : null;
      const place = `${list.indexOf(id) + 1} of ${list.length}.${off}`;
      st.say(said ? said(place) : `${layer ? `${layerLabel(layer)}: ` : ""}${spokenName(id)}. ${place}`);
    };
    const onTabKey = (e: KeyboardEvent): boolean => {
      if (e.target !== el || e.ctrlKey || e.metaKey || e.altKey) return false;
      if (e.key === "[" || e.key === "]") {
        // M13 plan decision 12: the first stop of the previous / next layer.
        e.preventDefault();
        passThrough = false;
        const list = visibleIds();
        const next = layerJump(list, layerOfId, cursorNow(), e.key === "]" ? 1 : -1);
        if (next === null) useViewer.getState().say(list.length === 0 ? "Nothing to move to." : e.key === "]" ? "No next layer." : "No previous layer.");
        else moveCursor(next, list, true);
        return true;
      }
      if (e.key === "{" || e.key === "}") {
        // SPEC-circulatory §8.4 (M22 EK): one step up the branching tree, or to the first child, for a kind with a tree
        // walk, announced with where it went: from the Tab cursor the cursor moves (among the structures shown); from
        // the selection, with no cursor, the selection does.
        e.preventDefault();
        passThrough = false;
        const st = useViewer.getState();
        const from = cursorNow() ?? st.sel;
        const dir = e.key === "{" ? "up" : "down";
        const kind = from === null ? null : kindOfId(from);
        const steps = kind === null ? null : treeWalkSteps(kind as KindId, dir);
        if (from === null) st.say("Nothing to move from: press Tab first.");
        else if (steps === null) st.say(`${spokenName(from)} has no branching tree.`);
        else if (!structureLoaded(from)) st.say("Loading content…");
        else {
          const neighbours = (id: string, name: string) => appGraph().neighbours(id, name);
          if (cursorNow() === null) {
            // From the selection: the structure up or down is selected (the isolation follows; Back returns).
            const r = walkTarget(from, steps, neighbours, (id) => isKnownId(id));
            if (r.target !== null) {
              selectObject(r.target);
              st.say(walkAnnouncement(dir, r, spokenName, "Selected."));
            } else st.say(walkAnnouncement(dir, r, spokenName, ""));
          } else {
            // From the Tab cursor: among the structures shown, as Tab walks.
            const list = visibleIds();
            const r = walkTarget(from, steps, neighbours, (id) => list.includes(id));
            if (r.target !== null) moveCursor(r.target, list, false, (place) => walkAnnouncement(dir, r, spokenName, place));
            else st.say(walkAnnouncement(dir, r, spokenName, ""));
          }
        }
        return true;
      }
      if (e.key === "Tab") {
        if (passThrough) {
          passThrough = false;
          return false; // let focus leave the canvas
        }
        const list = visibleIds();
        const resume = resumeAfter !== null && cursorNow() === null && list.includes(resumeAfter) ? resumeAfter : null;
        resumeAfter = null;
        const next = resume ?? tabCursor(list, cursorNow(), e.shiftKey);
        if (next === null) {
          clearCursor();
          return false;
        }
        e.preventDefault();
        moveCursor(next, list);
        return true;
      }
      const cur = cursorNow();
      if (cur === null) return false;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        clearCursor();
        clickObject(cur);
        return true;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        clearCursor();
        passThrough = true;
        useViewer.getState().say("Left the 3D view. Tab moves on.");
        return true;
      }
      if (e.key === "f" || e.key === "F") {
        // F frames the cursor's bone (it may be off screen), without selecting it.
        e.preventDefault();
        const box = boneBox(cur);
        const { size: sz, heightFraction: hf } = live.current;
        if (!box) return true;
        armed.current = true;
        focusDepth.current = Infinity;
        const now = pose();
        go(clamped(frameBeside(box, sub(now.position, now.target), camera.fov, sz.width, sz.height, hf, framingInset())));
        return true;
      }
      return false;
    };
    const onBlur = () => {
      clearCursor();
      passThrough = false;
    };
    el.addEventListener("blur", onBlur);
    const onCursorPointer = () => clearCursor();
    el.addEventListener("pointermove", onCursorPointer);
    el.addEventListener("pointerdown", onCursorPointer);
    const unsubscribeCursor = useViewer.subscribe((s, prev) => {
      if (s.sel !== prev.sel || s.tier !== prev.tier || s.grp !== prev.grp || s.reg !== prev.reg) clearCursor();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (onTabKey(e)) return;
      if (e.key === "Tab") return;
      if (e.target !== el && e.target !== document.body && e.target !== document.documentElement) return;
      if (e.key === "Escape" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        goBack();
        return;
      }
      const a = keyAction(e);
      if (!a) return;
      e.preventDefault();
      if (a.kind === "section") {
        // The cross-section (M18 plan decision 4): view state, not a camera move.
        if (a.op === "cycle") cycleSectionMode();
        else if (a.op === "flip") flipSectionSide();
        else stepSectionBy(a.by);
        return;
      }
      runKey(a);
    };
    window.addEventListener("keydown", onKeyDown);

    const writeCam = (cam: CameraState) => {
      useViewer.getState().setCamera(cam);
      const search = serialiseUrlState({ cam }, window.location.search);
      if (search !== window.location.search) {
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${search}${window.location.hash}`);
      }
    };
    /** A selection's box: its own, or the union of its parts' (a muscle with parts). */
    const boneBox = (id: string | null): Box | undefined => {
      if (!id) return undefined;
      const boxes = drawnIds(id).map((i) => boxOf(i)).filter((b): b is Box => b !== undefined);
      return boxes.length > 0 ? unionBoxes(boxes) : undefined;
    };

    // Presets, reset, frame, repivot, centre and goto.
    const runCommand = (c: CameraCommand) => {
      const { geometry: g, limits: lim, aspect: asp, heightFraction: hf, size: sz } = live.current;
      const inset = framingInset();
      if (!g || !lim) return;
      const now = pose();
      let cam: CameraState;
      focusDepth.current = Infinity;
      switch (c.kind) {
        case "preset":
          cam = presetView(c.preset, g.box, camera.fov, asp, hf);
          break;
        case "reset":
          cam = defaultView(g.box, camera.fov, asp, hf);
          break;
        case "frame": {
          // The isolation (the selection, plus its related bones at tiers 1 and 2) is framed beside the info
          // panel; the skeleton (nothing selected) as before.
          // Inside a body region with nothing isolated, the region (M13 plan decision 8).
          const st = useViewer.getState();
          const box = isolationBox(boxOf, st.sel, st.tier, st.grp) ?? regionBox(boxOf, c.region?.box ?? null);
          const dir = sub(now.position, now.target);
          cam = box ? frameBeside(box, dir, camera.fov, sz.width, sz.height, hf, inset) : frameFrom(g.box, dir, camera.fov, asp, hf);
          if (c.region && st.reg !== null) {
            // Leaving the region goes back to the camera from before the first region was framed, if unmoved.
            cam = clamped(cam);
            st.setRegionFrame({ before: st.regionFrame?.before ?? now, after: cam });
          }
          break;
        }
        case "goto":
          cam = c.cam ?? defaultView(g.box, camera.fov, asp, hf);
          break;
        case "centre": {
          const box = boneBox(c.id);
          if (!box) return;
          cam = centreOn(now, boxCentre(box));
          // In the middle of the area the info panel leaves free.
          const depth = length(sub(cam.position, cam.target));
          const offset = panelOffset(inset, depth, camera.fov, sz.width, sz.height, hf);
          if (offset[0] !== 0 || offset[1] !== 0) cam = { ...cam, offset };
          break;
        }
        case "repivot": {
          const box = boneBox(c.id);
          if (!box) return;
          // The picture doesn't move, so no transition: only the pivot changes.
          const next = clamped(repivot(now, boxCentre(box), lim.minDistance));
          go(next, false);
          writeCam(next);
          return;
        }
      }
      go(clamped(cam));
    };
    let lastSeq = useViewer.getState().cameraRequest?.seq ?? 0;
    const unsubscribe = useViewer.subscribe((s, prev) => {
      // Leaving a body region (M13 plan decision 8): back to the camera from before it, only if the
      // user hasn't moved the camera since the region was framed.
      if (prev.reg !== null && s.reg === null && s.regionFrame) {
        const f = s.regionFrame;
        s.setRegionFrame(null);
        if (sameCamera(pose(), f.after, 1e-3)) go(clamped(f.before));
      }
      const r = s.cameraRequest;
      if (!r || r.seq === lastSeq) return;
      lastSeq = r.seq;
      runCommand(r.command);
    });

    // --- picking: clicks and taps select, double-click / double-tap centres ------
    const pick = (clientX: number, clientY: number, touch: boolean, needBvh = false): string | null => {
      const { skeleton: sk, geometry: g, tiny: tinyIds } = live.current;
      if (!sk || !g) return null;
      if (useViewer.getState().explode > 0) return null; // picking is off while exploded (plan step 8)
      camera.updateMatrixWorld();
      const now: CameraState = { position: arr(camera.position), target: arr(camera.position.clone().add(camera.getWorldDirection(new Vector3()))) };
      const surface = surfaceAt(clientX, clientY, camera, needBvh);
      const real: RealHit | null = surface ? { id: surface.id, depth: depthOf(now, surface.point) } : null;
      const r = el.getBoundingClientRect();
      const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
      const proxies: Proxy[] = [];
      // Ghosts and hidden structures are not pickable (the raycast already skips hidden instances):
      // proxies only for tiny structures drawn solid, in any layer (plan decision 11).
      const view = viewOf(useViewer.getState(), hasMesh);
      for (const id of tinyIds) {
        const layer = layerOfId(id);
        if (layer === null || !isPickableIn(view, layer, id)) continue;
        const box = boxOf(id);
        const radius = box ? boxRadius(box) : undefined;
        if (!box || radius === undefined) continue;
        const centre = boxCentre(box);
        if (!keptBySection(centre)) continue; // a tiny structure cut away by the section has no hit area
        const depth = depthOf(now, centre);
        if (!(depth > 0)) continue;
        const p = v(centre).project(camera);
        proxies.push({
          id,
          x: r.left + ((p.x + 1) / 2) * r.width,
          y: r.top + ((1 - p.y) / 2) * r.height,
          depth,
          radius,
          radiusPx: (radius / (depth * tanHalf)) * (r.height / 2),
        });
      }
      const hitPx = touch ? PROXY_RADIUS_PX.touch : PROXY_RADIUS_PX.mouse;
      const viaProxy = pickWithProxies(real, proxies, { x: clientX, y: clientY }, hitPx, (id) => tinyIds.has(id));
      // A tiny structure hit or a hit proxy wins; then a tube within its tolerance (SPEC-circulatory §8.1), if
      // nothing solid is nearer; then the surface.
      if (viaProxy !== (real?.id ?? null) || (real && tinyIds.has(real.id))) return viaProxy;
      return preferTube(real, tubeAt(clientX, clientY, touch, view, r, tanHalf));
    };
    /** The curve-built structure whose centreline passes nearest the pointer, within 8 px (mouse) or 20 px (touch). */
    const tubeAt = (clientX: number, clientY: number, touch: boolean, view: ReturnType<typeof viewOf>, r: DOMRect, tanHalf: number) => {
      const hitPx = touch ? TUBE_HIT_PX.touch : TUBE_HIT_PX.mouse;
      const m = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
      const eye = camera.position;
      const fwd = camera.getWorldDirection(new Vector3());
      const depth = (x: number, y: number, z: number) => (x - eye.x) * fwd.x + (y - eye.y) * fwd.y + (z - eye.z) * fwd.z;
      const toScreen = (x: number, y: number, z: number): ScreenSample => {
        const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
        if (!(w > 0)) return null;
        return {
          x: r.left + (((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w + 1) / 2) * r.width,
          y: r.top + ((1 - (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w) / 2) * r.height,
          depth: depth(x, y, z),
        };
      };
      const tubes: { id: string; splines: ScreenSample[][] }[] = [];
      for (const id of centrelineIds()) {
        const layer = layerOfId(id);
        if (layer === null || !isPickableIn(view, layer, id)) continue;
        const splines: ScreenSample[][] = [];
        for (const sp of centrelineOf(id)!) {
          // Cull a spline whose bounding sphere is off the pointer by more than the tolerance.
          const [cx, cy, cz] = sp.centre;
          const d = depth(cx, cy, cz);
          if (d < -sp.radius) continue;
          if (d > sp.radius) {
            const c = toScreen(cx, cy, cz);
            const radiusPx = (sp.radius / (d * tanHalf)) * (r.height / 2);
            if (c && Math.hypot(c.x - clientX, c.y - clientY) > radiusPx + hitPx) continue;
          }
          const p = sp.points;
          const samples: ScreenSample[] = [];
          for (let i = 0; i < p.length; i += 3) samples.push(keptBySection([p[i]!, p[i + 1]!, p[i + 2]!]) ? toScreen(p[i]!, p[i + 1]!, p[i + 2]!) : null);
          splines.push(samples);
        }
        if (splines.length > 0) tubes.push({ id, splines });
      }
      return nearestTube(tubes, { x: clientX, y: clientY }, hitPx);
    };
    pickRef.current = pick;

    let taps = INITIAL_TAP_STATE;
    let lastPointerType = "mouse";
    // Shift held when the press began: a Shift + click hides instead of selecting (SPEC-quick-hide §1).
    let shiftPress = false;
    // A right click or Ctrl + click (§2): its own click-vs-drag state, so a right drag still pans and nothing selects.
    let menuTaps = INITIAL_TAP_STATE;
    /** The structure menu at a point: on what a click there would select (the menu's Select is that click), or on empty space. */
    const openMenuAt = (x: number, y: number, touch: boolean) => {
      const picked = pick(x, y, touch);
      const st = useViewer.getState();
      st.openStructureMenu(picked === null ? null : resolveClick(picked, st.sel, parentOf), x, y);
    };
    // The touch long press (§2): one finger held 500 ms within 10 px opens the menu, and undoes any orbit it began.
    let longPress: { id: number; x: number; y: number; timer: number; start: CameraState } | null = null;
    const endLongPress = () => {
      if (longPress) window.clearTimeout(longPress.timer);
      longPress = null;
    };
    const onLongPress = (type: PointerSample["type"], e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      if (type === "down") {
        endLongPress();
        if (touches.size > 1 || useViewer.getState().explode > 0) return;
        const at = { id: e.pointerId, x: e.clientX, y: e.clientY, start: pose(false) };
        const timer = window.setTimeout(() => {
          if (!longPress || longPress.id !== at.id) return;
          longPress = null;
          // No orbit and no inertia left behind: the drag is cancelled and the view put back where the press began.
          controls.cancel();
          go(at.start, false);
          dragging(false);
          taps = INITIAL_TAP_STATE;
          openMenuAt(at.x, at.y, true);
        }, LONG_PRESS_MS);
        longPress = { ...at, timer };
        return;
      }
      if (!longPress || longPress.id !== e.pointerId) return;
      if (type === "move" && Math.hypot(e.clientX - longPress.x, e.clientY - longPress.y) <= LONG_PRESS_PX && touches.size <= 1) return;
      endLongPress();
    };
    const onPointer = (type: PointerSample["type"]) => (e: PointerEvent) => {
      onLongPress(type, e);
      if (type !== "down") {
        // A menu press ends as a click (≤ 5 px, ≤ 500 ms): the menu; anything more was a pan.
        const m = tapStep(menuTaps, { type, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp });
        menuTaps = m.state;
        if (m.tap && useViewer.getState().explode === 0) openMenuAt(m.tap.x, m.tap.y, false);
      }
      // Only the primary button selects (a right or middle press pans); with Shift it hides.
      if (type === "down") {
        const intent = pressIntent(e);
        if (intent === "menu") {
          menuTaps = tapStep(INITIAL_TAP_STATE, { type, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }).state;
          return;
        }
        if (intent === null) return;
        lastPointerType = e.pointerType;
        shiftPress = intent === "hide";
      }
      const r = tapStep(taps, { type, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp });
      taps = r.state;
      // Picking is off while the bones are exploded (plan step 8).
      const exploded = useViewer.getState().explode > 0;
      if (r.tap && !exploded) {
        const id = pick(r.tap.x, r.tap.y, lastPointerType !== "mouse");
        useViewer.getState().markInput(e.timeStamp);
        if (shiftPress) {
          // Shift + click hides what a click would select; on empty space it does nothing.
          if (id) shiftClickObject(id);
        } else if (id) clickObject(id); // a muscle's part selects the muscle first (spec §5.1)
        else goBack(); // empty space (spec §6)
        useViewer.getState().markInput(null); // consumed by the highlight if anything changed
      }
      if (r.doubleTap && !exploded && !shiftPress) {
        const id = pick(r.doubleTap.x, r.doubleTap.y, lastPointerType !== "mouse");
        if (id) runCommand({ kind: "centre", id }); // empty space: nothing more happens
      }
    };
    const pointerHandlers = [
      ["pointerdown", onPointer("down")],
      ["pointermove", onPointer("move")],
      ["pointerup", onPointer("up")],
      ["pointercancel", onPointer("cancel")],
    ] as const;
    for (const [name, fn] of pointerHandlers) el.addEventListener(name, fn);
    // The browser's own double-click would select text or zoom the page.
    const onDblClick = (e: MouseEvent) => e.preventDefault();
    el.addEventListener("dblclick", onDblClick);

    // Hover (mouse only): remember where the pointer is; it is picked once per frame.
    const onHoverMove = (e: PointerEvent) => {
      hoverAt.current = e.pointerType === "mouse" && e.buttons === 0 ? { x: e.clientX, y: e.clientY } : null;
      if (!hoverAt.current) useViewer.getState().setHovered(null);
    };
    const onLeave = () => {
      hoverAt.current = null;
      useViewer.getState().setHovered(null);
    };
    el.addEventListener("pointermove", onHoverMove);
    el.addEventListener("pointerleave", onLeave);

    // Write the camera to the store and the URL when it comes to rest.
    const onRest = () => {
      if (!armed.current) return;
      const cam = pose(false);
      const prev = useViewer.getState().camera;
      if (prev && sameCamera(prev, cam, 5e-5)) return;
      writeCam(cam);
    };
    controls.addEventListener("rest", onRest);
    // An instant cut never "rests" (it never moves slowly); it goes straight to sleep.
    controls.addEventListener("sleep", onRest);

    if (debug) {
      const project = (p: Vec3) => {
        const q = v(p).project(camera);
        const r = el.getBoundingClientRect();
        return { x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height };
      };
      // A drawn structure's triangles in world space, from its batch (the cut-face hooks).
      const worldTriangles = function* (id: string) {
        const sk = [live.current.skeleton, ...live.current.layerGeoms.map((g) => g.batch)].find((b) => b?.instanceOf.has(id));
        const i = sk?.instanceOf.get(id);
        if (!sk || i === undefined) return;
        const mesh = sk.mesh;
        const range = mesh.getGeometryRangeAt(mesh.getGeometryIdAt(i));
        const pos = mesh.geometry.getAttribute("position");
        const index = mesh.geometry.index!;
        const m = mesh.getMatrixAt(i, new Matrix4()).premultiply(mesh.matrixWorld);
        const p = new Vector3();
        const at = (k: number): Vec3 => arr(p.fromBufferAttribute(pos, index.getX(k)).applyMatrix4(m));
        for (let k = range.indexStart; k < range.indexStart + range.indexCount; k += 3) yield [at(k), at(k + 1), at(k + 2)] as const;
      };
      window.__viewer = {
        camera: () => pose(false),
        eye: () => arr(camera.position),
        bone: (id) => {
          const box = boxOf(id);
          if (!box) return null;
          const centre = boxCentre(box);
          return { centre, client: project(centre) };
        },
        project,
        centreline: (id) => centrelineOf(id)?.map((sp) => Array.from({ length: sp.points.length / 3 }, (_, i): Vec3 => [sp.points[i * 3]!, sp.points[i * 3 + 1]!, sp.points[i * 3 + 2]!])) ?? null,
        labelAnchor: (id) => {
          const l = useViewer.getState().labelLayout.find((x) => x.id === id);
          return l ? { x: l.ax, y: l.ay } : null;
        },
        pick: (x, y, touch = false) => pick(x, y, touch),
        command: (c) => useViewer.getState().requestCamera(c),
        select: (id) => selectObject(id),
        click: (id) => clickObject(id),
        back: () => goBack(),
        focusRegion: (key) => focusRegion(key),
        leaveRegion: () => leaveRegion(),
        frameBone: (id, from) => {
          const boxes = (Array.isArray(id) ? id : [id]).map((i) => boxOf(i));
          if (boxes.length === 0 || boxes.some((b) => !b)) return false;
          const box = unionBoxes(boxes as Box[]);
          const now = pose();
          const dir = from ? directionFromAngles(PRESET_ANGLES[from].azimuth, PRESET_ANGLES[from].polar) : sub(now.position, now.target);
          focusDepth.current = Infinity;
          const cam = clamped(frameFrom(box, dir, camera.fov, live.current.aspect, live.current.heightFraction));
          go(cam, false);
          return true;
        },
        labelCandidates: () => labelCandidates(),
        labelsAnchored: () => labelsAnchored(),
        drainLabelTimes: () => labelLayoutMs.splice(0),
        section: () => ({ plane: sectionPlaneNow(), clipped: clippedMaterials() }),
        setSection: (cut) => setSection(cut === null ? null : parseSection(cut)),
        box: (id) => boxOfRef.current(id) ?? null,
        cutPoint: (id) => {
          const plane = sectionPlaneNow();
          return plane ? cutCentroid(worldTriangles(id), plane) : null;
        },
        cutInside: (id, count = 1) => {
          const plane = sectionPlaneNow();
          return plane ? cutInsidePoints(worldTriangles(id), plane, count) : [];
        },
        pixel: (x, y) => {
          // preserveDrawingBuffer is off: render and read in the same task.
          const r = el.getBoundingClientRect();
          const px = gl.getPixelRatio();
          gl.render(scene, camera);
          const ctx = gl.getContext();
          const out = new Uint8Array(4);
          ctx.readPixels(Math.round((x - r.left) * px), Math.round((r.bottom - y) * px), 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, out);
          return [out[0]!, out[1]!, out[2]!];
        },
        state: () => {
          const s = useViewer.getState();
          return { sel: s.sel, tier: s.tier, grp: s.grp, reg: s.reg, hovered: s.hovered, cursor: s.keyCursor?.id ?? null };
        },
        boneNow: (id) => {
          const sk = live.current.skeleton;
          const i = sk?.instanceOf.get(id);
          if (!sk || i === undefined) return null;
          const b = instanceWorldBounds(sk.mesh, i);
          return [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2];
        },
        instanceColour: (id) => {
          const sk = [live.current.skeleton, ...live.current.layerGeoms.map((g) => g.batch)].find((b) => b?.instanceOf.has(id));
          const i = sk?.instanceOf.get(id);
          if (!sk || i === undefined) return null;
          const c = sk.mesh.getColorAt(i, new Color());
          return [c.r, c.g, c.b];
        },
        drawnColour: (id, ghost) => {
          const b = Object.values(useLayerBatches.getState()).find((x) => x?.solid.instanceOf.has(id));
          const sk = b && (ghost ? b.ghost : b.solid);
          const i = sk?.instanceOf.get(id);
          if (!sk || i === undefined) return null;
          const material = (sk.mesh.material as unknown as { color: Color }).color;
          // A batch with no instance colours (a ghost of a layer drawn in one colour) is its material.
          const c = (sk.mesh as unknown as { _colorsTexture: unknown })._colorsTexture ? sk.mesh.getColorAt(i, new Color()) : new Color(1, 1, 1);
          return `#${c.multiply(material).getHexString()}`;
        },
        instancePattern: (id) => {
          const sk = [live.current.skeleton, ...live.current.layerGeoms.map((g) => g.batch)].find((b) => b?.instanceOf.has(id));
          const i = sk?.instanceOf.get(id);
          if (!sk || i === undefined) return null;
          return patternOfAlpha(sk.mesh.getColorAt(i, new Vector4()).w);
        },
        solidNow: (id) => {
          const sk = [live.current.skeleton, ...live.current.layerGeoms.map((g) => g.batch)].find((b) => b?.instanceOf.has(id));
          const i = sk?.instanceOf.get(id);
          if (!sk || i === undefined) return null;
          return sk.mesh.visible && sk.mesh.getVisibleAt(i);
        },
      };
    }

    return () => {
      controls.dispose();
      controlsRef.current = null;
      parent.removeEventListener("pointerdown", onPointerDownCapture, { capture: true });
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerEnd);
      window.removeEventListener("pointercancel", onWindowPointerEnd);
      el.removeEventListener("contextmenu", onContextMenu);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("gesturestart", onGestureStart);
      el.removeEventListener("gesturechange", onGestureChange);
      for (const [name, fn] of pointerHandlers) el.removeEventListener(name, fn);
      el.removeEventListener("dblclick", onDblClick);
      el.removeEventListener("pointermove", onHoverMove);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("keydown", onKeyDown);
      el.removeEventListener("blur", onBlur);
      el.removeEventListener("pointermove", onCursorPointer);
      el.removeEventListener("pointerdown", onCursorPointer);
      unsubscribeCursor();
      unsubscribe();
      if (debug) delete window.__viewer;
    };
  }, [camera, gl, debug]);

  // --- damping, or none with reduced motion ----------------------------------
  useEffect(() => {
    const c = controlsRef.current;
    if (!c) return;
    c.smoothTime = reducedMotion ? 0 : SMOOTH_TIME;
    c.draggingSmoothTime = reducedMotion ? 0 : DRAGGING_SMOOTH_TIME;
  }, [reducedMotion]);

  // --- limits follow the skeleton and the window's shape ----------------------
  useEffect(() => {
    const c = controlsRef.current;
    if (!c || !limits) return;
    c.minDistance = limits.minDistance;
    c.maxDistance = limits.maxDistance;
    c.setBoundary(new Box3(v(limits.boundary.min), v(limits.boundary.max)));
  }, [limits]);

  // --- first view: the URL's cam if valid, else the selection, else the default framing ---
  useEffect(() => {
    const c = controlsRef.current;
    if (!c || !geometry || !limits || framed.current) return;
    framed.current = true;
    const url = parseUrlState(window.location.search);
    const st = useViewer.getState();
    const selBox = isolationBox((id) => boxOfRef.current(id), st.sel, st.tier, st.grp) ?? regionBox((id) => boxOfRef.current(id));
    const home = defaultView(geometry.box, camera.fov, aspect, heightFraction);
    const inset = framingInset();
    const start = url.cam ?? (selBox ? frameBeside(selBox, sub(home.position, home.target), camera.fov, size.width, size.height, heightFraction, inset) : home);
    const cam = clampCamera(start, limits);
    const [ox, oy] = offsetOf(cam);
    void c.setLookAt(...cam.position, ...cam.target, false);
    void c.setFocalOffset(ox, -oy, 0, false);
    if (url.cam) useViewer.getState().setCamera(cam);
  }, [geometry, limits, camera, aspect, heightFraction, size]);

  // --- keep the framed area above the toolbar: move the projection centre up ---
  useEffect(() => {
    const { width, height } = size;
    if (width <= 0 || height <= 0) return;
    const shift = ((1 - heightFraction) * height) / 2;
    camera.setViewOffset(width, height, 0, shift, width, height);
    camera.updateProjectionMatrix();
    return () => {
      camera.clearViewOffset();
    };
  }, [camera, size, heightFraction]);

  // --- per frame: advance the controls, keep the clip planes snug, hover -------
  const centreRadius = useMemo(() => (geometry ? { c: boxCentre(geometry.box), r: boxRadius(geometry.box) } : null), [geometry]);
  // `?bench`: orbit 360° about the vertical axis over 10 s, timing every frame.
  const benchRun = useRef<{ lod: Lod; start: number; azimuth: number; last: number; frames: number[]; drawCalls: number; triangles: number } | null>(null);
  const benchDone = useRef<Lod | null>(null);
  useFrame(({ gl: renderer }, delta) => {
    const c = controlsRef.current;
    if (!c) return;
    if (bench && framed.current && benchDone.current !== bench) {
      const now = performance.now();
      let run = benchRun.current;
      if (!run || run.lod !== bench) {
        run = benchRun.current = { lod: bench, start: now, azimuth: c.azimuthAngle, last: now, frames: [], drawCalls: 0, triangles: 0 };
        useViewer.getState().setBench(null);
        labelLayoutMs.length = 0;
      } else {
        if (now - run.start > BENCH_WARMUP_MS) run.frames.push(now - run.last);
        run.last = now;
        run.drawCalls = Math.max(run.drawCalls, renderer.info.render.calls);
        run.triangles = Math.max(run.triangles, renderer.info.render.triangles);
      }
      const elapsed = now - run.start;
      void c.rotateTo(run.azimuth + benchAzimuth(elapsed), c.polarAngle, false);
      if (elapsed >= BENCH_DURATION_MS) {
        benchDone.current = bench;
        benchRun.current = null;
        const result = summariseFrames(run.frames);
        if (result) useViewer.getState().setBench({ ...result, lod: run.lod, drawCalls: run.drawCalls, triangles: run.triangles, labels: summariseTimes(labelLayoutMs) });
      }
    }
    c.update(delta);
    // The Tab cursor's tooltip follows its bone on screen.
    const kc = useViewer.getState().keyCursor;
    if (kc && geometry) {
      const box = boxOfRef.current(kc.id);
      if (box) {
        const p = v(boxCentre(box)).project(camera);
        const r = gl.domElement.getBoundingClientRect();
        const x = Math.round(r.left + ((p.x + 1) / 2) * r.width);
        const y = Math.round(r.top + ((1 - p.y) / 2) * r.height);
        if (Math.abs(x - kc.x) > 1 || Math.abs(y - kc.y) > 1) useViewer.getState().setKeyCursor({ id: kc.id, x, y });
      }
    }
    // Hover: one pick per frame at most, never while the camera is being moved.
    const at = hoverAt.current;
    // Wait (keeping the position) until every solid batch drawn has its raycasting trees, as M6 did for the bones.
    const batches = [skeleton, ...layerGeoms.map((g) => g.batch)].filter((b): b is BatchedSkeleton => !!b && b.mesh.visible);
    if (at && batches.length > 0 && batches.every((b) => b.mesh.boundsTrees?.every(Boolean))) {
      hoverAt.current = null;
      const st = useViewer.getState();
      st.setHovered(userMoving.current || st.explode > 0 ? null : pickRef.current(at.x, at.y, false, true));
    }
    if (!centreRadius) return;
    const o = c.getFocalOffset(new Vector3(), false);
    const now: CameraState = {
      position: arr(c.getPosition(new Vector3(), false)),
      target: arr(c.getTarget(new Vector3(), false)),
      offset: [o.x, -o.y],
    };
    const { near, far } = clipPlanes(now, centreRadius.c, centreRadius.r, focusDepth.current);
    if (Math.abs(camera.near - near) > near * 0.01 || Math.abs(camera.far - far) > far * 0.01) {
      camera.near = near;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
