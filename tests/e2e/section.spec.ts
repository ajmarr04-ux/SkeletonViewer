import { expect, test } from "@playwright/test";
import { cutThrough, expectCap } from "./sectionCheck";

// M18 DE and DF (SPEC-organs.md §8, §10): clipping on every batch and the
// back-face caps (DE); picking, hover and labels on the kept side, the toolbar
// control, the keys, the announcements and the legend row (DF).

test("a transverse cut through the femur shows its cap; the cap is the femur's (it takes the selection tint)", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // The left thigh: the femur is its only bone, so nothing lies beyond the cut (without a cap: the background).
  await page.goto("./?lod=low&debug&reg=thigh_left");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  const before = await page.evaluate(() => window.__viewer!.section());
  expect(before.plane).toBeNull();
  const at = await cutThrough(page, "femur_left", "t", "superior");
  // A click on the cap picks the structure it belongs to (M18 DF: the ray meets its far wall, on the kept side).
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), at)).toBe("femur_left");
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
  await page.waitForFunction(() => window.__viewer !== undefined);
  await expect(page.getByTestId("layers-report").locator("[data-layer=organs]")).toHaveAttribute("data-nodes", /\d+/, { timeout: 120_000 });
  const at = await cutThrough(page, "liver_segment_vii", "c", "anterior");
  await expectCap(page, "liver_segment_vii", at);
});

type V3 = [number, number, number];
const ready = async (page: import("@playwright/test").Page, url: string) => {
  await page.goto(url);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
};
/** The `t` position whose plane passes through height `y` (from the plane at 0 and at 1). */
async function transverseAt(page: import("@playwright/test").Page, y: number): Promise<number> {
  const [top, bottom] = await page.evaluate(() => {
    const v = window.__viewer!;
    v.setSection("t:0");
    const a = v.section().plane!.constant;
    v.setSection("t:1");
    const b = v.section().plane!.constant;
    v.setSection(null);
    return [a, b];
  });
  // Transverse: normal (0, −1, 0), so the plane is at y = constant.
  return (top - y) / (top - bottom);
}

test("picking and hover ignore the removed side (M18 DF, plan decision 9)", async ({ page }) => {
  test.setTimeout(120_000);
  await ready(page, "./?lod=low&debug&reg=thigh_left");
  const box = (await page.evaluate(() => window.__viewer!.box("femur_left")))!;
  const mid = (box.min[1] + box.max[1]) / 2;
  const span = box.max[1] - box.min[1];
  // Two points inside the femur, a quarter of its length above and below its middle (on the cut faces there).
  const inside = async (y: number): Promise<V3> => {
    await page.evaluate((a) => window.__viewer!.setSection(`t:${a.toFixed(3)}`), await transverseAt(page, y));
    const p = await page.evaluate(() => window.__viewer!.cutPoint("femur_left"));
    expect(p).not.toBeNull();
    return p!;
  };
  const upper = await inside(mid + span / 4);
  const lower = await inside(mid - span / 4);
  // Uncut, seen from the front: both points pick the femur.
  await page.evaluate(() => window.__viewer!.setSection(null));
  await page.evaluate(() => window.__viewer!.frameBone("femur_left", "anterior"));
  await page.mouse.move(2, 2);
  const onScreen = (p: V3) => page.evaluate((q) => window.__viewer!.project(q), p);
  const up = await onScreen(upper);
  const low = await onScreen(lower);
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), up)).toBe("femur_left");
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), low)).toBe("femur_left");
  // Cut through the middle (the upper half removed): the upper point picks nothing, the lower one still the femur.
  await page.evaluate((a) => window.__viewer!.setSection(`t:${a.toFixed(3)}`), await transverseAt(page, mid));
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), up)).toBeNull();
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), low)).toBe("femur_left");
  // Hover follows the same rule.
  await page.mouse.move(up.x, up.y);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.__viewer!.state().hovered)).toBeNull();
  await page.mouse.move(low.x, low.y);
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().hovered)).toBe("femur_left");
  // Flipped (the lower half removed): the other way round.
  await page.evaluate((a) => window.__viewer!.setSection(`t:${a.toFixed(3)}:f`), await transverseAt(page, mid));
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), up)).toBe("femur_left");
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), low)).toBeNull();
});

