/**
 * The drawn nerves: one picture (`?shot=<key>`, `views.ts`), lit by the app's `<Lighting />`.
 * Left pane: the new nerves picked out. Right pane: every nerve in one colour, as a layer would draw them.
 */
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, DoubleSide, PerspectiveCamera, TubeGeometry, Vector3 } from "three";
import { Lighting } from "../../../../scene/Lighting";
import { FOV_DEG } from "../../../../camera/math";
import { NERVE, NEW, SHOTS } from "./views";

type Nerves = Record<string, { r: number; s: [number, number, number][][] }>;
type Drawn = Record<string, { radiusMm: number; taper?: number; splines: [number, number, number][][] }>;
type Meshes = Record<string, { p: number[]; i: number[] }>;
const metres = (d: Drawn): Nerves =>
  Object.fromEntries(Object.entries(d).map(([id, n]) => [id, { r: n.radiusMm / 1000, s: n.splines.map((s) => s.map((p) => p.map((c) => c / 1000) as [number, number, number])) }]));
const shot = SHOTS[new URLSearchParams(location.search).get("shot")!]!;

function Tubes({ nerves, colour }: { nerves: Nerves; colour: string }) {
  const geometries = useMemo(
    () => Object.values(nerves).flatMap((n) => n.s.filter((s) => s.length > 1).map((s) => new TubeGeometry(new CatmullRomCurve3(s.map((p) => new Vector3(...p)), false, "centripetal"), s.length * 4, n.r, 8))),
    [nerves],
  );
  return geometries.map((g, i) => (
    <mesh key={i} geometry={g}>
      <meshStandardMaterial color={colour} roughness={0.55} />
    </mesh>
  ));
}

function Solids({ meshes }: { meshes: Meshes }) {
  return Object.entries(shot.show).map(([id, [colour, opacity]]) => {
    const m = meshes[id];
    if (!m) throw new Error(`no mesh ${id}`);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(m.p), 3));
    g.setIndex(m.i);
    g.computeVertexNormals();
    return (
      <mesh key={id} geometry={g}>
        <meshStandardMaterial color={colour} roughness={0.55} side={DoubleSide} transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />
      </mesh>
    );
  });
}

function Rig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    const target = new Vector3(...shot.target);
    const d = Math.max(shot.height, shot.width / (size.width / size.height)) / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.copy(target).addScaledVector(new Vector3(...shot.from).normalize(), d);
    camera.near = d / 20;
    camera.far = d * 20;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    let n = 0;
    const tick = () => (++n > 3 ? ((window as unknown as { ready: number }).ready = ((window as unknown as { ready?: number }).ready ?? 0) + 1) : requestAnimationFrame(tick));
    tick();
  }, [camera, size]);
  return null;
}

function Page() {
  const [data, setData] = useState<[Nerves, Nerves, Meshes] | null>(null);
  useEffect(() => {
    void Promise.all(["nerves", "drawn", "meshes"].map((f) => fetch(`/data/${f}.json`).then((r) => r.json()))).then(([n, d, m]) => setData([n as Nerves, metres(d as Drawn), m as Meshes]));
  }, []);
  if (!data) return null;
  return (
    <div id="row">
      {[["New nerves in blue", NEW] as const, ["As a layer would draw them", NERVE] as const].map(([label, colour]) => (
        <div key={label} className="pane" style={{ width: 640, height: 760 }}>
          <Canvas camera={{ fov: FOV_DEG }} frameloop="demand" gl={{ antialias: true, preserveDrawingBuffer: true }}>
            <color attach="background" args={["#1d2126"]} />
            <Lighting />
            <Solids meshes={data[2]} />
            <Tubes nerves={data[0]} colour={NERVE} />
            <Tubes nerves={data[1]} colour={colour} />
            <Rig />
          </Canvas>
          <div className="label">{label}</div>
        </div>
      ))}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Page />);
