import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Quick hide, QH-3 (SPEC-quick-hide.md §4, §5, §7): the "N hidden" chip opens
// the hidden list (newest first, grouped by layer, a whole muscle as one row);
// a row's Show brings back one structure as one undo step; a row under the
// pointer or focus gets the hover outline though hidden; the hid= link round
// trip; the list inline in "More" on a phone; axe-core on the list.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const TRICEPS = ["triceps_brachii_lateral_head_left", "triceps_brachii_long_head_left", "triceps_brachii_medial_head_left"];

async function open(page: Page, query: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`./?lod=low&debug${query}`);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  return errors;
}

const announcer = (page: Page) => page.getByTestId("announcer");
const debug = (page: Page) => page.getByTestId("debug");
const rows = (page: Page) => page.getByTestId("hidden-row");
const rowIds = (page: Page) => rows(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-id")));

test("the chip opens the list; Show brings back one structure as one undo step; the row's outline", async ({ page }) => {
  const errors = await open(page, "&hid=femur_left,humerus_left,tibia_left");
  await expect(debug(page)).toHaveAttribute("data-hidden", "3");
  const chip = page.getByTestId("hidden-chip");
  await expect(chip).toHaveAccessibleName("3 hidden");
  await chip.click();
  const list = page.getByTestId("hidden-list");
  await expect(list).toBeVisible();
  await expect(page.getByTestId("show-all-hidden")).toBeFocused();
  // Newest first: the link's order, last first.
  expect(await rowIds(page)).toEqual(["tibia_left", "humerus_left", "femur_left"]);
  await expect(list.getByRole("heading", { name: "Bones (3)" })).toBeVisible();

  // The row under the pointer: the hover outline on the hidden femur.
  await rows(page).nth(2).hover();
  await expect(debug(page)).toHaveAttribute("data-outline-hover", "femur_left");
  await page.mouse.move(5, 5);
  await expect(debug(page)).toHaveAttribute("data-outline-hover", "");

  // Show the humerus: one structure back, a replace (no history entry), one message, the toast.
  const length = await page.evaluate(() => history.length);
  await list.getByRole("button", { name: "Show Humerus (left)" }).click();
  await expect(debug(page)).toHaveAttribute("data-hidden", "2");
  await expect(page).toHaveURL(/hid=femur_left,tibia_left(&|$)/);
  await expect(announcer(page)).toHaveText("Shown again: Humerus, left. 2 hidden.");
  await expect(page.getByTestId("toast-text")).toHaveText("Shown again: Humerus (left)");
  expect(await page.evaluate(() => history.length)).toBe(length);
  expect(await rowIds(page)).toEqual(["tibia_left", "femur_left"]);
  // Focus moves to the row that took its place; a row with keyboard focus is outlined too.
  await expect(list.getByRole("button", { name: "Show Femur (left)" })).toBeFocused();
  await page.mouse.move(5, 5);
  await list.getByRole("button", { name: "Show Tibia (left)" }).focus();
  await expect(debug(page)).toHaveAttribute("data-outline-hover", "tibia_left");

  // Undo (the toast's button): the humerus hidden again.
  await page.getByTestId("toast-undo").click();
  await expect(debug(page)).toHaveAttribute("data-hidden", "3");
  await expect(announcer(page)).toHaveText("Undo: Humerus, left hidden again.");

  // The keyboard: Enter on a row's Show.
  await chip.click();
  await list.getByRole("button", { name: "Show Tibia (left)" }).focus();
  await page.keyboard.press("Enter");
  await expect(debug(page)).toHaveAttribute("data-hidden", "2");

  // Esc closes the list and returns focus to the chip; Show all from the list.
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(chip).toBeFocused();
  await chip.click();
  await page.getByTestId("show-all-hidden").click();
  await expect(debug(page)).toHaveAttribute("data-hidden", "0");
  await expect(chip).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a whole muscle is one row, grouped under its layer; showing the last row closes the list", async ({ page }) => {
  const errors = await open(page, `&hid=femur_left,${TRICEPS.join(",")}`);
  await page.getByTestId("hidden-chip").click();
  const list = page.getByTestId("hidden-list");
  expect(await rowIds(page)).toEqual(["triceps_brachii_left", "femur_left"]);
  const headings = await list.getByRole("heading").allTextContents();
  expect(headings).toEqual(["Muscles (1)", "Bones (1)"]);
  await list.getByRole("button", { name: "Show Triceps brachii (left)" }).click();
  await expect(page).toHaveURL(/hid=femur_left(&|$)/);
  await expect(announcer(page)).toHaveText("Shown again: Triceps brachii, left. 1 hidden.");
  await list.getByRole("button", { name: "Show Femur (left)" }).click();
  await expect(page.getByTestId("hidden-chip")).toHaveCount(0);
  await expect(page).not.toHaveURL(/hid=/);
  await expect(page.locator("canvas")).toBeFocused();
  expect(errors).toEqual([]);
});

test("the hid= link round trip: what the list leaves hidden opens hidden again", async ({ page }) => {
  const errors = await open(page, "&hid=femur_left,humerus_left,tibia_left");
  await page.getByTestId("hidden-chip").click();
  await page.getByTestId("hidden-list").getByRole("button", { name: "Show Humerus (left)" }).click();
  await expect(page).toHaveURL(/hid=femur_left,tibia_left(&|$)/);
  await page.reload();
  await expect(debug(page)).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await expect(debug(page)).toHaveAttribute("data-hidden", "2");
  await page.getByTestId("hidden-chip").click();
  expect(await rowIds(page)).toEqual(["tibia_left", "femur_left"]);
  expect(errors).toEqual([]);
});

test("axe-core on the open list", async ({ page }) => {
  const errors = await open(page, `&hid=femur_left,${TRICEPS.join(",")}`);
  await page.getByTestId("hidden-chip").click();
  await page.getByTestId("hidden-list").getByRole("button", { name: "Show Femur (left)" }).focus();
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(errors).toEqual([]);
});

test.describe("phone: the list inside More", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a row's Show in More", async ({ page }) => {
    const errors = await open(page, "&hid=femur_left,humerus_left");
    const bar = page.getByRole("navigation", { name: "View controls" });
    await bar.getByRole("button", { name: "More" }).tap();
    const more = page.getByRole("dialog", { name: "More" });
    await expect(more.getByTestId("hidden-list")).toBeVisible();
    await more.getByRole("button", { name: "Show Femur (left)" }).tap();
    await expect(debug(page)).toHaveAttribute("data-hidden", "1");
    await expect(page).toHaveURL(/hid=humerus_left(&|$)/);
    const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
});
