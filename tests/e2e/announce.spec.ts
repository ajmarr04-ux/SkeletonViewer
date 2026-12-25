import { expect, test, type Page } from "@playwright/test";
import softIds from "../../content/soft-ids.json" with { type: "json" };

// M10 session AM: what the polite live region says (plan decision 4), read
// from the page. Every message is recorded as it is set, so a short-lived one
// (a "loading" replaced by "loaded") is still seen, and the tests can check
// that one action says one thing (risk 3).

const MESHES = (layer: string) => (softIds as { layer: string; meshAvailable: boolean }[]).filter((e) => e.layer === layer && e.meshAvailable).length;
const TRICEPS = "triceps_brachii_left";
const LONG = "triceps_brachii_long_head_left";

declare global {
  interface Window {
    __said?: string[];
  }
}

/** Open the page and record every text the announcer is given. */
async function open(page: Page, query = "") {
  await page.addInitScript(() => {
    window.__said = [];
    const watch = () => {
      const el = document.querySelector("[data-testid=announcer]");
      if (!el) return void requestAnimationFrame(watch);
      new MutationObserver(() => {
        const t = el.textContent ?? "";
        if (t) window.__said!.push(t);
      }).observe(el, { childList: true, characterData: true, subtree: true });
    };
    document.addEventListener("DOMContentLoaded", watch);
  });
  await page.goto(`./?lod=low&debug${query}`);
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
}

const said = (page: Page) => page.evaluate(() => window.__said ?? []);
/** Messages said from now on. */
async function mark(page: Page): Promise<() => Promise<string[]>> {
  const from = (await said(page)).length;
  return async () => (await said(page)).slice(from);
}
const announcer = (page: Page) => page.getByTestId("announcer");
const panel = (page: Page) => page.getByTestId("info-panel");

async function layerReady(page: Page, layer: string) {
  await expect(page.getByTestId("layers-report").locator(`[data-layer=${layer}]`)).toHaveAttribute("data-nodes", String(MESHES(layer)), {
    timeout: 120_000,
  });
}

async function openLayers(page: Page) {
  const direct = page.getByRole("button", { name: "Layers", exact: true });
  if (await direct.isVisible()) await direct.click();
  else await page.getByRole("button", { name: "More", exact: true }).click();
  await expect(page.getByTestId("layers-panel")).toBeVisible();
}

test("nothing is said on page load, even with a soft selection or group in the link", async ({ page }) => {
  test.setTimeout(240_000);
  await open(page, `&layers=b:on,m:on&sel=${TRICEPS}`);
  await layerReady(page, "muscles");
  await expect(panel(page)).toHaveAttribute("data-id", TRICEPS);
  await page.waitForTimeout(300);
  expect(await said(page)).toEqual([]);
  // The link turns the layer on itself (no `layers=`): still silent, and no "loaded" later.
  await open(page, `&sel=anterior_cruciate_ligament_left`);
  await layerReady(page, "ligaments");
  await expect(panel(page)).toHaveAttribute("data-id", "anterior_cruciate_ligament_left");
  await open(page, `&grp=muscles.upper_limb.shoulder.rotator_cuff`);
  await layerReady(page, "muscles");
  await page.waitForTimeout(300);
  expect(await said(page)).toEqual([]);
});

test("a selection that turns its layer on: one folded message, then loaded; Hide, Show all; Back", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page);
  // Search chooses a muscle with every soft layer off: the selection, then the layer folded in.
  let since = await mark(page);
  await page.keyboard.press("/");
  await page.getByTestId("search-input").fill("left triceps brachii");
  const first = page.getByTestId("search-results").getByRole("option").first();
  await expect(first.locator(".result-label")).toHaveText("Triceps brachii (left)", { timeout: 15_000 });
  await page.keyboard.press("Enter");
  await expect(announcer(page)).toHaveText("Muscles loaded.", { timeout: 120_000 });
  expect(await since()).toEqual(["Triceps brachii, left, selected. Isolated. Muscles on, loading.", "Muscles loaded."]);
  await layerReady(page, "muscles");

  // Muscle → part, Back to the muscle.
  since = await mark(page);
  await page.evaluate((id) => window.__viewer!.select(id), LONG);
  await expect(announcer(page)).toHaveText("Long head of triceps brachii, left, selected. Part of triceps brachii.");
  await page.evaluate(() => window.__viewer!.back());
  await expect(announcer(page)).toHaveText("Triceps brachii, left, selected.");
  expect(await since()).toHaveLength(2);

  // Hide (one message, not "Full skeleton" as well), Show all, Back un-hides.
  since = await mark(page);
  await panel(page).getByTestId("panel-hide").click();
  await expect(announcer(page)).toHaveText("Hidden: Triceps brachii, left. 3 hidden.");
  await page.goBack();
  await expect(announcer(page)).toHaveText("Triceps brachii, left, selected. Isolated.");
  await page.evaluate((id) => window.__viewer!.select(id), "biceps_brachii_left");
  await panel(page).getByTestId("panel-hide").click();
  await expect(announcer(page)).toHaveText("Hidden: Biceps brachii, left. 2 hidden.");
  await page.getByTestId("hidden-chip").click();
  await page.getByTestId("show-all-hidden").click();
  await expect(announcer(page)).toHaveText("All hidden structures shown.");
  expect(await since()).toEqual([
    "Hidden: Triceps brachii, left. 3 hidden.",
    "Triceps brachii, left, selected. Isolated.",
    "Biceps brachii, left, selected. Isolated.",
    "Hidden: Biceps brachii, left. 2 hidden.",
    "All hidden structures shown.",
  ]);
});

