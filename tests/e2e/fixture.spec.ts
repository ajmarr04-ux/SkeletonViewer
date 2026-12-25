import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import ids from "../fixtures/systems/demo/widgets/ids.json" with { type: "json" };
import { cutThrough, expectCap } from "./sectionCheck";

// M11 session AX (plan decision 8): the app built with the test registry
// (`vite build --mode fixture`: the real layers plus the fixture layer
// `widgets`, system `demo`). Adding the layer to a registry is the only
// difference, and it reaches the Layers panel and its system group, the URL,
// the loader, the batches (bounds checked against the generated manifest) and
// picking.

const WIDGETS = ids.map((e) => e.id);

async function bonesShown(page: Page) {
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
}

async function openPanel(page: Page) {
  const direct = page.getByRole("button", { name: "Layers", exact: true });
  if (await direct.isVisible()) await direct.click();
  else await page.getByRole("button", { name: "More", exact: true }).click();
  await expect(page.getByTestId("layers-panel")).toBeVisible();
}

test("the demo layer is turned on from its system group, loads 12 instances, is picked and is in the URL", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const files: string[] = [];
  page.on("request", (r) => {
    const m = /\/models\/(widgets-[a-z_]+-(?:low|high))\.glb/.exec(r.url());
    if (m) files.push(m[1]!);
  });
  await page.goto("./?lod=low&debug");
  await bonesShown(page);
  expect(files).toEqual([]);

  await openPanel(page);
  // Its own system group, after the real ones (musculoskeletal, organs since
  // M16 CQ, lymphatic since M20 DS, cardiovascular since M21 DY, nervous since M24 ET), with a group control.
  const headers = page.locator(".layer-system");
  await expect(headers).toHaveCount(6);
  await expect(page.getByTestId("system-demo-toggle")).toHaveText(/Demo/);
  await expect(page.getByTestId("system-demo-off")).toBeChecked();
  await page.getByTestId("layer-widgets-on").check();
  await expect(page).toHaveURL(/layers=b:on,c:off,l:off,m:off,w:on(&|$)/);
  await expect(page.getByTestId("system-demo-on")).toBeChecked();
  await expect(page.getByTestId("announcer")).toHaveText(/Widgets/);

  // 12 batched instances, each where the generated manifest says.
  const row = page.getByTestId("layers-report").locator("[data-layer=widgets]");
  await expect(row).toHaveAttribute("data-nodes", String(WIDGETS.length), { timeout: 60_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  // M13: the layer is chunked by body region; with no region, every chunk.
  expect(files.sort()).toEqual(["widgets-head-low", "widgets-lower_limb_left-low", "widgets-thorax-low"]);

  // Picking: a click on a box selects it.
  await page.keyboard.press("Escape");
  const target = WIDGETS[WIDGETS.length - 2]!;
  const b = await page.evaluate((i) => window.__viewer!.bone(i), target);
  expect(b, target).not.toBeNull();
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), b!.client)).toBe(target);
  await page.mouse.click(b!.client.x, b!.client.y);
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel)).toBe(target);
  await expect(page).toHaveURL(new RegExp(`sel=${target}(&|$)`));
  await expect(page).toHaveURL(/layers=b:on,c:off,l:off,m:off,w:on(&|$)/);
  expect(errors).toEqual([]);
});

test("layers= with the demo code round-trips through a reload", async ({ page }) => {
  await page.goto("./?lod=low&debug&layers=b:on,w:ghost");
  await bonesShown(page);
  await openPanel(page);
  await expect(page.getByTestId("layer-widgets-ghost")).toBeChecked();
  await expect(page.getByTestId("layer-muscles-off")).toBeChecked();
  await expect(page.getByTestId("system-demo-ghost")).toBeChecked();
  // The URL is written on the next change, in registry order with the demo code last.
  await page.getByTestId("layer-cartilage-on").check();
  await expect(page).toHaveURL(/layers=b:on,c:on,l:off,m:off,w:ghost(&|$)/);
});

