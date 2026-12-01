/**
 * M15 CH: the curve spike's screenshot pairs (plan step 6, decision 5).
 *
 *   npx tsx scripts/curve-spike/shots.ts [packed_dir=.cache/curve-spike/packed] [out_dir=assets/audit/curve-spike]
 *
 * Serves `page.tsx` with Vite (the packed region files under `/packed/`) and
 * renders, in Playwright's Chromium at deviceScaleFactor 2, the source beside
 * each rebuilt setting (6, 8, 12 sides) from the same camera, for two views
 * (`views.ts`). The pages use the app's own `<Lighting />` and three.js's
 * Meshopt decoder, so what the quantisation does shows too. Writes
 * `<view>-<setting>.png` and `shots.json` (triangles drawn, structures hidden).
 * Measure only: nothing goes to `public/`.
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium } from "playwright";
import { CLASSES, VIEWS, type ViewKey } from "./views";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../..");
const packedDir = resolve(repo, process.argv[2] ?? ".cache/curve-spike/packed");
const outDir = resolve(repo, process.argv[3] ?? "assets/audit/curve-spike");
const SETTINGS = ["6", "8", "12"];

for (const name of ["source", ...SETTINGS]) {
  for (const cls of CLASSES) {
    const file = join(packedDir, `upper_limb_left-${cls}-${name}.glb`);
    if (!existsSync(file)) {
      console.error(`missing ${file}: re-create it with rebuild_curves.py (docs/PLAN-milestone-15.md, CG notes)`);
      process.exit(1);
    }
  }
}
mkdirSync(outDir, { recursive: true });

const server = await createServer({
  root: here,
  configFile: false,
  logLevel: "warn",
  plugins: [
    react(),
    {
      name: "curve-spike-packed",
      configureServer(s) {
        s.middlewares.use("/packed", (req, res) => {
          const file = join(packedDir, (req.url ?? "").replace(/^\/+/, "").split("?")[0]!);
          if (!file.startsWith(packedDir) || !existsSync(file)) {
            res.statusCode = 404;
            res.end();
            return;
          }
          res.setHeader("Content-Type", "model/gltf-binary");
          createReadStream(file).pipe(res);
        });
      },
    },
  ],
  server: { port: 4190, strictPort: false, fs: { allow: [repo] } },
});
await server.listen();
const base = server.resolvedUrls?.local[0] ?? "http://localhost:4190/";

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const results: Record<string, unknown> = {};
try {
  for (const view of Object.keys(VIEWS) as ViewKey[]) {
    const spec = VIEWS[view];
    const width = spec.size[0] * 2 + 12;
    const height = spec.size[1] + 8;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
    for (const setting of SETTINGS) {
      const page = await context.newPage();
      page.on("console", (m) => {
        if (m.type() === "error") console.error(`[page] ${m.text()}`);
      });
      await page.goto(`${base}?view=${view}&setting=${setting}`);
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 120_000 });
      const file = join(outDir, `${view}-${setting}.png`);
      await page.locator("#pair").screenshot({ path: file });
      const stats = await page.evaluate(() => window.__shotStats);
      results[`${view}-${setting}`] = { view: spec.title, setting, ...stats };
      console.log(`wrote ${file}`);
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
writeFileSync(join(outDir, "shots.json"), JSON.stringify({ generatedBy: "scripts/curve-spike/shots.ts", views: VIEWS, shots: results }, null, 2) + "\n");
