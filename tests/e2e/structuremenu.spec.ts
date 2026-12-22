import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Quick hide, QH-2 (SPEC-quick-hide.md §2, §7): the structure menu. A right
// click opens it on a structure (and a right drag still pans); its items; Show
// only this, then Back; Shift + F10 from the keyboard; the empty-space menu; a
// long press on a touch screen (and a one-finger drag still orbits); axe-core.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

async function open(page: Page, query = "") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`./?lod=low&debug${query}`);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  return errors;
}
async function centreOf(page: Page, id: string) {
  const b = await page.evaluate((i) => window.__viewer!.bone(i), id);
  expect(b, id).not.toBeNull();
  return b!.client;
}
/** A point on the canvas itself (no panel over it) where nothing would be picked. */
async function emptyPoint(page: Page) {
  const p = await page.evaluate(() => {
    const c = document.querySelector("canvas")!.getBoundingClientRect();
    for (let fx = 0.95; fx > 0.05; fx -= 0.05)
      for (const fy of [0.15, 0.5, 0.85]) {
        const x = c.left + c.width * fx;
        const y = c.top + c.height * fy;
        if (document.elementFromPoint(x, y)?.tagName === "CANVAS" && window.__viewer!.pick(x, y) === null) return { x, y };
      }
    return null;
  });
  expect(p, "an empty point on the canvas").not.toBeNull();
  return p!;
}
const camera = (page: Page) => page.evaluate(() => JSON.stringify(window.__viewer!.camera()));
const menu = (page: Page) => page.getByTestId("structure-menu");
const items = (page: Page) => menu(page).getByRole("menuitem");
const announcer = (page: Page) => page.getByTestId("announcer");

async function axe(page: Page, what: string) {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    `axe: ${what}`,
  ).toEqual([]);
}

test("a right click opens the menu on a structure; its items; Hide; a right drag still pans", async ({ page }) => {
  const errors = await open(page);
  const femur = await centreOf(page, "femur_left");
  await page.mouse.click(femur.x, femur.y, { button: "right" });
  await expect(menu(page)).toBeVisible();
  await expect(menu(page)).toHaveAttribute("data-id", "femur_left");
  await expect(page.getByRole("menu", { name: "Femur (left)" })).toBeVisible();
  await expect(items(page)).toHaveText([/^Select$/, /^Hide/, /^Show only this$/, /^Show related$/, /^Turn off the Bones layer$/]);
  // Focus is on the first item; the arrows walk the items.
  await expect(items(page).first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(items(page).nth(1)).toBeFocused();
  await axe(page, "the structure menu");
  // Hide = Shift + click: hidden, one undo step, the menu closed.
  await page.keyboard.press("Enter");
  await expect(menu(page)).toHaveCount(0);
  await expect(page).toHaveURL(/hid=femur_left/);
  await expect(announcer(page)).toHaveText("Hidden: Femur, left. 1 hidden.");
  // Nothing selected by the right click.
  await expect(page.getByTestId("info-panel")).toHaveCount(0);

  // A right drag pans and opens nothing.
  const box = (await page.locator("canvas").boundingBox())!;
  const before = await camera(page);
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down({ button: "right" });
  for (let i = 1; i <= 8; i++) await page.mouse.move(start.x + i * 10, start.y + i * 3);
  await page.mouse.up({ button: "right" });
  await expect.poll(() => camera(page)).not.toBe(before);
  await page.waitForTimeout(200);
  await expect(menu(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Select and Show only this, then Back; Esc closes and gives focus back; Ctrl + click opens it too", async ({ page }) => {
  const errors = await open(page);
  const femur = await centreOf(page, "femur_left");
  await page.locator("canvas").focus();
  await page.mouse.click(femur.x, femur.y, { button: "right" });
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);
  await expect(page.locator("canvas")).toBeFocused();

  // Select = a plain click.
  await page.keyboard.down("Control");
  await page.mouse.click(femur.x, femur.y);
  await page.keyboard.up("Control");
  await expect(menu(page)).toBeVisible();
  await menu(page).getByRole("menuitem", { name: "Select" }).click();
  await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "femur_left");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("info-panel")).toHaveCount(0);

  // Show only this: selected, the others hidden (not ghosted); Back leaves it.
  await page.mouse.click(femur.x, femur.y, { button: "right" });
  await menu(page).getByRole("menuitem", { name: "Show only this" }).click();
  await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "femur_left");
  await expect(page).toHaveURL(/sel=femur_left/);
  await expect(page).toHaveURL(/ghost=0/);
  await expect(page).not.toHaveURL(/hid=/);
  await expect(announcer(page)).toHaveText("Showing only Femur, left.");
  await page.goBack();
  await expect(page.getByTestId("info-panel")).toHaveCount(0);
  await expect(page).not.toHaveURL(/sel=/);
  expect(errors).toEqual([]);
});

