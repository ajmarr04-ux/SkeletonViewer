/**
 * Drawn-nerve pilot: renders `views.ts` to docs/batches/ER/ (pixel ratio 2), after `export_nerves.py` and `route.ts`.
 *
 *   npx tsx src/systems/nervous/mapping/pilot/shots.ts [key…]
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
const out = join(repo, "docs/batches/ER");
mkdirSync(out, { recursive: true });
const server = await createServer({
  root: here,
  configFile: false,
  logLevel: "warn",
  plugins: [react(), { name: "pilot-data", configureServer: (s) => void s.middlewares.use("/data", (req, res) => void res.end(readFileSync(join(repo, ".cache/nerve-pilot", basename(req.url!)))) ) }],
  server: { port: 4193, strictPort: false, fs: { allow: [repo] } },
});
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const keys = process.argv.slice(2);
  const all = keys.length ? keys : Object.keys(SHOTS);
  const draw = async (key: string) => {
    const page = await browser.newPage({ viewport: { width: 1300, height: 780 }, deviceScaleFactor: 2 });
    page.on("console", (m) => m.type() === "error" && console.error(`[page] ${m.text()}`));
    page.on("pageerror", (e) => console.error(`[page] ${e.message}`));
    await page.goto(`${server.resolvedUrls!.local[0]}?shot=${key}`);
    await page.waitForFunction(() => ((window as unknown as { ready?: number }).ready ?? 0) >= 2, null, { timeout: 60_000 });
    await page.locator("#row").screenshot({ path: join(out, `${key}.png`) });
    console.log(`wrote docs/batches/ER/${key}.png`);
    await page.close();
  };
  for (let i = 0; i < all.length; i += 3) await Promise.all(all.slice(i, i + 3).map(draw));
} finally {
  await browser.close();
  await server.close();
}
