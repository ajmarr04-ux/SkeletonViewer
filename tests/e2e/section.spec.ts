import { expect, test } from "@playwright/test";
import { cutThrough, expectCap } from "./sectionCheck";

// M18 DE (SPEC-organs.md §8, §10): clipping on every batch and the back-face
// caps. The section's UI and picking come in DF; the hooks here are `?debug`'s.

test("a transverse cut through the femur shows its cap; the cap is the femur's (it takes the selection tint)", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // The left thigh: the femur is its only bone, so nothing lies beyond the cut (without a cap: the background).
  await page.goto("./?lod=low&debug&reg=thigh_left");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  const before = await page.evaluate(() => window.__viewer!.section());
  expect(before.plane).toBeNull();
  const at = await cutThrough(page, "femur_left", "t", "superior");
  await expectCap(page, "femur_left", at);
  // Every batch material is clipped: the bones' solid (cap) and ghost, and the outlines.
  const on = await page.evaluate(() => window.__viewer!.section());
  expect(on.plane).not.toBeNull();
  expect(on.clipped.cap).toBeGreaterThanOrEqual(1);
  expect(on.clipped.clip).toBeGreaterThanOrEqual(1);
  expect(on.clipped.outline).toBeGreaterThanOrEqual(3);
  expect(page.url()).toMatch(/reg=thigh_left&cut=t:0\.\d+/);
  // Off again: no plane, and the draw calls are what they were (one batch).
  await page.evaluate(() => window.__viewer!.setSection(null));
  expect((await page.evaluate(() => window.__viewer!.section())).plane).toBeNull();
  expect(page.url()).not.toMatch(/cut=/);
  expect(errors).toEqual([]);
});

test("a coronal cut through the liver with the organs on shows its segments' caps", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("./?lod=low&debug&layers=b:on,o:on");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await expect(page.getByTestId("layers-report").locator("[data-layer=organs]")).toHaveAttribute("data-nodes", /\d+/, { timeout: 120_000 });
  const at = await cutThrough(page, "liver_segment_vii", "c", "anterior");
  await expectCap(page, "liver_segment_vii", at);
});
