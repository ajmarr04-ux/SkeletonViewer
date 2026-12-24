/**
 * The neuraxis mapping's pictures: renders `views.ts` (pixel ratio 2) to docs/batches/FD/, after `trial_join.py --shots`,
 * and the sections (`data: "geometry"`) to docs/batches/FE/, after `measure_holes.py`.
 *
 *   npx tsx src/systems/nervous/mapping/neuraxis/shots.ts [key…]
 */
import { mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { chromium } from "playwright";
import { createServer } from "vite";
import { SHOTS } from "./views";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../../../..");
const outOf = (key: string) => `docs/batches/${SHOTS[key]!.data ? "FE" : "FD"}`;
for (const key of Object.keys(SHOTS)) mkdirSync(join(repo, outOf(key)), { recursive: true });
const server = await createServer({
  root: here,
  configFile: false,
  logLevel: "warn",
  plugins: [react(), { name: "neuraxis-data", configureServer: (s) => void s.middlewares.use("/data", (req, res) => void res.end(readFileSync(join(repo, ".cache/neuraxis-shots", basename(req.url!)))) ) }],
  server: { port: 4194, strictPort: false, fs: { allow: [repo] } },
});
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const keys = process.argv.slice(2);
  const all = keys.length ? keys : Object.keys(SHOTS);
  const draw = async (key: string) => {
    const page = await browser.newPage({ viewport: { width: 1960, height: 500 }, deviceScaleFactor: 2 });
    page.on("console", (m) => m.type() === "error" && console.error(`[page] ${m.text()}`));
    page.on("pageerror", (e) => console.error(`[page] ${e.message}`));
    await page.goto(`${server.resolvedUrls!.local[0]}?shot=${key}`);
    await page.waitForFunction((n) => ((window as unknown as { ready?: number }).ready ?? 0) >= n, SHOTS[key]!.panes.length, { timeout: 60_000 });
    await page.locator("#row").screenshot({ path: join(repo, outOf(key), `${key}.png`) });
    console.log(`wrote ${outOf(key)}/${key}.png`);
    await page.close();
  };
  for (let i = 0; i < all.length; i += 4) await Promise.all(all.slice(i, i + 4).map(draw));
} finally {
  await browser.close();
  await server.close();
}
