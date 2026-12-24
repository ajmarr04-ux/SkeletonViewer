import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import vesselIds from "../../content/vessel-ids.json" with { type: "json" };
import located from "../../assets/build/located-in.json" with { type: "json" };

// M21 session EA (SPEC-circulatory §4.5): the arteries are the first real layer
// chunked by body region. The left upper limb's region view fetches only the
// chunks holding one of its members (the limb's own, plus the trunk chunks of
// vessels that reach into it, such as the subclavian artery), and the bytes
// fetched are those files' sizes; the whole body afterwards fetches the rest,
// each chunk once, and every artery is drawn where the manifest says.

type Membership = { coarse: { key: string; regions: string[] }[]; structures: Record<string, { regions: string[]; home?: string }> };
const MEMBERSHIP = located as unknown as Membership;
const ARTERIES = (vesselIds as { id: string; layer: string; meshAvailable: boolean }[]).filter((e) => e.layer === "arteries" && e.meshAvailable).map((e) => e.id);
const REGION = "upper_limb_left";
const fine = new Set(MEMBERSHIP.coarse.find((c) => c.key === REGION)!.regions);
const members = ARTERIES.filter((id) => MEMBERSHIP.structures[id]!.regions.some((r) => fine.has(r)));
const homes = (ids: string[]) => [...new Set(ids.map((id) => MEMBERSHIP.structures[id]!.home!))].sort();
const ALL_CHUNKS = homes(ARTERIES);
const REGION_CHUNKS = homes(members);
const size = (chunk: string) => statSync(new URL(`../../public/models/arteries-${chunk}-low.glb`, import.meta.url)).size;
const bytesOf = (chunks: string[]) => chunks.reduce((n, c) => n + size(c), 0);

test("arteries: the left upper limb fetches only its chunks and their bytes, then the whole body fetches the rest", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const fetched: { chunk: string; bytes: number }[] = [];
  page.on("response", async (r) => {
    const m = /\/models\/arteries-([a-z_]+)-(low|high)\.glb/.exec(r.url());
    if (!m) return;
    expect(m[2], r.url()).toBe("low");
    fetched.push({ chunk: m[1]!, bytes: (await r.body()).byteLength });
  });
  const row = page.getByTestId("layers-report").locator("[data-layer=arteries]");
  const chunks = () => fetched.map((f) => f.chunk).sort();
  const bytes = () => fetched.reduce((n, f) => n + f.bytes, 0);

  expect(members.length).toBeGreaterThan(10);
  expect(REGION_CHUNKS).toContain(REGION);
  expect(REGION_CHUNKS.length).toBeLessThan(ALL_CHUNKS.length);

  await page.goto(`./?lod=low&debug&layers=b:on,r:on&reg=${REGION}`);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  const regionNodes = ARTERIES.filter((id) => REGION_CHUNKS.includes(MEMBERSHIP.structures[id]!.home!)).length;
  await expect(row).toHaveAttribute("data-nodes", String(regionNodes), { timeout: 120_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  await expect.poll(chunks).toEqual(REGION_CHUNKS);
  expect(bytes()).toBe(bytesOf(REGION_CHUNKS));
  const regionBytes = bytes();
  console.log(`arteries, ${REGION} at low: ${REGION_CHUNKS.join(", ")}, ${(regionBytes / 1e3).toFixed(1)} kB of ${(bytesOf(ALL_CHUNKS) / 1e3).toFixed(1)} kB`);
  // Every member of the region is drawn; nothing outside it.
  const drawn = await page.evaluate((ids) => ids.filter((id) => window.__viewer!.solidNow(id)), ARTERIES);
  expect(drawn.sort()).toEqual([...members].sort());

  // The whole body: every other chunk once, added to the same batch.
  await page.evaluate(() => window.__viewer!.leaveRegion());
  await expect(row).toHaveAttribute("data-nodes", String(ARTERIES.length), { timeout: 120_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  await expect.poll(chunks).toEqual(ALL_CHUNKS);
  expect(bytes()).toBe(bytesOf(ALL_CHUNKS));
  const all = await page.evaluate((ids) => ids.filter((id) => window.__viewer!.solidNow(id)).length, ARTERIES);
  expect(all).toBe(ARTERIES.length);
  expect(errors).toEqual([]);
});

// M22 EJ (plan decision 5): a limb's arteries preset turns the arteries On, focuses the limb's region; pressed
// while both hold. Since M25 FB without the tree's limb group, which lacks the axillary artery (its home is the thorax).
test("the arteries of the upper limb (left) preset: the arteries in its region", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  const preset = page.getByTestId("layers-preset-arteries-upper-limb-left");
  await preset.click();
  await expect(preset).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/grp=/);
  await expect(page).toHaveURL(/reg=upper_limb_left/);
  const row = page.getByTestId("layers-report").locator("[data-layer=arteries]");
  await expect(row).toHaveAttribute("data-nodes", /\d+/, { timeout: 120_000 });
  const mine = new Set(MEMBERSHIP.coarse.find((c) => c.key === REGION)!.regions);
  const inRegion = ARTERIES.filter((id) => MEMBERSHIP.structures[id]!.regions.some((r) => mine.has(r)));
  await expect.poll(() => page.evaluate((ids) => ids.filter((id) => window.__viewer!.solidNow(id)).length, ARTERIES), { timeout: 60_000 }).toBeGreaterThan(0);
  const drawn = await page.evaluate((ids) => ids.filter((id) => window.__viewer!.solidNow(id)), ARTERIES);
  expect(drawn).toEqual(expect.arrayContaining(["axillary_artery_left", "brachial_artery_left"]));
  expect(drawn).not.toContain("subclavian_artery_left");
  for (const id of drawn) expect(inRegion, id).toContain(id);
  expect(errors).toEqual([]);
});
