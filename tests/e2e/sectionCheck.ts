import { expect, type Page } from "@playwright/test";

// M18 DE: the cap pixel check of SPEC-organs.md §10, shared by the app's and
// the fixture's e2e. A closed structure is cut through its middle and looked
// at along the plane's normal from the removed side: the pixel at a point of
// its cut face must be the structure's own cap (an opaque, warm face), and
// selecting the structure must tint that same pixel (the cap belongs to its
// instance). With back faces culled (no caps) the pixel shows whatever lies
// beyond the hollow cut instead, so the callers make sure nothing does (a body
// region with the structure alone in it): then it would be the background.

type Mode = "t" | "s" | "c" | "v";
/** Match view's direction (unit), written as the URL writes it. */
export type Dir = readonly [number, number, number];
type Rgb = [number, number, number];
const BACKGROUND: Rgb = [0x1d, 0x21, 0x26];
const dist = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * The section at `mode` through the centre of `id`'s box, framed from `from`;
 * returns the client point on its cut face. Match view (`v`) takes `dir`, the
 * plane's direction (unit). The point is `cutPoint`'s.
 */
export async function cutThrough(
  page: Page,
  id: string,
  mode: Mode,
  from: "superior" | "anterior" | "right",
  opts: { dir?: Dir } = {},
): Promise<{ x: number; y: number }> {
  return (await cutPoints(page, id, mode, from, opts))[0]!;
}

/**
 * As `cutThrough`, but with `inside` the points are `cutInside`'s, up to
 * `inside` of them, best first: they hold for a hollow section (a heart
 * chamber, M23 EO).
 */
export async function cutPoints(
  page: Page,
  id: string,
  mode: Mode,
  from: "superior" | "anterior" | "right",
  opts: { dir?: Dir; inside?: number } = {},
): Promise<{ x: number; y: number }[]> {
  const tail = mode === "v" ? `:${(opts.dir ?? [0, 0, -1]).map((x) => x.toFixed(3)).join(",")}` : "";
  const ends = await page.evaluate(
    ({ m, t }) => {
      const v = window.__viewer!;
      v.setSection(`${m}:0${t}`);
      const a = v.section().plane!;
      v.setSection(`${m}:1${t}`);
      const b = v.section().plane!;
      return { d: a.normal, s0: -a.constant, s1: -b.constant };
    },
    { m: mode, t: tail },
  );
  const centre = (await page.evaluate((i) => window.__viewer!.bone(i), id))!.centre;
  const s = ends.d[0] * centre[0] + ends.d[1] * centre[1] + ends.d[2] * centre[2];
  const at = (s - ends.s0) / (ends.s1 - ends.s0);
  expect(at).toBeGreaterThan(0);
  expect(at).toBeLessThan(1);
  await page.evaluate(({ m, a, t }) => window.__viewer!.setSection(`${m}:${a.toFixed(3)}${t}`), { m: mode, a: at, t: tail });
  expect(await page.evaluate(({ i, f }) => window.__viewer!.frameBone(i, f), { i: id, f: from })).toBe(true);
  await page.mouse.move(2, 2);
  const points = await page.evaluate(
    ({ i, inside }) => (inside ? window.__viewer!.cutInside(i, inside) : [window.__viewer!.cutPoint(i)].filter((p) => p !== null)),
    { i: id, inside: opts.inside ?? 0 },
  );
  expect(points.length, `${id} crosses the plane`).toBeGreaterThan(0);
  return page.evaluate((ps) => ps.map((p) => window.__viewer!.project(p)), points);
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
