// The report-back screenshots for the organs' natural colours (M20 DO, the user's step 5).
//   npx vite build && npx tsx scripts/colours/shots.ts     writes assets/audit/organ-colours/*.png
// Serves dist/ with `vite preview` on 4176, opens each view in the container's Chromium with every overlay hidden
// (only the canvas), Natural or Uniform set through localStorage as the Settings choice stores it, and for the
// deuteranopia shots runs every pixel through the app's own simulation (Machado et al. 2009, `CVD_MATRICES`).
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { CVD_MATRICES } from "../../src/scene/regionColours";
import { root } from "../lib/content-files";
import { LAYER_IDS, layerDescriptor } from "../../src/systems/registry";

/** The per-structure layer the shots compare (the only one today). */
const LAYER = LAYER_IDS.find((l) => layerDescriptor(l).colour.mode === "per-structure")!;

const OUT = join(root, "assets/audit/organ-colours");
const PORT = 4176;
const BASE = `http://localhost:${PORT}/`;

type Shot = { name: string; url: string; uniform?: boolean; cvd?: "deuteranopia"; preset?: string; cut?: string; scale?: number; clip?: { x: number; y: number; width: number; height: number } };
const THORAX = "./?lod=high&debug&layers=b:ghost,o:on&reg=thorax";
const ABDOMEN = "./?lod=high&debug&layers=b:ghost,o:on&reg=abdomen";
const SHOTS: Shot[] = [
  { name: "thorax-natural", url: THORAX },
  { name: "thorax-uniform", url: THORAX, uniform: true },
  { name: "abdomen-natural", url: ABDOMEN },
  { name: "abdomen-uniform", url: ABDOMEN, uniform: true },
  { name: "thorax-natural-deuteranopia", url: THORAX, cvd: "deuteranopia" },
  { name: "abdomen-natural-deuteranopia", url: ABDOMEN, cvd: "deuteranopia" },
  // A transverse cut through the upper abdomen (liver, stomach, pancreas, kidneys), seen from above: everything on
  // but the membranes, bones solid so the vertebra and ribs frame the cut.
  { name: "upper-abdomen-transverse", url: "./?lod=high&debug&layers=b:on,c:on,l:off,m:on,o:on&reg=abdomen", preset: "superior", cut: "t", scale: 4, clip: { x: 300, y: 270, width: 300, height: 260 } },
];

const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: "ignore" });
try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE)).ok) break;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const s of SHOTS) {
    const ctx = await browser.newContext({ viewport: { width: 900, height: 900 }, deviceScaleFactor: s.scale ?? 2, baseURL: BASE });
    if (s.uniform) await ctx.addInitScript((l) => window.localStorage.setItem("skeleton-viewer:uniform-colours", l), LAYER);
    const page = await ctx.newPage();
    await page.goto(s.url);
    await page.getByTestId("debug").waitFor({ state: "attached", timeout: 60_000 });
    await page.waitForFunction(() => document.querySelector("[data-testid=debug]")?.getAttribute("data-complete") === "true", null, { timeout: 120_000 });
    await page.waitForFunction((l) => /\d/.test(document.querySelector(`[data-testid=layers-report] [data-layer=${l}]`)?.getAttribute("data-nodes") ?? ""), LAYER, { timeout: 120_000 });
    if (s.cut) await cutUpperAbdomen(page);
    if (s.preset) await page.evaluate((p) => window.__viewer!.command({ kind: "preset", preset: p as never }), s.preset);
    // Only the canvas: every overlay hidden.
    await page.addStyleTag({ content: "body *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }" });
    await page.waitForTimeout(2500);
    let png = s.clip ? await page.screenshot({ clip: s.clip }) : await page.locator("canvas").first().screenshot();
    if (s.cvd) png = await simulate(page, png, s.cvd);
    writeFileSync(join(OUT, `${s.name}.png`), png);
    console.log(`wrote ${s.name}.png`);
    await ctx.close();
  }
  await browser.close();
} finally {
  server.kill();
}

/** A transverse plane 1 cm above the pancreas's top (the upper abdomen: liver, stomach, pancreas, kidneys). */
async function cutUpperAbdomen(page: Page): Promise<void> {
  const at = await page.evaluate(() => {
    const v = window.__viewer!;
    const y = v.box("pancreas")!;
    const mid = y.max[1] + 0.01;
    v.setSection("t:0");
    const a = v.section().plane!.constant;
    v.setSection("t:1");
    const b = v.section().plane!.constant;
    // Transverse: the plane is at y = constant, from `a` (t = 0) to `b` (t = 1).
    return (mid - a) / (b - a);
  });
  await page.evaluate((t) => window.__viewer!.setSection(`t:${t.toFixed(3)}`), at);
}

/** The PNG with every pixel as a person with `kind` sees it (decoded and re-encoded by the page's canvas). */
async function simulate(page: Page, png: Buffer, kind: keyof typeof CVD_MATRICES): Promise<Buffer> {
  // As a string: tsx's helpers (`__name`) don't exist in the page.
  const url = (await page.evaluate(`(async (data, m) => {
    const img = new Image();
    img.src = "data:image/png;base64," + data;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height);
    const lut = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 255; lut[i] = x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }
    for (let i = 0; i < d.data.length; i += 4) {
      const r = lut[d.data[i]], gg = lut[d.data[i + 1]], b = lut[d.data[i + 2]];
      for (let k = 0; k < 3; k++) {
        const x = Math.min(1, Math.max(0, m[k][0] * r + m[k][1] * gg + m[k][2] * b));
        d.data[i + k] = Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255);
      }
    }
    g.putImageData(d, 0, 0);
    return c.toDataURL("image/png");
  })(${JSON.stringify(png.toString("base64"))}, ${JSON.stringify(CVD_MATRICES[kind])})`)) as string;
  return Buffer.from(url.split(",")[1]!, "base64");
}
