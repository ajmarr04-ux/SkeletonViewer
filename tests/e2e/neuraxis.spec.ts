import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import located from "../../assets/build/located-in.json" with { type: "json" };
import peel from "../../assets/build/neuraxis-peel.json" with { type: "json" };
import colours from "../../content/neuraxis/colours.json" with { type: "json" };
import depthTable from "../../content/neuraxis/depth.json" with { type: "json" };
import neuraxisIds from "../../content/neuraxis-ids.json" with { type: "json" };
import { cutPoints } from "./sectionCheck";

// M26 session FG (SPEC-nervous.md §4.2): the brain, spinal cord, eye and ear,
// one layer chunked by body region. The head's view fetches only the chunks
// holding one of its members, then the whole body the rest, everything in its
// place; and a section shows a repaired structure closed and a kept opening's
// structure still cut.

type Membership = { coarse: { key: string; regions: string[] }[]; structures: Record<string, { regions: string[]; home?: string }> };
const MEMBERSHIP = located as unknown as Membership;
const ROWS = (neuraxisIds as { id: string; group: string[]; meshAvailable: boolean }[]).filter((e) => e.meshAvailable);
const IDS = ROWS.map((e) => e.id);
const homes = (ids: string[]) => [...new Set(ids.map((id) => MEMBERSHIP.structures[id]!.home!))].sort();

