/**
 * The visibility and colour checkpoint's pictures (M26 FH, SPEC-nervous.md §6.3), from the app itself.
 *
 *   npx vite build && npx tsx src/systems/nervous/mapping/neuraxis/checkpoint.ts [name…]
 *
 * Serves dist/ on 4177 and writes docs/batches/FH/*.jpg: the canvas only, at high detail.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { preview } from "vite";

type V = [number, number, number];
type Shot = {
  name: string;
  /** Layers besides the neuraxis, and its depth stop. */
  layers?: string;
  depth?: number;
  /** Tree group isolated with the rest hidden, or one structure selected. */
  grp?: string;
  sel?: string;
  hid?: (id: string) => boolean;
  uniform?: boolean;
  /** Cut `mode` through the middle of `id` (or, transverse, at height `y`). */
  cut?: { mode: "t" | "s" | "c"; id: string; y?: number };
  /** Framed on these from a preset direction, or a close-up: the cut face of `id` from `dir`, `dist` metres away. */
  frame?: { ids: string[]; from: "anterior" | "posterior" | "left" | "right" | "superior" };
  near?: { id: string; dir: V; dist: number };
};
const HEMI = ["white_matter_of_cerebral_hemisphere_left", "white_matter_of_cerebral_hemisphere_right"];
const stops = [0, 1, 2, 3];
const rightEye = (id: string) => /_right$/.test(id);
const lacrimal = (id: string) => /lacrimal|suspensory/.test(id);
const SHOTS: Shot[] = [
  { name: "section-basal-ganglia", cut: { mode: "c", id: "putamen_left" }, frame: { ids: HEMI, from: "anterior" } },
  { name: "section-cord", cut: { mode: "t", id: "white_matter_of_spinal_cord", y: 1.5 }, near: { id: "lateral_intermediate_substance_of_spinal_cord", dir: [0, 1, 0.02], dist: 0.045 } },
  { name: "section-eye", grp: "neuraxis.eye", hid: (id) => rightEye(id) || lacrimal(id), cut: { mode: "s", id: "lens_left" }, frame: { ids: ["sclera_left"], from: "right" } },
  ...stops.flatMap((d): Shot[] => [
    { name: `peel-brain-${d}`, depth: d, frame: { ids: HEMI, from: "left" } },
    { name: `peel-cord-${d}`, depth: d, cut: { mode: "t", id: "white_matter_of_spinal_cord", y: 1.5 }, near: { id: "lateral_intermediate_substance_of_spinal_cord", dir: [0.55, 0.75, 0.6], dist: 0.07 } },
    { name: `peel-eye-${d}`, depth: d, grp: "neuraxis.eye", hid: rightEye, near: { id: "sclera_left", dir: [0.6, 0.15, 1], dist: 0.1 } },
  ]),
  { name: "colours-natural", frame: { ids: HEMI, from: "left" }, layers: "b:off" },
  { name: "colours-uniform", frame: { ids: HEMI, from: "left" }, uniform: true },
  { name: "colours-medial", hid: (id) => /_left$/.test(id), depth: 1, frame: { ids: HEMI, from: "left" } },
];
/** M26 FI: both eyes with the sclera, choroid and what hides them peeled (docs/batches/FI). */
SHOTS.push({ name: "eyes", depth: 3, grp: "neuraxis.eye", hid: (id) => lacrimal(id) || /nasolacrimal/.test(id), frame: { ids: ["choroid_left", "choroid_right"], from: "posterior" } });
SHOTS.push({ name: "eyes-choroid", depth: 2, grp: "neuraxis.eye", hid: (id) => lacrimal(id), frame: { ids: ["choroid_left", "choroid_right"], from: "posterior" } });
const IDS = (JSON.parse(readFileSync("content/neuraxis-ids.json", "utf8")) as { id: string; group: string[] }[]);
const OUT = "docs/batches/FH";
mkdirSync(OUT, { recursive: true });
const want = process.argv.slice(2);
const todo = SHOTS.filter((s) => want.length === 0 || want.some((w) => s.name.startsWith(w)));
const server = await preview({ preview: { port: 4177, strictPort: true } });
const base = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch();

const ready = (p: Page) => p.waitForFunction(() => document.querySelector("[data-testid=layers-report] [data-layer=neuraxis]")?.getAttribute("data-bounds-ok") === "true", null, { timeout: 180_000 });
async function shoot(s: Shot): Promise<void> {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 760 }, deviceScaleFactor: 1.5 });
  if (s.uniform) await ctx.addInitScript(() => localStorage.setItem("skeleton-viewer:uniform-colours", "neuraxis"));
  await ctx.addInitScript("globalThis.__name = (f) => f");
  const page = await ctx.newPage();
  page.setDefaultTimeout(120_000);
  const group = s.grp?.split(".")[1];
  const hid = IDS.filter((r) => (s.hid?.(r.id) ?? false) && (!group || r.group[0] === group)).map((r) => r.id);
  const url = `${base}?debug&lod=high&layers=${s.layers ?? "b:off"},e:on${s.depth ? `:${s.depth}` : ""}${s.grp ? `&grp=${s.grp}&ghost=0` : ""}${s.sel ? `&sel=${s.sel}` : ""}${hid.length ? `&hid=${hid.join(",")}` : ""}`;
  await page.goto(url);
  await ready(page);
  const section = s.cut
    ? await page.evaluate(({ mode, id, y }) => {
        const v = window.__viewer!;
        v.setSection(`${mode}:0`);
        const a = v.section().plane!;
        v.setSection(`${mode}:1`);
        const b = v.section().plane!;
        const c = v.bone(id)!.centre;
        const at = a.normal[0] * c[0] + a.normal[1] * (y ?? c[1]) + a.normal[2] * c[2];
        const cut = `${mode}:${((at + a.constant) / (a.constant - b.constant)).toFixed(4)}`;
        v.setSection(cut);
        return cut;
      }, s.cut)
    : null;
  if (s.near) {
    const eye = await page.evaluate(({ id }) => window.__viewer!.cutPoint(id) ?? window.__viewer!.bone(id)!.centre, s.near);
    const n = Math.hypot(...s.near.dir);
    const pos = eye.map((x, i) => x + (s.near!.dir[i]! / n) * s.near!.dist);
    await page.goto(`${url}${section ? `&cut=${section}` : ""}&cam=${[...pos, ...eye].map((x) => x.toFixed(4)).join(",")}`);
    await ready(page);
  } else if (s.frame) await page.evaluate(({ ids, from }) => window.__viewer!.frameBone(ids as never, from as never), s.frame);
  await page.addStyleTag({ content: "body *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }" });
  await page.waitForTimeout(1200);
  await page.screenshot({ timeout: 90_000, path: `${OUT}/${s.name}.jpg`, type: "jpeg", quality: 88 });
  console.log(s.name);
  await ctx.close();
}
const queue = [...todo];
await Promise.all([0, 1].map(async () => { for (let s = queue.shift(); s; s = queue.shift()) await shoot(s); }));
await browser.close();
await server.close();
process.exit(0);