// M26 session FF (SPEC-nervous §7.1): the muscles and the widgets each have their own depth control, with their own stops.
test("two layers with their own depth: each peels itself only, in the URL, announced, kept by a reload", async ({ page }) => {
  test.setTimeout(180_000);
  const solid = async (layer: string) => Number(new RegExp(`${layer}:(\\d+)/`).exec((await page.getByTestId("debug").getAttribute("data-layer-counts")) ?? "")?.[1] ?? -1);
  await page.goto("./?lod=low&debug&layers=b:on,m:on,w:off");
  await bonesShown(page);
  await openPanel(page);
  await expect(page.getByTestId("depth-muscles").getByRole("radio")).toHaveCount(3);
  await expect(page.getByTestId("depth-widgets").getByRole("radio")).toHaveCount(4);
  await expect(page.getByTestId("depth-organs")).toHaveCount(0);
  await expect(page.getByTestId("depth-widgets")).toContainText("Turn the widgets on to peel them by depth.");
  await expect(page.getByTestId("depth-widgets-1")).toBeDisabled();
  await page.getByTestId("layer-widgets-on").check();
  await expect.poll(() => solid("widgets"), { timeout: 60_000 }).toBe(12);
  await expect.poll(() => solid("muscles"), { timeout: 60_000 }).toBeGreaterThan(100);
  const muscles = await solid("muscles");

  await page.getByTestId("depth-widgets-3").check();
  await expect(page.getByTestId("announcer")).toHaveText("Gears, springs and two levers hidden: 4 gears, 4 springs and 2 levers.");
  await expect(page).toHaveURL(/layers=b:on,c:off,l:off,m:on,w:on:3(&|$)/);
  await expect.poll(() => solid("widgets")).toBe(2);
  expect(await solid("muscles")).toBe(muscles);

  await page.getByTestId("depth-muscles-1").check();
  await expect(page.getByTestId("announcer")).toHaveText(/^Superficial muscles hidden: \d+ muscles\.$/);
  await expect(page).toHaveURL(/layers=b:on,c:off,l:off,m:on:1,w:on:3(&|$)/);
  await expect.poll(() => solid("muscles")).toBeLessThan(muscles);
  await expect.poll(() => solid("widgets")).toBe(2);
  const { violations } = await new AxeBuilder({ page }).include("[data-testid=layers-panel]").analyze();
  expect(violations).toEqual([]);

  await page.reload();
  await bonesShown(page);
  await openPanel(page);
  await expect(page.getByTestId("depth-muscles-1")).toBeChecked();
  await expect(page.getByTestId("depth-widgets-3")).toBeChecked();
  await expect.poll(() => solid("widgets"), { timeout: 60_000 }).toBe(2);
  await page.getByTestId("depth-widgets-0").check();
  await expect(page.getByTestId("announcer")).toHaveText("All widgets shown.");
  await expect(page).toHaveURL(/layers=b:on,c:off,l:off,m:on:1,w:on(&|$)/);
});

