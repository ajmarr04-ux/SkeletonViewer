import { statSync } from "node:fs";
import { expect, test } from "@playwright/test";
import located from "../../assets/build/located-in.json" with { type: "json" };
import tierSets from "../golden/tiers.json" with { type: "json" };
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

// M25 FA (SPEC-nervous.md §5.5): the presets, one after another in one page, since each must hold whatever the last left behind.
test("nerve presets: a limb, then the cranial nerves, then the neurovascular limb over an isolated group", async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./?lod=low&debug");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  const distance = () =>
    page.evaluate(() => {
      const c = window.__viewer!.camera();
      return Math.hypot(...c.position.map((x, i) => x - c.target[i]!));
    });
  const home = await distance();
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  const press = async (id: string) => {
    const preset = page.getByTestId(`layers-preset-${id}`);
    await preset.click();
    await expect(preset).toHaveAttribute("aria-pressed", "true", { timeout: 60_000 });
  };
  const drawn = (ids: string[]) => page.evaluate((all) => all.filter((id) => window.__viewer!.solidNow(id)).sort(), ids);
  const inLimb = (limb: string) => {
    const mine = new Set(MEMBERSHIP.coarse.find((c) => c.key === limb)!.regions);
    return NERVES.filter((id) => MEMBERSHIP.structures[id]!.regions.some((r) => mine.has(r))).sort();
  };

  await press("nerves-lower-limb-left");
  await expect.poll(() => drawn(NERVES), { timeout: 120_000 }).toEqual(inLimb("lower_limb_left"));
  expect(inLimb("lower_limb_left")).toEqual(expect.arrayContaining(["sciatic_nerve_left", "femoral_nerve_left", "tibial_nerve_left"]));

  // Framed on the leg (M25 FC), though the bones are Off and the nerves hadn't loaded when it was pressed.
  await expect.poll(distance).toBeLessThan(home * 0.8);

  // Nothing of the cranial group is in the leg: the region is left, so the view isn't empty.
  await press("cranial-nerves");
  await expect(page).toHaveURL(/grp=nerves\.cranial/);
  await expect(page).not.toHaveURL(/reg=/);
  await expect.poll(() => drawn(NERVES), { timeout: 120_000 }).toEqual(expect.arrayContaining(["optic_nerve_left", "vagus_nerve_right"]));
  expect(await drawn(NERVES)).not.toContain("sciatic_nerve_left");

  // A group isolated in the same region is cleared by the neurovascular preset.
  await page.goto("./?lod=low&debug&layers=b:on,r:on&grp=arteries.upper_limb_left&reg=upper_limb_left");
  await page.waitForFunction(() => window.__viewer !== undefined);
  await expect(page).toHaveURL(/grp=arteries\.upper_limb_left/);
  await page.getByRole("button", { name: "Layers", exact: true }).click();
  await press("neurovascular-upper-limb-left");
  await expect(page).not.toHaveURL(/grp=/);
  await expect(page).toHaveURL(/reg=upper_limb_left/);
  await expect.poll(distance).toBeLessThan(home * 0.8);
  await expect.poll(() => drawn(NERVES), { timeout: 120_000 }).toEqual(inLimb("upper_limb_left"));
  await expect.poll(() => drawn(["axillary_artery_left", "axillary_vein_left", "basilic_vein_left", "brachial_artery_left"]), { timeout: 120_000 }).toEqual(["axillary_artery_left", "axillary_vein_left", "basilic_vein_left", "brachial_artery_left"]);
  expect(errors).toEqual([]);
});

test("a nerve's panel: links to its trunk and branches, muscles by layer, an area of skin focuses the region", async ({ page }) => {
  test.setTimeout(180_000);
  const panel = page.getByTestId("info-panel");
  await page.goto("./?lod=low&debug&layers=b:on,n:on&sel=radial_nerve_left");
  await expect(panel.getByTestId("innervates-muscles")).toContainText("Triceps brachii", { timeout: 120_000 });
  await panel.getByTestId("section-branches").getByText("Deep branch of radial nerve").click();
  await expect(panel).toHaveAttribute("data-id", "deep_branch_of_radial_nerve_left");
  await expect(panel.getByTestId("section-branch-of")).toContainText("Radial nerve");
  await page.evaluate(() => window.__viewer!.select("great_auricular_nerve_left"));
  await panel.getByTestId("innervates-regions").getByText("Ear", { exact: true }).click();
  await expect(page).toHaveURL(/reg=ear/);
});

