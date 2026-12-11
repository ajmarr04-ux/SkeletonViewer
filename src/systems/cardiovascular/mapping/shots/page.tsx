/**
 * M21 DY: one row of panes for the heart's report-back screenshots
 * (`views.ts`), after the organs' (M16 CN, `src/systems/organs/mapping/shots/`).
 * Each pane is its own canvas, lit by the app's `<Lighting />`, drawn from the
 * shot's camera (or the pane's). The model is the built, packed
 * `heart-high.glb` (what ships). Open edges: edges used by one triangle, with
 * the packer's split vertices welded first. Query string `?shot=<key>` (set by
 * `shots.ts`). Sets `window.__heartShotReady` once every pane has drawn.
 */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, FrontSide, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, PerspectiveCamera, Plane, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Lighting } from "../../../../scene/Lighting";
import { FOV_DEG } from "../../../../camera/math";
import { SHOTS, type CameraSpec, type PaneSpec } from "./views";

/** The scene's background, `SCENE_BACKGROUND` in `src/scene/material.ts` (not imported: it pulls in the registry). */
const BACKGROUND = "#1d2126";

const key = new URLSearchParams(location.search).get("shot") ?? "heart-front";
const shot = SHOTS[key]!;

/** The open edges of one mesh, in its own coordinates, as line-segment positions. */
function openEdges(geometry: BufferGeometry): number[] {
  const pos = geometry.attributes.position!;
  const weld = new Map<string, number>();
  const id: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1e6)},${Math.round(pos.getY(i) * 1e6)},${Math.round(pos.getZ(i) * 1e6)}`;
    if (!weld.has(k)) weld.set(k, i);
    id.push(weld.get(k)!);
  }
  const index = geometry.index;
  const tri = (t: number) => (index ? index.getX(t) : t);
  const n = index ? index.count : pos.count;
  const count = new Map<string, [number, number, number]>();
  for (let t = 0; t < n; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = id[tri(t + e)]!;
      const b = id[tri(t + ((e + 1) % 3))]!;
      if (a === b) continue;
      const k = a < b ? `${a},${b}` : `${b},${a}`;
      const c = count.get(k);
      count.set(k, c ? [c[0], c[1], c[2] + 1] : [a, b, 1]);
    }
  const out: number[] = [];
  for (const [a, b, c] of count.values()) if (c === 1) out.push(pos.getX(a), pos.getY(a), pos.getZ(a), pos.getX(b), pos.getY(b), pos.getZ(b));
  return out;
}

async function loadPane(pane: PaneSpec): Promise<{ group: Group; tris: number; edges: number }> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync("/heart.glb");
  const clip = pane.clip ? [new Plane(new Vector3(...pane.clip.normal), pane.clip.constant)] : [];
  const show = new Map(Object.entries(pane.show));
  const drop: Mesh[] = [];
  const lines: [Mesh, number[]][] = [];
  let tris = 0;
  let edges = 0;
  gltf.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    // The packed file's named node holds an unnamed child with the mesh.
    const colour = show.get(o.name) ?? show.get(o.parent?.name ?? "");
    if (!colour) {
      drop.push(o);
      return;
    }
    o.material = new MeshStandardMaterial({ color: colour, roughness: 0.55, metalness: 0, side: pane.clip ? DoubleSide : FrontSide, clippingPlanes: clip });
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position!.count) / 3;
    if (pane.edges) lines.push([o, openEdges(o.geometry)]);
  });
  for (const m of drop) m.removeFromParent();
  for (const [m, segs] of lines) {
    if (!segs.length) continue;
    edges += segs.length / 6;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(segs, 3));
    const l = new LineSegments(g, new LineBasicMaterial({ color: pane.edges!, depthTest: false, clippingPlanes: clip }));
    l.renderOrder = 1;
    m.add(l);
  }
  return { group: gltf.scene, tris, edges };
}

function Rig({ spec }: { spec: CameraSpec }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    const target = new Vector3(...spec.target);
    const halfFov = (camera.fov * Math.PI) / 360;
    const distance = Math.max(spec.height, spec.width / (size.width / size.height)) / 2 / Math.tan(halfFov);
    camera.up.set(...(spec.up ?? [0, 1, 0]));
    camera.position.copy(target).addScaledVector(new Vector3(...spec.from).normalize(), distance);
    camera.near = distance / 20;
    camera.far = distance * 20;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }, [camera, size, spec]);
  return null;
}

/** Reports after a few frames have been drawn with the model in the scene. */
function Drawn({ onDrawn }: { onDrawn: () => void }) {
  useEffect(() => {
    let n = 0;
    let id = 0;
    const tick = () => {
      n += 1;
      if (n >= 3) onDrawn();
      else id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [onDrawn]);
  return null;
}

function Pane({ pane, index, onDrawn }: { pane: PaneSpec; index: number; onDrawn: (i: number, tris: number, edges: number) => void }) {
  const [model, setModel] = useState<{ group: Group; tris: number; edges: number } | null>(null);
  useEffect(() => {
    loadPane(pane).then(setModel, (e) => console.error(e));
  }, [pane]);
  return (
    <div className="pane" style={{ width: shot.size[0], height: shot.size[1] }}>
      <Canvas camera={{ fov: FOV_DEG }} gl={{ antialias: true, preserveDrawingBuffer: true, localClippingEnabled: true }}>
        <color attach="background" args={[BACKGROUND]} />
        <Lighting />
        <Rig spec={pane.camera ?? shot.camera} />
        {model && <primitive object={model.group} />}
        {model && <Drawn onDrawn={() => onDrawn(index, model.tris, model.edges)} />}
      </Canvas>
      <div className="label">{pane.label}</div>
    </div>
  );
}

const stats: Record<string, { triangles: number; openEdges: number }> = {};
function onDrawn(i: number, triangles: number, openEdges: number) {
  stats[shot.panes[i]!.label] = { triangles, openEdges };
  window.__heartShotStats = stats;
  if (Object.keys(stats).length === shot.panes.length) window.__heartShotReady = true;
}

createRoot(document.getElementById("root")!).render(
  <div id="row">
    {shot.panes.map((p, i) => (
      <Pane key={i} pane={p} index={i} onDrawn={onDrawn} />
    ))}
  </div>,
);
