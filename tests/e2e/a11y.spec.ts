import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Milestone 5 session O, plan step 11: axe-core (WCAG 2.0 / 2.1 / 2.2 A and AA
// rules) on every state of the UI the plan lists. Zero violations.
//
// No rule is disabled. axe can't see inside the WebGL canvas; what it checks
// there is the canvas element's accessible name and role. The 3D view's
// contents are covered by the keyboard pass (Tab cursor, tree as the twin of the
// view) in sidebar.spec.ts and the manual pass written up in the plan.

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

async function open(page: Page, query = "", hash = "") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`./?lod=low&debug${query}${hash}`);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  return errors;
}

async function axe(page: Page, what: string) {
  // Let transitions finish so colours are read at their final values.
  await page.waitForTimeout(400);
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = result.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 5).map((n) => `${n.target.join(" ")}: ${n.failureSummary?.split("\n").slice(1).join(" ").trim()}`),
  }));
  expect(summary, `axe violations: ${what}`).toEqual([]);
  // Sanity: axe really ran over the page.
  expect(result.passes.length, what).toBeGreaterThan(10);
}

test.describe("axe: desktop", () => {
  test("the harness catches a planted violation", async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      const b = document.createElement("button");
      b.id = "planted";
      document.body.append(b); // a button with no accessible name
    });
    const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(result.violations.map((v) => v.id)).toContain("button-name");
  });

  test("full skeleton, selected bone, tier 2, group", async ({ page }) => {
    const errors = await open(page);
    await axe(page, "full skeleton");

    await page.evaluate(() => window.__viewer!.select("femur_left"));
    await expect(page.getByTestId("info-panel").getByRole("heading", { level: 2 })).toHaveText("Femur");
    await axe(page, "selected bone, panel open");

    await page.getByTestId("tool-related").click();
    await page.getByTestId("tool-region").click();
    await expect.poll(() => new URL(page.url()).searchParams.get("tier")).toBe("2");
    await axe(page, "tier 2");

    await page.goto("./?lod=low&debug&grp=dentition.type.molars");
    await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
    await expect(page.getByTestId("group-count")).toBeVisible();
    await axe(page, "group (molars)");
    expect(errors).toEqual([]);
  });

  test("sidebar with results and with the tree", async ({ page }) => {
    await open(page, "&sel=femur_left");
    await page.getByTestId("sidebar-toggle").click();
    await expect(page.getByTestId("tree")).toBeVisible();
    await axe(page, "sidebar, tree");
    await page.getByTestId("search-input").fill("rib");
    await expect(page.getByTestId("search-results").getByRole("option").first()).toBeVisible();
    await axe(page, "sidebar, search results");
  });

  test("each toolbar popover open (and More, when used); labels and colour by region on", async ({ page }) => {
    // Tier 1, so Ghost opacity and Explode are in the toolbar too.
    await open(page, "&sel=femur_left&tier=1");
    const bar = page.getByRole("navigation", { name: "View controls" });
    const checked: string[] = [];
    for (const name of ["Views", "Ghost opacity", "Explode", "Section", "Layers", "Settings", "More"]) {
      const button = bar.getByRole("button", { name, exact: true });
      if ((await button.count()) === 0) continue; // in "More" at this width, or "More" isn't needed
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await axe(page, `popover: ${name}`);
      checked.push(name);
      await page.keyboard.press("Escape");
      await expect(button).toHaveAttribute("aria-expanded", "false");
    }
    // Every popover was seen, either on its own or inside "More".
    expect(checked).toContain("Views");
    if (!checked.includes("More")) expect(checked).toEqual(["Views", "Ghost opacity", "Explode", "Section", "Layers", "Settings"]);

    await page.getByTestId("labels-toggle").click();
    await page.getByTestId("colour-toggle").click();
    await expect(page.getByTestId("legend")).toBeVisible();
    await expect.poll(() => page.locator("[data-label]").count()).toBeGreaterThan(0);
    await axe(page, "labels and colour by region");
  });

  test("the Section control with a section on in a region (M18 DF), and its legend row", async ({ page }) => {
    await open(page, "&reg=thorax&cut=v:0.4:f:0.6,0,-0.8");
    await page.getByRole("button", { name: "Section", exact: true }).click();
    await expect(page.getByTestId("section-lock")).toBeEnabled();
    await expect(page.getByTestId("section-match")).toBeVisible();
    await axe(page, "Section control, Match view, flipped, locked to a region");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("legend-key").locator("[data-key=section]")).toHaveText("Section: match view");
    await axe(page, "the legend's Section row");
  });

  test("the attribution dialog", async ({ page }) => {
    await open(page, "", "#attribution");
    await expect(page.getByTestId("attribution")).toBeVisible();
    await axe(page, "attribution dialog");
  });

  test("the link copied toast", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, "&sel=femur_left");
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await expect(page.getByTestId("toast")).toBeVisible();
    await axe(page, "link copied toast");
  });

  test("the manual share dialog (no clipboard)", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
    await open(page, "&sel=femur_left");
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await expect(page.getByTestId("share-url")).toBeVisible();
    await axe(page, "manual share dialog");
  });
});

