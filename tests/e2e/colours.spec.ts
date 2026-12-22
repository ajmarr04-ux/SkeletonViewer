// M20 DN: per-structure colours on the organs layer. Each structure is drawn in
// its own colour from the layer's content chunk (solid and ghost batches), the
// Settings choice "Organ colours: Natural / Uniform" repaints the layer and is
// kept in localStorage (not the URL), and the colour key shows a strip.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const table = JSON.parse(readFileSync(new URL("../../content/organs/colours.json", import.meta.url), "utf8")) as {
  swatches: Record<string, { hex: string }>;
  ids: Record<string, string>;
};
const hex = (id: string) => table.swatches[table.ids[id]!]!.hex;
const UNIFORM = "#bea5a5";

async function organsReady(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  await expect(page.getByTestId("layers-report").locator("[data-layer=organs]")).toHaveAttribute("data-nodes", /\d+/, { timeout: 120_000 });
}
const drawn = (page: Page, id: string, ghost = false) => page.evaluate(({ id, ghost }) => window.__viewer!.drawnColour(id, ghost), { id, ghost });

/** Within one 8-bit step a channel (the float instance colour times the material, rounded). */
function near(a: string | null, b: string): boolean {
  if (a === null) return false;
  const ch = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return ch(a).every((x, i) => Math.abs(x - ch(b)[i]!) <= 1);
}

test("the organs are drawn in their natural colours, solid and ghosted; Uniform repaints them and is remembered", async ({ page }) => {
  test.setTimeout(240_000);
  await organsReady(page, "./?lod=low&debug&layers=b:on,o:on");
  // Every liver segment shares the liver's swatch; the lungs' lobes the lung's; the stomach and gallbladder their own.
  for (const id of ["liver_segment_iv", "liver_segment_vii"]) expect(near(await drawn(page, id), hex("liver")), id).toBe(true);
  expect(near(await drawn(page, "superior_lobe_lung_left"), hex("lung_left"))).toBe(true);
  expect(near(await drawn(page, "stomach"), hex("stomach"))).toBe(true);
  expect(near(await drawn(page, "gallbladder"), hex("gallbladder"))).toBe(true);
  // The colour key: "Organs: natural colours" with a strip.
  const chip = page.getByTestId("legend-key").locator("[data-key=layer-organs]");
  await expect(chip).toContainText("Organs: natural colours");
  await expect(chip.locator(".legend-swatch-strip")).toHaveAttribute("data-strip", /#[0-9a-f]{6}(,#[0-9a-f]{6})+/);

  // Settings → Organ colours: Uniform.
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("colours-organs").getByRole("radio", { name: /Uniform/ }).check();
  await expect.poll(() => drawn(page, "stomach")).toBe(UNIFORM);
  expect(await drawn(page, "liver_segment_iv")).toBe(UNIFORM);
  await expect(chip).toHaveText("Organs");
  expect(page.url()).not.toMatch(/colour|uniform/);
  expect(await page.evaluate(() => window.localStorage.getItem("skeleton-viewer:uniform-colours"))).toBe("organs");

  // Reloaded: still Uniform; the ghosts too.
  await organsReady(page, "./?lod=low&debug&layers=b:on,o:ghost");
  expect(await drawn(page, "stomach", true)).toBe(UNIFORM);
  // Natural again: the ghost batch carries each structure's colour.
  await page.evaluate(() => window.localStorage.removeItem("skeleton-viewer:uniform-colours"));
  await organsReady(page, "./?lod=low&debug&layers=b:on,o:ghost");
  expect(near(await drawn(page, "stomach", true), hex("stomach"))).toBe(true);
  expect(near(await drawn(page, "liver_segment_iv", true), hex("liver"))).toBe(true);
});

test("the membranes: the omenta fatty yellow, the serous membranes the layer blue; Uniform draws all blue (M20 DP)", async ({ page }) => {
  test.setTimeout(180_000);
  const membranes = JSON.parse(readFileSync(new URL("../../content/membranes/colours.json", import.meta.url), "utf8")) as typeof table;
  await page.goto("./?lod=low&debug&layers=b:on,p:on");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  await expect(page.getByTestId("layers-report").locator("[data-layer=membranes]")).toHaveAttribute("data-nodes", /\d+/, { timeout: 120_000 });
  const blue = membranes.swatches.serosa!.hex;
  expect(near(await drawn(page, "greater_omentum"), membranes.swatches[membranes.ids.greater_omentum!]!.hex)).toBe(true);
  expect(near(await drawn(page, "lesser_omentum"), membranes.swatches.omentum!.hex)).toBe(true);
  expect(near(await drawn(page, "pleura"), blue)).toBe(true);
  await expect(page.getByTestId("legend-key").locator("[data-key=layer-membranes]")).toContainText("Membranes: natural colours");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("colours-membranes").getByRole("radio", { name: /Uniform/ }).check();
  await expect.poll(() => drawn(page, "greater_omentum")).toBe(blue);
});