test("muscle tiers and antagonists, counted by kind", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, `&layers=b:on,m:on&sel=${TRICEPS}`);
  await layerReady(page, "muscles");
  await expect(panel(page)).toHaveAttribute("data-id", TRICEPS);
  await expect(panel(page).getByTestId("show-related")).toBeEnabled({ timeout: 30_000 });
  await panel(page).getByTestId("show-related").click();
  await expect(announcer(page)).toHaveText(/^Triceps brachii, left: attachments shown, \d+ bones? and 3 muscle parts\.$/);
  await panel(page).getByTestId("expand-region").click();
  await expect(announcer(page)).toHaveText(/^Triceps brachii, left: functional group shown, .*\d+ muscles?.*\.$/);
  await panel(page).getByTestId("show-antagonists").click();
  await expect(announcer(page)).toHaveText(/^Antagonists shown: \d+ muscles?\.$/);
  await panel(page).getByTestId("show-antagonists").click();
  await expect(announcer(page)).toHaveText("Antagonists hidden.");
  // Back from tier 2 → 1 → 0.
  await page.goBack();
  await expect(announcer(page)).toHaveText(/^Triceps brachii, left: attachments shown/);
  await page.goBack();
  await expect(announcer(page)).toHaveText("Triceps brachii, left, isolated.");
});

test("layers from the panel and presets; depth; a ligament's tiers; a bone's tier with muscles on; Show attached muscles", async ({ page }) => {
  test.setTimeout(240_000);
  await open(page);
  await openLayers(page);
  let since = await mark(page);
  await page.getByTestId("layer-ligaments-on").check();
  await expect(announcer(page)).toHaveText("Ligaments loaded.", { timeout: 120_000 });
  expect(await since()).toEqual(["Ligaments on, loading.", "Ligaments loaded."]);
  await page.getByTestId("layer-ligaments-ghost").check();
  await expect(announcer(page)).toHaveText("Ligaments ghosted.");
  await page.getByTestId("layer-ligaments-off").check();
  await expect(announcer(page)).toHaveText("Ligaments off.");
  // Already loaded once: no "loading" the second time.
  await page.getByTestId("layer-ligaments-on").check();
  await expect(announcer(page)).toHaveText("Ligaments on.");
  since = await mark(page);
  await page.getByTestId("layers-preset-full").click();
  await expect(announcer(page)).toHaveText(/^(Muscles|Cartilage) loaded\.$/, { timeout: 120_000 });
  const full = await since();
  expect(full[0]).toBe("Full musculoskeletal: all layers on. Loading cartilage and muscles.");
  await layerReady(page, "muscles");
  await layerReady(page, "cartilage");
  await expect.poll(async () => (await since()).filter((t) => / loaded\.$/.test(t)).sort()).toEqual(["Cartilage loaded.", "Muscles loaded."]);
  await page.getByTestId("depth-muscles-1").check();
  await expect(announcer(page)).toHaveText(/^Superficial muscles hidden: \d+ muscles\.$/);
  await page.getByTestId("depth-muscles-0").check();
  await expect(announcer(page)).toHaveText("All muscles shown.");
  await page.keyboard.press("Escape");

  // A ligament's tiers: related structures, joint (menisci from the cartilage layer).
  await page.evaluate((id) => window.__viewer!.select(id), "anterior_cruciate_ligament_left");
  await expect(panel(page).getByTestId("show-related")).toBeEnabled({ timeout: 30_000 });
  await panel(page).getByTestId("show-related").click();
  await expect(announcer(page)).toHaveText(/^Anterior cruciate ligament, left: related structures shown, \d+ bones?\.$/);
  await panel(page).getByTestId("expand-region").click();
  await expect(announcer(page)).toHaveText(/^Anterior cruciate ligament, left: joint shown, .*ligaments.*menisc.*\.$/);

  // A bone's tier with muscles on: M5's wording plus the soft structures.
  await page.evaluate((id) => window.__viewer!.select(id), "femur_left");
  await panel(page).getByTestId("show-related").click();
  await expect(announcer(page)).toHaveText(/^Femur, left: related bones shown\. Hip bone, patella, tibia\. Also \d+ muscles.*\.$/);
  await page.goBack();
  await expect(announcer(page)).toHaveText("Femur, left, isolated.");

  // Show attached muscles.
  // (The pointer then rests on a row of the new panel, whose highlight is announced after; so read the record.)
  since = await mark(page);
  await panel(page).getByTestId("show-attached").click();
  await expect.poll(async () => (await since())[0]).toMatch(/^Femur, left: attached muscles shown, \d+ muscles/);
  await page.mouse.move(5, 5);

  // Skeleton preset.
  await openLayers(page);
  await page.getByTestId("layers-preset-skeleton").click();
  await expect(announcer(page)).toHaveText("Skeleton: bones only.");
});