test.describe("axe: phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("sheet at peek, half and full; More menu; search sheet", async ({ page }) => {
    await open(page, "&sel=femur_left");
    const sheet = page.getByTestId("info-panel");
    await expect(sheet).toHaveAttribute("data-snap", "peek");
    await axe(page, "phone, sheet at peek");
    await page.getByTestId("sheet-handle").click();
    await expect(sheet).toHaveAttribute("data-snap", "half");
    await axe(page, "phone, sheet at half");
    await page.getByTestId("sheet-handle").click();
    await expect(sheet).toHaveAttribute("data-snap", "full");
    await axe(page, "phone, sheet at full");
    await page.getByTestId("sheet-handle").click();
    await expect(sheet).toHaveAttribute("data-snap", "peek");

    const more = page.getByRole("button", { name: "More", exact: true });
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await axe(page, "phone, More menu");
    await page.keyboard.press("Escape");

    await page.getByTestId("sidebar-toggle").click();
    await page.getByTestId("search-input").fill("molar");
    await expect(page.getByTestId("search-results").getByRole("option").first()).toBeVisible();
    await axe(page, "phone, search sheet");
  });
});

// Text contrast measured directly (axe leaves text over translucent or canvas
// backgrounds "incomplete" rather than failing it): every text node inside the
// region against its nearest opaque background. Same method as panel.spec.ts.
async function contrastIn(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const parse = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lum = ([r, g, b]: number[]) =>
      [r!, g!, b!]
        .map((v) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        })
        .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const bgOf = (el: Element): number[] => {
      for (let e: Element | null = el; e; e = e.parentElement) {
        const p = getComputedStyle(e).backgroundColor.match(/[\d.]+/g)!.map(Number);
        if (p.length < 4 || p[3]! > 0.9) return p.slice(0, 3);
      }
      return [29, 33, 38];
    };
    const out: { text: string; ratio: number }[] = [];
    for (const el of document.querySelectorAll(`${sel} *`)) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
      if ((el as HTMLButtonElement).disabled || el.closest(":disabled")) continue;
      const a = lum(parse(getComputedStyle(el).color));
      const b = lum(bgOf(el));
      out.push({ text: el.textContent!.trim().slice(0, 30), ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) });
    }
    return out;
  }, selector);
}

