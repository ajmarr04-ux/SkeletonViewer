import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Quick hide, QH-1 (SPEC-quick-hide.md §1, §3, §6, §7): Shift + click hides a
// structure without selecting it (and Shift + drag still pans); undo and redo
// by the keys and by the toast's Undo button; one message per action; axe-core
// on the toast.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

async function open(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  return errors;
}

/** A structure's centre on screen (from the debug hooks). */
async function centreOf(page: Page, id: string) {
  const b = await page.evaluate((i) => window.__viewer!.bone(i), id);
  expect(b, id).not.toBeNull();
  return b!.client;
}

/** A Shift + click at a point: the left button pressed and released in place, Shift held. */
async function shiftClick(page: Page, at: { x: number; y: number }) {
  await page.keyboard.down("Shift");
  await page.mouse.click(at.x, at.y);
  await page.keyboard.up("Shift");
}

const announcer = (page: Page) => page.getByTestId("announcer");
const debug = (page: Page) => page.getByTestId("debug");

test("Shift + click hides a bone without selecting it; Shift + drag still pans", async ({ page }) => {
  const errors = await open(page);
  const femur = await centreOf(page, "femur_left");
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), femur)).toBe("femur_left");
  await shiftClick(page, femur);
  await expect(page).toHaveURL(/hid=femur_left/);
  await expect(debug(page)).toHaveAttribute("data-hidden", "1");
  await expect(page.getByTestId("info-panel")).toHaveCount(0);
  await expect(page).not.toHaveURL(/sel=/);
  await expect(announcer(page)).toHaveText("Hidden: Femur, left. 1 hidden.");
  await expect(page.getByTestId("toast-text")).toHaveText("Hidden: Femur (left)");

  // Shift + click on empty space does nothing (no Back, nothing hidden).
  await page.evaluate(() => window.__viewer!.select("humerus_left"));
  await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "humerus_left");
  const box = (await page.locator("canvas").boundingBox())!;
  const empty = await page.evaluate(() => {
    const c = document.querySelector("canvas")!.getBoundingClientRect();
    for (let fx = 0.95; fx > 0.05; fx -= 0.05) {
      const x = c.left + c.width * fx;
      const y = c.top + c.height * 0.5;
      if (document.elementFromPoint(x, y)?.tagName === "CANVAS" && window.__viewer!.pick(x, y) === null) return { x, y };
    }
    return null;
  });
  expect(empty, "an empty point on the canvas").not.toBeNull();
  await shiftClick(page, empty!);
  await page.waitForTimeout(300);
  await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "humerus_left");
  await expect(debug(page)).toHaveAttribute("data-hidden", "1");

  // Shift + drag pans the view and hides nothing.
  const before = await page.evaluate(() => window.__viewer!.camera());
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.keyboard.down("Shift");
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(start.x + i * 10, start.y + i * 4);
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await expect.poll(async () => JSON.stringify(await page.evaluate(() => window.__viewer!.camera()))).not.toBe(JSON.stringify(before));
  await expect(debug(page)).toHaveAttribute("data-hidden", "1");
  await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "humerus_left");
  expect(errors).toEqual([]);
});

test("a Shift + click on the selection hides it, and the selection steps back as X does", async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => window.__viewer!.select("femur_left"));
  await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "femur_left");
  await shiftClick(page, await centreOf(page, "femur_left"));
  await expect(page.getByTestId("info-panel")).toHaveCount(0);
  await expect(page).toHaveURL(/hid=femur_left/);
  await expect(page).not.toHaveURL(/sel=/);
  expect(errors).toEqual([]);
});

test("undo and redo by the keys; the toast's Undo; Show all is one step", async ({ page }) => {
  const errors = await open(page);
  await shiftClick(page, await centreOf(page, "femur_left"));
  await expect(debug(page)).toHaveAttribute("data-hidden", "1");
  await shiftClick(page, await centreOf(page, "humerus_left"));
  await expect(debug(page)).toHaveAttribute("data-hidden", "2");
  await expect(announcer(page)).toHaveText("Hidden: Humerus, left. 2 hidden.");

  await page.locator("canvas").focus();
  await page.keyboard.press("Control+z");
  await expect(debug(page)).toHaveAttribute("data-hidden", "1");
  await expect(page).toHaveURL(/hid=femur_left(&|$)/);
  await expect(announcer(page)).toHaveText("Undo: Humerus, left shown again.");
  await page.keyboard.press("Control+Shift+z");
  await expect(debug(page)).toHaveAttribute("data-hidden", "2");
  await expect(announcer(page)).toHaveText("Redo: Humerus, left hidden.");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+y");
  await expect(debug(page)).toHaveAttribute("data-hidden", "2");

  // Show all (Shift + X): one step; its toast counts; undone by the toast's button.
  await page.keyboard.press("Shift+X");
  await expect(debug(page)).toHaveAttribute("data-hidden", "0");
  await expect(announcer(page)).toHaveText("All hidden structures shown.");
  await expect(page.getByTestId("toast-text")).toHaveText("2 structures shown");
  await page.getByTestId("toast-undo").click();
  await expect(debug(page)).toHaveAttribute("data-hidden", "2");
  await expect(page).toHaveURL(/hid=femur_left,humerus_left|hid=humerus_left,femur_left/);
  await expect(announcer(page)).toHaveText("Undo: 2 structures hidden again.");
  await expect(page.getByTestId("toast")).toHaveCount(0);

  // Undo all the way, then once more: nothing to undo.
  await page.locator("canvas").focus();
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect(debug(page)).toHaveAttribute("data-hidden", "0");
  await page.keyboard.press("Control+z");
  await expect(announcer(page)).toHaveText("Nothing to undo.");
  expect(errors).toEqual([]);
});

test("the undo keys don't fire while typing in search", async ({ page }) => {
  const errors = await open(page);
  await shiftClick(page, await centreOf(page, "femur_left"));
  await expect(debug(page)).toHaveAttribute("data-hidden", "1");
  await page.keyboard.press("/");
  const search = page.getByRole("combobox");
  await expect(search).toBeFocused();
  await search.fill("tibia");
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(200);
  await expect(debug(page)).toHaveAttribute("data-hidden", "1");
  expect(errors).toEqual([]);
});

test("axe-core on the hide toast", async ({ page }) => {
  const errors = await open(page);
  await shiftClick(page, await centreOf(page, "femur_left"));
  await expect(page.getByTestId("toast-undo")).toBeVisible();
  await page.getByTestId("toast-undo").focus();
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  // The toast goes after 5 s.
  await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 7_000 });
  expect(errors).toEqual([]);
});