// M19 DK (plan decision 8): the organs and sections.
test("organs: tiers counted by kind (organs, organ parts, ducts, glands, membranes); a part through its organ; an organs preset", async ({ page }) => {
  test.setTimeout(300_000);
  await open(page, "&layers=b:on,m:on,o:on,p:on");
  const tiers = async (id: string, t1: string | RegExp, t2: string | RegExp) => {
    await page.evaluate((x) => window.__viewer!.select(x), id);
    await expect(panel(page)).toHaveAttribute("data-id", id, { timeout: 120_000 });
    await expect(panel(page).getByTestId("show-related")).toBeEnabled({ timeout: 120_000 });
    await panel(page).getByTestId("show-related").click();
    await expect(announcer(page)).toHaveText(t1);
    await panel(page).getByTestId("expand-region").click();
    await expect(announcer(page)).toHaveText(t2);
  };
  // An organ drawn as its parts: its segments and its duct; its neighbours on every layer, counted by kind.
  await tiers(
    "liver",
    "Liver: connections shown, 8 organ parts and 1 duct.",
    /^Liver: neighbours shown, \d+ muscles, (?:\d+ muscle parts?, )?\d+ membranes, \d+ organs, 8 organ parts, \d+ glands? and \d+ ducts?\.$/,
  );
  // A gland (other glands and its duct), a membrane (the organs it covers).
  await tiers("thyroid_gland", "Thyroid gland: connections shown, 2 organs, 4 glands and 1 duct.", /^Thyroid gland: neighbours shown, (?:\d+ bones, )?\d+ muscles, .*glands.*\.$/);
  await tiers("pleura", "Pleura: connections shown, 2 organs.", /^Pleura: neighbours shown, (?:\d+ bones, )?\d+ muscles, \d+ organs and \d+ ducts?\.$/);

  // A part selected through its organ: the lung first, then its lobe.
  let since = await mark(page);
  await page.evaluate(() => window.__viewer!.select("lung_left"));
  await expect(announcer(page)).toHaveText("Lung, left, selected. Isolated.");
  await page.evaluate(() => window.__viewer!.select("inferior_lobe_lung_left"));
  await expect(announcer(page)).toHaveText("Inferior lobe of lung, left, selected. Part of lung.");
  expect(await since()).toHaveLength(2);

  // An organs preset: its layers and its group, one message.
  await openLayers(page);
  since = await mark(page);
  await page.getByTestId("layers-preset-respiratory").click();
  await expect(announcer(page)).toHaveText("Respiratory: the respiratory system isolated.");
  expect(await since()).toEqual(["Respiratory: the respiratory system isolated."]);
});

test("sections: a mode, a step, Flip, the lock, Off; Thorax in section as one message", async ({ page }) => {
  test.setTimeout(240_000);
  await open(page, "&reg=thorax");
  // From the canvas: C, then . and Shift+C.
  await page.locator("canvas").focus();
  let since = await mark(page);
  await page.keyboard.press("c");
  await expect(announcer(page)).toHaveText("Section: transverse, 50 % from the top.");
  await page.keyboard.press(".");
  await expect(announcer(page)).toHaveText(/^Section[^:]*: transverse, 52 % from the top\.$/);
  await page.keyboard.press("Shift+C");
  await expect(announcer(page)).toHaveText(/^Section flipped: transverse, 52 % from the top\.$/);
  expect(await since()).toHaveLength(3);

  // The Section dialog: a mode, the lock, Off.
  await page.getByRole("button", { name: "Section", exact: true }).click();
  await page.getByTestId("section-mode-c").check();
  await expect(announcer(page)).toHaveText(/^Section[^:]*: coronal, 52 % from /);
  await page.getByTestId("section-lock").uncheck();
  await expect(announcer(page)).toHaveText(/^Section through the whole body: coronal, /);
  await page.getByTestId("section-lock").check();
  await expect(announcer(page)).toHaveText(/^Section through the region: coronal, /);
  await page.getByTestId("section-mode-off").check();
  await expect(announcer(page)).toHaveText("Section off.");
  await page.keyboard.press("Escape");

  // Thorax in section: the layers, the region and the section, as one message (then the loads).
  await page.goto("./?lod=low&debug");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  await openLayers(page);
  since = await mark(page);
  await page.getByTestId("layers-preset-thorax-section").click();
  await expect.poll(async () => (await since())[0]).toMatch(/^Thorax in section: organs on, bones and muscles ghosted, the thorax cut coronally\./);
  await expect.poll(async () => (await since()).filter((t) => !/ loaded\.$/.test(t))).toHaveLength(1);
});

