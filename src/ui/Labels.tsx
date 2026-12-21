import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Box3, Frustum, Matrix4, Raycaster, Sphere, Vector3, type PerspectiveCamera } from "three";
import { displayName } from "../content/names";
import { softEntry, softLayerOf } from "../content/softRegistry";
import { subscribeGraph } from "../content/appGraph";
import { kindOfId } from "../content/index";
import { centrelineOf, useCentrelines } from "../scene/centrelines";
import type { BatchedSkeleton } from "../scene/batchSkeleton";
import { isPickableIn, relatedAt, viewOf, type SceneView } from "../scene/isolation";
import { labelsAnchored, recordLabelCandidates, recordLabelLayout, recordLabelsAnchored } from "../scene/bench";
import { focusLayerOf, LABEL, labelKey, labelOrder, labelPriority, layoutLabels, leaderEnd, MAX_LABEL_CANDIDATES, extremeVertices, midRun, seenAtAnchor, spreadIndices, surfaceTries, thinCandidates, visibleCandidates, type AnchorHit, type LabelCandidate, type PlacedLabel, type Rankable, type Rect } from "../scene/labels";
import { hasMesh } from "../state/selection";
import { useLayerBatches } from "../scene/layerRegistry";
import { type Layer } from "../state/url";
import { EAGER_LAYER, hasNestedParts, kindDescriptor, LABEL_ORDER, LAZY_LAYERS, type KindId } from "../systems/registry";
import { useViewer } from "../state/store";
import { clipRayToSection, keptBySection } from "../scene/sectionClip";

/** Re-layout at most this often while the camera moves (plan decision 7). */
const MOVING_INTERVAL_MS = 100;
/** And every so often at rest, for panels and the legend opening or closing. */
const REST_INTERVAL_MS = 500;
/** Screen elements labels keep off. */
const OBSTACLES = ".toolbar, .breadcrumb, .legend, .info-panel, .sheet, .sidebar, .footer, .toast";
export const LABEL_FONT = "13px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

let measureCtx: CanvasRenderingContext2D | null | undefined;
function measureText(text: string): number {
  if (measureCtx === undefined) {
    measureCtx = document.createElement("canvas").getContext("2d");
    if (measureCtx) measureCtx.font = LABEL_FONT;
  }
  return measureCtx ? measureCtx.measureText(text).width : text.length * 7;
}

/** Each instance's bounding-sphere centre and radius in its own geometry space, read once per skeleton. */
function localSpheres(s: BatchedSkeleton): Sphere[] {
  const box = new Box3();
  return s.boneIds.map((_, i) => {
    s.mesh.getBoundingBoxAt(s.mesh.getGeometryIdAt(i), box);
    return box.getBoundingSphere(new Sphere());
  });
}

const _m = new Matrix4();
const _c = new Vector3();
const _sphere = new Sphere();
const _camPos = new Vector3();
const _frustum = new Frustum();
const _pv = new Matrix4();
/** `?debug&labelmax=<n>` overrides the thinning cap (BQ measured N with it; 0 = no cap). */
const maxCandidates = ((): number => {
  if (typeof location === "undefined") return MAX_LABEL_CANDIDATES;
  const q = new URLSearchParams(location.search);
  const n = Number(q.get("labelmax"));
  return q.has("debug") && q.has("labelmax") && Number.isInteger(n) && n >= 0 ? n || Infinity : MAX_LABEL_CANDIDATES;
})();

/**
 * Lays out the floating labels (plan decision 7), inside the Canvas: projects
 * the visible solid objects (ghosts get none), then runs the greedy layout,
 * when the camera comes to rest and at most every 100 ms while it moves. The
 * result goes to the store; `Labels` draws it. Instance matrices are read, so
 * labels follow Explode; nothing is written to the scene.
 */