test("Show related goes to tier 1; Turn off the layer; the empty-space menu: Show all hidden, Undo hide, Reset view", async ({ page }) => {
  const errors = await open(page);
  const femur = await centreOf(page, "femur_left");
  await page.mouse.click(femur.x, femur.y, { button: "right" });
  await menu(page).getByRole("menuitem", { name: "Show related" }).click();
  await expect(page).toHaveURL(/sel=femur_left&tier=1/);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");

  // Hide two bones, then the empty-space menu.
  for (const id of ["femur_left", "humerus_left"]) {
    const at = await centreOf(page, id);
    await page.keyboard.down("Shift");
    await page.mouse.click(at.x, at.y);
    await page.keyboard.up("Shift");
  }
  await expect(page.getByTestId("debug")).toHaveAttribute("data-hidden", "2");
  const empty = await emptyPoint(page);
  await page.mouse.click(empty.x, empty.y, { button: "right" });
  await expect(menu(page)).toHaveAttribute("data-id", "");
  await expect(page.getByRole("menu", { name: "View" })).toBeVisible();
  await expect(items(page)).toHaveText([/^Show all hidden \(2\)/, /^Undo hide/, /^Reset view/]);
  await axe(page, "the empty-space menu");
  await menu(page).getByRole("menuitem", { name: /Undo hide/ }).click();
  await expect(page.getByTestId("debug")).toHaveAttribute("data-hidden", "1");
  await page.mouse.click(empty.x, empty.y, { button: "right" });
  await menu(page).getByRole("menuitem", { name: /Show all hidden \(1\)/ }).click();
  await expect(page.getByTestId("debug")).toHaveAttribute("data-hidden", "0");
  // With nothing to undo… there is (Show all is a step); undo it, then twice more: Undo hide is disabled with its reason.
  await page.locator("canvas").focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Control+z");
  await page.mouse.click(empty.x, empty.y, { button: "right" });
  await expect(menu(page).getByRole("menuitem", { name: /Undo hide/ })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");

  // Turn off the layer: the bones Off.
  await page.mouse.click(femur.x, femur.y, { button: "right" });
  await menu(page).getByRole("menuitem", { name: "Turn off the Bones layer" }).click();
  await expect(page).toHaveURL(/layers=b:off/);
  expect(errors).toEqual([]);
});

test("Shift + F10 opens it on the selection from the keyboard; the menu closes on an orbit", async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => window.__viewer!.select("femur_left"));
  await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "femur_left");
  await page.locator("canvas").focus();
  await page.keyboard.press("Shift+F10");
  await expect(menu(page)).toHaveAttribute("data-id", "femur_left");
  await expect(items(page).first()).toBeFocused();
  await page.keyboard.press("End");
  await expect(items(page).last()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("canvas")).toBeFocused();
  // Nothing selected: the view's menu.
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("info-panel")).toHaveCount(0);
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menu", { name: "View" })).toBeVisible();
  // A left drag (an orbit) closes it.
  const box = (await page.locator("canvas").boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 3 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(start.x + i * 12, start.y);
  await page.mouse.up();
  await expect(menu(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe("touch", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** A real touch through CDP: down, held `ms`, moved by `dx` in steps, up. */
  async function touch(page: Page, at: { x: number; y: number }, ms: number, dx = 0) {
    const cdp = await page.context().newCDPSession(page);
    const point = (x: number) => [{ x, y: at.y, id: 1 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(at.x) });
    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      await page.waitForTimeout(ms / steps);
      if (dx !== 0) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: point(at.x + (dx * i) / steps) });
    }
    return async () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }

  test("a long press opens the menu without moving the view; a one-finger drag still orbits", async ({ page }) => {
    const errors = await open(page);
    // A bone on screen near the middle, so the press is well inside the canvas.
    const femur = await centreOf(page, "femur_left");
    const before = await camera(page);
    const release = await touch(page, femur, 800);
    await expect(menu(page)).toBeVisible();
    await expect(menu(page)).toHaveAttribute("data-id", "femur_left");
    await release();
    await page.waitForTimeout(500);
    // Still open after the finger lifts, and the view where it was: no orbit, no inertia.
    await expect(menu(page)).toBeVisible();
    expect(await camera(page)).toBe(before);
    await expect(page.getByTestId("info-panel")).toHaveCount(0);
    await axe(page, "the structure menu on a phone");
    await menu(page).getByRole("menuitem", { name: /^Hide/ }).click();
    await expect(page).toHaveURL(/hid=femur_left/);

    // A one-finger drag orbits, and opens no menu even though it lasts longer than a long press.
    const end = await touch(page, { x: 195, y: 400 }, 800, 120);
    await end();
    await page.waitForTimeout(300);
    await expect(menu(page)).toHaveCount(0);
    expect(await camera(page)).not.toBe(before);
    expect(errors).toEqual([]);
  });
});