test.describe("contrast and 200% reflow: sidebar and legend", () => {
  test("sidebar (tree and results) and legend text is at least 4.5:1", async ({ page }) => {
    await open(page, "&sel=femur_left&color=region");
    await expect(page.getByTestId("legend")).toBeVisible();
    const legend = await contrastIn(page, '[data-testid="legend"]');
    expect(legend.length).toBeGreaterThanOrEqual(7);
    for (const r of legend) expect(r.ratio, `legend: ${r.text}`).toBeGreaterThanOrEqual(4.5);

    await page.getByTestId("sidebar-toggle").click();
    await expect(page.getByTestId("tree")).toBeVisible();
    const tree = await contrastIn(page, '[data-testid="sidebar"]');
    expect(tree.length).toBeGreaterThan(10);
    for (const r of tree) expect(r.ratio, `sidebar: ${r.text}`).toBeGreaterThanOrEqual(4.5);

    await page.getByTestId("search-input").fill("rib");
    await expect(page.getByTestId("search-results").getByRole("option").first()).toBeVisible();
    await page.keyboard.press("ArrowDown"); // a highlighted result too
    const results = await contrastIn(page, '[data-testid="sidebar"]');
    expect(results.length).toBeGreaterThan(5);
    for (const r of results) expect(r.ratio, `results: ${r.text}`).toBeGreaterThanOrEqual(4.5);
  });

  test("reflows at 200% zoom (640 CSS px wide) with the sidebar and the legend", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await open(page, "&color=region");
    await page.getByTestId("sidebar-toggle").click();
    await expect(page.getByTestId("tree")).toBeVisible();
    await page.getByTestId("search-input").fill("metacarpal");
    await expect(page.getByTestId("search-results").getByRole("option").first()).toBeVisible();
    const fit = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)?.getBoundingClientRect() ?? null;
      const sb = document.querySelector('[data-testid="sidebar"]')!;
      const inner = [...sb.querySelectorAll<HTMLElement>("*")].filter((e) => !e.classList.contains("visually-hidden") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "visible");
      return {
        page: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        sidebarScrollsSideways: inner.map((e) => e.className),
        sidebar: box('[data-testid="sidebar"]'),
        legend: box('[data-testid="legend"]'),
        width: window.innerWidth,
      };
    });
    expect(fit.page, "no horizontal page scroll").toBe(true);
    expect(fit.sidebarScrollsSideways, "nothing in the sidebar scrolls sideways").toEqual([]);
    expect(fit.sidebar!.x).toBeGreaterThanOrEqual(0);
    expect(fit.sidebar!.x + fit.sidebar!.width).toBeLessThanOrEqual(fit.width);
    // The legend stays on screen and clear of the toolbar.
    const bar = (await page.getByRole("navigation", { name: "View controls" }).boundingBox())!;
    const lg = fit.legend!;
    expect(lg.x).toBeGreaterThanOrEqual(0);
    expect(lg.x + lg.width).toBeLessThanOrEqual(fit.width);
    const overlaps = lg.x < bar.x + bar.width && bar.x < lg.x + lg.width && lg.y < bar.y + bar.height && bar.y < lg.y + lg.height;
    expect(overlaps, "legend clear of the toolbar").toBe(false);
    await page.screenshot({ path: "test-results/sidebar-legend-200pct.png" });
  });
});

test.describe("axe: M7 session U", () => {
  test("a ligament's placeholder panel and the hidden chip", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await open(page, "&sel=inguinal_ligament_left");
    await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "inguinal_ligament_left", { timeout: 120_000 });
    await axe(page, "ligament placeholder panel");
    await page.getByTestId("panel-hide").click();
    await expect(page.getByTestId("hidden-chip")).toBeVisible();
    await axe(page, "hidden chip");
    expect(errors).toEqual([]);
  });
});

