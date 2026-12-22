// Outlines for the selected and hovered bones (spec §6, §10): an inverted
// hull drawn in a constant screen width.
//
// Why not postprocessing's OutlineEffect (spec §2 allows "or the equivalent"):
// it adds a depth pass over the whole skeleton plus mask, edge and blur passes
// at full resolution, and swaps the renderer's own MSAA for the composer's.
// The hull is one extra draw call per outline over that bone's triangles only,
// so it costs next to nothing on a phone (plan step 4's fallback, chosen up
// front; see docs/PLAN-milestone-3.md, session H notes).
//
// The outline mesh shares the BatchedMesh's own vertex and index buffers: its
// geometry points at the same BufferAttributes, with a draw range over one
// bone's indices, and its matrix is that bone's instance matrix. Nothing is
// copied and nothing moves (spec §12).

import { BackSide, BufferGeometry, Color, Matrix4, Mesh, ShaderMaterial, Vector2 } from "three";
import type { BatchedSkeleton } from "./batchSkeleton";
import { SELECTION_OUTLINE_COLOUR } from "./material";
import { clipWithSection, setHullWidth } from "./sectionClip";

/** Outline widths in CSS pixels and colours (sRGB). */
export const OUTLINE = {
  selected: { widthPx: 3, colour: SELECTION_OUTLINE_COLOUR },
  hover: { widthPx: 1.5, colour: "#f1f3f4" },
  /** A joint's partner (plan step 7): the hover outline's width in the selection's stronger blue. */
  joint: { widthPx: 1.5, colour: SELECTION_OUTLINE_COLOUR },
} as const;

const VERTEX = /* glsl */ `
#include <clipping_planes_pars_vertex>
uniform vec2 uPixel;   // clip-space units per device pixel, x and y
uniform float uWidth;  // device pixels
void main() {
  vec4 mv = modelViewMatrix * vec4( position, 1.0 );
  vec4 mvPosition = mv;
  #include <clipping_planes_vertex>
  vec4 clip = projectionMatrix * mv;
  // Screen direction of the normal: project a point a little way along it.
  vec3 n = normalize( normalMatrix * normal );
  vec4 clip2 = projectionMatrix * ( mv + vec4( n * 0.001 * max( -mv.z, 1e-3 ), 0.0 ) );
  vec2 dir = clip2.xy / clip2.w - clip.xy / clip.w;
  float len = length( dir );
  if ( len > 1e-9 ) clip.xy += ( dir / len ) * uWidth * uPixel * clip.w;
  gl_Position = clip;
}
`;

const FRAGMENT = /* glsl */ `
#include <clipping_planes_pars_fragment>
uniform vec3 uColor;
void main() {
  #include <clipping_planes_fragment>
  gl_FragColor = vec4( uColor, 1.0 );
  #include <colorspace_fragment>
}
`;

