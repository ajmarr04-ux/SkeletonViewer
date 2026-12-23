import { expect, test, type Page } from "@playwright/test";
import { cutThrough } from "./sectionCheck";

// M22 EK (SPEC-circulatory.md §8): interaction for thin, curve-built
// structures, generic, checked on an artery and on the organs' ducts. Picking
// along the centreline (8 px mouse, 20 px touch, never through something solid
// nearer), hover brightening, the label on the centreline, the `{` / `}` tree
// walk, and section caps on the aorta and the venae cavae.

type V3 = [number, number, number];
type Pt = { x: number; y: number };

async function open(page: Page, query: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`./?lod=low&debug${query}`);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  return errors;
}

/** Wait for a layer's batch and its centrelines. */
async function layerWithCentrelines(page: Page, layer: string, id: string) {
  await expect(page.getByTestId("layers-report").locator(`[data-layer=${layer}]`)).toHaveAttribute("data-nodes", /\d+/, { timeout: 150_000 });
  await expect.poll(() => page.evaluate((i) => window.__viewer!.centreline(i) !== null, id), { timeout: 30_000 }).toBe(true);
}

/** A point on the structure's longest spline, near its middle, on screen, with the unit normal to the spline there (client px). */
async function onCentreline(page: Page, id: string, fraction = 0.5): Promise<{ at: Pt; normal: Pt }> {
  return page.evaluate(
    ({ i, f }) => {
      const v = window.__viewer!;
      const splines = v.centreline(i)!;
      const s = [...splines].sort((a, b) => b.length - a.length)[0]!;
      const k = Math.min(s.length - 2, Math.max(0, Math.round((s.length - 1) * f)));
      const a = v.project(s[k] as V3);
      const b = v.project(s[k + 1] as V3);
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, normal: { x: -(b.y - a.y) / len, y: (b.x - a.x) / len } };
    },
    { i: id, f: fraction },
  );
}
const off = (p: { at: Pt; normal: Pt }, px: number): Pt => ({ x: p.at.x + p.normal.x * px, y: p.at.y + p.normal.y * px });
const pick = (page: Page, at: Pt, touch = false) => page.evaluate(({ x, y, t }) => window.__viewer!.pick(x, y, t), { ...at, t: touch });

test("an artery is picked within 8 px of its centreline by a mouse, 20 px by touch, and brightens on hover", async ({ page }) => {
  test.setTimeout(240_000);
  // "Show only this" (the artery alone drawn): nothing else to pick, so the tolerance is all there is.
  const errors = await open(page, "&layers=b:on,r:on&sel=femoral_artery_left&ghost=0");
  await layerWithCentrelines(page, "arteries", "femoral_artery_left");
  expect(await page.evaluate(() => window.__viewer!.frameBone("femoral_artery_left", "anterior"))).toBe(true);
  await page.mouse.move(2, 2);
  await page.waitForTimeout(800);
  const c = await onCentreline(page, "femoral_artery_left");
  expect(await pick(page, c.at)).toBe("femoral_artery_left");
  for (const side of [7, -7]) expect(await pick(page, off(c, side)), `mouse ${side} px`).toBe("femoral_artery_left");
  expect(await pick(page, off(c, 30))).toBeNull();
  expect(await pick(page, off(c, 16)), "16 px is past a mouse's 8").toBeNull();
  expect(await pick(page, off(c, 16), true), "16 px is within a finger's 20").toBe("femoral_artery_left");
  expect(await pick(page, off(c, 30), true)).toBeNull();

  // Hover: the tube is brightened (a colour write on its instance) along with the outline. Leave the selection first:
  // the focus isn't hovered.
  await page.evaluate(() => window.__viewer!.back());
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel)).toBeNull();
  await page.evaluate(() => window.__viewer!.frameBone("femoral_artery_left", "anterior"));
  await page.mouse.move(2, 2);
  await page.waitForTimeout(800);
  const h = await onCentreline(page, "femoral_artery_left");
  const drawn = () => page.evaluate(() => window.__viewer!.drawnColour("femoral_artery_left"));
  const calls = () => page.getByTestId("debug").getAttribute("data-draw-calls");
  const before = await drawn();
  const callsBefore = await calls();
  await page.mouse.move(off(h, 5).x, off(h, 5).y);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-hover-lift", "femoral_artery_left");
  const lifted = await drawn();
  const red = (hex: string | null) => parseInt(hex!.slice(1, 3), 16);
  expect(red(lifted), `${before} → ${lifted}`).toBeGreaterThan(red(before) + 20);
  // The brightening is a colour, not a batch: the only extra draw call is the hover outline, as on any structure.
  await expect.poll(async () => Number(await calls())).toBe(Number(callsBefore) + 1);
  await page.mouse.move(2, 2);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-hover-lift", "");
  expect(await drawn()).toBe(before);
  expect(errors).toEqual([]);
});

