/**
 * M16 CN: one row of panes for the report-back screenshots (`views.ts`).
 * Each pane is its own canvas, lit by the app's `<Lighting />`, drawn from the
 * shot's camera (or the pane's). Query string `?shot=<key>` (set by
 * `shots.ts`). Sets `window.__organShotReady` once every pane has drawn.
 */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import { DoubleSide, FrontSide, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Plane, PropertyBinding, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Lighting } from "../../../../scene/Lighting";
import { FOV_DEG } from "../../../../camera/math";
import { SHOTS, type CameraSpec, type PaneSpec } from "./views";

/** The scene's background, `SCENE_BACKGROUND` in `src/scene/material.ts` (not imported: it pulls in the registry). */
const BACKGROUND = "#1d2126";

const key = new URLSearchParams(location.search).get("shot") ?? "liver-anterior";
const shot = SHOTS[key]!;

async function loadPane(pane: PaneSpec): Promise<{ group: Group; tris: number }> {
  const gltf = await new GLTFLoader().loadAsync("/overlaps.glb");
  const clip = pane.clip ? [new Plane(new Vector3(...pane.clip.normal), pane.clip.constant)] : [];
  const show = new Map(Object.entries(pane.show).map(([n, c]) => [PropertyBinding.sanitizeNodeName(n), c]));
  const drop: Mesh[] = [];
  let tris = 0;
  gltf.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    // GLTFLoader sanitises node names (spaces become underscores).
    const colour = show.get(o.name) ?? show.get(o.parent?.name ?? "");
    if (!colour) {
      drop.push(o);
      return;
    }
    o.material = new MeshStandardMaterial({
      color: colour,
      roughness: 0.55,
      metalness: 0,
      side: pane.clip ? DoubleSide : FrontSide,
      clippingPlanes: clip,
    });
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position!.count) / 3;
  });
  for (const m of drop) m.removeFromParent();
  return { group: gltf.scene, tris };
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

function Pane({ pane, index, onDrawn }: { pane: PaneSpec; index: number; onDrawn: (i: number, tris: number) => void }) {
  const [model, setModel] = useState<{ group: Group; tris: number } | null>(null);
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
        {model && <Drawn onDrawn={() => onDrawn(index, model.tris)} />}
      </Canvas>
      <div className="label">{pane.label}</div>
    </div>
  );
}

const stats: Record<string, number> = {};
function onDrawn(i: number, tris: number) {
  stats[shot.panes[i]!.label] = tris;
  window.__organShotStats = stats;
  if (Object.keys(stats).length === shot.panes.length) window.__organShotReady = true;
}

createRoot(document.getElementById("root")!).render(
  <div id="row">
    {shot.panes.map((p, i) => (
      <Pane key={i} pane={p} index={i} onDrawn={onDrawn} />
    ))}
  </div>,
);
