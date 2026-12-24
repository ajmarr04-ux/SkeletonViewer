/** One picture (`?shot=<key>`, `views.ts`): a row of panes lit by the app's `<Lighting />`; a cut's inner faces are flat and dark, as the app's caps are. */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import { BackSide, BufferAttribute, BufferGeometry, Color, FrontSide, PerspectiveCamera, Plane, Vector3 } from "three";
import { Lighting } from "../../../../scene/Lighting";
import { FOV_DEG } from "../../../../camera/math";
import { SHOTS, type Pane } from "./views";

type Meshes = Record<string, { p: number[]; i: number[] }>;
const shot = SHOTS[new URLSearchParams(location.search).get("shot")!]!;

function Solids({ meshes, pane }: { meshes: Meshes; pane: Pane }) {
  const planes = pane.clip ? [new Plane(new Vector3(...pane.clip[0]), pane.clip[1])] : [];
  return Object.entries(pane.show).map(([id, colour]) => {
    const m = meshes[id];
    if (!m) throw new Error(`no mesh ${id}`);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(m.p), 3));
    g.setIndex(m.i);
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
  useEffect(() => {
    const target = new Vector3(...shot.target);
    const d = shot.size / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.copy(target).addScaledVector(new Vector3(...pane.from).normalize(), d);
    camera.near = d / 20;
    camera.far = d * 20;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    let n = 0;
    const tick = () => (++n > 3 ? ((window as unknown as { ready: number }).ready = ((window as unknown as { ready?: number }).ready ?? 0) + 1) : requestAnimationFrame(tick));
    tick();
  }, [camera, pane]);
  return null;
}

function Page() {
  const [meshes, setMeshes] = useState<Meshes | null>(null);
  useEffect(() => void fetch("/data/meshes.json").then((r) => r.json()).then((m) => setMeshes(m as Meshes)), []);
  if (!meshes) return null;
  return (
    <div id="row">
      {shot.panes.map((pane) => (
        <div key={pane.label} className="pane" style={{ width: 480, height: 480 }}>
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