test("a curve-built duct (the ureter) is picked within the tolerance", async ({ page }) => {
  test.setTimeout(240_000);
  // Shown alone: in front of it the jejunum would rightly take the click.
  const errors = await open(page, "&layers=b:on,o:on&sel=ureter_left&ghost=0");
  await layerWithCentrelines(page, "organs", "ureter_left");
  expect(await page.evaluate(() => window.__viewer!.frameBone("ureter_left", "anterior"))).toBe(true);
  await page.mouse.move(2, 2);
  await page.waitForTimeout(800);
  const c = await onCentreline(page, "ureter_left", 0.85);
  for (const side of [6, -6]) expect(await pick(page, off(c, side)), `${side} px`).toBe("ureter_left");
  expect(await pick(page, off(c, 30))).toBeNull();
  expect(errors).toEqual([]);
});

// M24 EV: a nerve from the source and one this project drew (a tube of our own making, QUESTIONS 204).
for (const [id, view] of [["median_nerve_left", "anterior"], ["phrenic_nerve_left", "anterior"]] as const) {
  test(`a nerve (${id.replace(/_/g, " ")}) is picked within the tolerance, and brightens on hover`, async ({ page }) => {
    test.setTimeout(240_000);
    const errors = await open(page, `&layers=b:off,n:on&sel=${id}&ghost=0`);
    await layerWithCentrelines(page, "nerves", id);
    expect(await page.evaluate(({ i, v }) => window.__viewer!.frameBone(i, v), { i: id, v: view })).toBe(true);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(800);
    const c = await onCentreline(page, id);
    expect(await pick(page, c.at)).toBe(id);
    for (const side of [6, -6]) expect(await pick(page, off(c, side)), `mouse ${side} px`).toBe(id);
    expect(await pick(page, off(c, 16), true), "16 px is within a finger's 20").toBe(id);
    expect(await pick(page, off(c, 60), true)).toBeNull();
    await page.evaluate(() => window.__viewer!.back());
    await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel)).toBeNull();
    await page.evaluate(({ i, v }) => window.__viewer!.frameBone(i, v), { i: id, v: view });
    await page.mouse.move(2, 2);
    await page.waitForTimeout(800);
    const h = await onCentreline(page, id);
    await page.mouse.move(h.at.x, h.at.y);
    await expect(page.getByTestId("debug")).toHaveAttribute("data-hover-lift", id);
    expect(errors).toEqual([]);
  });
}

test("a selected artery's label is anchored on its centreline", async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page, "&layers=b:on,r:on&sel=femoral_artery_left");
  await layerWithCentrelines(page, "arteries", "femoral_artery_left");
  await page.getByTestId("labels-toggle").click();
  await expect(page.getByTestId("labels-toggle")).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(2, 2);
  await expect.poll(() => page.evaluate(() => window.__viewer!.labelsAnchored()), { timeout: 30_000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => window.__viewer!.labelAnchor("femoral_artery_left")), { timeout: 30_000 }).not.toBeNull();
  const anchor = (await page.evaluate(() => window.__viewer!.labelAnchor("femoral_artery_left")))!;
  const nearest = await page.evaluate(
    ({ a }) => {
      const v = window.__viewer!;
      let best = Infinity;
      for (const s of v.centreline("femoral_artery_left")!)
        for (const p of s) {
          const q = v.project(p as V3);
          best = Math.min(best, Math.hypot(q.x - a.x, q.y - a.y));
        }
      return best;
    },
    { a: anchor },
  );
  expect(nearest, "the anchor is a centreline sample").toBeLessThan(1.5);
  expect(errors).toEqual([]);
});

