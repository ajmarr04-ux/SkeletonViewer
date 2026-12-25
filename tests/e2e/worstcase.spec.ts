import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { LAYER_IDS, LAZY_LAYERS, layerDescriptor } from "../../src/systems/registry";

// M22 EL (SPEC-circulatory.md §10): the worst-case draw-call measurement.
// Every registered layer On, a transverse section, and in turn the heaviest
// selections the milestone adds: a muscle at tier 2 with its antagonists
// tinted, the aorta at tier 2, and the heart (up to 17 part outlines). Each
// view stays under 20 draw calls, and the aorta's tier 2 is drawn inside it.

const EVERY_ON = `layers=${LAYER_IDS.map((id) => `${layerDescriptor(id).code}:on`).join(",")}`;
const OBJECTS = Object.fromEntries(
  LAZY_LAYERS.map((l) => {
    const m = JSON.parse(readFileSync(new URL(`../../assets/build/manifest-${l}.json`, import.meta.url), "utf8")) as { objects: object };
    return [l, m.objects];
  }),
);
const NODES = Object.fromEntries(LAZY_LAYERS.map((l) => [l, Object.keys(OBJECTS[l]!).length]));
/** The lazy layer whose model holds a structure. */
const layerOf = (id: string) => LAZY_LAYERS.find((l) => id in OBJECTS[l]!);

async function view(page: Page, query: string, layers = EVERY_ON) {
  await page.goto(`./?lod=low&debug&${layers}&cut=t:0.5${query}`);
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

/** Print each view's draw calls, and hold each under the limit. */
function report(title: string, results: Record<string, number>) {
  console.log(title, JSON.stringify(results));
  for (const [name, n] of Object.entries(results)) {
    expect(n, name).toBeGreaterThan(0);
    expect(n, name).toBeLessThan(20);
  }
}

test("worst case: every layer On with a section, a muscle at tier 2 with antagonists, the aorta at tier 2, the heart: under 20 draw calls", async ({ page }) => {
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

  report("worst-case draw calls (low, every layer On, cut=t:0.5):", results);
  expect(errors).toEqual([]);
});

// M24 EV a nerve selected; M25 FC (SPEC-nervous.md §5.2) the widest nerve
// territories. The brachial plexus is one ID (its roots) on each side. The lumbar
// and sacral plexuses have no ID of their own: the sciatic nerve is the sacral
// one's largest branch, and the anterior roots reach every plexus at once.
// M26 FG: the brain, spinal cord, eye and ear On as well (EVERY_ON has every registered layer), one of them selected and cut.
test("worst case: the white matter of the brain and the dura of the cord selected, every layer On with a section: under 20 draw calls", async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const results: Record<string, number> = {};
  for (const id of ["white_matter_of_cerebral_hemisphere_left", "spinal_dura_mater"]) {
    const debug = await view(page, `&sel=${id}`);
    await expect(debug).toHaveAttribute("data-focus", id);
    results[id] = await steadyDrawCalls(page);
  }
  report("brain and cord, draw calls (low, every layer On, cut=t:0.5):", results);
  expect(errors).toEqual([]);
});

test("worst case: the brachial plexus, the sciatic nerve and all the anterior roots at tier 2, every layer On with a section: under 20 draw calls", async ({ page }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const results: Record<string, number> = {};
  const territories = [
    ["sciatic_nerve_left", 0, []],
    ["roots_of_brachial_plexus_left", 2, ["ulnar_nerve_left", "biceps_brachii_long_head_left"]],
    ["sciatic_nerve_left", 2, ["deep_fibular_nerve_left", "soleus_left"]],
    ["anterior_roots_of_spinal_nerves_left", 2, ["ulnar_nerve_left", "tibial_nerve_left", "soleus_left"]],
  ] as const;
  for (const [id, tier, reached] of territories) {
    const debug = await view(page, `&sel=${id}&tier=${tier}`);
    await expect(debug).toHaveAttribute("data-focus", id);
    await expect.poll(() => page.evaluate(() => window.__viewer!.state().tier)).toBe(tier);
    // The territory is drawn: branches and muscles far down its tree.
    for (const far of reached) await expect.poll(() => page.evaluate((x) => window.__viewer!.solidNow(x), far), { message: `${id}: ${far}`, timeout: 60_000 }).toBe(true);
    results[`${id} tier ${tier}`] = await steadyDrawCalls(page);
  }
  report("nerve territories, draw calls (low, every layer On, cut=t:0.5):", results);
  expect(errors).toEqual([]);
});

// M26 FJ (SPEC-nervous.md §10): the spec's full case, the brain's layer ghosted
// under a muscle at tier 2 with its antagonists and under a nerve at tier 2;
// and the brain ghosted with nothing selected.
test("worst case: the brain ghosted, a muscle at tier 2 with antagonists and a nerve at tier 2, every other layer On with a section: under 20 draw calls", async ({ page }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const results: Record<string, number> = {};
  const ghosted = `layers=${LAYER_IDS.map((id) => `${layerDescriptor(id).code}:${id === layerOf("pons") ? "ghost" : "on"}`).join(",")}`;
  for (const [name, query, focus] of [
    ["the brain ghosted", "", ""],
    ["+ muscle tier 2, antagonists", "&sel=flexor_carpi_radialis_left&tier=2&ant=1", "flexor_carpi_radialis_left"],
    ["+ nerve tier 2 (sciatic)", "&sel=sciatic_nerve_left&tier=2", "sciatic_nerve_left"],
    ["+ nerve tier 2 (facial, from the pons)", "&sel=facial_nerve_left&tier=2", "facial_nerve_left"],
  ] as const) {
    const debug = await view(page, query, ghosted);
    if (focus) {
      await expect(debug).toHaveAttribute("data-focus", focus);
      await expect.poll(() => page.evaluate(() => window.__viewer!.state().tier)).toBe(2);
    }
    results[name] = await steadyDrawCalls(page);
  }
  report("the brain ghosted, draw calls (low, every other layer On, cut=t:0.5):", results);
  expect(errors).toEqual([]);
});