test("cardiovascular: tiers counted by kind (arteries, veins, the heart and its parts); a Blood supply link turns its layer on in one message", async ({ page }) => {
  test.setTimeout(360_000);
  await open(page, "&layers=b:on,m:on,h:on,r:on,v:on");
  const tiers = async (id: string, selected: string, t1: string | RegExp, t2: string | RegExp) => {
    const since = await mark(page);
    await page.evaluate((x) => window.__viewer!.select(x), id);
    await expect(panel(page)).toHaveAttribute("data-id", id, { timeout: 120_000 });
    await expect(announcer(page)).toHaveText(selected);
    await expect(panel(page).getByTestId("show-related")).toBeEnabled({ timeout: 120_000 });
    await panel(page).getByTestId("show-related").click();
    await expect(announcer(page)).toHaveText(t1);
    await panel(page).getByTestId("expand-region").click();
    await expect(announcer(page)).toHaveText(t2);
    expect((await since()).filter((t) => !/ loaded\.$/.test(t))).toHaveLength(3);
  };
  // An artery: its branches, then its territory (the structures it supplies, by kind).
  await tiers(
    "femoral_artery_left",
    "Femoral artery, left, selected. Isolated.",
    /^Femoral artery, left: branches shown, \d+ arteries\.$/,
    /^Femoral artery, left: territory shown, \d+ bones, \d+ muscles and \d+ arteries\.$/,
  );
  // A vein: its tributaries, then its drainage area.
  await tiers("femoral_vein_left", "Femoral vein, left, selected. Isolated.", /^Femoral vein, left: tributaries shown, \d+ veins\.$/, /^Femoral vein, left: drainage area shown, \d+ muscles and \d+ veins\.$/);
  // The heart: its great vessels, then its coronary vessels and neighbours; a chamber, part of the heart.
  await tiers(
    "heart",
    "Heart, selected. Isolated.",
    /^Heart: great vessels shown, \d+ parts of the heart, \d+ arteries and \d+ veins\.$/,
    /^Heart: coronary vessels and neighbours shown, (?:\d+ muscles?, )?\d+ parts of the heart, \d+ arteries and \d+ veins\.$/,
  );
  await tiers(
    "left_ventricle",
    "Left ventricle, selected. Part of heart.",
    /^Left ventricle: connections shown, \d+ parts of the heart and \d+ artery\.$/,
    /^Left ventricle: neighbours shown, (?:\d+ muscles?, )?\d+ parts of the heart, \d+ arteries and \d+ veins\.$/,
  );

  // A muscle's Blood supply link with the arteries Off: the selection, the layer folded in, then loaded.
  await page.goto("./?lod=low&debug&layers=b:on,m:on&sel=abductor_digiti_minimi_foot_left");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  const link = panel(page).getByTestId("section-blood-supply").getByTestId("link-lateral_plantar_artery_left");
  await expect(link).toBeVisible({ timeout: 120_000 });
  const since = await mark(page);
  await link.click();
  await expect(announcer(page)).toHaveText("Arteries loaded.", { timeout: 150_000 });
  expect(await since()).toEqual(["Lateral plantar artery, left, selected. Isolated. Arteries on, loading.", "Arteries loaded."]);
  // And a Venous drainage link back the same way, with the veins.
  await page.goto("./?lod=low&debug&layers=b:on,m:on&sel=abductor_digiti_minimi_foot_left");
  await expect(page.getByTestId("debug")).toHaveAttribute("data-complete", "true", { timeout: 60_000 });
  await page.waitForFunction(() => window.__viewer !== undefined);
  const vein = panel(page).getByTestId("section-venous-drainage").getByTestId("link-lateral_plantar_veins_left");
  await expect(vein).toBeVisible({ timeout: 120_000 });
  const since2 = await mark(page);
  await vein.click();
  await expect(announcer(page)).toHaveText("Veins loaded.", { timeout: 150_000 });
  expect(await since2()).toEqual(["Lateral plantar veins, left, selected. Isolated. Veins on, loading.", "Veins loaded."]);
});
