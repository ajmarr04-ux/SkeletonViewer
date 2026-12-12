/**
 * M15 CH: one screenshot pair for the curve spike (plan step 6). Two canvases
 * side by side, the source and one rebuilt setting, each lit by the app's own
 * `<Lighting />` and drawn from the same camera. Query string:
 * `?view=limb|cubital&setting=6|8|12` (set by `shots.ts`). Sets
 * `window.__shotReady` once both panes have drawn their models.
 */
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer";
import { Lighting } from "../../src/scene/Lighting";
import { FOV_DEG } from "../../src/camera/math";
import futureColours from "../../tests/fixtures/future-colours.json";
import { CLASSES, THORACIC, VIEWS, type ViewKey } from "./views";

/** The scene's background, `SCENE_BACKGROUND` in `src/scene/material.ts` (not imported: it pulls in the registry). */
const BACKGROUND = "#1d2126";

const params = new URLSearchParams(location.search);
const view = (params.get("view") ?? "limb") as ViewKey;
const setting = params.get("setting") ?? "8";
const spec = VIEWS[view];

/** The proposed base colours for future systems (M14 decision 10), one per class. */
const colourOf = (cls: string): string => {
  const id = { artery: "arteries", vein: "veins", nerve: "nerves" }[cls];
  // Since M21 EA the arteries and veins are registered: the spike's shots keep their proposals (`proposed`).
  const all = [...futureColours.layers, ...futureColours.registered.map((r) => ({ id: r.id, material: "proposed" in r ? r.proposed : r.material }))];
  return all.find((l) => l.id === id)?.material ?? "#888888";
};

async function loadSetting(name: string): Promise<{ group: Group; tris: number; hidden: string[] }> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const group = new Group();
  let tris = 0;
  const hidden: string[] = [];
  for (const cls of CLASSES) {
    const gltf = await loader.loadAsync(`/packed/upper_limb_left-${cls}-${name}.glb`);
    const material = new MeshStandardMaterial({ color: colourOf(cls), roughness: 0.55, metalness: 0 });
    gltf.scene.updateMatrixWorld(true);
    const drop: Mesh[] = [];
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      // A node is named after its source object; gltfpack puts the mesh on an
      // unnamed child, which the loader may name after the mesh.
      const named = o.parent && o.parent !== gltf.scene && o.parent.name ? o.parent : o;
      if (THORACIC.test(named.name)) {
        drop.push(o);
        if (!hidden.includes(named.name)) hidden.push(named.name);
        return;
      }
      o.material = material;
      const index = o.geometry.index;
      tris += (index ? index.count : o.geometry.attributes.position!.count) / 3;
    });
    for (const m of drop) m.removeFromParent();
    group.add(gltf.scene);
  }
  return { group, tris, hidden };
}

function Rig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    const target = new Vector3(...spec.target);
    const halfFov = (camera.fov * Math.PI) / 360;
    const aspect = size.width / size.height;
    // Fit both the view's height and its width.
    const distance = Math.max(spec.height, spec.width / aspect) / 2 / Math.tan(halfFov);
    const dir = new Vector3(...spec.from).normalize();
    camera.position.copy(target).addScaledVector(dir, distance);
    camera.near = distance / 20;
    camera.far = distance * 20;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function Pane({ name, label, onDrawn }: { name: string; label: string; onDrawn: (name: string, tris: number, hidden: string[]) => void }) {
  const [model, setModel] = useState<{ group: Group; tris: number; hidden: string[] } | null>(null);
  useEffect(() => {
    loadSetting(name).then(setModel, (e) => console.error(e));
  }, [name]);
  return (
    <div className="pane" style={{ width: spec.size[0], height: spec.size[1] }}>
      <Canvas
        camera={{ fov: FOV_DEG }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <color attach="background" args={[BACKGROUND]} />
        <Lighting />
        <Rig />
        {model && <primitive object={model.group} />}
        {model && <Drawn onDrawn={() => onDrawn(name, model.tris, model.hidden)} />}
      </Canvas>
      <div className="label">{label}{model ? ` · ${model.tris.toLocaleString("en-GB")} triangles` : ""}</div>
      <div className="key">
        {CLASSES.map((cls) => (
          <span key={cls} style={{ width: "auto", height: "auto", margin: 0, background: "none" }}>
            <span style={{ background: colourOf(cls) }} />
            {cls === "artery" ? "Arteries" : cls === "vein" ? "Veins" : "Nerves"}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Reports after two frames have been drawn with the model in the scene. */
function Drawn({ onDrawn }: { onDrawn: () => void }) {
  const [frames, setFrames] = useState(0);
  useEffect(() => {
    let id = 0;
    let n = 0;
    const tick = () => {
      n += 1;
      if (n >= 3) setFrames(n);
      else id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (frames) onDrawn();
  }, [frames, onDrawn]);
  return null;
}

function App() {
  const stats = useMemo(() => ({}) as NonNullable<Window["__shotStats"]>, []);
  const onDrawn = (name: string, tris: number, hidden: string[]) => {
    stats[name] = { tris, hidden };
    window.__shotStats = stats;
    if (Object.keys(stats).length === 2) window.__shotReady = true;
  };
  return (
    <div id="pair">
      <Pane name="source" label="Source (12 sides)" onDrawn={onDrawn} />
      <Pane name={setting} label={`${setting} sides`} onDrawn={onDrawn} />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
