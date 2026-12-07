import { expect, type Page } from "@playwright/test";

// M18 DE: the cap pixel check of SPEC-organs.md §10, shared by the app's and
// the fixture's e2e. A closed structure is cut through its middle and looked
// at along the plane's normal from the removed side: the pixel at a point of
// its cut face must be the structure's own cap (an opaque, warm face), and
// selecting the structure must tint that same pixel (the cap belongs to its
// instance). With back faces culled (no caps) the pixel shows whatever lies
// beyond the hollow cut instead, so the callers make sure nothing does (a body
// region with the structure alone in it): then it would be the background.

type Mode = "t" | "s" | "c";
type Rgb = [number, number, number];
const BACKGROUND: Rgb = [0x1d, 0x21, 0x26];
const dist = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The section at `mode` through the centre of `id`'s box; returns the client point on its cut face. */
export async function cutThrough(page: Page, id: string, mode: Mode, from: "superior" | "anterior" | "right"): Promise<{ x: number; y: number }> {
  const ends = await page.evaluate((m) => {
    const v = window.__viewer!;
    v.setSection(`${m}:0`);
    const a = v.section().plane!;
    v.setSection(`${m}:1`);
    const b = v.section().plane!;
    return { d: a.normal, s0: -a.constant, s1: -b.constant };
  }, mode);
  const centre = (await page.evaluate((i) => window.__viewer!.bone(i), id))!.centre;
  const s = ends.d[0] * centre[0] + ends.d[1] * centre[1] + ends.d[2] * centre[2];
  const at = (s - ends.s0) / (ends.s1 - ends.s0);
  expect(at).toBeGreaterThan(0);
  expect(at).toBeLessThan(1);
  await page.evaluate(({ m, a }) => window.__viewer!.setSection(`${m}:${a.toFixed(3)}`), { m: mode, a: at });
  expect(await page.evaluate(({ i, f }) => window.__viewer!.frameBone(i, f), { i: id, f: from })).toBe(true);
  await page.mouse.move(2, 2);
  const point = await page.evaluate((i) => window.__viewer!.cutPoint(i), id);
  expect(point, `${id} crosses the plane`).not.toBeNull();
  return page.evaluate((p) => window.__viewer!.project(p), point!);
}

/** The cap pixel check: an opaque, warm (not blue) face that turns bluer when the structure is selected. */
export async function expectCap(page: Page, id: string, at: { x: number; y: number }): Promise<{ cap: Rgb; selected: Rgb }> {
  // Let the camera settle, then read.
  await page.waitForTimeout(300);
  const cap = await page.evaluate(({ x, y }) => window.__viewer!.pixel(x, y), at);
  expect(dist(cap, BACKGROUND), `cap ${cap}`).toBeGreaterThan(40);
  expect(cap[0], `cap ${cap} is warm`).toBeGreaterThan(cap[2]);
  await page.evaluate((i) => window.__viewer!.select(i), id);
  await expect.poll(() => page.evaluate(({ x, y }) => window.__viewer!.pixel(x, y), at)).not.toEqual(cap);
  const selected = await page.evaluate(({ x, y }) => window.__viewer!.pixel(x, y), at);
  // The accent tint (a pale blue on any layer colour) moves the pixel towards blue.
  expect(selected[2] - selected[0], `selected cap ${selected} takes the accent (cap ${cap})`).toBeGreaterThan(cap[2] - cap[0] + 20);
  return { cap, selected };
}
