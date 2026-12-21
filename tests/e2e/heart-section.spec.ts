import { expect, test, type Page } from "@playwright/test";
import vesselIds from "../../content/vessel-ids.json" with { type: "json" };
import { cutPoints, type Dir } from "./sectionCheck";

// M23 EO (SPEC-circulatory.md §8.5, §11 M23): cross-sections through the
// heart and the great vessels, in every mode (transverse, sagittal, coronal and
// Match view), the cut faces and picking on them. Each structure is shown alone
// (selected, ghosts off), so beyond its cut there is nothing: a pixel on the cut
// face that isn't the background is the structure's cap, and a click there
// picks it. The chambers are thick-walled shells, so the points checked are in
// the cut wall (`cutInside`), not the cavity; the shells are open along their
// rims (the source's, QUESTIONS 182), so a cut near those shows the background
// through, and each cut checks up to 8 points. The pulmonary trunk's open ends
// are closed by the build (QUESTIONS 196). The transverse cuts through the
// aorta and the venae cavae are in thin.spec.ts (M22 EK).

type Rgb = [number, number, number];
type Mode = "t" | "s" | "c" | "v";
const BACKGROUND: Rgb = [0x1d, 0x21, 0x26];
// Each mode looked at from its removed side; Match view an oblique plane seen from the front.
const FROM = { t: "superior", s: "right", c: "anterior", v: "anterior" } as const;
const OBLIQUE: Dir = (() => {
  const d = [0.45, -0.3, -0.84];
  const n = Math.hypot(...d);
  return d.map((x) => x / n) as unknown as Dir;
})();

async function open(page: Page, query: string, layer: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`./?lod=low&debug${query}`);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await expect(page.getByTestId("layers-report").locator(`[data-layer=${layer}]`)).toHaveAttribute("data-nodes", /\d+/, { timeout: 150_000 });
  return errors;
}

type Row = { id: string; layer?: string; meshAvailable: boolean };
const HEART_PARTS = (vesselIds as Row[]).filter((r) => r.layer === "heart" && r.meshAvailable).map((r) => r.id);

/** What the pixel at each point shows and what a click there picks. */
async function probe(page: Page, points: { x: number; y: number }[]) {
  await page.waitForTimeout(400);
  return page.evaluate((ps) => ps.map(({ x, y }) => ({ px: window.__viewer!.pixel(x, y), picked: window.__viewer!.pick(x, y) })), points);
}
const isBackground = (px: Rgb) => Math.hypot(px[0] - BACKGROUND[0], px[1] - BACKGROUND[1], px[2] - BACKGROUND[2]) <= 40;
// Candidates per cut: an open shell's rim can mislead the best one (QUESTIONS 182).
const CANDIDATES = 8;

/**
 * Cut `id` (drawn alone) through its middle in `mode`: of the points inside its cut, the best that shows a cap
 * (not the background) must be picked as `id`, and at least one must (all of them, with `closed`). How many
 * showed the background is noted.
 */
async function checkCut(page: Page, id: string, mode: Mode, closed = false) {
  const points = await cutPoints(page, id, mode, FROM[mode], { dir: OBLIQUE, inside: CANDIDATES });
  const seen = await probe(page, points);
  const capped = seen.filter((s) => !isBackground(s.px));
  const where = `${id} ${mode}: ${JSON.stringify(seen)}`;
  expect(capped.length, where).toBeGreaterThan(0);
  if (closed) expect(capped.length, where).toBe(seen.length);
  // Drawn alone: whatever isn't the background is the structure's cap, and picks it.
  for (const c of capped) expect(c.picked, where).toBe(id);
  test.info().annotations.push({ type: "holes", description: `${id} ${mode}: ${seen.length - capped.length} of ${seen.length} points show the background` });
}

const CHAMBERS = ["left_ventricle", "right_ventricle", "left_atrium", "right_atrium"] as const;

for (const id of CHAMBERS) {
  test(`the ${id.replace(/_/g, " ")} in section: every mode caps its cut wall, and a click on it picks it`, async ({ page }) => {
    test.setTimeout(240_000);
    const hid = HEART_PARTS.filter((p) => p !== id).join(",");
    const errors = await open(page, `&layers=b:on,h:on&sel=${id}&ghost=0&hid=${hid}`, "heart");
    expect(await page.evaluate((other) => window.__viewer!.solidNow(other), HEART_PARTS.find((p) => p !== id)!)).toBe(false);
    for (const mode of ["t", "s", "c", "v"] as const) await checkCut(page, id, mode);
    expect(errors).toEqual([]);
  });
}

test("the whole heart in section: a click on each chamber's cut wall picks that chamber", async ({ page }) => {
  test.setTimeout(240_000);
  // The heart layer alone, every part drawn.
  const errors = await open(page, "&layers=b:off,h:on", "heart");
  for (const id of CHAMBERS)
    for (const mode of ["t", "c"] as const) {
      const seen = await probe(page, await cutPoints(page, id, mode, FROM[mode], { inside: CANDIDATES }));
      // Nothing selected: the caps are the heart's own colour, darkened (warm), and most of the points pick the
      // chamber (through an open rim a click can reach the chamber behind: the right atrium's, transverse).
      const where = `${id} ${mode}: ${JSON.stringify(seen)}`;
      for (const p of seen) expect(p.px[0], `${where} is warm`).toBeGreaterThan(p.px[2]);
      expect(seen.filter((p) => p.picked === id).length * 2, where).toBeGreaterThanOrEqual(seen.length);
    }
  expect(errors).toEqual([]);
});

for (const [layer, code, ids] of [
  ["arteries", "r", ["ascending_aorta", "aortic_arch", "thoracic_aorta", "abdominal_aorta", "pulmonary_trunk"]],
  ["veins", "v", ["superior_vena_cava", "inferior_vena_cava_thoracic_part", "inferior_vena_cava_abdominal_part"]],
] as const) {
  test(`the great ${layer} in section: sagittal, coronal and Match view cap their cuts, and a click picks them`, async ({ page }) => {
    test.setTimeout(300_000);
    const errors = await open(page, `&layers=b:on,${code}:on&sel=${ids[0]}&ghost=0`, layer);
    for (const id of ids) {
      await page.evaluate((i) => window.__viewer!.select(i), id);
      await expect.poll(() => page.evaluate(() => window.__viewer!.state().sel)).toBe(id);
      // The pulmonary trunk's ends are closed by the build (`holeMaxEdges` 48, QUESTIONS 196): its transverse cut
      // is checked here too, and no point of any of its cuts may look out through an end.
      const trunk = id === "pulmonary_trunk";
      const modes = trunk ? (["t", "s", "c", "v"] as const) : (["s", "c", "v"] as const);
      for (const mode of modes) await checkCut(page, id, mode, trunk);
    }
    expect(errors).toEqual([]);
  });
}