test.describe("axe: M10 session AN (plan decision 5)", () => {
  test("Layers panel loading and with the depth control; a cartilage panel; the legend with tint chips", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = await open(page);
    await page.getByRole("button", { name: "Layers", exact: true }).click();
    await expect(page.getByTestId("layers-panel")).toBeVisible();
    // Hold the muscles' first file back a moment, so the loading state is still there to check (M18 DH: it
    // sometimes loaded before the progress bar was seen).
    await page.route(/muscles-[^/]*\.glb/, async (route) => {
      await new Promise((r) => setTimeout(r, 3000));
      await route.continue();
    });
    await page.getByTestId("layer-muscles-on").check();
    await expect(page.getByTestId("layer-muscles-progress")).toBeVisible({ timeout: 30_000 });
    await axe(page, "Layers panel, muscles loading");
    await expect(page.locator(".layer-row[data-layer=muscles]")).toHaveAttribute("data-status", "ready", { timeout: 120_000 });
    await page.getByTestId("depth-muscles-1").check();
    await axe(page, "Layers panel, depth control in use");
    // M11 (plan decision 5): the system group, mixed (expanded, above) and collapsed.
    await expect(page.locator(".layer-system[data-system=musculoskeletal]")).toHaveAttribute("data-mode", "mixed");
    await page.getByTestId("system-musculoskeletal-toggle").click();
    await expect(page.getByTestId("system-musculoskeletal-toggle")).toHaveAttribute("aria-expanded", "false");
    await axe(page, "Layers panel, system group collapsed");
    await page.getByTestId("system-musculoskeletal-toggle").click();
    await page.keyboard.press("Escape");

    // A muscle at tier 2 with its antagonists: tints and their legend chips.
    await page.evaluate(() => window.__viewer!.select("triceps_brachii_left"));
    await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "triceps_brachii_left");
    await expect(page.getByTestId("show-related")).toBeEnabled({ timeout: 60_000 });
    await page.getByTestId("show-related").click();
    await page.getByTestId("expand-region").click();
    await page.getByTestId("show-antagonists").click();
    await expect(page.getByTestId("legend-key")).toBeVisible();
    await axe(page, "muscle tier 2 with antagonists, legend with tint chips");
    expect(errors).toEqual([]);
  });

  test("a meniscus's panel", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await open(page, "&sel=medial_meniscus_left");
    await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "medial_meniscus_left", { timeout: 120_000 });
    await axe(page, "meniscus panel");
    expect(errors).toEqual([]);
  });
});

test.describe("axe: M13 session BN (plan decision 8)", () => {
  test("the body-region picker (list and maps), a region with a selection and its breadcrumb", async ({ page }) => {
    const errors = await open(page);
    await page.getByTestId("region-tool").click();
    const picker = page.getByRole("dialog", { name: "Body region" });
    await expect(picker.getByTestId("region-map-front")).toBeVisible();
    await axe(page, "region picker");
    await picker.locator("[data-region=upper_limb_left] .tree-chevron").click();
    await picker.getByRole("treeitem", { name: /^Forearm \(left\)/ }).click();
    await expect.poll(() => new URL(page.url()).searchParams.get("reg")).toBe("forearm_left");
    await page.evaluate(() => window.__viewer!.select("radius_left"));
    await expect(page.getByTestId("info-panel").getByRole("heading", { level: 2 })).toHaveText("Radius");
    await axe(page, "region with a selection, breadcrumb");
    await page.getByTestId("region-tool").click();
    await expect(picker.getByRole("treeitem", { selected: true })).toHaveAttribute("data-region", "forearm_left");
    await axe(page, "region picker with a region chosen");
    expect(errors).toEqual([]);
  });
});