// M12 session BI (plan decision 14): the demo system's edge types, the widgets'
// front matter, tier rules, panel and tree, all from the test registry. The
// widgets' content chunk and tree root are compiled by the app's generic code.
test("a widget's panel shows its links from the graph, its tiers follow its rules, and its tree root opens", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug&layers=b:on,w:on");
  await bonesShown(page);
  await expect(page.getByTestId("layers-report").locator("[data-layer=widgets]")).toHaveAttribute("data-nodes", String(WIDGETS.length), { timeout: 60_000 });

  const panel = page.getByTestId("info-panel");
  await page.evaluate(() => window.__viewer!.select("widget_gear_2"));
  await expect(panel).toHaveAttribute("data-id", "widget_gear_2");
  await expect(panel.getByTestId("section-summary")).toContainText("The second gear of the front train.");
  await expect(panel.getByTestId("section-meshes").getByRole("button")).toHaveText(["Gear 1", "Gear 3"]);
  await expect(panel.getByTestId("attached-drives").getByRole("button")).toHaveText(["Lever 2"]);
  await expect(panel.getByTestId("attached-driven-by").getByRole("button")).toHaveText(["Spring 2"]);
  // The bones' "Show attached muscles" belongs to their section, not to every grouped-links section.
  await expect(panel.getByTestId("show-attached")).toHaveCount(0);
  // Brief entries (M20 DQ): a full lever shows its full-only "Uses" list; a brief lever that lists none drops it.
  await page.evaluate(() => window.__viewer!.select("widget_lever_1"));
  await expect(panel).toHaveAttribute("data-id", "widget_lever_1");
  await expect(panel.getByTestId("section-uses")).toContainText("prying");
  await page.evaluate(() => window.__viewer!.select("widget_lever_2"));
  await expect(panel).toHaveAttribute("data-id", "widget_lever_2");
  await expect(panel.getByTestId("section-summary")).toContainText("A lever driven by gear 2.");
  await expect(panel.getByTestId("section-uses")).toHaveCount(0);
  await page.evaluate(() => window.__viewer!.select("widget_gear_2"));
  await expect(panel).toHaveAttribute("data-id", "widget_gear_2");

  const solid = (ids: string[]) => page.evaluate((list) => Object.fromEntries(list.map((id) => [id, window.__viewer!.solidNow(id)])), ids);
  const all = ["widget_gear_1", "widget_gear_2", "widget_gear_3", "widget_gear_4", "widget_lever_2", "widget_spring_2", "widget_lever_4"];
  // Tier 1: what it meshes with, drives or is driven by.
  await expect(panel.getByTestId("show-related")).toHaveText("Show linked");
  await panel.getByTestId("show-related").click();
  await expect(page).toHaveURL(/tier=1/);
  await expect.poll(() => solid(all)).toEqual({
    widget_gear_1: true,
    widget_gear_2: true,
    widget_gear_3: true,
    widget_gear_4: false,
    widget_lever_2: true,
    widget_spring_2: true,
    widget_lever_4: false,
  });
  await expect(page.getByTestId("announcer")).toHaveText(/Gear 2: linked widgets shown/);
  // Tier 2: its gear train adds gear 4 (meshing with gear 3).
  await expect(panel.getByTestId("expand-region")).toHaveText("Show the train");
  await panel.getByTestId("expand-region").click();
  await expect(page).toHaveURL(/tier=2/);
  await expect.poll(() => solid(["widget_gear_4", "widget_lever_4"])).toEqual({ widget_gear_4: true, widget_lever_4: false });

  // A link selects the widget at the other end.
  await panel.getByTestId("attached-driven-by").getByRole("button", { name: "Spring 2" }).click();
  await expect(panel).toHaveAttribute("data-id", "widget_spring_2");

  // The sidebar: its root after the real ones, opened to the selected widget; kind, then assembly.
  const row = (key: string) => page.getByTestId("tree").locator(`[data-key="${key}"]`);
  await page.getByTestId("sidebar-toggle").click();
  await expect(row("widgets")).toHaveAttribute("aria-expanded", "true");
  await expect(row("widget_spring_2")).toHaveAttribute("aria-selected", "true");
  await expect(row("widgets.gear")).toHaveAttribute("aria-expanded", "false");
  await row("widgets.gear").click();
  await row("widgets.gear.rear_train").click();
  await expect(row("widget_gear_4")).toHaveText(/Gear 4/);
  expect(errors).toEqual([]);
});

// M20 DT: a link to a body region (a `toRegion` edge's target) is named after
// the region, and a click focuses it, as the region picker does.
test("a region-target link focuses the body region", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug&layers=b:on,w:on");
  await bonesShown(page);
  await expect(page.getByTestId("layers-report").locator("[data-layer=widgets]")).toHaveAttribute("data-nodes", String(WIDGETS.length), { timeout: 60_000 });
  const panel = page.getByTestId("info-panel");
  await page.evaluate(() => window.__viewer!.select("widget_lever_1"));
  await expect(panel).toHaveAttribute("data-id", "widget_lever_1");
  const link = panel.getByTestId("section-sits-in").getByRole("button", { name: "Thigh (left)" });
  await expect(link).toHaveAttribute("title", "Focus this region");
  await link.click();
  await expect(page).toHaveURL(/reg=thigh_left/);
  // As choosing it in the region picker: the region is announced and the selection gives way to it; Back returns.
  await expect(page.getByTestId("announcer")).toHaveText(/Body region: thigh \(left\)\./);
  await page.goBack();
  await expect(page).not.toHaveURL(/reg=/);
  await expect(panel).toHaveAttribute("data-id", "widget_lever_1");
  expect(errors).toEqual([]);
});

