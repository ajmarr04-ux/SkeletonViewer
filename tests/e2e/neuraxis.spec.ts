import { expect, test } from "@playwright/test";
import located from "../../assets/build/located-in.json" with { type: "json" };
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