// M25 FC (SPEC-nervous.md §5.2): the tier views draw exactly the approved tier sets' nerves, and the muscles on their layer.
test("a nerve's branches and territory, then a ganglion's nerves: exactly those nerves are drawn, and its muscles", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const sets = tierSets as unknown as Record<string, { t1: string[]; t2: string[] }>;
  const drawn = (ids: string[]) => page.evaluate((all) => all.filter((id) => window.__viewer!.solidNow(id)).sort(), ids);
  const nervesOf = (id: string, t: "t1" | "t2") => NERVES.filter((n) => n === id || sets[id]![t].includes(n)).sort();
  const panel = page.getByTestId("info-panel");
  const said = page.getByTestId("announcer");
  await page.goto("./?lod=low&debug&layers=b:on,m:on,n:on&sel=radial_nerve_left");
  await expect(panel).toHaveAttribute("data-id", "radial_nerve_left", { timeout: 120_000 });
  await expect(page.getByTestId("layers-report").locator("[data-layer=muscles]")).toHaveAttribute("data-bounds-ok", "true", { timeout: 120_000 });

  await expect(panel.getByTestId("show-related")).toHaveText("Show branches", { timeout: 60_000 });
  await panel.getByTestId("show-related").click();
  await expect(page).toHaveURL(/tier=1/);
  await expect.poll(() => drawn(NERVES), { timeout: 60_000 }).toEqual(nervesOf("radial_nerve_left", "t1"));
  await expect(said).toHaveText(/^Radial nerve, left: nerve branches shown, \d+ nerves\.$/);
  const muscles = ["brachioradialis_left", "extensor_pollicis_longus_left", "pronator_teres_left"];
  expect(await drawn(muscles)).toEqual([]);

  await expect(panel.getByTestId("expand-region")).toHaveText("Show territory");
  await panel.getByTestId("expand-region").click();
  await expect(page).toHaveURL(/tier=2/);
  await expect.poll(() => drawn(NERVES), { timeout: 60_000 }).toEqual(nervesOf("radial_nerve_left", "t2"));
  // The extensors, the long thumb one through the posterior interosseous nerve; not the median nerve's pronator teres.
  await expect.poll(() => drawn(muscles)).toEqual(["brachioradialis_left", "extensor_pollicis_longus_left"]);
  await expect(said).toHaveText(/^Radial nerve, left: nerve territory shown, .*muscles/);

  const ganglion = "trigeminal_ganglion_left";
  await page.evaluate((id) => window.__viewer!.select(id), ganglion);
  await expect(panel).toHaveAttribute("data-id", ganglion);
  await expect(panel.getByTestId("show-related")).toHaveText("Show nerves");
  await panel.getByTestId("show-related").click();
  await expect.poll(() => drawn(NERVES), { timeout: 60_000 }).toEqual(nervesOf(ganglion, "t1"));
  expect(nervesOf(ganglion, "t1").length).toBeGreaterThan(2);
  expect(errors).toEqual([]);
});

// M25 FB (D9): the muscles' chunk carries the links, so the section fills with the nerves Off, and works both ways.
test("Nerve supply on a muscle's panel, the nerves Off; its link opens the nerve", async ({ page }) => {
  test.setTimeout(180_000);
  const panel = page.getByTestId("info-panel");
  await page.goto("./?lod=low&debug&layers=b:on,m:on&sel=triceps_brachii_left");
  await expect(panel.getByTestId("section-innervation")).toContainText("Radial nerve", { timeout: 120_000 });
  await panel.getByTestId("section-nerve-supply").getByText("Radial nerve", { exact: true }).click();
  await expect(panel).toHaveAttribute("data-id", "radial_nerve_left");
  await expect(panel.getByTestId("innervates-muscles")).toContainText("Triceps brachii", { timeout: 120_000 });
  // The user's answer to QUESTIONS 215: an organ, and a tooth (the eager layer).
  for (const [id, nerve] of [["stomach", "Vagus nerve (X) (left)"], ["tooth_36", "Inferior alveolar nerve"]] as const) {
    await page.goto(`./?lod=low&debug&layers=b:on,o:on&sel=${id}`);
    await expect(panel.getByTestId("section-nerve-supply")).toContainText(nerve, { timeout: 120_000 });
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
