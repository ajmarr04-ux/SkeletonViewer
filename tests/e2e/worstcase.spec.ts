import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { LAYER_IDS, LAZY_LAYERS, layerDescriptor } from "../../src/systems/registry";

// M22 EL (SPEC-circulatory.md §10): the worst-case draw-call measurement.
// Every registered layer On, a transverse section, and in turn the heaviest
// selections the milestone adds: a muscle at tier 2 with its antagonists
// tinted, the aorta at tier 2, and the heart (up to 17 part outlines). Each
// view stays under 20 draw calls, and the aorta's tier 2 is drawn inside it.

const EVERY_ON = `layers=${LAYER_IDS.map((id) => `${layerDescriptor(id).code}:on`).join(",")}`;
const NODES = Object.fromEntries(
  LAZY_LAYERS.map((l) => {
    const m = JSON.parse(readFileSync(new URL(`../../assets/build/manifest-${l}.json`, import.meta.url), "utf8")) as { objects: object };
    return [l, Object.keys(m.objects).length];
  }),
);

async function view(page: Page, query: string) {
  await page.goto(`./?lod=low&debug&${EVERY_ON}&cut=t:0.5${query}`);
  const debug = page.getByTestId("debug");
  await expect(debug).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  const report = page.getByTestId("layers-report");
  for (const l of LAZY_LAYERS) await expect(report.locator(`[data-layer=${l}]`)).toHaveAttribute("data-nodes", String(NODES[l]), { timeout: 180_000 });
  await page.mouse.move(5, 400); // no hover outline from a stray pointer
  return debug;
}

/** Draw calls once they hold for half a second (patches, outlines and tints settle after the layers). */
async function steadyDrawCalls(page: Page): Promise<number> {
  const debug = page.getByTestId("debug");
  let last = -1;
  let same = 0;
  for (let i = 0; i < 60 && same < 5; i++) {
    const n = Number(await debug.getAttribute("data-draw-calls"));
    same = n === last ? same + 1 : 0;
    last = n;
    await page.waitForTimeout(100);
  }
  return last;
}

test("worst case: every layer On with a section, a muscle at tier 2 with antagonists, the aorta at tier 2, the heart, a nerve: under 20 draw calls", async ({ page }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const results: Record<string, number> = {};

  await view(page, "");
  results["every layer, section"] = await steadyDrawCalls(page);

  const muscle = await view(page, "&sel=flexor_carpi_radialis_left&tier=2&ant=1");
  await expect(muscle).toHaveAttribute("data-focus", "flexor_carpi_radialis_left");
  await expect(page).toHaveURL(/tier=2&ant=1/);
  results["+ muscle tier 2, antagonists"] = await steadyDrawCalls(page);

  const aorta = await view(page, "&sel=thoracic_aorta&tier=2");
  await expect(aorta).toHaveAttribute("data-focus", "thoracic_aorta");
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().tier)).toBe(2);
  // The tier-2 set is drawn: the aorta and more than its tier-1 neighbours solid on the arteries layer.
  await expect.poll(async () => /arteries:(\d+)\//.exec((await aorta.getAttribute("data-layer-counts")) ?? "")?.[1] ?? "0").not.toBe("0");
  expect(await page.evaluate(() => window.__viewer!.solidNow("thoracic_aorta"))).toBe(true);
  results["+ aorta tier 2"] = await steadyDrawCalls(page);

  const heart = await view(page, "&sel=heart");
  await expect(heart).toHaveAttribute("data-focus", "heart");
  // Every part with a mesh outlined (the selection hull plus one multi-outline for the rest).
  await expect.poll(async () => ((await heart.getAttribute("data-outlines-selected")) ?? "").split(",").filter(Boolean).length).toBe(NODES.heart);
  results["+ heart selected"] = await steadyDrawCalls(page);

  // M24 EV: a nerve selected, with its hull (no tiers until M25).
  const nerve = await view(page, "&sel=sciatic_nerve_left");
  await expect(nerve).toHaveAttribute("data-focus", "sciatic_nerve_left");
  results["+ a nerve selected"] = await steadyDrawCalls(page);

  console.log("worst-case draw calls (low, every layer On, cut=t:0.5):", JSON.stringify(results));
  for (const [name, n] of Object.entries(results)) {
    expect(n, name).toBeGreaterThan(0);
    expect(n, name).toBeLessThan(20);
  }
  expect(errors).toEqual([]);
});
