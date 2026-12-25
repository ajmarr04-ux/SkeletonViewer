/** One picture (`?shot=<key>`, `views.ts`): a row of panes lit by the app's `<Lighting />`; a cut's inner faces are flat and dark, as the app's caps are. */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import { BackSide, BufferAttribute, BufferGeometry, Color, FrontSide, PerspectiveCamera, Plane, Vector3 } from "three";
import { Lighting } from "../../../../scene/Lighting";
import { FOV_DEG } from "../../../../camera/math";
import { isRealOpening } from "./rules";
import { SHOTS, type Pane } from "./views";

/** `meshes.json` (trial_join.py) by source name; `geometry.json` (measure_holes.py) by ID, `<id>~source` being the surface before any repair. */
type Meshes = Record<string, { p: number[]; i: number[]; c?: number[]; raw?: { p: number[]; i: number[] } | null }>;
const shot = SHOTS[new URLSearchParams(location.search).get("shot")!]!;

function Solids({ meshes, pane }: { meshes: Meshes; pane: Pane }) {
  const planes = pane.clip ? [new Plane(new Vector3(...pane.clip[0]), pane.clip[1])] : [];
  return Object.entries(pane.show).map(([id, colour]) => {
    const found = meshes[id.replace("~source", "")];
    if (!found) throw new Error(`no mesh ${id}`);
    const m = id.endsWith("~source") ? (found.raw ?? found) : found;
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(m.p), 3));
    g.setIndex(m === found && found.c && !isRealOpening(id) ? [...m.i, ...found.c] : m.i);
    g.computeVertexNormals();
    return (
      <group key={id}>
        <mesh geometry={g}>
          <meshStandardMaterial color={colour} roughness={0.55} side={FrontSide} clippingPlanes={planes} />
        </mesh>
        <mesh geometry={g}>
          <meshBasicMaterial color={new Color(colour).multiplyScalar(0.55)} side={BackSide} clippingPlanes={planes} />
        </mesh>
      </group>
    );
  });
}

function Rig({ pane }: { pane: Pane }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  useThree((s) => s.gl).localClippingEnabled = true;
  const setFrameloop = useThree((s) => s.setFrameloop);
  useEffect(() => {
    const target = new Vector3(...shot.target);
    const d = shot.size / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.copy(target).addScaledVector(new Vector3(...pane.from).normalize(), d);
    camera.near = d / 20;
    camera.far = d * 20;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    let n = 0;
    const tick = () => {
      if (++n <= 3) return void requestAnimationFrame(tick);
      setFrameloop("never"); // the frame is drawn: software rendering of the other panes gets the processor
      const w = window as unknown as { ready?: number };
      w.ready = (w.ready ?? 0) + 1;
    };
    tick();
  }, [camera, pane, setFrameloop]);
  return null;
}

function Page() {
  const [meshes, setMeshes] = useState<Meshes | null>(null);
  useEffect(() => void fetch(`/data/${shot.data ?? "meshes"}.json`).then((r) => r.json()).then((m) => setMeshes(m as Meshes)), []);
  if (!meshes) return null;
  return (
    <div id="row">
      {shot.panes.map((pane, k) => (
        <div key={k} className="pane" style={{ width: 480, height: 480 }}>
          <Canvas camera={{ fov: FOV_DEG }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
            <color attach="background" args={["#1d2126"]} />
            <Lighting />
            <Solids meshes={meshes} pane={pane} />
            <Rig pane={pane} />
          </Canvas>
          <div className="label">{pane.label}</div>
        </div>
      ))}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Page />);