test.describe("axe: M19 session DK (plan decision 6): the organs and sections", () => {
  // One structure of each organ kind, with the organs and membranes On (so every "Lies against" layer heading has rows).
  const PANELS: [string, string][] = [
    ["lung_left", "an organ (its lobes as parts; Lies against grouped by layer)"],
    ["trachea", "a duct"],
    ["thyroid_gland", "a gland (Hormones)"],
    ["pleura", "a membrane (Covers)"],
  ];
  test("an organ's, a duct's, a gland's and a membrane's panel", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = await open(page, "&layers=b:on,o:on,p:on");
    for (const [id, what] of PANELS) {
      await page.evaluate((x) => window.__viewer!.select(x), id);
      await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", id, { timeout: 120_000 });
      await expect(page.getByTestId("info-panel").getByTestId("section-lies-against")).toBeVisible({ timeout: 60_000 });
      await axe(page, `panel: ${what}`);
    }
    expect(errors).toEqual([]);
  });

  test("the sidebar's Organs system row with its tree open", async ({ page }) => {
    const errors = await open(page);
    await page.getByTestId("sidebar-toggle").click();
    const tree = page.getByTestId("tree");
    await expect(tree.locator('[data-key="organs"]')).toBeVisible();
    await tree.locator('[data-key="organs"]').click(); // opens the organs root (loads the organs system's tree)
    await expect(tree.locator('[data-key="organs.respiratory"]')).toBeVisible({ timeout: 60_000 });
    await tree.locator('[data-key="organs.respiratory"]').click();
    await expect(tree.locator('[data-key="trachea"]')).toBeVisible();
    await axe(page, "sidebar, the Organs system open to the respiratory system");
    expect(errors).toEqual([]);
  });

  test("an organs preset pressed; the region picker's Inside view", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await open(page);
    await page.getByRole("button", { name: "Layers", exact: true }).click();
    const preset = page.getByTestId("layers-preset-respiratory");
    await preset.click();
    await expect(preset).toHaveAttribute("aria-pressed", "true");
    await axe(page, "Layers panel, the Respiratory preset pressed");
    await page.keyboard.press("Escape");

    await page.getByTestId("region-tool").click();
    const picker = page.getByRole("dialog", { name: "Body region" });
    await picker.getByTestId("region-map-sets").locator("[data-set=inside]").click();
    await expect(picker.getByTestId("region-map-inside-front")).toBeVisible();
    await axe(page, "region picker, Inside view");
    expect(errors).toEqual([]);
  });

  test('"Thorax in section" on, with the Section dialog and the legend row', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await open(page);
    await page.getByRole("button", { name: "Layers", exact: true }).click();
    await page.getByTestId("layers-preset-thorax-section").click();
    await expect(page.getByTestId("layers-preset-thorax-section")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("layers-report").locator("[data-layer=organs]")).toHaveAttribute("data-nodes", /\d+/, { timeout: 120_000 });
    await page.getByRole("button", { name: "Section", exact: true }).click();
    await expect(page.getByTestId("section-lock")).toBeEnabled();
    await axe(page, "Thorax in section, the Section dialog");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("legend-key").locator("[data-key=section]")).toHaveText("Section: coronal");
    await axe(page, "Thorax in section, the legend's Section row");
    expect(errors).toEqual([]);
  });
});

