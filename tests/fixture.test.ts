// The fixture layer, pure side (M11 session AX, plan decision 8). The registry's
// list module is swapped for the test registry (the real layers plus system
// `demo`, layer `widgets`, code `w`), exactly as `vite build --mode fixture`
// swaps it, and every surface M11 built has to pick the layer up with no other
// change: Layers panel groups, URL, defaults, presets, announcements, colours,
// ghost order, the layer files table, the ID table and the content registry.
// tests/e2e/fixture.spec.ts covers the browser side. Since M12 (plan decision
// 14) the layer also has its system's edge types, front matter, tier rules, a
// three-section panel and a `byKind` tree: the graph compiler, the tier engine,
// the panel model and the tree builder run on it unchanged.
import { peelHintAt } from "../src/content/peel";
import { readFileSync } from "node:fs";
import { NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("../src/systems/registered", () => import("./fixtures/systems/registry"));
// The widgets' content half, as the fixture build gives it (its colour table, M20 DN); every other layer's is the real one.
vi.mock("../src/systems/registry.content", async (original) => {
  const real = await original<typeof import("../src/systems/registry.content")>();
  const { widgetsContent } = await import("./fixtures/systems/demo/widgets/content");
  return { ...real, layerContent: (l: string) => (l === "widgets" ? widgetsContent : real.layerContent(l as never)) };
});

import { composeAnnouncement, layersAnnouncement, layerModeAnnouncement, systemModeAnnouncement, countsPhrase, peeledCounts, type AnnounceState } from "../src/content/announce";
import { DEBUG_LAYER_COLOURS, LAYER_FILES, parseDebugLayers } from "../src/scene/debugLayers";
import { DEFAULT_LAYER_SETTING, formatLayers, isDefaultLayers, parseLayers, withDepth, type LayerModes } from "../src/state/url";
import {
  COUNT_ORDER,
  DEBUG_CODES,
  DEFAULT_MODES,
  LABEL_ORDER,
  LAYER_IDS,
  LAZY_LAYERS,
  PRESETS,
  REGISTRY,
  SYSTEMS,
  isLazyLayer,
  kindNoun,
  layerByCode,
  layerColour,
  layerLabel,
  layerOfKind,
  layersOfSystem,
  presetModes,
  presetOf,
  systemMode,
  type KindId,
  type LayerId,
  type SystemId,
} from "../src/systems/registry";
import { idFiles, readLayerIds } from "../scripts/lib/index-plugin";
import { fixtureRegistry } from "./fixtures/systems/vite";
import { FIXTURE_CONTENT } from "./fixtures/systems/registry.content";
import { WIDGET_IDS, widgets } from "./fixtures/systems/demo/widgets/layer";
import { centres } from "./fixtures/systems/demo/widgets/generate";
import { readChunkTable } from "../scripts/lib/index-plugin";
import { chunkStem } from "../src/regions/chunks";
import { compileWidgets, readWidgetFiles, widgetGraph, widgetsSearch, widgetsTree } from "./fixtures/systems/demo/widgets/compile";
import { GENERIC_WORDS, loadSearcher, mergeSearchers } from "../src/content/search";
import { DEMO_GRAPH_REGISTRY, FIXTURE_GRAPH_REGISTRY } from "./fixtures/systems/registry.content";
import { DEMO_EDGES } from "./fixtures/systems/demo/edges";
import { MUSCULOSKELETAL_EDGES } from "../src/systems/musculoskeletal/edges";
import { compileGraph, edgeCounts } from "../src/graph/compile";
import { compileContentGraph } from "../src/systems/registry.content";
import { setIndex } from "../src/content/index";
import { readIndexData } from "../scripts/lib/index-plugin";
import { registerSoftContent, resetSoftContent } from "../src/content/softContentLoader";
import { resetAppGraph, tiers } from "../src/content/appGraph";
import { relatedAt, shownIn, viewOf } from "../src/scene/isolation";
import { panelModel, type SectionModel } from "../src/panel/model";
import { allowsBrief, summaryLengthErrors, wordRanges } from "../src/content/entryLength";
import { splitFrontMatter } from "../src/content/frontmatter";
import { wordCount } from "../src/content/schema";
import { widgetsContent } from "./fixtures/systems/demo/widgets/content";
import { nodeMembers, isSoftNode } from "../src/tree/types";
import { validateDepthFiles } from "../src/content/layerDepthRules";
import { peeledAt, peeledIn, softEntry } from "../src/content/softRegistry";
import { DEPTH_LAYERS, depthSpec, EDGE_TYPES, REGIONS, TREE_ROOTS, TREE_SYSTEMS, hasTier, tierWording, treeSystemOf, type LazyLayerId } from "../src/systems/registry";

// The fixture's IDs aren't in the real registry's literal types.
const W = "widgets" as LayerId;
const DEMO = "demo" as SystemId;
const kind = (k: string) => k as KindId;
const M = "muscles" as LayerId;
const real = await vi.importActual<typeof import("../src/systems/registered")>("../src/systems/registered");

describe("fixture registry", () => {
  it("is the real registry plus the demo system and its one layer, nothing else", () => {
    expect(REGISTRY.slice(0, -1)).toEqual([...real.REGISTRY]);
    expect(REGISTRY.at(-1)).toBe(widgets);
    expect(SYSTEMS.map((s) => s.id)).toEqual([...real.SYSTEMS.map((s) => s.id), "demo"]);
    expect(LAYER_IDS.at(-1)).toBe(W);
    expect(isLazyLayer(W)).toBe(true);
    expect(LAZY_LAYERS.at(-1)).toBe(W);
    expect(widgets.kinds.map((k) => k.id)).toHaveLength(3);
    for (const k of widgets.kinds) expect(layerOfKind(k.id)).toBe(W);
  });

  it("the Layers panel: its own group after the musculoskeletal one, with a group mode", () => {
    expect(SYSTEMS.map((s) => s.id)).toEqual(["musculoskeletal", "organs", "lymphatic", "cardiovascular", "nervous", "demo"]);
    expect(layersOfSystem(DEMO)).toEqual([W]);
    expect(layersOfSystem("musculoskeletal" as SystemId)).not.toContain(W);
    expect(layerLabel(W)).toBe("Widgets");
    expect(systemMode(DEMO, DEFAULT_MODES)).toBe("off");
    expect(systemMode(DEMO, { ...DEFAULT_MODES, [W]: "ghost" })).toBe("ghost");
  });

  it("layers= parses and formats with w, the code is unique, and M10's URLs keep their meaning", () => {
    expect(layerByCode("w")).toBe(W);
    expect(new Set(REGISTRY.map((l) => l.code)).size).toBe(REGISTRY.length);
    const s = parseLayers("b:on,w:on")!;
    expect(s.layers[W]).toBe("on");
    expect(formatLayers(s)).toBe("b:on,c:off,l:off,m:off,w:on");
    expect(parseLayers("widgets:ghost")!.layers[W]).toBe("ghost");
    // An M10 URL leaves the new layer at its default.
    const old = parseLayers("b:on,c:off,l:on,m:ghost:2")!;
    expect(old.layers[W]).toBe("off");
    expect(old.depths).toEqual({ muscles: 2 });
    // A system at its defaults is left out (M16 CQ), so M10's URLs are written as they were.
    expect(formatLayers(old)).toBe("b:on,c:off,l:on,m:ghost:2");
    expect(formatLayers(DEFAULT_LAYER_SETTING)).toBe("b:on,c:off,l:off,m:off");
  });

  it("defaults and presets: off by default; the other systems' presets leave it off", () => {
    expect(DEFAULT_MODES[W]).toBe("off");
    for (const p of PRESETS.filter((x) => !["gears", "springs-section"].includes(x.id as string))) expect(presetModes(p.id)[W]).toBe("off");
    expect(presetOf({ ...presetModes(PRESETS[0]!.id), [W]: "on" })).toBeNull();
    expect(PRESETS.map((p) => p.id)).toEqual(["skeleton", "full", "organs", "respiratory", "digestive", "urinary", "endocrine", "thorax-section", "heart", "heart-great-vessels", "arteries-upper-limb-left", "arteries-upper-limb-right", "arteries-lower-limb-left", "arteries-lower-limb-right", "nerves-upper-limb-left", "nerves-upper-limb-right", "nerves-lower-limb-left", "nerves-lower-limb-right", "cranial-nerves", "neurovascular-upper-limb-left", "gears", "springs-section"]);
  });

  it("a preset with a group (M17 CU): pressed only while its group is isolated; announced as one message", () => {
    // `PresetId` is typed from the real registry; the fixture's preset is only known at run time.
    const modes = presetModes("gears" as Parameters<typeof presetModes>[0]);
    expect([modes.bones, modes[W], modes.muscles]).toEqual(["on", "on", "off"]);
    expect(presetOf(modes, "widgets.gear")).toBe("gears");
    expect(presetOf(modes, "widgets.lever")).toBeNull();
    expect(presetOf(modes)).toBeNull();
    // A preset without a group keeps matching whatever is isolated.
    expect(presetOf(presetModes("skeleton"), "widgets.gear")).toBe("skeleton");
    const before: AnnounceState = { sel: null, tier: 0, grp: null, antagonists: false, layers: DEFAULT_MODES, depths: {}, load: {} };
    const deps = { isolation: () => "Gears isolated.", antagonists: () => 0, peeled: () => null };
    const now: AnnounceState = { ...before, grp: "widgets.gear", layers: modes, load: { [W]: { shown: true, status: "ready", attempt: 1 } } };
    expect(composeAnnouncement(before, now, null, deps, new Set())).toBe("Gears: widgets on, gears isolated.");
    // The same isolation without the layer change (the widgets already on): the isolation's own message.
    expect(composeAnnouncement({ ...before, layers: modes }, now, null, deps, new Set())).toBe("Gears isolated.");
  });

  it("a preset with a region and a section (M18 DG): pressed only while both hold; announced as one message", () => {
    const id = "springs-section" as Parameters<typeof presetModes>[0];
    const modes = presetModes(id);
    expect([modes.bones, modes[W], modes.organs]).toEqual(["ghost", "on", "off"]);
    const cut = { mode: "t" as const, at: 0.4, flip: true };
    const view = { grp: null, reg: "thorax", section: cut, sectionLock: true };
    expect(presetOf(modes, view)).toBe(id);
    // Each part must still hold: the region, the section (mode, position, side) and its lock.
    expect(presetOf(modes, { ...view, reg: null })).toBeNull();
    expect(presetOf(modes, { ...view, reg: "abdomen" })).toBeNull();
    expect(presetOf(modes, { ...view, section: null })).toBeNull();
    expect(presetOf(modes, { ...view, section: { ...cut, at: 0.42 } })).toBeNull();
    expect(presetOf(modes, { ...view, section: { ...cut, flip: false } })).toBeNull();
    expect(presetOf(modes, { ...view, section: { ...cut, mode: "c" } })).toBeNull();
    expect(presetOf(modes, { ...view, sectionLock: false })).toBeNull();
    expect(presetOf({ ...modes, bones: "on" }, view)).toBeNull();
    // A preset without a region or a section keeps matching whatever the view.
    expect(presetOf(presetModes("skeleton"), view)).toBe("skeleton");
    // One message for the modes, the region and the section together.
    const deps = { isolation: () => "Thorax.", antagonists: () => 0, peeled: () => null };
    const before: AnnounceState = { sel: null, tier: 0, grp: null, reg: null, antagonists: false, layers: DEFAULT_MODES, depths: {}, load: {}, section: null, sectionLock: true };
    const now: AnnounceState = { ...before, reg: "thorax", layers: modes, section: cut, load: { [W]: { shown: true, status: "ready", attempt: 1 } } };
    expect(composeAnnouncement(before, now, null, deps, new Set())).toBe("Springs in section: widgets on, bones ghosted, the thorax cut transversely.");
    // The widgets still loading are said after it.
    expect(composeAnnouncement(before, { ...now, load: {} }, null, deps, new Set())).toBe("Springs in section: widgets on, bones ghosted, the thorax cut transversely. Loading widgets.");
    // Already in its modes and region: two parts changed is enough (the region and the section).
    expect(composeAnnouncement({ ...before, layers: modes }, now, null, deps, new Set())).toBe("Springs in section: widgets on, bones ghosted, the thorax cut transversely.");
    // Reaching its view one step at a time: only the last step is said, as itself.
    expect(composeAnnouncement({ ...now, section: null }, now, null, deps, new Set())).toBe("Section: transverse, 40 % from the top.");
    expect(composeAnnouncement({ ...now, reg: null }, now, null, deps, new Set())).toBe("Thorax.");
  });

  it("announcements: the layer's label, the system's group message, the kinds' nouns and count order", () => {
    const before: LayerModes = { ...DEFAULT_MODES };
    expect(layerModeAnnouncement(W, "on", true)).toBe("Widgets on, loading.");
    expect(layersAnnouncement(before, { ...before, [W]: "on" })).toBe("Widgets on.");
    expect(layersAnnouncement(before, { ...before, [W]: "ghost" }, [], DEMO)).toBe("Demo: all ghosted.");
    expect(systemModeAnnouncement(DEMO, "off")).toBe("Demo: all off.");
    expect(kindNoun(kind("spring"), 2)).toBe("springs");
    expect(COUNT_ORDER.slice(-3)).toEqual(["gear", "spring", "lever"]);
    expect(countsPhrase({ [kind("gear")]: 2, [kind("lever")]: 1 })).toBe("2 gears and 1 lever");
    // Its kinds rank below every musculoskeletal kind, so the labels' focus order puts it last.
    expect(LABEL_ORDER.at(-1)).toBe(W);
  });

  it("colours and ghost order: its own material and debug colour, a ghost order no other layer has", () => {
    expect(layerColour(W)).toBe(widgets.colour.material);
    expect(new Set(REGISTRY.map((l) => l.ghostOrder)).size).toBe(REGISTRY.length);
    expect(new Set(LAZY_LAYERS.map(layerColour)).size).toBe(LAZY_LAYERS.length);
  });

  it("the layer files table and M6's debug codes", () => {
    expect(LAYER_FILES).toContain(W);
    expect(DEBUG_CODES.get("w")).toBe(W);
    expect(parseDebugLayers("?debug&layers=w,l")).toEqual(["ligaments", W]);
    expect(DEBUG_LAYER_COLOURS[W as never]).toBe(widgets.colour.debug);
  });
});

describe("fixture files and the content side", () => {
  it("the content registry covers exactly the test registry's layers and kinds", () => {
    expect(Object.keys(FIXTURE_CONTENT).sort()).toEqual([...LAYER_IDS].sort());
    for (const l of REGISTRY) expect(Object.keys(FIXTURE_CONTENT[l.id]!.kinds).sort()).toEqual(l.kinds.map((k) => k.id).sort());
  });

  it("the ID table: the real entries unchanged, then the 12 widgets from the fixture's idsFile", () => {
    const realIds = JSON.parse(readFileSync("content/soft-ids.json", "utf8")) as { id: string }[];
    expect([...idFiles(fixtureRegistry).keys()]).toEqual(["content/soft-ids.json", "content/organ-ids.json", "content/lymph-ids.json", "content/vessel-ids.json", "content/nerve-ids.json", "content/neuraxis-ids.json", "tests/fixtures/systems/demo/widgets/ids.json"]);
    // M16 CQ: the organs' rows follow the musculoskeletal ones; M20 DS: then the lymphatic rows.
    realIds.push(...(JSON.parse(readFileSync("content/organ-ids.json", "utf8")) as { id: string }[]));
    realIds.push(...(JSON.parse(readFileSync("content/lymph-ids.json", "utf8")) as { id: string }[]));
    // M21 DY: the heart's rows of the cardiovascular ID file; EA: then the arteries' and the veins', each layer's rows in registry order.
    const vessels = JSON.parse(readFileSync("content/vessel-ids.json", "utf8")) as { id: string; layer: string }[];
    for (const layer of ["heart", "arteries", "veins"]) realIds.push(...vessels.filter((e) => e.layer === layer));
    realIds.push(...(JSON.parse(readFileSync("content/nerve-ids.json", "utf8")) as { id: string }[])); // M24 ET
    realIds.push(...(JSON.parse(readFileSync("content/neuraxis-ids.json", "utf8")) as { id: string }[])); // M26 FG
    const all = readLayerIds(fixtureRegistry);
    expect(all.slice(0, realIds.length)).toEqual(realIds);
    expect(all.slice(realIds.length).map((e) => e.id)).toEqual([...WIDGET_IDS]);
    expect(all.slice(realIds.length).every((e) => e.layer === W && e.meshAvailable && widgets.kinds.some((k) => k.id === (e.kind as string)))).toBe(true);
  });

  it("the generated chunks hold one named node per widget, each in its home region's file, where the manifest says", async () => {
    // M13 (plan decision 11): one packed file per coarse region per LOD, made by compress-models.sh with the test registry.
    const manifest = JSON.parse(readFileSync("tests/fixtures/systems/demo/widgets/models/manifest.json", "utf8")) as {
      objects: Record<string, { lods: Record<string, { bboxMin: number[]; bboxMax: number[] }> }>;
    };
    expect(Object.keys(manifest.objects)).toEqual([...WIDGET_IDS]);
    const at = centres();
    const table = readChunkTable(fixtureRegistry).table[W]!;
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
    for (const lod of ["low", "high"]) {
      const seen: string[] = [];
      for (const [i, chunk] of table.chunks.entries()) {
        const doc = await io.read(`tests/fixtures/systems/demo/widgets/models/${chunkStem(widgets.models.file, chunk, lod)}.glb`);
        const named = doc.getRoot().listScenes()[0]!.listChildren().filter((n) => n.getName() !== "");
        expect(named.map((n) => n.getName())).toEqual(table.ids[i]);
        for (const n of named) {
          const c = at[WIDGET_IDS.indexOf(n.getName())]!;
          const b = getBounds(n);
          expect(b.min.map((x, k) => (x + b.max[k]!) / 2)).toEqual(c.map((x) => expect.closeTo(x, 3)));
          const m = manifest.objects[n.getName()]!.lods[lod]!;
          expect(m.bboxMin.map((x, k) => (x + m.bboxMax[k]!) / 2)).toEqual(c.map((x) => expect.closeTo(x, 9)));
        }
        seen.push(...named.map((n) => n.getName()));
      }
      expect(seen.sort()).toEqual([...WIDGET_IDS].sort());
    }
  });
});

describe("the graph, tiers, panel and tree (M12 plan decision 14)", () => {
  const chunk = compileWidgets();
  const fm = Object.fromEntries(Object.entries(chunk.entries).map(([id, e]) => [id, e.fm]));

  it("its edge types are registered through its system, and only there", () => {
    // The systems' types, then the body regions' located_in (M13), which no content compiles.
    expect(EDGE_TYPES.slice(-1 - DEMO_EDGES.length, -1)).toEqual([...DEMO_EDGES]);
    expect([...FIXTURE_GRAPH_REGISTRY.types, REGIONS.edgeType]).toEqual(EDGE_TYPES);
    expect(DEMO_GRAPH_REGISTRY.types).toEqual([...DEMO_EDGES]);
  });

  it("the compiler accepts its edges: meshes_with stored once per pair, drives as written", () => {
    const g = widgetGraph(fm);
    expect(g.errors).toEqual([]);
    expect(edgeCounts(g.edges, DEMO_EDGES)).toEqual([
      ["meshes_with", 3],
      ["drives", 7],
      ["sits_in", 1],
    ]);
    // Written from the other end, a symmetric edge is the same edge.
    const twice = widgetGraph({ ...fm, widget_gear_2: { ...(fm.widget_gear_2 as object), meshesWith: ["widget_gear_1", "widget_gear_3"] } });
    expect(twice.edges.filter((e) => e.type === "meshes_with")).toEqual(g.edges.filter((e) => e.type === "meshes_with"));
  });

  it("region-target edges (M20 DT): a `toRegion` type may point at a body region key; no other type may", () => {
    const g = widgetGraph(fm);
    expect(g.edges.filter((e) => e.type === "sits_in")).toEqual([{ from: "widget_lever_1", type: "sits_in", to: "thigh_left" }]);
    // A coarse region is a key too.
    const coarse = widgetGraph({ ...fm, widget_lever_2: { ...(fm.widget_lever_2 as object), sitsIn: ["lower_limb_left"] } });
    expect(coarse.errors).toEqual([]);
    // An unknown key, a region named by a type without `toRegion`, and a region as the source all fail.
    const bad = widgetGraph({
      ...fm,
      widget_lever_2: { ...(fm.widget_lever_2 as object), sitsIn: ["no_such_region"] },
      widget_lever_3: { ...(fm.widget_lever_3 as object), drives: ["thigh_left"] },
    });
    expect(bad.errors).toEqual([
      "content/widgets/widget_lever_2.md: sits_in widget_lever_2 → no_such_region: no_such_region not known",
      "content/widgets/widget_lever_3.md: drives widget_lever_3 → thigh_left: thigh_left not known",
    ]);
    expect(compileGraph({ nodes: ["a"], regions: ["thigh_left"], types: DEMO_EDGES, sources: [{ where: "x", edges: [{ from: "thigh_left", type: "sits_in", to: "a" }] }] }).errors).toEqual([
      "x: sits_in thigh_left → a: thigh_left not known",
    ]);
  });

  it("the compiler rejects a bad endpoint and an unregistered type", () => {
    const bad = widgetGraph({ ...fm, widget_gear_4: { ...(fm.widget_gear_4 as object), drives: ["widget_gear_9"] } });
    expect(bad.errors).toEqual(["content/widgets/widget_gear_4.md: drives widget_gear_4 → widget_gear_9: widget_gear_9 not known"]);
    const structures = WIDGET_IDS.map((id) => ({ id, kind: id.split("_")[1]! }));
    const unregistered = compileContentGraph({ fm, structures, readJson: () => null }, { ...DEMO_GRAPH_REGISTRY, types: MUSCULOSKELETAL_EDGES });
    expect(unregistered.edges).toEqual([]);
    expect(unregistered.errors).toContain("content/widgets/widget_gear_1.md: edge type meshes_with is not registered");
    expect(unregistered.errors).toContain("content/widgets/widget_gear_1.md: edge type drives is not registered");
    // A file that breaks its kind's schema doesn't compile.
    const files = readWidgetFiles();
    files.set("widget_lever_4", files.get("widget_lever_4")!.replace("drives: []", "drives: [not_a_widget]"));
    expect(() => compileWidgets(files)).toThrow(/widget_lever_4\.md: drives\.0/);
  });

  it("brief entries are generic (M20 DQ): the levers' pair of ranges, each file's entry, the matching range checked", () => {
    const files = readWidgetFiles();
    const check = (name: string, text: string) => {
      const { data, body } = splitFrontMatter(text);
      const k = (data as { kind: string }).kind;
      return summaryLengthErrors(`${name}.md`, k, widgetsContent.kinds[k as keyof typeof widgetsContent.kinds].bodyWords, data as Record<string, unknown>, wordCount(body));
    };
    // Every widget file passes: the gears and springs on their one range, the levers on the range their entry names.
    expect([...files].flatMap(([n, t]) => check(n, t))).toEqual([]);
    expect(allowsBrief(widgetsContent.kinds.gear.bodyWords)).toBe(false);
    expect(wordRanges(widgetsContent.kinds.lever.bodyWords)).toEqual({ full: { min: 1, max: 40 }, brief: { min: 1, max: 12 } });
    const lever4 = files.get("widget_lever_4")!;
    // Brief, its summary is held to the brief range; full, the same words pass.
    const long = lever4.replace(/---\n([^-]+)$/, "---\nA lever that nothing drives and that meshes with nothing at all, ever.\n");
    expect(check("widget_lever_4", long)).toEqual(["widget_lever_4.md: summary is 13 words (1 to 12 for lever, brief)"]);
    expect(check("widget_lever_4", long.replace("entry: brief", "entry: full"))).toEqual([]);
    // A pair-form kind's file must say which; a one-range kind's can't be brief; nothing else is an entry length.
    expect(check("widget_lever_4", lever4.replace("entry: brief\n", ""))).toEqual(["widget_lever_4.md: declares no entry (full or brief); lever allows both"]);
    const gear = files.get("widget_gear_1")!.replace("reviewed: false\n", "reviewed: false\nentry: brief\n");
    expect(check("widget_gear_1", gear)).toEqual(["widget_gear_1.md: entry is brief, but gear has no brief entries"]);
    expect(check("widget_lever_4", lever4.replace("entry: brief", "entry: short"))).toEqual(["widget_lever_4.md: entry is short; it must be full or brief"]);
    // The schema takes `entry` on the levers only, and only the two values.
    files.set("widget_lever_4", lever4.replace("entry: brief", "entry: short"));
    expect(() => compileWidgets(files)).toThrow(/widget_lever_4\.md: entry/);
    files.set("widget_lever_4", lever4);
    files.set("widget_gear_1", gear);
    expect(() => compileWidgets(files)).toThrow(/widget_gear_1\.md/);
  });

  describe("with the widgets in the ID index and their chunk loaded", () => {
    beforeAll(() => {
      setIndex(readIndexData(fixtureRegistry));
      resetAppGraph();
      resetSoftContent();
      registerSoftContent(W as LazyLayerId, chunk);
    });
    afterAll(() => {
      resetSoftContent();
      resetAppGraph();
    });
    const on = { ...DEFAULT_MODES, [W]: "on" } as LayerModes;

    it("tiers follow its rules: tier 1 = what it meshes with, drives or is driven by; tier 2 adds its gear train", () => {
      expect(tiers().evaluate("widget_gear_2", "t1")).toEqual(["widget_gear_1", "widget_gear_3", "widget_lever_2", "widget_spring_2"]);
      expect(tiers().evaluate("widget_gear_2", "t2")).toEqual(["widget_gear_1", "widget_gear_3", "widget_lever_2", "widget_spring_2", "widget_gear_4"]);
      // The train is followed as far as the meshing goes (the transitive step, M17 CU): a spring driving gear 1 reaches gear 4.
      expect(tiers().evaluate("widget_spring_1", "t2")).toEqual(["widget_gear_1", "widget_gear_2", "widget_gear_3", "widget_gear_4"]);
      expect(tiers().evaluate("widget_gear_1", "t2")).toEqual(["widget_gear_2", "widget_lever_1", "widget_spring_1", "widget_gear_3", "widget_gear_4"]);
      expect(tiers().evaluate("widget_lever_4", "t1")).toEqual([]);
      expect(tiers().evaluate("widget_lever_4", "ant")).toBeNull();
      // Filtered by the layers showing, as every layer's are.
      expect(relatedAt("widget_gear_2", 1, on)).toEqual(["widget_gear_1", "widget_gear_3", "widget_lever_2", "widget_spring_2"]);
      expect(relatedAt("widget_gear_2", 1, DEFAULT_MODES)).toEqual([]);
      expect(hasTier("lever", "t2")).toBe(true);
      expect(tierWording("gear", "t1")?.label).toBe("linked widgets");
      expect(tierWording("spring", "t2")?.button.text).toBe("Show the train");
    });

    it("search (M14 plan decision 4): its own index from its kinds' searchFields finds a widget by name; its noun is a generic word", () => {
      const data = widgetsSearch(chunk);
      expect(data.docs.map((d) => d.id)).toEqual([...WIDGET_IDS]);
      expect(data.docs[0]).toEqual({ id: "widget_gear_1", name: "Gear 1", latin: "", common: "", synonyms: [], fdi: "", side: "midline", label: "Gear 1", drawn: true });
      const search = mergeSearchers(loadSearcher(JSON.parse(JSON.stringify(data)) as typeof data));
      expect(search("spring 3", 30)[0]).toMatchObject({ id: "widget_spring_3", label: "Spring 3", match: null, group: false, drawn: true });
      expect(search("lev", 30).map((h) => h.id)).toEqual(["widget_lever_1", "widget_lever_2", "widget_lever_3", "widget_lever_4"]);
      // "gear" is the layer's first kind's noun: alone it finds nothing; beside a word it keeps only widgets.
      expect(GENERIC_WORDS.get("gear")).toBe(W);
      expect(search("gear", 30)).toEqual([]);
      expect(search("gear 2", 30).map((h) => h.id)).toEqual(["widget_gear_2", "widget_spring_2", "widget_lever_2"]);
    });

    it("the panel model gives its three sections, from its content and the graph", () => {
      const m = panelModel("widget_gear_2", { content: (l) => (l === W ? chunk : null), opposite: () => null })!;
      expect(m).not.toBeNull();
      expect({ title: m.title, subtitle: m.subtitle, badges: m.badges, draft: m.draft, trail: m.trail, pair: m.pair, written: m.written }).toEqual({
        title: "Gear 2",
        subtitle: { text: "Gear", latin: false },
        badges: ["Widgets", "Gear"],
        draft: true,
        trail: ["Widgets", "Gear 2"],
        pair: null,
        written: true,
      });
      const [summary, meshes, drive] = m.sections as [SectionModel, SectionModel, SectionModel];
      expect(m.sections.map((s) => [s.render, s.testId])).toEqual([
        ["text", "summary"],
        ["links", "meshes"],
        ["grouped-links", "drive"],
      ]);
      expect(summary.render === "text" && summary.value).toBe("<p>The second gear of the front train. It meshes with gears 1 and 3 and drives lever 2.</p>");
      expect(meshes.render === "links" && meshes.links!.map((l) => l.label)).toEqual(["Gear 1", "Gear 3"]);
      expect(drive.render === "grouped-links" && drive.groups!.map((g) => [g.title, g.links.map((l) => l.id)])).toEqual([
        ["Drives", ["widget_lever_2"]],
        ["Driven by", ["widget_spring_2"]],
      ]);
      // No isolate button: that is the bones' "Show attached muscles", declared on their section only.
      expect(drive.render === "grouped-links" && drive.isolate).toBeNull();
      // Nothing linked: empty lists, each section's empty text kept for the view.
      const lone = panelModel("widget_lever_4", { content: (l) => (l === W ? chunk : null), opposite: () => null })!;
      expect(lone.sections.map((s) => (s.render === "links" ? s.links : s.render === "grouped-links" ? s.groups!.flatMap((g) => g.links) : "text"))).toEqual(["text", [], []]);
      expect(lone.sections.map((s) => s.empty)).toEqual([undefined, "Meshes with nothing.", "Drives nothing and is driven by nothing."]);
      // Brief entries (M20 DQ): the levers' full-only "Uses" list is shown for a full entry and for a brief one that lists
      // uses; a brief entry that lists none drops it (the others are kept, as for every entry).
      const uses = (id: string) => panelModel(id, { content: (l) => (l === W ? chunk : null), opposite: () => null })!.sections.find((s) => s.testId === "uses");
      expect(uses("widget_lever_1")).toMatchObject({ render: "list", items: ["prying", "lifting"] });
      expect(uses("widget_lever_3")).toMatchObject({ render: "list", items: ["tipping"] });
      expect(uses("widget_lever_2")).toBeUndefined();
      expect(lone.sections.map((s) => s.testId)).toEqual(["summary", "meshes", "drive"]);
      // Unwritten, it isn't known to be brief: every section stays.
      expect(panelModel("widget_lever_2", { content: () => null, opposite: () => null })!.sections.map((s) => s.testId)).toEqual(["summary", "meshes", "drive", "uses"]);
      // M20 DT: a region-target link is labelled with the region's name and marked as a region (a click focuses it).
      const sits = panelModel("widget_lever_1", { content: (l) => (l === W ? chunk : null), opposite: () => null })!.sections.find((s) => s.testId === "sits-in");
      expect(sits).toMatchObject({ render: "links", links: [{ id: "thigh_left", label: "Thigh (left)", region: true }] });
      // Before its chunk has loaded: every section, unwritten.
      const early = panelModel("widget_gear_2", { content: () => null, opposite: () => null })!;
      expect(early.written).toBe(false);
      expect(early.sections).toHaveLength(3);
    });
  });

  it("the tree builder gives its root: kind, then assembly", () => {
    const root = widgetsTree(chunk);
    expect([root.key, root.label, root.name]).toEqual(["widgets", "Widgets", "All widgets"]);
    expect(root.children.map((c) => (isSoftNode(c) ? c.key : c.id))).toEqual(["widgets.gear", "widgets.spring", "widgets.lever"]);
    const gears = root.children[0]!;
    expect(isSoftNode(gears) && gears.children.map((c) => (isSoftNode(c) ? [c.key, c.name, nodeMembers(c)] : c.id))).toEqual([
      ["widgets.gear.front_train", "Gears: Front train", ["widget_gear_1", "widget_gear_2"]],
      ["widgets.gear.rear_train", "Gears: Rear train", ["widget_gear_3", "widget_gear_4"]],
    ]);
    expect(nodeMembers(root)).toEqual([...WIDGET_IDS]);
    // The sidebar's roots: the real ones in their order, then this one (the fixture build appends its built root to the
    // real tree, `fixtureTree` in ./fixtures/systems/vite.ts; tests/e2e/fixture.spec.ts opens it).
    expect(TREE_ROOTS.map((r) => r.key)).toEqual(["muscles", "ligaments", "cartilage", "organs", "membranes", "lymph_nodes", "heart", "arteries", "veins", "nerves", "neuraxis", W]);
    expect(TREE_ROOTS.at(-1)).toEqual({ key: W, label: "Widgets", name: "All widgets", system: "demo" });
  });

  it("the sidebar has one row per system, each system's lazy roots in a chunk of its own (M14 plan decision 6)", async () => {
    expect(TREE_SYSTEMS).toEqual([
      { id: "musculoskeletal", label: "Musculoskeletal", eager: true, chunk: "virtual:skeleton-tree-musculoskeletal" },
      { id: "organs", label: "Organs", eager: false, chunk: "virtual:skeleton-tree-organs" },
      { id: "lymphatic", label: "Lymphatic", eager: false, chunk: "virtual:skeleton-tree-lymphatic" },
      { id: "cardiovascular", label: "Cardiovascular", eager: false, chunk: "virtual:skeleton-tree-cardiovascular" },
      { id: "nervous", label: "Nervous", eager: false, chunk: "virtual:skeleton-tree-nervous" },
      { id: "demo", label: "Demo", eager: false, chunk: "virtual:skeleton-tree-demo" },
    ]);
    expect(treeSystemOf("widgets.gear.rear_train")).toBe("demo");
    expect(treeSystemOf("muscles.upper_limb")).toBe("musculoskeletal");
    expect(treeSystemOf("axial.skull")).toBeUndefined();
    const { sidebarRows, systemRowKey } = await import("../src/content/tree");
    const { resetSoftTree, registerSoftTree, treeLoaded } = await import("../src/content/groups");
    resetSoftTree();
    const all = new Set([systemRowKey("musculoskeletal"), systemRowKey("demo"), W]);
    const rows = sidebarRows(all);
    const tops = rows.filter((r) => r.level === 1);
    expect(tops.map((r) => [r.key, r.pos, r.size])).toEqual([
      ["system:musculoskeletal", 1, 6],
      ["system:organs", 2, 6],
      ["system:lymphatic", 3, 6],
      ["system:cardiovascular", 4, 6],
      ["system:nervous", 5, 6],
      ["system:demo", 6, 6],
    ]);
    // The demo's row holds the widgets' root alone, at level 2, before its chunk loads.
    expect(rows.slice(rows.indexOf(tops[5]!) + 1).map((r) => [r.key, r.level, r.parent, r.pos, r.size, r.count])).toEqual([[W, 2, "system:demo", 1, 1, null]]);
    expect([treeLoaded("demo"), treeLoaded("musculoskeletal")]).toEqual([false, false]);
    registerSoftTree({ roots: [widgetsTree(chunk)], sets: [] });
    expect([treeLoaded("demo"), treeLoaded("musculoskeletal")]).toEqual([true, false]);
    expect(sidebarRows(all).filter((r) => r.parent === W).map((r) => [r.key, r.level])).toEqual([
      ["widgets.gear", 3],
      ["widgets.spring", 3],
      ["widgets.lever", 3],
    ]);
    resetSoftTree();
  });
});

describe("two layers with their own depth (M26 FF): the control is generic", () => {
  beforeAll(() => setIndex(readIndexData(fixtureRegistry)));
  afterAll(() => setIndex(readIndexData()));

  it("each layer has its own stops, and its own depth file passes the rules", () => {
    expect(DEPTH_LAYERS).toEqual([M, "neuraxis", W]);
    expect(depthSpec(M)!.stops).toHaveLength(3);
    expect(depthSpec(W)!.stops).toHaveLength(4);
    const read = (rel: string): unknown => JSON.parse(readFileSync(rel, "utf8"));
    expect(validateDepthFiles(REGISTRY, FIXTURE_CONTENT, read)).toEqual([]);
    // A depth is at most the layer's own number of stops: 4 is fine here, 5 isn't (nor is 4 for the muscles).
    const file = (over: object) => (rel: string) => (rel === widgetsContent.depthFile ? { ...(read(rel) as object), ...over } : read(rel));
    expect(validateDepthFiles(REGISTRY, FIXTURE_CONTENT, file({ widget_gear_1: 5 }))[0]).toMatch(/^depth\.json widget_gear_1:/);
    expect(validateDepthFiles(REGISTRY, FIXTURE_CONTENT, file({ deltoid: 1 }))).toEqual(["depth.json deltoid: no such structure in the widgets layer"]);
  });

  it("the index carries each layer's depths; each stop peels its own layer only", () => {
    expect(["widget_gear_1", "widget_spring_1", "widget_lever_1", "widget_lever_4"].map((id) => softEntry(id)!.depth)).toEqual([1, 2, 3, 4]);
    expect(softEntry("deltoid_acromial_part_left")!.depth).toBe(1);
    expect([0, 1, 2, 3].map((s) => peeledIn(W, s).size)).toEqual([0, 4, 8, 10]);
    const both = peeledAt({ [M]: 1, [W]: 2 });
    expect(both.size).toBe(peeledIn(M, 1).size + 8);
    expect(both).toBe(peeledAt({ [W]: 2, [M]: 1 }));
    const st = { sel: null, tier: 0 as const, ghostMode: "ghost" as const, grp: null, joint: null, layers: { ...DEFAULT_MODES, [M]: "on", [W]: "on" } as LayerModes, hidden: new Set<string>(), depths: { [M]: 2, [W]: 1 } };
    const view = viewOf(st, () => true);
    expect(["widget_gear_1", "widget_spring_1"].map((id) => shownIn(view, W, id))).toEqual(["hidden", "solid"]);
    expect(["supraspinatus_left", "subscapularis_left"].map((id) => shownIn(view, M, id))).toEqual(["hidden", "solid"]);
  });

  it("the URL holds a depth per layer in the muscles' form; the muscles' old value stays theirs", () => {
    const s = parseLayers("b:on,m:ghost:2,w:on:3")!;
    expect(s.depths).toEqual({ [M]: 2, [W]: 3 });
    expect(formatLayers(s)).toBe("b:on,c:off,l:off,m:ghost:2,w:on:3");
    expect(parseLayers(formatLayers(s))).toEqual(s);
    // 3 is the muscles' third stop from an old build (read as 2), the widgets' own fourth; 4 is neither's.
    expect(parseLayers("m:on:3,w:on:4")!.depths).toEqual({ [M]: 2 });
    // A peel kept while the layer is Off is written, as the muscles' is.
    expect(formatLayers({ layers: DEFAULT_MODES, depths: withDepth({}, W, 1) })).toBe("b:on,c:off,l:off,m:off,w:off:1");
    expect(isDefaultLayers({ layers: DEFAULT_MODES, depths: withDepth(s.depths, W, 0) })).toBe(false);
    expect(isDefaultLayers({ layers: DEFAULT_MODES, depths: withDepth(withDepth(s.depths, W, 0), M, 0) })).toBe(true);
  });

  it("announcements: each layer's own words, counted by kind; a preset silences only the depths it sets", () => {
    const deps = { isolation: () => "", antagonists: () => 0, peeled: peeledCounts };
    const shown = { shown: true, status: "ready", attempt: 1 } as const;
    const on: AnnounceState = { sel: null, tier: 0, grp: null, antagonists: false, layers: { ...DEFAULT_MODES, [M]: "on", [W]: "on" }, depths: {}, load: { [M]: shown, [W]: shown } };
    const say = (a: AnnounceState, b: AnnounceState) => composeAnnouncement(a, b, null, deps, new Set());
    expect(say(on, { ...on, depths: { [W]: 1 } })).toBe("Gears hidden: 4 gears.");
    expect(say({ ...on, depths: { [M]: 1 } }, { ...on, depths: { [M]: 1, [W]: 3 } })).toBe("Gears, springs and two levers hidden: 4 gears, 4 springs and 2 levers.");
    expect(say({ ...on, depths: { [M]: 1, [W]: 3 } }, { ...on, depths: { [M]: 1 } })).toBe("All widgets shown.");
    expect(say(on, { ...on, depths: { [M]: 1 } })).toMatch(/^Superficial muscles hidden: \d+ muscles\.$/);
  });
});

describe("Peel to see on the fixture layer (M26 FH): the option is generic", () => {
  it("the chunk ships the structures a stop uncovers, and the hint goes once the stop is reached", () => {
    const { peel } = compileWidgets();
    expect(peel).toEqual({ widget_lever_3: { stop: 2, inside: "widget_spring_1" }, widget_lever_4: { stop: 3 } });
    expect([0, 1, 2, 3].map((s) => peelHintAt(peel!.widget_lever_3, s) !== null)).toEqual([true, true, false, false]);
    expect(peelHintAt(undefined, 0)).toBeNull();
  });
});

describe("per-structure colours on the fixture layer (M20 DN): the option is generic", () => {
  it("the widgets' chunk ships one colour per widget, the ID's swatch winning over the kind's", () => {
    expect(widgets.colour.mode).toBe("per-structure");
    const colours = compileWidgets().colours!;
    expect(Object.keys(colours).sort()).toEqual([...WIDGET_IDS].sort());
    const table = JSON.parse(readFileSync(new URL("./fixtures/systems/demo/widgets/colours.json", import.meta.url), "utf8")) as { swatches: Record<string, { hex: string }> };
    expect(colours.widget_gear_1).toBe(table.swatches.copper!.hex);
    expect(colours.widget_gear_2).toBe(table.swatches.gear!.hex);
    expect(new Set(Object.values(colours)).size).toBe(4);
  });

  it("the colour-vision table takes the widgets' swatches, in full and ghosted form", async () => {
    const { registryLayers, colourTable } = await import("./lib/colourTable");
    const { layerContent } = await import("../src/systems/registry.content");
    const layers = registryLayers({
      structures: (l) => {
        const file = (layerContent(l as never) as { colours?: string } | undefined)?.colours;
        return file ? Object.fromEntries(Object.entries((JSON.parse(readFileSync(file, "utf8")) as { swatches: Record<string, { hex: string }> }).swatches).map(([n, s]) => [n, s.hex])) : undefined;
      },
    });
    const table = colourTable(layers);
    expect(table.filter((e) => e.layer === W && e.role === "structure").map((e) => e.name).sort()).toEqual(["widgets:@copper", "widgets:@gear", "widgets:@lever", "widgets:@spring"]);
    expect(table.filter((e) => e.layer === W && e.role === "ghost" && e.structure)).toHaveLength(12);
  });
});

// The whole colour-vision table (M10 AL), re-run with the fixture layer in it:
// its colour, its ghosts and its tints against every colour it can meet.
describe("colour vision with the fixture layer", async () => {
  await import("./colourVision.test");
});
