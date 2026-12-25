// `npm run bench-container` (M11 session AS): the `?bench` runs of the M11
// baseline and AY's parity table, in this container's headless Chromium
// (SwiftShader). Serves dist/ (run `npx vite build` first), opens each bench
// link N times (default 3) and prints the medians: median and 5th-percentile
// FPS, draw calls, triangles, LOD. Container FPS only compares builds measured
// here on the same day; real-device figures stay with the user (M14).
//
//   npx tsx scripts/bench-container.ts [runs] [dist dir]
//
// LABELS=1 turns the floating labels on and adds a body-region link (M13 BQ):
// the label layout median and max per link. LABELMAX=<n> runs with
// `labelmax=<n>` (the thinning cap; 0 = none), as BQ measured N.
//
// DEVICE=1 runs instead the three real-device links of M14 BZ (plan decision
// 11), with labels on: all four layers On; the same in a dense fine region;
// a forearm muscle at tier 2 with antagonists (and so the role patterns).
//
// DEVICE=m19 runs instead the M19 bench gate's six links (M19 DI, plan
// decisions 1–3), every one with every registered layer On: on the PC, solid
// at the desktop's candidate budget (`budget=2000000`, so the governor caps
// nothing), the same with a transverse section, and the same with a muscle at
// tier 2, antagonists and the section; on the iPhone, the Thorax at low, the
// same with a section, and each preset that sets a section (today "Thorax in
// section"), its URL written from the descriptor. `DEVICE_BASE=<url>` prints
// the links on that base (the live `/m19/`) and runs nothing.
//
// DEVICE=m21 runs instead the M21 bench gate's links (SPEC-circulatory §10,
// M21 EC): on the PC, every registered layer solid at high under the candidate
// 3.0 M budget (so the governor caps nothing), and the same with a transverse
// section; on the phone at low, the left upper limb with every layer, and the
// Thorax with the heart and great vessels (every layer of the system that holds
// the superior vena cava On, the eager layer ghosted). Then two `?debug` load
// links (no bench): the arteries and veins in the left upper limb (its chunks
// only), and every layer on the whole body; the overlay gives each layer's "low
// shown … after turned on". `DEVICE_BASE=<url>` prints them on that base.
//
// DEVICE=m26 runs instead the M26 bench gate's links (SPEC-nervous §10, M26 FJ,
// D7): on the PC, every registered layer solid at high under the candidate
// 3.5 M budget (so the governor caps nothing), and the same with a transverse
// section; on the phone at low, the brain cut down the middle in the head with
// the eager layer ghosted ("Brain in section", whose preset is M27's), the head
// with every layer, and the preset that shows vessels and nerves in the left
// upper limb. Then two `?debug` load links: the brain's layer in the head, and
// every layer on the whole body. `DEVICE_BASE=<url>` prints them on that base.
//
// EVERY=1 adds a link with every registered layer On (M16 CT: the organs
// too), its `layers=` written from the registry.
//
// SECTION=1 adds the same links with a section on (M18 DH): a transverse cut
// halfway down the body (`cut=t:0.5`), and every layer On with a muscle at
// tier 2 and that cut (the spec §9 draw-call view).
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";
import { EAGER_LAYER, layerDescriptor, LAYER_IDS, layersOfSystem, PRESETS, presetModes, systemOfLayer } from "../src/systems/registry";
import { meshLayers } from "./lib/region-files";
import { formatSection } from "../src/state/section";