test("a label whose structure is cut away is hidden; the rest stay on the kept side (M18 DF, plan decision 10)", async ({ page }) => {
  test.setTimeout(120_000);
  await ready(page, "./?lod=low&debug");
  await page.getByTestId("labels-toggle").click();
  await expect(page.getByTestId("labels-toggle")).toHaveAttribute("aria-pressed", "true");
  const labelled = async () => {
    await expect.poll(() => page.evaluate(() => window.__viewer!.labelsAnchored()), { timeout: 30_000 }).toBe(true);
    await page.waitForTimeout(300);
    return page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-label]")].map((el) => el.dataset.label!));
  };
  const before = await labelled();
  // A plane through the middle of the hip bones: the arms, ribs and shoulders removed.
  const y = await page.evaluate(() => {
    const b = window.__viewer!.box("hip_bone_left")!;
    return (b.min[1] + b.max[1]) / 2;
  });
  const boxes = await page.evaluate((ids) => Object.fromEntries(ids.map((i) => [i, window.__viewer!.box(i)])), before);
  const removed = before.filter((i) => boxes[i] && boxes[i]!.min[1] > y);
  expect(removed.length, `labels above the cut before it: ${before.join(", ")}`).toBeGreaterThan(0);
  await page.evaluate((a) => window.__viewer!.setSection(`t:${a.toFixed(3)}`), await transverseAt(page, y));
  const after = await labelled();
  expect(after.length).toBeGreaterThan(0);
  for (const id of after) {
    const b = (await page.evaluate((i) => window.__viewer!.box(i), id))!;
    expect(b.min[1], `${id} is labelled although it lies wholly above the cut`).toBeLessThanOrEqual(y);
  }
  expect(after.filter((i) => removed.includes(i))).toEqual([]);
});

test("the toolbar Section control: modes, slider, Flip, Lock to region, keys, announcements and the legend row (M18 DF)", async ({ page }) => {
  test.setTimeout(120_000);
  await ready(page, "./?lod=low&debug");
  const announcer = page.getByTestId("announcer");
  await page.getByRole("button", { name: "Section", exact: true }).click();
  const panel = page.getByTestId("section-panel");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("section-mode-off")).toBeChecked();
  await expect(panel.getByTestId("section-at")).toBeDisabled();
  await expect(panel.getByTestId("section-flip")).toBeDisabled();
  await expect(panel.getByTestId("section-lock")).toBeDisabled();
  await panel.getByTestId("section-mode-t").check();
  await expect(announcer).toHaveText("Section: transverse, 50 % from the top.");
  await expect(page).toHaveURL(/cut=t:0\.5(&|$)/);
  expect((await page.evaluate(() => window.__viewer!.section())).plane).not.toBeNull();
  await expect(page.getByTestId("legend-key").locator("[data-key=section]")).toHaveText("Section: transverse");
  // The slider: its own value text, the URL replaced (not pushed).
  const length = await page.evaluate(() => history.length);
  const slider = panel.getByTestId("section-at");
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "51 % from the top");
  await expect(panel.getByTestId("section-at-text")).toHaveText("51 % from the top");
  await expect(page).toHaveURL(/cut=t:0\.51(&|$)/);
  expect(await page.evaluate(() => history.length)).toBe(length);
  await panel.getByTestId("section-flip").click();
  await expect(panel.getByTestId("section-flip")).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/cut=t:0\.51:f(&|$)/);
  await expect(announcer).toHaveText("Section flipped: transverse, 51 % from the top.");
  await panel.getByTestId("section-mode-c").check();
  await expect(page).toHaveURL(/cut=c:0\.51:f(&|$)/);
  await expect(page.getByTestId("legend-key").locator("[data-key=section]")).toHaveText("Section: coronal");
  // Match view takes the camera's direction.
  await panel.getByTestId("section-mode-v").check();
  await expect(page).toHaveURL(/cut=v:0\.51:f:/);
  await expect(panel.getByTestId("section-match")).toBeVisible();
  // The keys, with the popover closed: C cycles on to Off.
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await page.locator("canvas").focus();
  await page.keyboard.press("c");
  await expect(announcer).toHaveText("Section off.");
  await expect(page).not.toHaveURL(/cut=/);
  await expect(page.getByTestId("legend")).toBeHidden();
  // From Off, C opens a new section half way (decision 3).
  await page.keyboard.press("c");
  await expect(page).toHaveURL(/cut=t:0\.5(&|$)/);
  await page.keyboard.press(".");
  await expect(page).toHaveURL(/cut=t:0\.52(&|$)/);
  await expect(announcer).toHaveText("Section: transverse, 52 % from the top.");
});

test("Lock to region: the plane moves through the region, or the whole body (M18 DF)", async ({ page }) => {
  test.setTimeout(120_000);
  await ready(page, "./?lod=low&debug&reg=thorax&cut=t:0.5");
  const locked = (await page.evaluate(() => window.__viewer!.section().plane))!;
  await page.getByRole("button", { name: "Section", exact: true }).click();
  const lock = page.getByTestId("section-panel").getByTestId("section-lock");
  await expect(lock).toBeEnabled();
  await expect(lock).toBeChecked();
  await expect(page.getByTestId("section-panel")).toContainText("Lock to Thorax");
  await lock.uncheck();
  await expect(page).toHaveURL(/reg=thorax&cut=t:0\.5&cutlock=0/);
  await expect(page.getByTestId("announcer")).toHaveText("Section through the whole body: transverse, 50 % from the top.");
  const body = (await page.evaluate(() => window.__viewer!.section().plane))!;
  expect(body.constant).not.toBeCloseTo(locked.constant, 3);
});