// M14 session BT (plan decision 4): the widgets have their own search index,
// built from their kinds' `searchFields`; it's fetched while their layer isn't
// Off, or on the first keystroke, and choosing a widget selects it and turns
// its layer on.
const WIDGET_SEARCH = /\/assets\/_fixture_virtual_skeleton-search-widgets-/;

test("search finds a widget by name from its own index, loaded on the first keystroke or while its layer is on", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  const fetched: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => WIDGET_SEARCH.test(r.url()) && fetched.push(r.url()));
  await page.goto("./?lod=low&debug");
  await bonesShown(page);
  await page.keyboard.press("/");
  const input = page.getByTestId("search-input");
  await expect(input).toBeFocused();
  await page.waitForTimeout(300);
  expect(fetched).toEqual([]); // the layer is Off: its index waits for a keystroke

  await input.fill("Spring 3");
  const first = page.getByTestId("search-results").getByRole("option").first();
  await expect(first.locator(".result-label")).toHaveText("Spring 3", { timeout: 15_000 });
  expect(fetched).toHaveLength(1);
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel), { timeout: 30_000 }).toBe("widget_spring_3");
  await expect(page).toHaveURL(/layers=[^&]*w:on/);
  expect(errors).toEqual([]);
});

test("with the widgets on, opening the sidebar fetches their search index before anything is typed", async ({ page }) => {
  const fetched: string[] = [];
  page.on("request", (r) => WIDGET_SEARCH.test(r.url()) && fetched.push(r.url()));
  await page.goto("./?lod=low&debug&layers=b:on,w:on");
  await bonesShown(page);
  expect(fetched).toEqual([]); // nothing before the sidebar opens
  await page.keyboard.press("/");
  await expect.poll(() => fetched.length, { timeout: 15_000 }).toBe(1);
});