const RUNS = Number(process.argv[2] ?? 3);
const ROOT = join(process.cwd(), process.argv[3] ?? "dist");
const LABELS = process.env.LABELS === "1" || process.env.DEVICE === "1";
const LABELMAX = process.env.LABELMAX;
const DEVICE = process.env.DEVICE === "1";
const M19 = process.env.DEVICE === "m19";
const M21 = process.env.DEVICE === "m21";
const M26 = process.env.DEVICE === "m26";
const EVERY = process.env.EVERY === "1" ? `layers=${LAYER_IDS.map((id) => `${layerDescriptor(id).code}:on`).join(",")}` : null;
const ALL = "layers=b:on,c:on,l:on,m:on";
const SECTION = process.env.SECTION === "1";
const EVERY_ON = `layers=${LAYER_IDS.map((id) => `${layerDescriptor(id).code}:on`).join(",")}`;
const DEVICE_LINKS = [
  { name: "1. all four layers on", query: `?bench&${ALL}` },
  { name: "2. all four layers on, left forearm", query: `?bench&${ALL}&reg=forearm_left` },
  { name: "3. flexor carpi radialis (left), tier 2, antagonists", query: `?bench&${ALL}&sel=flexor_carpi_radialis_left&tier=2&ant=1` },
];
const SECTION_PRESETS = PRESETS.filter((p) => p.section !== undefined).map((p) => {
  const modes = presetModes(p.id);
  const q = [`layers=${LAYER_IDS.map((id) => `${layerDescriptor(id).code}:${modes[id]}`).join(",")}`];
  if (p.region !== undefined) q.push(`reg=${p.region}`);
  q.push(`cut=${formatSection({ mode: p.section!.mode, at: p.section!.at, flip: p.section!.flip ?? false })}`);
  return { name: `iPhone: "${p.label}", low`, query: `?bench&${q.join("&")}&lod=low` };
});
const M19_LINKS = [
  { name: "PC 1: every layer solid, budget 2.0 M", query: `?bench&budget=2000000&${EVERY_ON}` },
  { name: "PC 2: the same, transverse section", query: `?bench&budget=2000000&${EVERY_ON}&cut=t:0.5` },
  { name: "PC 3: the same, a muscle at tier 2, antagonists, section", query: `?bench&budget=2000000&${EVERY_ON}&sel=flexor_carpi_radialis_left&tier=2&ant=1&cut=t:0.5` },
  { name: "iPhone 1: every layer in the Thorax, low", query: `?bench&${EVERY_ON}&reg=thorax&lod=low` },
  { name: "iPhone 2: the same, transverse section", query: `?bench&${EVERY_ON}&reg=thorax&lod=low&cut=t:0.5` },
  ...SECTION_PRESETS.map((l, i) => ({ ...l, name: `iPhone ${3 + i}: ${l.name.replace(/^iPhone: /, "")}` })),
];
// M21 EC: the system of the great vessels, found from a structure (no layer or system named).
const VESSEL_LAYERS = new Set(layersOfSystem(systemOfLayer(meshLayers().get("superior_vena_cava")!)));
const codes = (mode: (id: (typeof LAYER_IDS)[number]) => string) => `layers=${LAYER_IDS.map((id) => `${layerDescriptor(id).code}:${mode(id)}`).join(",")}`;
const HEART_VESSELS = codes((id) => (VESSEL_LAYERS.has(id) ? "on" : id === EAGER_LAYER ? "ghost" : "off"));
const VESSELS_ONLY = codes((id) => (id === EAGER_LAYER ? "on" : VESSEL_LAYERS.has(id) && layerDescriptor(id).models.chunking === "region" ? "on" : "off"));
export const M21_BENCH = [
  { name: "PC 1: every layer solid at high, budget 3.0 M (uncapped)", query: `?bench&budget=3000000&${EVERY_ON}` },
  { name: "PC 2: the same, transverse section", query: `?bench&budget=3000000&${EVERY_ON}&cut=t:0.5` },
  { name: "Phone 3: the left upper limb with every layer, low", query: `?bench&${EVERY_ON}&reg=upper_limb_left&lod=low` },
  { name: "Phone 4: the Thorax with the heart and great vessels, low", query: `?bench&${HEART_VESSELS}&reg=thorax&lod=low` },
];
export const M21_LOAD = [
  { name: "Load 1: the region-chunked vessels in the left upper limb", query: `?debug&${VESSELS_ONLY}&reg=upper_limb_left` },
  { name: "Load 2: every layer, whole body", query: `?debug&budget=3000000&${EVERY_ON}` },
];
// M26 FJ: the brain's layer found from a structure, the preset from what it shows (no layer or preset named).
const BRAIN_LAYER = meshLayers().get("pons")!;
const BRAIN = codes((id) => (id === BRAIN_LAYER ? "on" : id === EAGER_LAYER ? "ghost" : "off"));
const LIMB = "upper_limb_left";
const NERVE_LAYER = meshLayers().get("ulnar_nerve_left")!;
const NEUROVASCULAR = PRESETS.find((p) => {
  const modes = presetModes(p.id);
  return p.region === LIMB && [NERVE_LAYER, ...LAYER_IDS.filter((l) => VESSEL_LAYERS.has(l) && layerDescriptor(l).models.chunking === "region")].every((l) => modes[l] === "on");
})!;
export const M26_BENCH = [
  { name: "PC 1: every layer solid at high, budget 3.5 M (uncapped)", query: `?bench&budget=3500000&${EVERY_ON}` },
  { name: "PC 2: the same, transverse section", query: `?bench&budget=3500000&${EVERY_ON}&cut=t:0.5` },
  { name: "Phone 3: the brain in section in the head, bones ghosted, low", query: `?bench&${BRAIN}&reg=head&lod=low&cut=s:0.5` },
  { name: "Phone 4: the head with every layer, low", query: `?bench&${EVERY_ON}&reg=head&lod=low` },
  { name: `Phone 5: "${NEUROVASCULAR.label}", low`, query: `?bench&${codes((id) => presetModes(NEUROVASCULAR.id)[id])}&reg=${LIMB}&lod=low` },
];
export const M26_LOAD = [
  { name: "Load 1: the brain, spinal cord, eye and ear in the head", query: `?debug&${codes((id) => (id === EAGER_LAYER || id === BRAIN_LAYER ? "on" : "off"))}&reg=head` },
  { name: "Load 2: every layer, whole body", query: `?debug&budget=3500000&${EVERY_ON}` },
];
const LINKS = (M26 ? M26_BENCH.map((l) => ({ ...l, query: l.query.replace("?bench", "?debug&bench") })) : M21 ? M21_BENCH.map((l) => ({ ...l, query: l.query.replace("?bench", "?debug&bench") })) : M19 ? M19_LINKS.map((l) => ({ ...l, query: l.query.replace("?bench", "?debug&bench") })) : DEVICE ? DEVICE_LINKS.map((l) => ({ ...l, query: l.query.replace("?bench", "?debug&bench") })) : [
  { name: "bones only", query: "?debug&bench" },
  { name: "all four layers on", query: "?debug&bench&layers=b:on,c:on,l:on,m:on" },
  ...(EVERY ? [{ name: "every layer on", query: `?debug&bench&${EVERY}` }] : []),
  ...(LABELS ? [{ name: "all four layers on, thorax", query: "?debug&bench&layers=b:on,c:on,l:on,m:on&reg=thorax" }] : []),
  ...(SECTION
    ? [
        { name: "bones only, section", query: "?debug&bench&cut=t:0.5" },
        { name: "all four layers on, section", query: "?debug&bench&layers=b:on,c:on,l:on,m:on&cut=t:0.5" },
        { name: "every layer on, a muscle at tier 2, section", query: `?debug&bench&${EVERY_ON}&sel=flexor_carpi_radialis_left&tier=2&cut=t:0.5` },
      ]
    : []),
]).map((l) => ({ ...l, query: LABELMAX === undefined ? l.query : `${l.query}&labelmax=${LABELMAX}` }));
const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".glb": "model/gltf-binary", ".md": "text/markdown", ".svg": "image/svg+xml", ".wasm": "application/wasm" };