export function LabelProbe({ skeleton }: { skeleton: BatchedSkeleton | null }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const tissue = useLayerBatches();
  // M7 (plan decision 14): every layer's solid batch gives candidates, bones first.
  const sources = useMemo<Source[] | null>(() => {
    if (!skeleton) return null;
    const out: Source[] = [{ layer: EAGER_LAYER, batch: skeleton, spheres: localSpheres(skeleton) }];
    for (const layer of LAZY_LAYERS) {
      const b = tissue[layer];
      if (b) out.push({ layer, batch: b.solid, spheres: localSpheres(b.solid) });
    }
    return out;
  }, [skeleton, tissue]);
  const last = useRef({ at: 0, key: "", dirty: true, moving: false });
  const labelsOn = useViewer((s) => s.labelsOn);

  useEffect(() => {
    last.current.dirty = true;
    if (!labelsOn) useViewer.getState().setLabelLayout([]);
  }, [labelsOn, sources]);
  useEffect(
    () =>
      useViewer.subscribe((s, p) => {
        if (s.sel !== p.sel || s.tier !== p.tier || s.grp !== p.grp || s.reg !== p.reg || s.ghostMode !== p.ghostMode || s.explode !== p.explode || s.panelInset !== p.panelInset || s.sidebarLeft !== p.sidebarLeft || s.colourMode !== p.colourMode || s.layers !== p.layers || s.hidden !== p.hidden || s.muscleDepth !== p.muscleDepth || s.section !== p.section || s.sectionLock !== p.sectionLock) last.current.dirty = true;
      }),
    [],
  );
  // The soft tier sets arrive with the lazy content chunks (M9 AF): rank again once they do.
  useEffect(
    () =>
      subscribeGraph(() => {
        last.current.dirty = true;
      }),
    [],
  );
  // A layer's centrelines arriving moves its tubes' anchors onto them (M22 EK).
  useEffect(
    () =>
      useCentrelines.subscribe(() => {
        last.current.dirty = true;
      }),
    [],
  );

  useFrame(() => {
    const st = useViewer.getState();
    if (!st.labelsOn || !sources) return;
    const now = performance.now();
    const e = camera.matrixWorld.elements;
    const p = camera.projectionMatrix.elements;
    const key = `${e.join(",")}|${p[0]},${p[5]},${p[9]}`;
    const moved = key !== last.current.key;
    // The camera just stopped: lay out at once, at rest (the anchor visibility test runs only then, M17 DB).
    if (moved || last.current.moving) last.current.dirty = true;
    // An anchor test in progress (spread over frames, `ANCHOR_BUDGET_MS` each; the labels on screen stay meanwhile):
    // dropped if anything changed, else stepped every frame, and laid out at once when it has answered.
    let answered = false;
    if (anchorJob !== null) {
      if (last.current.dirty) anchorJob = null;
      else if (stepAnchorJob(anchorJob)) {
        anchorJob = null;
        answered = true;
      } else {
        recordLabelLayout(performance.now() - now);
        return;
      }
    }
    const since = now - last.current.at;
    // At rest: lay out at once; moving: throttled; nothing new: a slow refresh for panels and the legend.
    if (!answered && (last.current.dirty ? moved && since < MOVING_INTERVAL_MS : since < REST_INTERVAL_MS)) {
      last.current.key = key;
      return;
    }
    // The anchor test runs once per rest pose: when something changed, or the last layout at rest couldn't run it yet.
    const anchors: AnchorMode = moved ? "moving" : last.current.dirty || !labelsAnchored() ? "test" : "reuse";
    last.current = { at: now, key, dirty: false, moving: moved };
    const next = computeLayout(sources, camera, gl.domElement, anchors);
    if (next !== null && !sameLayout(st.labelLayout, next)) st.setLabelLayout(next);
    recordLabelLayout(performance.now() - now); // for ?bench (plan step 12)
  });
  return null;
}

function sameLayout(a: readonly PlacedLabel[], b: readonly PlacedLabel[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((x, i) => {
    const y = b[i]!;
    return x.id === y.id && Math.abs(x.x - y.x) < 0.5 && Math.abs(x.y - y.y) < 0.5 && Math.abs(x.ax - y.ax) < 0.5 && Math.abs(x.ay - y.ay) < 0.5;
  });
}

function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}

/**
 * One layer's solid batch, its instances' local bounding spheres and, once
 * read, their world spheres. The instance matrices move only with Explode
 * (written synchronously when the slider moves, restored at 0), so with
 * Explode at 0 the world spheres are read once per batch (M13 BQ: most of the
 * layout's cost with every layer On was this pass, not the layout).
 */