test.describe("axe: M23 session EN, the lymphatic and cardiovascular states", () => {
  // One structure of each new kind, with its layer On, waiting for a section only its kind has.
  const PANELS: [string, string, string][] = [
    ["femoral_artery_left", "branches", "an artery (Arises from … Supplies)"],
    ["femoral_vein_left", "tributaries", "a vein (Opens into … Drains)"],
    ["heart", "parts", "the heart (its parts, Supplied by, Drained by)"],
    ["anterior_leaflet_of_left_atrioventricular_valve", "summary", "a heart part with no model (valve leaflet, its no-model note)"],
    ["left_ventricle", "gives-rise-to", "a chamber (Gives rise to, Receives blood from)"],
    ["bucinator_node_left", "drains-lymph-from", "a lymph node (Drains lymph from)"],
    ["spleen", "lies-against", "a lymphoid organ"],
    ["abductor_digiti_minimi_foot_left", "blood-supply", "a muscle's Blood supply and Venous drainage (M23 EM)"],
    ["calcaneus_left", "blood-supply", "a bone's Blood supply"],
    ["ileum", "venous-drainage", "an organ's Blood supply and Venous drainage"],
  ];
  test("the vessels', the heart's and the lymph structures' panels; Blood supply and Venous drainage on other kinds", async ({ page }) => {
    test.setTimeout(420_000);
    const errors = await open(page, "&layers=b:on,m:on,o:on,y:on,h:on,r:on,v:on");
    for (const [id, section, what] of PANELS) {
      await page.evaluate((x) => window.__viewer!.select(x), id);
      await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", id, { timeout: 120_000 });
      await expect(page.getByTestId("info-panel").getByTestId(`section-${section}`)).toBeVisible({ timeout: 120_000 });
      await axe(page, `panel: ${what}`);
    }
    expect(errors).toEqual([]);
  });

  test("the sidebar's Lymphatic and Cardiovascular rows, the heart and the arteries open to a limb", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await open(page);
    await page.getByTestId("sidebar-toggle").click();
    const tree = page.getByTestId("tree");
    // The layer roots (`.tree-group`): the heart's root shares its key with the heart's own row (M23 EN).
    for (const key of ["lymph_nodes", "heart", "arteries"]) {
      const row = tree.locator(`.tree-group[data-key="${key}"]`);
      await expect(row).toBeVisible();
      if ((await row.getAttribute("aria-expanded")) !== "true") await row.click();
      await expect(row).toHaveAttribute("aria-expanded", "true", { timeout: 60_000 });
    }
    await expect(tree.locator('.tree-leaf[data-key="heart"]')).toBeVisible();
    await tree.locator('[data-key="arteries.upper_limb_left"]').click();
    await expect(tree.locator('[data-key^="arteries.upper_limb_left."]').first()).toBeVisible({ timeout: 60_000 });
    await tree.locator('[data-key^="arteries.upper_limb_left."]').first().click(); // its first trunk, down to the arteries
    await expect(tree.locator('[data-key="brachial_artery_left"]')).toBeVisible({ timeout: 60_000 });
    // Every row's id is unique (the heart's root and the heart's row once shared one).
    const ids = await tree.locator("[role=treeitem]").evaluateAll((rows) => rows.map((r) => r.id));
    expect(new Set(ids).size).toBe(ids.length);
    await axe(page, "sidebar, the lymph nodes, the heart and the left upper limb's arteries open");
    expect(errors).toEqual([]);
  });

  test("the cardiovascular presets pressed", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = await open(page);
    await page.getByRole("button", { name: "Layers", exact: true }).click();
    for (const id of ["heart", "heart-great-vessels", "arteries-upper-limb-left"]) {
      const preset = page.getByTestId(`layers-preset-${id}`);
      await preset.click();
      await expect(preset).toHaveAttribute("aria-pressed", "true", { timeout: 60_000 });
      await axe(page, `Layers panel, the ${id} preset pressed`);
    }
    expect(errors).toEqual([]);
  });

  test("the nervous presets pressed; the nerves' tree open; a nerve's panel", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = await open(page);
    await page.getByRole("button", { name: "Layers", exact: true }).click();
    for (const id of ["nerves-lower-limb-left", "cranial-nerves", "neurovascular-upper-limb-left"]) {
      const preset = page.getByTestId(`layers-preset-${id}`);
      await preset.click();
      await expect(preset).toHaveAttribute("aria-pressed", "true", { timeout: 60_000 });
      await axe(page, `Layers panel, the ${id} preset pressed`);
    }
    await page.keyboard.press("Escape");
    await page.evaluate(() => window.__viewer!.select("great_auricular_nerve_left"));
    await expect(page.getByTestId("info-panel").getByTestId("innervates-regions")).toBeVisible({ timeout: 120_000 });
    await axe(page, "a nerve's panel with its areas of skin");
    expect(errors).toEqual([]);
  });

  test("the structure menu on an artery; the hidden list with a vessel in it", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = await open(page, "&layers=b:on,r:on,v:on&sel=femoral_artery_left");
    await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "femoral_artery_left", { timeout: 120_000 });
    await page.locator("canvas").focus();
    await page.keyboard.press("Shift+F10");
    await expect(page.getByRole("menu", { name: "Femoral artery (left)" })).toBeVisible();
    await axe(page, "the structure menu on an artery");
    await page.keyboard.press("Escape");
    await page.getByTestId("info-panel").getByTestId("panel-hide").click();
    await page.evaluate(() => window.__viewer!.select("femoral_vein_left"));
    await expect(page.getByTestId("info-panel")).toHaveAttribute("data-id", "femoral_vein_left", { timeout: 120_000 });
    await page.getByTestId("info-panel").getByTestId("panel-hide").click();
    await page.getByTestId("hidden-chip").click();
    await expect(page.getByTestId("hidden-list").getByTestId("hidden-row")).toHaveCount(2);
    await axe(page, "the hidden list with an artery and a vein");
    expect(errors).toEqual([]);
  });
});