function serve(): Promise<{ url: string; close: () => void }> {
  if (!existsSync(join(ROOT, "index.html"))) throw new Error(`${ROOT}/index.html is missing: run \`npx vite build\` first`);
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent((req.url ?? "/").split("?")[0]!)).replace(/^(\.\.[/\\])+/, "");
    let file = join(ROOT, path);
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(ROOT, "index.html");
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) =>
    server.listen(0, "127.0.0.1", () => {
      const a = server.address();
      ok({ url: `http://127.0.0.1:${typeof a === "object" && a ? a.port : 0}/`, close: () => server.close() });
    }),
  );
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

async function main() {
  if (M26 && process.env.DEVICE_BASE) {
    for (const l of [...M26_BENCH, ...M26_LOAD]) console.log(`${l.name}\n  ${process.env.DEVICE_BASE}${l.query}`);
    return;
  }
  if (M21 && process.env.DEVICE_BASE) {
    for (const l of [...M21_BENCH, ...M21_LOAD]) console.log(`${l.name}\n  ${process.env.DEVICE_BASE}${l.query}`);
    return;
  }
  if (M19 && process.env.DEVICE_BASE) {
    for (const l of M19_LINKS) console.log(`${l.name}\n  ${process.env.DEVICE_BASE}${l.query}`);
    return;
  }
  const { url, close } = await serve();
  const browser = await chromium.launch();
  try {
    for (const link of LINKS) {
      const runs: { fps: number; p5: number; draws: number; tris: number; lod: string; labels: string }[] = [];
      for (let i = 0; i < RUNS; i++) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
        if (LABELS) await page.addInitScript(() => window.localStorage.setItem("skeleton-viewer:labels", "1"));
        await page.goto(url + link.query);
        const debug = page.getByTestId("debug");
        await debug.and(page.locator('[data-bench-done="true"]')).waitFor({ timeout: 180_000 });
        const attr = async (n: string) => (await debug.getAttribute(n)) ?? "";
        runs.push({
          fps: Number(await attr("data-bench-median-fps")),
          p5: Number(await attr("data-bench-p5-fps")),
          draws: Number(await attr("data-bench-draw-calls")),
          tris: Number(((await page.getByTestId("bench-triangles").textContent()) ?? "").replace(/[^\d]/g, "")),
          lod: await attr("data-bench-lod"),
          labels: LABELS ? `${((await page.getByTestId("bench-labels").textContent()) ?? "").trim()}, ${await page.evaluate(() => window.__viewer?.labelCandidates?.() ?? "n/a")} candidates` : "",
        });
        await page.close();
      }
      const r = runs.map((x) => `${x.fps}/${x.p5}`).join(", ");
      console.log(
        `${link.name} (${link.query}): median FPS ${median(runs.map((x) => x.fps)).toFixed(1)}, 5th pct ${median(runs.map((x) => x.p5)).toFixed(1)}, ` +
          `draw calls ${median(runs.map((x) => x.draws))}, triangles ${median(runs.map((x) => x.tris)).toLocaleString("en-GB")}, LOD ${runs.map((x) => x.lod).join("/")} [runs: ${r}]`,
      );
      if (LABELS) for (const x of runs) console.log(`  labels ${x.labels}`);
    }
  } finally {
    await browser.close();
    close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