// M13 session BO (plan decisions 9 and 11): the widgets are chunked by coarse
// body region (gears in the head, springs in the thorax, levers in the left
// lower limb), and the loader fetches only the chunks a region needs, more as
// the focus moves, and the rest for the whole body. Each step adds instances
// to the layer's batch, still where the manifest says.
test("a chunked layer fetches only the chunks of the body region in focus, then more as the focus moves", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const files: string[] = [];
  page.on("request", (r) => {
    const m = /\/models\/widgets-([a-z_]+)-(low|high)\.glb/.exec(r.url());
    if (m) files.push(`${m[1]}-${m[2]}`);
  });
  const row = page.getByTestId("layers-report").locator("[data-layer=widgets]");
  const solid = () => page.evaluate((ids) => ids.filter((id) => window.__viewer!.solidNow(id)), WIDGETS);

  await page.goto("./?lod=low&debug&layers=b:on,w:on&reg=head");
  await bonesShown(page);
  await expect(row).toHaveAttribute("data-nodes", "4", { timeout: 60_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  expect(files).toEqual(["head-low"]);
  await expect.poll(solid).toEqual(["widget_gear_1", "widget_gear_2", "widget_gear_3", "widget_gear_4"]);

  // The thorax: its chunk is added to the batch; the head's stays loaded (drawn only in the head).
  await page.evaluate(() => window.__viewer!.focusRegion("thorax"));
  await expect(row).toHaveAttribute("data-nodes", "8", { timeout: 30_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  expect(files).toEqual(["head-low", "thorax-low"]);
  await expect.poll(solid).toEqual(["widget_spring_1", "widget_spring_2", "widget_spring_3", "widget_spring_4"]);

  // Back to the head: nothing new to fetch.
  await page.evaluate(() => window.__viewer!.focusRegion("head"));
  await expect.poll(solid).toEqual(["widget_gear_1", "widget_gear_2", "widget_gear_3", "widget_gear_4"]);
  expect(files).toEqual(["head-low", "thorax-low"]);

  // The whole body: the last chunk.
  await page.evaluate(() => window.__viewer!.leaveRegion());
  await expect(row).toHaveAttribute("data-nodes", "12", { timeout: 30_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  expect(files).toEqual(["head-low", "thorax-low", "lower_limb_left-low"]);
  await expect.poll(solid).toEqual(WIDGETS);
  expect(errors).toEqual([]);
});

// M21 session DZ (SPEC-circulatory §4.5): chunks fetched later are merged into
// the layer's one batch, and everything that works on a batch works across
// them: the selection's outline survives the rebuild, structures from later
// chunks are picked and outlined, a section caps one, and the draw calls and
// the governor's count are those of loading the whole body at once.
test("a chunked layer's later chunks merge into one batch: outlines, picking, sections, draw calls and the governor", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const row = page.getByTestId("layers-report").locator("[data-layer=widgets]");
  const debug = page.getByTestId("debug");
  const spring = "widget_spring_2";
  const gear = "widget_gear_2";
  const lever = "widget_lever_3";
  // The same camera for both loads, then the frame's numbers.
  const measure = async () => {
    await page.evaluate(() => window.__viewer!.frameBone(["widget_gear_1", "widget_lever_4"], "anterior"));
    await page.mouse.move(2, 2);
    await page.waitForTimeout(500);
    return {
      drawCalls: await debug.getAttribute("data-draw-calls"),
      drawn: await page.getByTestId("debug-budget").getAttribute("data-drawn"),
    };
  };

  // Bones off: nothing in front of the widgets. The thorax's chunk only, a spring selected.
  await page.goto(`./?lod=low&debug&layers=b:off,w:on&reg=thorax&sel=${spring}`);
  await bonesShown(page);
  await expect(row).toHaveAttribute("data-nodes", "4", { timeout: 60_000 });
  await expect(debug).toHaveAttribute("data-outline-selected", spring);

  // The whole body: the other two chunks are fetched and the batch rebuilt; the outline follows the new batch.
  await page.evaluate(() => window.__viewer!.leaveRegion());
  await expect(row).toHaveAttribute("data-nodes", "12", { timeout: 30_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel)).toBe(spring);
  await expect(debug).toHaveAttribute("data-outline-selected", spring);
  const merged = await measure();

  // Picking reaches the structures of the later chunks (nothing selected: a selection draws the rest as context), and a click outlines them.
  await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel)).toBeNull();
  for (const id of [gear, lever]) {
    const b = await page.evaluate((i) => window.__viewer!.bone(i), id);
    expect(b, id).not.toBeNull();
    expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), b!.client)).toBe(id);
  }
  const l = (await page.evaluate((i) => window.__viewer!.bone(i), lever))!;
  await page.mouse.click(l.client.x, l.client.y);
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel)).toBe(lever);
  await expect(debug).toHaveAttribute("data-outline-selected", lever);

  // A section through a structure of a later chunk shows its cap, which picks it (a gear: the cap check wants a warm colour).
  await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel)).toBeNull();
  const at = await cutThrough(page, gear, "c", "anterior");
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), at)).toBe(gear);
  await expectCap(page, gear, at);

  // The whole body loaded at once, in the same state: the same draw calls and the same count.
  await page.goto(`./?lod=low&debug&layers=b:off,w:on&sel=${spring}`);
  await bonesShown(page);
  await expect(row).toHaveAttribute("data-nodes", "12", { timeout: 60_000 });
  await expect(debug).toHaveAttribute("data-outline-selected", spring);
  expect(await measure()).toEqual(merged);
  expect(merged.drawCalls).not.toBeNull();
  expect(Number(merged.drawn)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("a region with no member in a chunked layer fetches none of its chunks", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (r) => /\/models\/widgets-/.test(r.url()) && files.push(r.url()));
  await page.goto("./?lod=low&debug&layers=b:on,w:on&reg=forearm_left");
  await bonesShown(page);
  await openPanel(page);
  await expect(page.getByTestId("layer-widgets-on")).toBeChecked();
  // Neither loading nor failed: the Layers panel shows no progress or Retry for it.
  await page.waitForTimeout(1000);
  await expect(page.getByTestId("layer-widgets-progress")).toHaveCount(0);
  await expect(page.getByTestId("layers-panel").getByRole("button", { name: "Retry" })).toHaveCount(0);
  expect(files).toEqual([]);
});