type Source = { layer: Layer; batch: BatchedSkeleton; spheres: Sphere[]; world?: Sphere[]; surface?: Map<number, Float32Array> };

function worldSpheres(src: Source, cache: boolean): Sphere[] {
  if (cache && src.world) return src.world;
  const out = src.spheres.map((sp, i) => {
    src.batch.mesh.getMatrixAt(i, _m);
    return sp.clone().applyMatrix4(_m);
  });
  if (cache) src.world = out;
  return out;
}

const parentOf = (id: string): string | null => softEntry(id)?.parent ?? null;

/**
 * One label to place: a structure, or a muscle as the union of its drawn parts (M10 plan decision 1). `layerRule`:
 * M10's stand-in for occlusion, used only until the anchor test (M17 DB) has answered for it: with the topmost
 * layer solid, a bone not kept solid by isolation is taken as covered.
 */
type Group = { sphere: Sphere; layer: Layer; priority: number; layerRule: boolean; members: Member[] };
/** One drawn instance of a label's structure: its batch and instance index (a muscle's parts are several). */
type Member = readonly [Source, number];

const _ray = new Raycaster();
// Each instance's nearest hit only (three-mesh-bvh), as picking does.
(_ray as Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true;
/** The anchor test (M17 DB): moving (not run, the last answers stand), test (run at this rest pose), reuse (already run at it). */
type AnchorMode = "moving" | "test" | "reuse";
const _dir = new Vector3();
/**
 * The last at-rest answers of the anchor test (M17 DB, plan decision 10): label key → the world point the label is
 * anchored on (its centre, or a surface point when the centre isn't seen), or null when the structure isn't seen.
 * Replaced at every layout at rest; read while the camera moves, when the test doesn't run.
 */
const seenAtRest = new Map<string, Vector3 | null>();
/** A surface point is aimed this far inside the structure (m, towards its box centre), so the ray meets its own surface. */
const SURFACE_INSET = 0.0005;
/** And the ray runs this far past it (m). */
const SURFACE_REACH = 0.002;
const _p = new Vector3();
const _inst = new Matrix4();

/** Time each frame may spend on the anchor test (ms): with the layout, under the moving layout's worst frame (M13: 7.8 ms), so stopping the camera never stutters. */
const ANCHOR_BUDGET_MS = 4;
type Ranked = Rankable & { sphere: Sphere; layerRule: boolean; members: Member[] };
/** An anchor test in progress at one rest pose: candidates in label order, tested until `max` are seen. */
type AnchorJob = { order: Ranked[]; i: number; kept: number; max: number; batches: Source[]; view: SceneView; from: Vector3; frustum: Frustum; keyOf: (id: string, layer: Layer) => string; answers: Map<string, Vector3 | null> };
let anchorJob: AnchorJob | null = null;

/** Runs the job for up to `ANCHOR_BUDGET_MS` (at least one test); true when it has answered, its answers then the current ones. */
function stepAnchorJob(job: AnchorJob): boolean {
  const end = performance.now() + ANCHOR_BUDGET_MS;
  _camPos.copy(job.from);
  do {
    if (job.kept >= job.max || job.i >= job.order.length) {
      seenAtRest.clear();
      for (const [k, v] of job.answers) seenAtRest.set(k, v);
      recordLabelsAnchored(true);
      return true;
    }
    const r = job.order[job.i++]!;
    const at = anchorOf(job, r);
    // The focus is always labelled: at a seen point if it has one, else at its centre.
    const anchor = at ?? (r.priority === 0 && keptBySection(r.sphere.center.toArray()) ? r.sphere.center.clone() : null);
    job.answers.set(r.id, anchor);
    if (anchor !== null) job.kept++;
  } while (performance.now() < end);
  return false;
}

/**
 * Where a structure is seen (plan decision 10): its centre, if the first solid surface towards it is its own; else
 * the first of its surface points (`extremeVertices`, nearest the camera first, `SURFACE_TRIES`) that is; else null.
 * A rib's centre lies inside the chest, so a rib is anchored on itself rather than on the lung in front of its centre.
 */
function anchorOf(job: AnchorJob, r: Ranked): Vector3 | null {
  // A long tube (SPEC-circulatory §8.3): on its centreline, at the seen sample nearest the middle of its seen run.
  const kind = kindOfId(r.id);
  if (kind !== null && kindDescriptor(kind as KindId)?.labelAnchor === "centreline") {
    const at = centrelineAnchor(job, r);
    if (at) return at;
  }
  // M18 plan decision 10: an anchor on the side a section removes is never used.
  if (keptBySection(r.sphere.center.toArray()) && seenAtAnchor(r.id, firstSolid(job.batches, job.view, r.sphere.center, job.keyOf))) return r.sphere.center.clone();
  const points: { point: Vector3; distance: number }[] = [];
  for (const [src, i] of r.members) {
    const local = surfacePoints(src, src.batch.mesh.getGeometryIdAt(i));
    src.batch.mesh.getMatrixAt(i, _inst);
    _c.copy(src.spheres[i]!.center).applyMatrix4(_inst); // the instance's box centre, to aim just inside
    for (let k = 0; k < local.length; k += 3) {
      const point = new Vector3(local[k]!, local[k + 1]!, local[k + 2]!).applyMatrix4(_inst);
      point.add(_p.subVectors(_c, point).setLength(Math.min(SURFACE_INSET, _p.length())));
      if (!keptBySection(point.toArray())) continue;
      points.push({ point, distance: job.from.distanceTo(point) });
    }
  }
  for (const { point } of surfaceTries(points)) if (seenAtAnchor(r.id, firstSolid(job.batches, job.view, point, job.keyOf, SURFACE_REACH))) return point;
  return null;
}

/**
 * The centreline anchor (§8.3): the splines longest first; on each, up to `CENTRELINE_TRIES` samples spread along it,
 * each seen if it is in view, kept by the section and the first solid surface towards it is the structure's own; the
 * first spline with a seen sample gives the one nearest the middle of its seen run (`midRun`). Null: none seen (or no
 * centreline loaded), and the usual anchor is tried.
 */
function centrelineAnchor(job: AnchorJob, r: Ranked): Vector3 | null {
  const splines = centrelineOf(r.id);
  if (!splines) return null;
  for (const sp of [...splines].sort((a, b) => b.points.length - a.points.length)) {
    const p = sp.points;
    const tried = spreadIndices(p.length / 3).map((i) => new Vector3(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!));
    const seen = tried.map((pt) => job.frustum.containsPoint(pt) && keptBySection(pt.toArray()) && seenAtAnchor(r.id, firstSolid(job.batches, job.view, pt, job.keyOf, SURFACE_REACH)));
    const m = midRun(seen);
    if (m !== null) return tried[m]!;
  }
  return null;
}

/** An instance geometry's surface points (local space, xyz triples): its extreme vertices, read once per geometry. */
function surfacePoints(src: Source, geometryId: number): Float32Array {
  const cached = (src.surface ??= new Map()).get(geometryId);
  if (cached) return cached;
  const range = src.batch.mesh.getGeometryRangeAt(geometryId);
  const pos = src.batch.mesh.geometry.getAttribute("position");
  const out: number[] = [];
  if (range) {
    const v = new Vector3();
    const at = (i: number) => {
      v.fromBufferAttribute(pos, range.vertexStart + i);
      return [v.x, v.y, v.z] as const;
    };
    for (const i of extremeVertices(range.vertexCount, at)) out.push(...at(i));
  }
  const arr = new Float32Array(out);
  src.surface.set(geometryId, arr);
  return arr;
}

/** Every drawn solid batch, if all have their raycasting trees (built in an idle callback after load); else null. */
function solidBatches(sources: readonly Source[]): Source[] | null {
  const drawn = sources.filter((s) => s.batch.mesh.visible);
  return drawn.every((s) => !!s.batch.mesh.boundsTrees && s.batch.mesh.boundsTrees.every(Boolean)) ? drawn : null;
}

/**
 * The first solid surface between the camera and a point (plan decision 10), as a label key: hits on ghosted,
 * hidden or out-of-region structures don't count (`isPickableIn`, as for picking). The ray stops at the point.
 */
function firstSolid(batches: readonly Source[], view: SceneView, to: Vector3, keyOf: (id: string, layer: Layer) => string, reach = 0): AnchorHit {
  const dist = _dir.subVectors(to, _camPos).length();
  if (dist === 0) return null;
  _ray.set(_camPos, _dir.divideScalar(dist));
  _ray.far = dist + reach;
  // M18 plan decision 10: surfaces cut away by the section don't hide anything.
  if (!clipRayToSection(_ray)) return null;
  for (const hit of _ray.intersectObjects(batches.map((b) => b.batch.mesh), false)) {
    const src = batches.find((b) => b.batch.mesh === hit.object);
    const id = src && hit.batchId !== undefined ? src.batch.boneIds[hit.batchId] : undefined;
    if (id !== undefined && isPickableIn(view, src!.layer, id)) return { key: keyOf(id, src!.layer), distance: hit.distance };
  }
  return null;
}

/** The layout, or null to keep the labels on screen while a new anchor test runs (`anchors` "test"). */
function computeLayout(sources: readonly Source[], camera: PerspectiveCamera, canvas: HTMLCanvasElement, anchors: AnchorMode): PlacedLabel[] | null {
  const st = useViewer.getState();
  const view = viewOf(st, hasMesh);
  // M10 plan decision 1: the kind-aware tier sets, following the layers showing (as isolation does).
  const related = st.sel !== null && view.isolated;
  const tier1 = new Set(related ? relatedAt(st.sel!, 1, st.layers) : []);
  const tier2 = new Set(related ? relatedAt(st.sel!, 2, st.layers) : []);
  // At the part level the selected part's muscle is labelled part by part, its siblings at tier 1.
  const partLevelMuscle = st.sel !== null ? parentOf(st.sel) : null;
  if (related && partLevelMuscle !== null) for (const p of softEntry(partLevelMuscle)?.parts ?? []) tier1.add(p);
  const area = rectOf(canvas);
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  const pxPerUnit = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
  camera.getWorldPosition(_camPos);
  const groups = new Map<string, Group>();
  // M10's layer rule, the fallback until the anchor test has answered: with the topmost layer solid, a bone is labelled only when isolation keeps it solid.
  const topSolid = st.layers[LABEL_ORDER[0]!] === "on";
  const keyOf = (id: string, layer: Layer) => (hasNestedParts(layer) ? labelKey(id, parentOf, partLevelMuscle) : id);
  for (const src of sources) {
    const { layer, batch: skeleton } = src;
    if (!skeleton.mesh.visible) continue;
    const world = worldSpheres(src, st.explode === 0);
    skeleton.boneIds.forEach((id, i) => {
      if (!skeleton.mesh.getVisibleAt(i)) return;
      const layerRule = layer === EAGER_LAYER && topSolid && !(view.isolated && view.layers[EAGER_LAYER].solid?.has(id));
      _sphere.copy(world[i]!);
      const key = keyOf(id, layer);
      const priority = Math.min(labelPriority(id, view.focus, tier1, tier2), labelPriority(key, view.focus, tier1, tier2));
      const g = groups.get(key);
      if (g) {
        g.sphere.union(_sphere);
        g.priority = Math.min(g.priority, priority);
        g.members.push([src, i]);
      } else groups.set(key, { sphere: _sphere.clone(), layer, priority, layerRule, members: [[src, i]] });
    });
  }
  // M13 plan decision 12: thinned before projection: the structures in view (centre inside the frustum, as the layout's own area test),
  // ranked by priority and size on screen (radius over distance needs no projection), the best MAX_LABEL_CANDIDATES kept.
  const minSizePx = view.isolated ? LABEL.minSizeIsolatedPx : LABEL.minSizePx;
  const focusLayer = focusLayerOf(st.sel === null ? null : (softLayerOf(st.sel) ?? EAGER_LAYER), st.layers);
  camera.updateMatrixWorld();
  _frustum.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  // Bones only over the whole body keeps every candidate (plan decision 12: today's set exactly); a region or a second layer drawn thins.
  const thinned = st.reg !== null || sources.some((src) => src.layer !== EAGER_LAYER && src.batch.mesh.visible);
  const ranked: Ranked[] = [];
  for (const [id, { sphere, layer, priority, layerRule, members }] of groups) {
    if (!_frustum.containsPoint(sphere.center)) continue;
    const dist = _camPos.distanceTo(sphere.center);
    const sizePx = dist > 0 ? (sphere.radius / dist) * pxPerUnit : Infinity;
    if (priority === 3 && sizePx < minSizePx) continue; // the layout's own size cut, before the anchor test
    ranked.push({ id, priority, layer, sphere, sizePx, layerRule, members });
  }
  // Plan decision 10 (M17 DB): only structures seen at their anchor, tested at rest once every drawn batch can be raycast.
  const max = thinned ? maxCandidates : Infinity;
  if (anchors === "test") {
    const batches = solidBatches(sources);
    recordLabelsAnchored(false);
    if (batches) {
      // Tested in label order until `max` are seen: thinning would drop the rest anyway, so the result is the same.
      const job: AnchorJob = { order: labelOrder(ranked, focusLayer), i: 0, kept: 0, max, batches, view, from: _camPos.clone(), frustum: _frustum.clone(), keyOf, answers: new Map() };
      if (!stepAnchorJob(job)) {
        anchorJob = job;
        return null;
      }
    } else seenAtRest.clear(); // at rest without every tree built (a layer just loaded): M10's rule until they are
  } else if (anchors === "moving") recordLabelsAnchored(false);
  // Untested at this pose (moving, or past the cut): the last answer, else M10's layer rule.
  const seen = visibleCandidates(ranked, (id) => (seenAtRest.has(id) ? seenAtRest.get(id) !== null : !groups.get(id)!.layerRule));
  const candidates: LabelCandidate[] = [];
  for (const { id, sphere, layer, priority, sizePx } of thinCandidates(seen, max, minSizePx, focusLayer)) {
    // Anchored where the test saw it (a surface point when its centre isn't seen), else at its centre.
    _c.copy(seenAtRest.get(id) ?? sphere.center);
    // Untested at this pose (moving, or a section just moved): an anchor the section removes hides its label.
    if (!keptBySection(_c.toArray())) continue;
    _c.project(camera);
    if (_c.z < -1 || _c.z > 1) continue;
    candidates.push({
      id,
      text: displayName(id),
      x: area.left + ((_c.x + 1) / 2) * width,
      y: area.top + ((1 - _c.y) / 2) * height,
      sizePx,
      priority,
      layer,
    });
  }
  recordLabelCandidates(candidates.length);
  const obstacles = [...document.querySelectorAll(OBSTACLES)].map(rectOf).filter((r) => r.right > r.left && r.bottom > r.top);
  return layoutLabels(candidates, area, { minSizePx, measure: measureText, obstacles, focusLayer });
}

/**
 * The label overlay (plan decision 7): a box per placed label and a leader line
 * to its object's centre. `aria-hidden` (the sidebar's tree is the accessible
 * twin of the view) and never in the way of the pointer.
 */
export function Labels() {
  const on = useViewer((s) => s.labelsOn);
  const layout = useViewer((s) => s.labelLayout);
  const focus = useViewer((s) => s.sel);
  if (!on || layout.length === 0) return null;
  return (
    <div className="labels" aria-hidden="true" data-testid="labels">
      <svg className="label-leaders" width="100%" height="100%">
        {layout.map((l) => {
          const end = leaderEnd(l);
          return (
            <g key={l.id}>
              <line x1={l.ax} y1={l.ay} x2={end.x} y2={end.y} />
              <circle cx={l.ax} cy={l.ay} r={2.5} />
            </g>
          );
        })}
      </svg>
      {layout.map((l) => (
        <div
          key={l.id}
          className={l.id === focus ? "label label-focus" : "label"}
          data-label={l.id}
          style={{ transform: `translate(${Math.round(l.x)}px, ${Math.round(l.y)}px)`, width: l.w, height: l.h }}
        >
          {l.text}
        </div>
      ))}
    </div>
  );
}