test("{ and } walk the branching tree from the selection, then from the Tab cursor, announced (an artery)", async ({ page }) => {
  test.setTimeout(300_000);
  const errors = await open(page, "&layers=b:on,r:on&sel=femoral_artery_left");
  await layerWithCentrelines(page, "arteries", "femoral_artery_left");
  const announcer = page.getByTestId("announcer");
  const sel = () => page.evaluate(() => window.__viewer!.state().sel);
  await page.locator("canvas").focus();
  // From the selection (no Tab cursor): the selection moves. Up: the femoral artery is the external iliac's continuation.
  await page.keyboard.press("{");
  await expect.poll(sel, { timeout: 15_000 }).toBe("external_iliac_artery_left");
  await expect(announcer).toHaveText("Up: External iliac artery, left. Selected.");
  // Down: the first child is the line it continues as, the femoral; then on to the popliteal.
  await page.keyboard.press("}");
  await expect.poll(sel).toBe("femoral_artery_left");
  await expect(announcer).toHaveText("Down: Femoral artery, left. Selected.");
  await page.keyboard.press("}");
  await expect.poll(sel).toBe("popliteal_artery_left");
  // And up again.
  await page.keyboard.press("{");
  await expect.poll(sel).toBe("femoral_artery_left");

  // From the Tab cursor: the cursor moves, among the structures shown. With the femoral isolated, the others are
  // ghosts, so the walk says the one it found isn't shown.
  await page.keyboard.press("Tab");
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().cursor)).toBe("femoral_artery_left");
  await page.keyboard.press("{");
  await expect(announcer).toHaveText("External iliac artery, left isn't shown.");
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().cursor)).toBe("femoral_artery_left");
  expect(errors).toEqual([]);
});

test("{ and } on a duct: the superior lobar bronchus branches from the main bronchus, and back", async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page, "&layers=b:on,o:on&sel=superior_lobar_bronchus_left");
  await layerWithCentrelines(page, "organs", "superior_lobar_bronchus_left");
  const sel = () => page.evaluate(() => window.__viewer!.state().sel);
  await page.locator("canvas").focus();
  await page.keyboard.press("{");
  await expect.poll(sel, { timeout: 15_000 }).toBe("main_bronchus_left");
  await expect(page.getByTestId("announcer")).toHaveText("Up: Main bronchus, left. Selected.");
  await page.keyboard.press("}");
  await expect.poll(sel).not.toBe("main_bronchus_left");
  await expect(page.getByTestId("announcer")).toHaveText(/^Down: .*bronchus, left\. Selected\.$/);
  expect(errors).toEqual([]);
});

test("a bone has no tree walk: { says so", async ({ page }) => {
  const errors = await open(page, "&sel=femur_left");
  await page.locator("canvas").focus();
  await page.keyboard.press("{");
  await expect(page.getByTestId("announcer")).toHaveText("Femur, left has no branching tree.");
  expect(errors).toEqual([]);
});

test.describe("section caps on the great vessels (§8.5) and the thickest nerve (M24 EV)", () => {
  for (const [id, layers] of [
    ["abdominal_aorta", "r:on"],
    ["thoracic_aorta", "r:on"],
    ["superior_vena_cava", "v:on"],
    ["inferior_vena_cava_abdominal_part", "v:on"],
    ["sciatic_nerve_left", "n:on"],
  ] as const) {
    test(`a transverse cut through the ${id.replace(/_/g, " ")} shows its cap`, async ({ page }) => {
      test.setTimeout(240_000);
      // Shown alone ("Show only this"): beyond the hollow cut there is nothing, so without a cap the pixel is the background.
      const errors = await open(page, `&layers=b:on,${layers}&sel=${id}&ghost=0`);
      const layer = { r: "arteries", v: "veins", n: "nerves" }[layers[0] as "r" | "v" | "n"];
      await expect(page.getByTestId("layers-report").locator(`[data-layer=${layer}]`)).toHaveAttribute("data-nodes", /\d+/, { timeout: 150_000 });
      const at = await cutThrough(page, id, "t", "superior");
      await page.waitForTimeout(400);
      const px = await page.evaluate(({ x, y }) => window.__viewer!.pixel(x, y), at);
      const bg: V3 = [0x1d, 0x21, 0x26];
      expect(Math.hypot(px[0] - bg[0], px[1] - bg[1], px[2] - bg[2]), `cap ${px}`).toBeGreaterThan(40);
      // The cap belongs to the vessel: a click on it picks it.
      expect(await pick(page, at)).toBe(id);
      expect(errors).toEqual([]);
    });
  }
});
