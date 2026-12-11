/**
 * M21 DY: the heart's report-back screenshots (SPEC-circulatory §4.3), after M16 CN's organ shots.
 *
 *   npx tsx src/systems/cardiovascular/mapping/shots/shots.ts [glb=public/models/heart-high.glb] [out_dir=assets/audit/heart]
 *
 * The glb is the built heart (`npm run build-models -- --layer heart`). Serves `page.tsx` with Vite and
 * renders each shot of `views.ts` in Playwright's Chromium at
 * deviceScaleFactor 2 (`<key>.png`), plus `shots.json` (triangles per pane).
 * Measure only: nothing goes to `public/`.
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium } from "playwright";
import { SHOTS } from "./views";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../../../..");
const glb = resolve(repo, process.argv[2] ?? "public/models/heart-high.glb");
const outDir = resolve(repo, process.argv[3] ?? "assets/audit/heart");
if (!existsSync(glb)) {
  console.error(`missing ${glb}: build the heart first (npm run build-models -- --layer heart)`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const server = await createServer({
  root: here,
  configFile: false,
  logLevel: "warn",
  plugins: [
    react(),
    {
      name: "heart-shots-glb",
      configureServer(s) {
        s.middlewares.use("/heart.glb", (_req, res) => {
          res.setHeader("Content-Type", "model/gltf-binary");
          createReadStream(glb).pipe(res);
        });
      },
    },
  ],
  server: { port: 4192, strictPort: false, fs: { allow: [repo] } },
});
await server.listen();
const base = server.resolvedUrls?.local[0] ?? "http://localhost:4192/";

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const results: Record<string, unknown> = {};
try {
  for (const [key, shot] of Object.entries(SHOTS)) {
    const n = shot.panes.length;
    const context = await browser.newContext({
      viewport: { width: shot.size[0] * n + 4 * (n + 1), height: shot.size[1] + 8 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    page.on("console", (m) => {
      if (m.type() === "error") console.error(`[page] ${m.text()}`);
    });
    await page.goto(`${base}?shot=${key}`);
    await page.waitForFunction(() => window.__heartShotReady === true, null, { timeout: 120_000 });
    const file = join(outDir, `${key}.png`);
    await page.locator("#row").screenshot({ path: file });
    results[key] = { title: shot.title, panes: await page.evaluate(() => window.__heartShotStats) };
    console.log(`wrote ${file}`);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
writeFileSync(
  join(outDir, "shots.json"),
  JSON.stringify({ generatedBy: "src/systems/cardiovascular/mapping/shots/shots.ts", shots: SHOTS, drawn: results }, null, 2) + "\n",
);