test("budget governor (M13 BP) with a chunked layer: the bones are capped, the widgets fetch only the region's chunk at each LOD", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const files: string[] = [];
  page.on("request", (r) => {
    const m = /\/models\/(widgets-[a-z_]+|skeleton)-(low|high)[.-]/.exec(r.url());
    if (m) files.push(`${m[1]}-${m[2]}`);
  });
  // Headless Chromium's SwiftShader plans low; report a capable GPU so Auto plans high.
  await page.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (this: WebGL2RenderingContext, p: number) {
      return p === this.RENDERER ? "Test GPU" : get.call(this, p);
    };
  });
  await page.goto("./?debug&budget=1000&layers=b:on,w:on&reg=head");
  const budget = page.getByTestId("debug-budget");
  // The bones are the heaviest layer; the widgets' two LODs are the same boxes, so capping them would save nothing.
  await expect(budget).toHaveAttribute("data-caps", "bones");
  await expect(budget).toHaveAttribute("data-over", "true");
  await expect(page.getByTestId("budget-prompt")).toBeVisible();
  const row = page.getByTestId("layers-report").locator("[data-layer=widgets]");
  await expect(row).toHaveAttribute("data-lod", "high", { timeout: 60_000 });
  await expect(row).toHaveAttribute("data-nodes", "4");
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-lod", "low");
  expect(files.filter((f) => f.startsWith("widgets")).sort()).toEqual(["widgets-head-high", "widgets-head-low"]);
  expect(files).not.toContain("skeleton-high");
  expect(errors).toEqual([]);
});

// M14 session BU (plan decision 5): with two systems, filter chips under the
// search box: a radio group, "All" by default; a chip keeps that system's
// results only and is announced; "All" restores. axe on the row.
test("search filter chips: one per system, a chip filters by system, All restores", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug");
  await bonesShown(page);
  await page.keyboard.press("/");
  const chips = page.getByTestId("search-chips");
  await expect(chips).toHaveCount(0); // only the bones' index so far: one system
  await page.getByTestId("search-input").fill("2");
  await expect(chips).toBeVisible({ timeout: 15_000 });
  await expect(chips.getByRole("radio")).toHaveCount(7); // All, Musculoskeletal, Organs (M16 CQ), Lymphatic (M20 DS), Cardiovascular (M21 DY), Nervous (M24 ET), Demo
  await expect(page.getByTestId("search-chip-all")).toBeChecked();
  const ids = () => page.getByTestId("search-results").getByRole("option").evaluateAll((els) => els.map((e) => e.getAttribute("data-id")!));
  const isWidget = (id: string) => id.startsWith("widget") || id.startsWith("widgets.");
  await expect.poll(async () => (await ids()).some(isWidget)).toBe(true);
  const before = await ids();
  expect(before.some((id) => !isWidget(id))).toBe(true);

  await page.getByTestId("search-chip-demo").check();
  await expect.poll(async () => (await ids()).every(isWidget)).toBe(true);
  const n = (await ids()).length;
  await expect(page.getByTestId("announcer")).toHaveText(`Search limited to Demo. ${n} ${n === 1 ? "result" : "results"}.`);
  // Keyboard: the arrows move within the group.
  await page.getByTestId("search-chip-demo").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("search-chip-nervous")).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("search-chip-cardiovascular")).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("search-chip-lymphatic")).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("search-chip-organs")).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("search-chip-musculoskeletal")).toBeChecked();
  await expect.poll(async () => (await ids()).some(isWidget)).toBe(false);

  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"]).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target.join(" ")).join(", ")}`)).toEqual([]);

  await page.getByTestId("search-chip-all").check();
  await expect.poll(ids).toEqual(before);
  await expect(page.getByTestId("announcer")).toHaveText(/^Search in all systems\./);
  expect(errors).toEqual([]);
});

