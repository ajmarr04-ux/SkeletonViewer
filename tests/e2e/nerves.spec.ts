import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import located from "../../assets/build/located-in.json" with { type: "json" };
import nerveIds from "../../content/nerve-ids.json" with { type: "json" };

// M24 session ET (SPEC-nervous.md §4.2): the nerves layer, chunked by body
// region like the vessels. A limb's view fetches only the chunks holding one of
// its members, then the whole body the rest; and the two model notes: a nerve
// this project drew says so (QUESTIONS 204), a nerve with no model says that.

type Membership = { coarse: { key: string; regions: string[] }[]; structures: Record<string, { regions: string[]; home?: string }> };
const MEMBERSHIP = located as unknown as Membership;
const NERVES = (nerveIds as { id: string; meshAvailable: boolean }[]).filter((e) => e.meshAvailable).map((e) => e.id);
const REGION = "upper_limb_left";
const fine = new Set(MEMBERSHIP.coarse.find((c) => c.key === REGION)!.regions);
const members = NERVES.filter((id) => MEMBERSHIP.structures[id]!.regions.some((r) => fine.has(r)));
const homes = (ids: string[]) => [...new Set(ids.map((id) => MEMBERSHIP.structures[id]!.home!))].sort();
const size = (chunk: string) => statSync(new URL(`../../public/models/nerves-${chunk}-low.glb`, import.meta.url)).size;

test("nerves: the left upper limb fetches only its chunks, then the whole body the rest, every nerve in its place", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const fetched: { chunk: string; bytes: number }[] = [];
  page.on("response", async (r) => {
    const m = /\/models\/nerves-([a-z_]+)-low\.glb/.exec(r.url());
    if (m) fetched.push({ chunk: m[1]!, bytes: (await r.body()).byteLength });
  });
  const chunks = () => fetched.map((f) => f.chunk).sort();
  const row = page.getByTestId("layers-report").locator("[data-layer=nerves]");
  const near = homes(members);
  expect(near).toContain(REGION);
  expect(near.length).toBeLessThan(homes(NERVES).length);

  await page.goto(`./?lod=low&debug&layers=b:on,n:on&reg=${REGION}`);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  await expect.poll(chunks, { timeout: 120_000 }).toEqual(near);
  expect(fetched.reduce((n, f) => n + f.bytes, 0)).toBe(near.reduce((n, c) => n + size(c), 0));
  await expect(row).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  const drawn = await page.evaluate((ids) => ids.filter((id) => window.__viewer!.solidNow(id)), NERVES);
  expect(drawn.sort()).toEqual([...members].sort());

  await page.evaluate(() => window.__viewer!.leaveRegion());
  await expect(row).toHaveAttribute("data-nodes", String(NERVES.length), { timeout: 120_000 });
  await expect(row).toHaveAttribute("data-bounds-ok", "true");
  await expect.poll(chunks).toEqual(homes(NERVES));
  expect(errors).toEqual([]);
});

test("nerves: a drawn nerve and a nerve with no model each say so; a source nerve has no note", async ({ page }) => {
  test.setTimeout(180_000);
  const panel = page.getByTestId("info-panel");
  for (const [id, note, text] of [
    ["phrenic_nerve_left", "drawn-note", "Drawn for this app"],
    ["lacrimal_nerve_left", "no-model-note", "No 3D model"],
    ["median_nerve_left", null, ""],
  ] as const) {
    await page.goto(`./?lod=low&debug&layers=b:on,n:on&sel=${id}`);
    await expect(panel).toBeVisible({ timeout: 120_000 });
    await expect.poll(() => page.evaluate(() => window.__viewer?.state().sel), { timeout: 120_000 }).toBe(id); // data-focus names only what is drawn
    if (note) await expect(panel.getByTestId(note)).toContainText(text);
    for (const other of ["drawn-note", "no-model-note"]) if (other !== note) await expect(panel.getByTestId(other)).toHaveCount(0);
  }
});

test("nerves Off (the default): no nerve model, content or centreline is fetched", async ({ page }) => {
  const nervous: string[] = [];
  page.on("request", (r) => {
    if (/nerve|nervous/.test(r.url())) nervous.push(r.url());
  });
  await page.goto("./?lod=both&debug&layers=b:on,m:on,r:on");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  for (const l of ["muscles", "arteries"]) await expect(page.getByTestId("layers-report").locator(`[data-layer=${l}]`)).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });
  await expect(page.getByTestId("layers-report").locator("[data-layer=nerves]")).toHaveCount(0); // never mounted
  expect(nervous).toEqual([]);
});