export function createOutlineMaterial(colour: string, widthPx: number): ShaderMaterial {
  const m = new ShaderMaterial({
    name: "outline",
    uniforms: {
      uColor: { value: new Color(colour) },
      uWidth: { value: widthPx },
      uPixel: { value: new Vector2(0.001, 0.001) },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: BackSide,
    depthTest: true,
    depthWrite: true,
  });
  return clipWithSection(m, "outline");
}

export type Outline = {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  /** The bone outlined now, or null (the mesh is then hidden). */
  target: string | null;
  widthPx: number;
};

/**
 * An outline mesh over `skeleton`'s buffers. Its geometry must be disposed
 * together with the skeleton (disposing it frees the shared GPU buffers).
 */
export function createOutline(skeleton: BatchedSkeleton, colour: string, widthPx: number, name: string): Outline {
  const src = skeleton.mesh.geometry;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", src.getAttribute("position"));
  geometry.setAttribute("normal", src.getAttribute("normal"));
  geometry.setIndex(src.index);
  geometry.setDrawRange(0, 0);
  const mesh = new Mesh(geometry, createOutlineMaterial(colour, widthPx));
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  mesh.raycast = () => {}; // never picked
  return { mesh, target: null, widthPx };
}

const _m = new Matrix4();

/** Point the outline at a bone (or hide it with null). */
export function setOutlineTarget(o: Outline, skeleton: BatchedSkeleton, id: string | null): void {
  o.target = id;
  const instanceId = id === null ? undefined : skeleton.instanceOf.get(id);
  if (instanceId === undefined) {
    o.mesh.visible = false;
    o.mesh.geometry.setDrawRange(0, 0);
    return;
  }
  const range = skeleton.mesh.getGeometryRangeAt(skeleton.mesh.getGeometryIdAt(instanceId));
  o.mesh.geometry.setDrawRange(range.start, range.count);
  skeleton.mesh.getMatrixAt(instanceId, _m);
  o.mesh.matrix.copy(skeleton.mesh.matrixWorld).multiply(_m);
  o.mesh.matrixWorld.copy(o.mesh.matrix);
  o.mesh.visible = true;
}

/** Change an outline's colour (sRGB); cheap, a uniform write. */
export function setOutlineColour(o: Outline, colour: string): void {
  (o.mesh.material.uniforms.uColor!.value as Color).set(colour);
}

/** Keep the width constant in CSS pixels: call when the canvas size or pixel ratio changes. */
export function setOutlineViewport(o: Outline, widthPx: number, heightPx: number, dpr: number): void {
  const u = o.mesh.material.uniforms;
  (u.uPixel!.value as Vector2).set(2 / Math.max(1, widthPx * dpr), 2 / Math.max(1, heightPx * dpr));
  u.uWidth!.value = o.widthPx * dpr;
  setHullWidth(o.mesh.material, o.widthPx * dpr);
}

export function disposeOutline(o: Outline): void {
  o.mesh.removeFromParent();
  o.mesh.geometry.dispose();
  o.mesh.material.dispose();
}

// M22 EL: a whole's other parts in one draw call. Selecting the heart outlined its 17 parts with one hull mesh each,
// 27 draw calls with every layer On (the §10 worst case allows 19). The multi-outline draws one index range spanning
// its targets over the same shared buffers; each vertex finds its part by `gl_VertexID` (an index value under
// drawElements, and a BatchedMesh's vertices are contiguous per geometry) and takes that part's instance matrix from a
// uniform array. A triangle of any other structure inside the range has every vertex outside the targets' vertex
// ranges and is put beyond the far plane, so it is clipped. Nothing is copied and nothing moves (spec §12).

const MULTI_VERTEX = /* glsl */ `
#include <clipping_planes_pars_vertex>
uniform vec2 uPixel;
uniform float uWidth;
uniform int uCount;
uniform ivec2 uRange[MAX_TARGETS];   // vertexStart, vertexStart + vertexCount
uniform mat4 uInstance[MAX_TARGETS];
void main() {
  int k = -1;
  for ( int i = 0; i < MAX_TARGETS; i++ ) {
    if ( i >= uCount ) break;
    if ( gl_VertexID >= uRange[ i ].x && gl_VertexID < uRange[ i ].y ) { k = i; break; }
  }
  if ( k < 0 ) { gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); return; }
  mat4 inst = uInstance[ k ];
  vec4 mv = modelViewMatrix * inst * vec4( position, 1.0 );
  vec4 mvPosition = mv;
  #include <clipping_planes_vertex>
  vec4 clip = projectionMatrix * mv;
  vec3 n = normalize( normalMatrix * mat3( inst ) * normal );
  vec4 clip2 = projectionMatrix * ( mv + vec4( n * 0.001 * max( -mv.z, 1e-3 ), 0.0 ) );
  vec2 dir = clip2.xy / clip2.w - clip.xy / clip.w;
  float len = length( dir );
  if ( len > 1e-9 ) clip.xy += ( dir / len ) * uWidth * uPixel * clip.w;
  gl_Position = clip;
}
`;

export type MultiOutline = Outline & {
  /** The structures outlined now (empty: the mesh is hidden). `target` is the first, for the debug report. */
  targets: string[];
  max: number;
};

/** Up to `max` outlines over `skeleton`'s buffers in one draw call. Disposed with `disposeOutline`. */
export function createMultiOutline(skeleton: BatchedSkeleton, colour: string, widthPx: number, name: string, max: number): MultiOutline {
  const o = createOutline(skeleton, colour, widthPx, name);
  const m = new ShaderMaterial({
    name: "outline-multi",
    defines: { MAX_TARGETS: Math.max(1, max) },
    uniforms: {
      ...o.mesh.material.uniforms,
      uCount: { value: 0 },
      uRange: { value: new Int32Array(Math.max(1, max) * 2) },
      uInstance: { value: Array.from({ length: Math.max(1, max) }, () => new Matrix4()) },
    },
    vertexShader: MULTI_VERTEX,
    fragmentShader: FRAGMENT,
    side: BackSide,
    depthTest: true,
    depthWrite: true,
  });
  o.mesh.material.dispose();
  o.mesh.material = clipWithSection(m, "outline");
  return { ...o, targets: [], max: Math.max(1, max) };
}

/** Point a multi-outline at up to `max` structures of `skeleton` (the rest are ignored), or hide it with none. */
export function setMultiOutlineTargets(o: MultiOutline, skeleton: BatchedSkeleton, ids: readonly string[]): void {
  const u = o.mesh.material.uniforms;
  const range = u.uRange!.value as Int32Array;
  const inst = u.uInstance!.value as Matrix4[];
  o.targets = [];
  let first = Infinity;
  let end = -Infinity;
  for (const id of ids) {
    if (o.targets.length === o.max) break;
    const instanceId = skeleton.instanceOf.get(id);
    if (instanceId === undefined) continue;
    const r = skeleton.mesh.getGeometryRangeAt(skeleton.mesh.getGeometryIdAt(instanceId));
    const k = o.targets.length;
    range[2 * k] = r.vertexStart;
    range[2 * k + 1] = r.vertexStart + r.vertexCount;
    skeleton.mesh.getMatrixAt(instanceId, inst[k]!);
    first = Math.min(first, r.start);
    end = Math.max(end, r.start + r.count);
    o.targets.push(id);
  }
  u.uCount!.value = o.targets.length;
  o.target = o.targets[0] ?? null;
  if (o.targets.length === 0) {
    o.mesh.visible = false;
    o.mesh.geometry.setDrawRange(0, 0);
    return;
  }
  o.mesh.geometry.setDrawRange(first, end - first);
  o.mesh.matrix.copy(skeleton.mesh.matrixWorld);
  o.mesh.matrixWorld.copy(o.mesh.matrix);
  o.mesh.visible = true;
}
