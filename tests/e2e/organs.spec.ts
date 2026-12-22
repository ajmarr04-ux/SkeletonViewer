import { expect, test, type Page } from "@playwright/test";
import softIds from "../../content/soft-ids.json" with { type: "json" };
import organIds from "../../content/organ-ids.json" with { type: "json" };

// M17 session DC: the organ flow of SPEC-organs.md §10 (the section part is M18's).
// Organs On → click a lobe → the lung is selected → click again → the lobe →
// Show connections → Show neighbours (the diaphragm and ribs appear, with bones
// and muscles On) → Back ×3. The lobe is clicked with only the organs drawn, as
// solid ribs and muscles cover it from every side; bones and muscles are then
// turned On, which changes no history.

const meshes = (rows: { layer: string; meshAvailable: boolean }[], layer: string) => rows.filter((e) => e.layer === layer && e.meshAvailable).length;
const MUSCLE_MESHES = meshes(softIds as { layer: string; meshAvailable: boolean }[], "muscles");
const ORGAN_MESHES = meshes(organIds as { layer: string; meshAvailable: boolean }[], "organs");
const LOBE = "inferior_lobe_lung_left";
const LUNG = "lung_left";

const panel = (page: Page) => page.getByTestId("info-panel");
const report = (page: Page) => page.getByTestId("layers-report");
const solid = (page: Page, ids: string[]) =>
  page.evaluate((list) => Object.fromEntries(list.map((id) => [id, window.__viewer!.solidNow(id)])), ids);

async function openLayers(page: Page) {
  const direct = page.getByRole("button", { name: "Layers", exact: true });
  if (await direct.isVisible()) await direct.click();
  else await page.getByRole("button", { name: "More", exact: true }).click();
  await expect(page.getByTestId("layers-panel")).toBeVisible();
}

test("organs: lobe click → lung → lobe → Show connections → Show neighbours → Back ×3", async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug&layers=b:off,o:on");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  await expect(report(page).locator("[data-layer=organs]")).toHaveAttribute("data-nodes", String(ORGAN_MESHES), { timeout: 120_000 });

  // A point on the lobe, seen from behind (from the front the superior lobe covers its centre), that a click really picks.
  expect(await page.evaluate((id) => window.__viewer!.frameBone(id, "posterior"), LOBE)).toBe(true);
  await page.mouse.move(5, 400);
  const at = (await page.evaluate((id) => window.__viewer!.bone(id), LOBE))!.client;
  await expect.poll(() => page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), at)).toBe(LOBE);

  // First click: the whole lung (the lobe's organ).
  await page.mouse.click(at.x, at.y);
  await expect(panel(page)).toHaveAttribute("data-id", LUNG);
  await expect(page).toHaveURL(new RegExp(`sel=${LUNG}(&|$)`));
  // Second click: the lobe.
  await page.mouse.move(at.x + 1, at.y);
  await page.mouse.click(at.x, at.y);
  await expect(panel(page)).toHaveAttribute("data-id", LOBE);
  await expect(page).toHaveURL(new RegExp(`sel=${LOBE}(&|$)`));

  // Bones and muscles On: no history entry.
  const length = await page.evaluate(() => history.length);
  await openLayers(page);
  await page.getByTestId("layer-bones-on").check();
  await page.getByTestId("layer-muscles-on").check();
  await page.keyboard.press("Escape");
  await expect(report(page).locator("[data-layer=muscles]")).toHaveAttribute("data-nodes", String(MUSCLE_MESHES), { timeout: 120_000 });
  expect(await page.evaluate(() => history.length)).toBe(length);

  // Show connections: the lung (drawn as its lobes; it has no mesh of its own) and the other lobe; no neighbour yet.
  const related = panel(page).getByTestId("show-related");
  await expect(related).toHaveText("Show connections");
  await related.click();
  await expect(page).toHaveURL(/tier=1/);
  await expect.poll(() => solid(page, [LOBE, "superior_lobe_lung_left", "diaphragm", "rib_7_left"])).toEqual({
    [LOBE]: true,
    superior_lobe_lung_left: true,
    diaphragm: false,
    rib_7_left: false,
  });

  // Show neighbours: what the lobe lies against, on every layer that is On: the diaphragm and ribs appear.
  const neighbours = panel(page).getByTestId("expand-region");
  await expect(neighbours).toHaveText("Show neighbours");
  await neighbours.click();
  await expect(page).toHaveURL(/tier=2/);
  await expect.poll(() => solid(page, [LOBE, "diaphragm", "rib_6_left", "rib_7_left", "rib_8_left", "femur_left"])).toEqual({
    [LOBE]: true,
    diaphragm: true,
    rib_6_left: true,
    rib_7_left: true,
    rib_8_left: true,
    femur_left: false,
  });

  // Back ×3: neighbours → connections → the lobe → the lung.
  await page.goBack();
  await expect(page).toHaveURL(/tier=1/);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`sel=${LOBE}(&|$)`));
  await expect(page).not.toHaveURL(/tier=/);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`sel=${LUNG}(&|$)`));
  await expect(panel(page)).toHaveAttribute("data-id", LUNG);
  expect(errors).toEqual([]);
});