test("on a phone the Section control is in More (M18 DF)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page, "./?lod=low&debug");
  await page.getByRole("button", { name: "More", exact: true }).click();
  const panel = page.getByTestId("section-panel");
  await expect(panel).toBeVisible();
  await panel.getByTestId("section-mode-s").check();
  await expect(page).toHaveURL(/cut=s:0\.5(&|$)/);
});

test("a screenshot draws the cut as on screen (M18 DF, plan decision 10)", async ({ page }) => {
  test.setTimeout(120_000);
  await ready(page, "./?lod=low&debug&reg=thigh_left");
  const at = await cutThrough(page, "femur_left", "t", "superior");
  await page.waitForTimeout(300);
  const onScreen = await page.evaluate(({ x, y }) => window.__viewer!.pixel(x, y), at);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("screenshot").click()]);
  const png = (await import("node:fs")).readFileSync((await download.path())!);
  const shot = await page.evaluate(
    async ({ b64, x, y }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const canvas = document.querySelector("canvas")!;
      const r = canvas.getBoundingClientRect();
      const scale = img.width / r.width;
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(Math.round((x - r.left) * scale), Math.round((y - r.top) * scale), 1, 1).data;
      return [d[0]!, d[1]!, d[2]!] as [number, number, number];
    },
    { b64: png.toString("base64"), ...at },
  );
  // The cap, not the background beyond the hollow cut.
  expect(Math.hypot(shot[0] - onScreen[0], shot[1] - onScreen[1], shot[2] - onScreen[2]), `screenshot ${shot} vs screen ${onScreen}`).toBeLessThan(12);
  expect(Math.hypot(shot[0] - 0x1d, shot[1] - 0x21, shot[2] - 0x26)).toBeGreaterThan(40);
});

// M18 DG (plan decisions 11 and 12).

test("the Thorax in section preset: organs on, bones and muscles ghosted, the thorax focused and cut coronally, as one action (M18 DG)", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page, "./?lod=low&debug");
  const direct = page.getByRole("button", { name: "Layers", exact: true });
  if (await direct.isVisible()) await direct.click();
  else await page.getByRole("button", { name: "More", exact: true }).click();
  const preset = page.getByTestId("layers-preset-thorax-section");
  await expect(preset).toHaveText("Thorax in section");
  await expect(preset).toHaveAttribute("aria-pressed", "false");
  await preset.click();
  await expect(page).toHaveURL(/layers=b:ghost,c:off,l:off,m:ghost/);
  await expect(page).toHaveURL(/o:on/);
  await expect(page).toHaveURL(/reg=thorax&cut=c:0\.5(&|$)/);
  await expect(preset).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("announcer")).toHaveText(/^Thorax in section: organs on, bones and muscles ghosted, the thorax cut coronally\./);
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().reg)).toBe("thorax");
  expect(await page.evaluate(() => window.__viewer!.section().plane !== null)).toBe(true);
  // The organs load and a lobe of the left lung is drawn solid among the ghosted bones and muscles.
  await expect.poll(() => page.evaluate(() => window.__viewer!.solidNow("inferior_lobe_lung_left")), { timeout: 120_000 }).toBe(true);
  // Back leaves the region (the section stays): the preset no longer holds.
  await page.goBack();
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().reg)).toBeNull();
  await expect(page).toHaveURL(/cut=c:0\.5/);
  await expect(preset).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("a transverse cut through the abdomen at the liver: the first click on the cut liver selects the liver, the second its segment (M18 DG, spec §10)", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page, "./?lod=low&debug&layers=b:on,o:on");
  await expect(page.getByTestId("layers-report").locator("[data-layer=organs]")).toHaveAttribute("data-nodes", /\d+/, { timeout: 120_000 });
  // Transverse through the middle of segment VII, looked at from above: the liver's cut face. The point is the
  // mean of the segment's cut edges, which may fall on a neighbouring segment's face: the segment is the one picked there.
  const at = await cutThrough(page, "liver_segment_vii", "t", "superior");
  expect(page.url()).toMatch(/cut=t:0\.\d+/);
  const SEGMENT = (await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), at)) ?? "";
  expect(SEGMENT).toMatch(/^liver_segment_[iv]+$/);
  const panel = page.getByTestId("info-panel");
  // Nested selection (M9): the organ first. The liver has no mesh of its own, so the panel and the URL say it.
  await page.mouse.click(at.x, at.y);
  await expect(panel).toHaveAttribute("data-id", "liver");
  await expect(page).toHaveURL(/sel=liver(&|$)/);
  // Then the segment (past the double-tap window, which would re-centre instead).
  await page.waitForTimeout(500);
  await page.mouse.click(at.x, at.y);
  await expect(panel).toHaveAttribute("data-id", SEGMENT);
  await expect(page).toHaveURL(new RegExp(`sel=${SEGMENT}(&|$)`));
  // The section held throughout.
  expect(page.url()).toMatch(/cut=t:0\.\d+/);
  expect(errors).toEqual([]);
});