// M14 session BV (plan decision 6): one sidebar row per system, each system's
// lazy roots in a tree chunk of its own, fetched only when one of its roots
// opens (the roots' own rows come from the registry); a system row closes and
// opens, and its state is the Layers panel's too.
const TREE_CHUNK = /\/assets\/_fixture_virtual_skeleton-tree-(musculoskeletal|demo)-/;

test("the sidebar has a row per system; the demo's tree chunk loads only when its root opens", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  const fetched: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const m = TREE_CHUNK.exec(r.url());
    if (m) fetched.push(m[1]!);
  });
  await page.goto("./?lod=low&debug");
  await bonesShown(page);
  await page.getByTestId("sidebar-toggle").click();
  const tree = page.getByTestId("tree");
  const row = (key: string) => tree.locator(`[data-key="${key}"]`);
  const ms = row("system:musculoskeletal");
  const demo = row("system:demo");
  // The organs (M16 CQ), lymphatic (M20 DS) cardiovascular (M21 DY) and nervous (M24 ET) systems sit between them.
  for (const [r, label, pos] of [[ms, "Musculoskeletal", "1"], [row("system:organs"), "Organs", "2"], [row("system:lymphatic"), "Lymphatic", "3"], [row("system:cardiovascular"), "Cardiovascular", "4"], [row("system:nervous"), "Nervous", "5"], [demo, "Demo", "6"]] as const) {
    await expect(r).toHaveAttribute("aria-level", "1");
    await expect(r).toHaveAttribute("aria-posinset", pos);
    await expect(r).toHaveAttribute("aria-setsize", "6");
    await expect(r).toHaveAttribute("aria-expanded", "true");
    await expect(r).toHaveText(new RegExp(`^.${label}$`));
  }
  await expect(row("axial")).toHaveAttribute("aria-level", "2");
  await expect(row("widgets")).toHaveAttribute("aria-level", "2");
  await expect(row("widgets")).toHaveAttribute("aria-expanded", "false");
  await page.waitForTimeout(500);
  expect(fetched).toEqual([]); // the roots' rows need no chunk

  await row("widgets").click();
  await expect(row("widgets.gear")).toBeVisible();
  await expect(row("widgets")).toContainText("Widgets (12)");
  expect(fetched).toEqual(["demo"]); // the musculoskeletal system's chunk isn't fetched
  await expect(row("widgets.gear")).toHaveAttribute("aria-level", "3");

  // The system row closes and opens by keys; Left from a root goes to it.
  await row("widgets").focus();
  await page.keyboard.press("ArrowLeft"); // closes the root
  await page.keyboard.press("ArrowLeft"); // to the system row
  await expect(demo).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(demo).toHaveAttribute("aria-expanded", "false");
  await expect(row("widgets")).toHaveCount(0);
  // The Layers panel's Demo group is collapsed too (one stored state).
  await openPanel(page);
  await expect(page.getByTestId("system-demo-toggle")).toHaveAttribute("aria-expanded", "false");
  await page.getByTestId("system-demo-toggle").click();
  await page.keyboard.press("Escape");
  await expect(demo).toHaveAttribute("aria-expanded", "true");
  expect(await page.evaluate(() => window.localStorage.getItem("skeleton-viewer:systems"))).toBeNull();
  expect(fetched).toEqual(["demo"]);
  expect(errors).toEqual([]);
});