test("brain and cord: the left arm fetches nothing of it, the head only the head's files, then the whole body the rest", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const fetched: string[] = [];
  page.on("request", (r) => {
    const m = /\/models\/neuraxis-([a-z_]+)-low\.glb/.exec(r.url());
    if (m) fetched.push(m[1]!);
  });
  const chunks = () => [...fetched].sort();
  const row = page.getByTestId("layers-report").locator("[data-layer=neuraxis]");
  const fine = new Set(MEMBERSHIP.coarse.find((c) => c.key === "head")!.regions);
  const members = IDS.filter((id) => MEMBERSHIP.structures[id]!.regions.some((r) => fine.has(r)));
  expect(homes(members).length).toBeLessThan(homes(IDS).length);

  await page.goto("./?lod=low&debug&layers=b:on,e:on&reg=upper_limb_left");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  await page.waitForTimeout(1500);
  expect(chunks()).toEqual([]);

  await page.goto("./?lod=low&debug&layers=b:on,e:on&reg=head");
  await expect.poll(chunks, { timeout: 120_000 }).toEqual(homes(members));
  await expect(row).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  const drawn = await page.evaluate((ids) => ids.filter((id) => window.__viewer!.solidNow(id)), IDS);
  expect(drawn.sort()).toEqual([...members].sort());

  await page.evaluate(() => window.__viewer!.leaveRegion());
  await expect(row).toHaveAttribute("data-nodes", String(IDS.length), { timeout: 120_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  await expect.poll(chunks).toEqual(homes(IDS));
  expect(errors).toEqual([]);
});

// Drawn without the rest of its group (the brainstem, the cerebellum…): whatever isn't the background is the structure's own cut face, and picks it.
const BACKGROUND = [0x1d, 0x21, 0x26];
test("brain and cord in section: joined and repaired structures show closed cut faces, and a click on one picks it", async ({ page }) => {
  test.setTimeout(300_000);
  for (const [id, mode, from] of [
    ["pons", "t", "superior"], // joined at the midline
    ["white_matter_of_cerebral_hemisphere_left", "c", "anterior"],
    ["biventral_lobule_right", "s", "right"],
    ["white_matter_of_spinal_cord", "t", "superior"], // its median septum taken out, its cut end closed below the rim
  ] as const) {
    const group = ROWS.find((r) => r.id === id)!.group[0];
    const hid = ROWS.filter((r) => r.group[0] === group && r.id !== id).map((r) => r.id);
    await page.goto(`./?lod=low&debug&layers=b:off,e:on&sel=${id}&hid=${hid.join(",")}`);
    await expect(page.getByTestId("layers-report").locator("[data-layer=neuraxis]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
    const points = await cutPoints(page, id, mode, from, { inside: 6 });
    await page.waitForTimeout(400);
    const seen = await page.evaluate((ps) => ps.map(({ x, y }) => ({ px: window.__viewer!.pixel(x, y), picked: window.__viewer!.pick(x, y) })), points);
    for (const c of seen) {
      expect(Math.hypot(...c.px.map((v, i) => v - BACKGROUND[i]!)), `${id}: ${JSON.stringify(seen)}`).toBeGreaterThan(40);
      expect(c.picked, `${id}: ${JSON.stringify(seen)}`).toBe(id);
    }
  }
});

test("brain and cord Off (the default): no model of it is fetched", async ({ page }) => {
  const own: string[] = [];
  page.on("request", (r) => {
    if (/neuraxis/.test(r.url())) own.push(r.url());
  });
  await page.goto("./?lod=both&debug&layers=b:on,n:on");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await expect(page.getByTestId("layers-report").locator("[data-layer=nerves]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  expect(own).toEqual([]);
});

// M26 session FH (SPEC-nervous §7.2, D4): every buried part is reached by search, tree or link (a selection), drawn solid
// with the rest ghosted, and "Peel to see" takes away what covers it.
type PeelRow = { id: string; stop?: number; inside?: string };
const BURIED = (peel.structures as PeelRow[]).filter((r) => r.stop !== undefined);
test("the sweep: every buried part, selected, is solid and focused with its container ghosted; Peel to see sets the stop that uncovers it", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("./?lod=low&debug&layers=b:off,e:on");
  await expect(page.getByTestId("layers-report").locator("[data-layer=neuraxis]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  const panel = page.getByTestId("info-panel");
  const problems: string[] = [];
  for (const r of BURIED) {
    await page.evaluate((id) => window.__viewer!.select(id), r.id);
    await expect(panel).toHaveAttribute("data-id", r.id);
    const now = await page.evaluate(
      ({ id, inside }) => ({ sel: window.__viewer!.state().sel, solid: window.__viewer!.solidNow(id), cover: inside ? window.__viewer!.solidNow(inside) : false, note: document.querySelector("[data-testid=peel-note] p")?.textContent ?? null }),
      { id: r.id, inside: r.inside },
    );
    if (now.sel !== r.id || now.solid !== true || now.cover !== false) problems.push(`${r.id}: ${JSON.stringify(now)}`);
    if ((now.note !== null) !== r.stop! > 0 || (now.note !== null && now.note.startsWith("Inside: ") !== (r.inside !== undefined))) problems.push(`${r.id}: note "${now.note}"`);
  }
  expect(problems).toEqual([]);
  expect(BURIED.length).toBeGreaterThan(100);
});

test("Peel to see: from a nucleus in search to its depth stop, in the URL, announced, and the note goes", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("./?lod=low&debug&layers=b:off,e:on&sel=red_nucleus_left");
  await expect(page.getByTestId("layers-report").locator("[data-layer=neuraxis]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  const note = page.getByTestId("peel-note");
  await expect(note).toContainText("Inside: Midbrain");
  const { violations } = await new AxeBuilder({ page }).include("[data-testid=info-panel]").analyze();
  expect(violations).toEqual([]);
  await page.getByTestId("peel-to-see").click();
  await expect(note).toHaveCount(0);
  await expect(page).toHaveURL(/e:on:3/);
  await expect(page.getByTestId("announcer")).toContainText("Meninges, outer surfaces and white matter hidden");
  await expect(page.locator("#panel-title")).toBeFocused();
  // Back to the whole view: the midbrain is gone, so a click on the nucleus reaches it.
  while (await page.evaluate(() => window.__viewer!.state().sel !== null)) await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(() => [window.__viewer!.solidNow("midbrain"), window.__viewer!.solidNow("red_nucleus_left")])).toEqual([false, true]);
  // Covered, not inside anything: the thalamus. An outer fold has no note.
  await page.goto("./?lod=low&debug&layers=b:off,e:on&sel=thalamus_left");
  await expect(note).toContainText("Covered by other structures.");
  await page.goto("./?lod=low&debug&layers=b:off,e:on&sel=calcarine_sulcus_left");
  await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "calcarine_sulcus_left");
  await expect(note).toHaveCount(0);
});

// M26 session FK (SPEC-nervous §7.1): the layer's own depth control draws exactly what the depth file says at each stop.
test("the depth control: each stop draws exactly the depth file's structures, solid and ghosted, beside the muscles' own, and a shared link keeps it", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const table = depthTable as Record<string, number>;
  const key = (id: string) => id.replace(/_(left|right)$/, "");
  const parentOf = new Map((neuraxisIds as { id: string; parent?: string | null }[]).map((e) => [e.id, e.parent]));
  const depth = (id: string) => table[key(id)] ?? table[key(parentOf.get(id) ?? "")] ?? NaN;
  const left = (stop: number) => IDS.filter((id) => depth(id) > stop).sort();
  expect(IDS.filter((id) => Number.isNaN(depth(id)))).toEqual([]);
  const solid = () => page.evaluate((all) => all.filter((id) => window.__viewer!.solidNow(id)).sort(), IDS);
  const ready = () => expect(page.getByTestId("layers-report").locator("[data-layer=neuraxis]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });

  await page.goto("./?lod=low&debug&layers=b:off,m:on:1,e:on");
  await ready();
  await expect(page.getByTestId("layers-report").locator("[data-layer=muscles]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  const control = page.getByTestId("depth-neuraxis");
  await expect(control.getByRole("radio")).toHaveCount(4);
  await expect.poll(solid).toEqual(left(0));
  for (const [stop, said] of [
    [1, "Meninges hidden"],
    [2, "Meninges and outer surfaces hidden"],
    [3, "Meninges, outer surfaces and white matter hidden"],
  ] as const) {
    await page.getByTestId(`depth-neuraxis-${stop}`).check();
    await expect.poll(solid).toEqual(left(stop));
    expect(left(stop).length).toBeLessThan(left(stop - 1).length);
    await expect(page.getByTestId("announcer")).toContainText(said);
    await expect(page).toHaveURL(new RegExp(`m:on:1.*e:on:${stop}`)); // the muscles keep their own stop
  }
  await expect(page.getByTestId("depth-muscles-1")).toBeChecked();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"]).analyze();
  expect(violations).toEqual([]);

  // Ghosted, the stop holds; the link opens the same view, and All brings everything back.
  await page.getByTestId("layer-neuraxis-ghost").check();
  await expect.poll(solid).toEqual([]);
  await expect(page).toHaveURL(/e:ghost:3/);
  await page.getByTestId("layer-neuraxis-on").check();
  await expect(page).toHaveURL(/e:on:3/);
  await page.goto(page.url());
  await ready();
  await expect.poll(solid).toEqual(left(3));
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  await expect(page.getByTestId("depth-neuraxis-3")).toBeChecked();
  await page.getByTestId("depth-neuraxis-0").check();
  await expect.poll(solid).toEqual(left(0));
  expect(errors).toEqual([]);
});

test("natural colours: grey and white matter in their own colours, one colour with Uniform, per the table", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("./?lod=low&debug&layers=b:off,e:on");
  await expect(page.getByTestId("layers-report").locator("[data-layer=neuraxis]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  const drawn = (id: string) => page.evaluate((i) => window.__viewer!.drawnColour(i), id);
  expect(await drawn("precentral_gyrus_left")).toBe(colours.swatches.gyrus.hex);
  expect(await drawn("corpus_callosum")).toBe(colours.swatches.cerebral_white_matter.hex);
  expect(await drawn("third_ventricle")).toBe(colours.swatches.ventricle.hex);
  await page.evaluate(() => localStorage.setItem("skeleton-viewer:uniform-colours", "neuraxis"));
  await page.reload();
  await expect(page.getByTestId("layers-report").locator("[data-layer=neuraxis]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  expect(await drawn("corpus_callosum")).toBe("#cca890");
});