// M17 CU (plan decision 5): a preset with a group sets its modes, then isolates
// the group (loading its tree chunk first); pressed only while that group is
// isolated; one message for the whole action.
test("a preset that isolates a group: modes, the group in the URL, pressed state and one message", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug");
  await bonesShown(page);
  await openPanel(page);
  const gears = page.getByTestId("layers-preset-gears");
  await expect(gears).toHaveText("Gears");
  await expect(gears).toHaveAttribute("aria-pressed", "false");
  await gears.click();
  await expect(page).toHaveURL(/layers=b:on,c:off,l:off,m:off,w:on(&|$)/);
  await expect(page).toHaveURL(/grp=widgets\.gear(&|$)/);
  await expect(gears).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("announcer")).toHaveText(/^Gears: widgets on, gears isolated\./);
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().grp)).toBe("widgets.gear");
  await expect
    .poll(() => page.evaluate(() => ["widget_gear_1", "widget_gear_4", "widget_lever_1"].map((id) => window.__viewer!.solidNow(id))), { timeout: 60_000 })
    .toEqual([true, true, false]);
  // Another preset leaves the group isolated but is the one pressed; the gears preset no longer is.
  await page.getByTestId("layers-preset-skeleton").click();
  await expect(page).toHaveURL(/grp=widgets\.gear(&|$)/);
  await expect(page.getByTestId("layers-preset-skeleton")).toHaveAttribute("aria-pressed", "true");
  await expect(gears).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("a preset with a region and a section (M18 DG): modes, region and cut in one action, one message, pressed while all hold", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug");
  await bonesShown(page);
  await openPanel(page);
  const springs = page.getByTestId("layers-preset-springs-section");
  await expect(springs).toHaveText("Springs in section");
  await expect(springs).toHaveAttribute("aria-pressed", "false");
  await springs.click();
  await expect(page).toHaveURL(/layers=b:ghost,c:off,l:off,m:off,w:on(&|$)/);
  await expect(page).toHaveURL(/reg=thorax(&|$)/);
  await expect(page).toHaveURL(/cut=t:0\.4:f(&|$)/);
  await expect(springs).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("announcer")).toHaveText(/^Springs in section: widgets on, bones ghosted, the thorax cut transversely\./);
  await expect.poll(() => page.evaluate(() => window.__viewer!.state().reg)).toBe("thorax");
  expect(await page.evaluate(() => window.__viewer!.section().plane !== null)).toBe(true);
  // The springs (in the thorax) are drawn; the gears (in the head) are outside the region.
  await expect
    .poll(() => page.evaluate(() => ["widget_spring_1", "widget_gear_1"].map((id) => window.__viewer!.solidNow(id) === true)), { timeout: 60_000 })
    .toEqual([true, false]);
  // Moving the plane: the section no longer matches, so the preset isn't pressed; the step is said as itself.
  await page.evaluate(() => window.__viewer!.setSection("t:0.42:f"));
  await expect(page).toHaveURL(/cut=t:0\.42:f(&|$)/);
  await expect(springs).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("announcer")).toHaveText("Section: transverse, 42 % from the top.");
  // Pressed again: back to its cut; the modes and region already hold, so only the section changes and is said as itself.
  await springs.click();
  await expect(page).toHaveURL(/cut=t:0\.4:f(&|$)/);
  await expect(springs).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("announcer")).toHaveText("Section: transverse, 40 % from the top.");
  // The same view from a link is pressed; unlocked from the region (`cutlock=0`) it isn't.
  await page.goto("./?lod=low&debug&layers=b:ghost,w:on&reg=thorax&cut=t:0.4:f");
  await bonesShown(page);
  await openPanel(page);
  await expect(springs).toHaveAttribute("aria-pressed", "true");
  await page.goto("./?lod=low&debug&layers=b:ghost,w:on&reg=thorax&cut=t:0.4:f&cutlock=0");
  await bonesShown(page);
  await openPanel(page);
  await expect(springs).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("cross-sections are generic (M18 DE, DF): a coronal cut through a widget shows its cap, which picks the widget and takes the selection tint", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Bones off: the widgets sit side by side at the front of their regions, so nothing lies beyond a cut one.
  await page.goto("./?lod=low&debug&layers=b:off,w:on");
  await bonesShown(page);
  await expect(page.getByTestId("layers-report").locator("[data-layer=widgets]")).toHaveAttribute("data-nodes", String(WIDGETS.length), { timeout: 60_000 });
  const at = await cutThrough(page, WIDGETS[0]!, "c", "anterior");
  // M18 DF: a click on the cap picks the widget (the ray starts on the kept side and meets its far wall).
  expect(await page.evaluate(({ x, y }) => window.__viewer!.pick(x, y), at)).toBe(WIDGETS[0]);
  await expectCap(page, WIDGETS[0]!, at);
  expect(page.url()).toMatch(/cut=c:0\.\d+/);
  // And the legend names the plane.
  await expect(page.getByTestId("legend-key").locator("[data-key=section]")).toHaveText("Section: coronal");
  expect(errors).toEqual([]);
});
