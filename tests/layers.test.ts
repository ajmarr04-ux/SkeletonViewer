import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shadeOf, meshIdsOf, trimSoftIds, type RawSoftId } from "../src/layers/softIds";
import { isRegionKey } from "../src/regions/index";
import { DEFAULT_MODES, LAYER_IDS, LAZY_LAYERS, layersOfSystem, presetDescriptor, presetModes, presetOf, PRESETS, type PresetId, REGISTRY, SYSTEMS, systemMode } from "../src/systems/registry";
import { formatCollapsed, parseCollapsed, toggleCollapsed } from "../src/ui/systemGroups";
import { modelSizes } from "../scripts/lib/model-versions-plugin";
import { fileStem } from "../scripts/lib/model-checks";
import { readChunkTable } from "../scripts/lib/index-plugin";
import { chunkStem } from "../src/regions/chunks";

// Every lazy layer's ID file (M16 CQ: the organs' too; M20 DS: the lymphatic layer's; M21 DY: the vessels' file, whose heart rows are a layer; M24 ET: the nerves'; M26 FG: the brain's, cord's, eye's and ear's).
const raw = ["content/soft-ids.json", "content/organ-ids.json", "content/lymph-ids.json", "content/vessel-ids.json", "content/nerve-ids.json", "content/neuraxis-ids.json"].flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as RawSoftId[]);
const table = trimSoftIds(raw);

describe("trimmed soft-tissue IDs (M7 plan decision 15)", () => {
  it("keeps every ID and only the fields the viewer uses", () => {
    expect(table).toHaveLength(raw.length);
    for (const e of table) {
      expect(Object.keys(e).every((k) => ["id", "name", "kind", "layer", "side", "mesh", "parent", "parts", "partType", "drawn", "depth"].includes(k))).toBe(true);
    }
    expect(JSON.stringify(table).length).toBeLessThan(JSON.stringify(raw).length * 0.75);
  });
  it("has one mesh ID per node in each layer's manifest", () => {
    for (const layer of LAZY_LAYERS) {
      const manifest = JSON.parse(readFileSync(`assets/build/manifest-${layer}.json`, "utf8")) as { objects: Record<string, unknown> };
      expect(new Set(meshIdsOf(table, layer))).toEqual(new Set(Object.keys(manifest.objects)));
    }
    expect(meshIdsOf(table, "muscles")).toHaveLength(477);
  });
  it("marks tendons and aponeuroses (15 parts) for the lighter colour", () => {
    expect(table.filter((e) => shadeOf(e) !== undefined)).toHaveLength(15);
    expect(shadeOf(table.find((e) => e.id === "linea_alba"))).toBe("#c18274");
    expect(shadeOf(table.find((e) => e.id === "triceps_brachii_long_head_left"))).toBeUndefined();
  });
});

describe("model sizes for the progress bar", () => {
  it("lists every committed model file with its size", () => {
    const sizes = modelSizes();
    // Keyed by file stem (`lymph` for lymph_nodes, M20 DS).
    const { table } = readChunkTable();
    for (const l of LAZY_LAYERS)
      for (const lod of ["low", "high"]) {
        // A chunked layer (M21 EA): every chunk has a file, the chunks together the size.
        const chunks = (table as Record<string, { chunks: string[] }>)[l]?.chunks;
        const stems = chunks ? chunks.map((c) => chunkStem(fileStem(l), c, lod)) : [`${fileStem(l)}-${lod}`];
        for (const s of stems) expect(sizes[s], s).toBeGreaterThan(0);
        expect(stems.reduce((n, s) => n + sizes[s]!, 0), l).toBeGreaterThan(50_000);
      }
  });
});

describe("layer presets (spec §6.1)", () => {
  it("recognises Skeleton and Full musculoskeletal", () => {
    expect(presetOf(DEFAULT_MODES)).toBe("skeleton");
    expect(presetOf({ bones: "on", cartilage: "on", ligaments: "on", muscles: "on", organs: "off", membranes: "off", lymph_nodes: "off", heart: "off", arteries: "off", veins: "off", nerves: "off", neuraxis: "off" })).toBe("full");
    expect(presetOf({ ...DEFAULT_MODES, muscles: "ghost" })).toBeNull();
  });
});

describe("M11: presets and system groups from the registry (plan decision 5)", () => {
  it("presets keep their M10 IDs, labels, wording and modes", () => {
    expect(PRESETS.map((p) => [p.id, p.label, p.summary])).toEqual([
      ["skeleton", "Skeleton", "bones only"],
      ["full", "Full musculoskeletal", "all layers on"],
      // The organs system's (M17 CX, SPEC-organs §7.2).
      ["organs", "Organs", "organs only"],
      ["respiratory", "Respiratory", "the respiratory system isolated"],
      ["digestive", "Digestive", "the digestive system isolated"],
      ["urinary", "Urinary", "the urinary system isolated"],
      ["endocrine", "Endocrine", "the endocrine system isolated"],
      // M18 DG (plan decision 11).
      ["thorax-section", "Thorax in section", "organs on, bones and muscles ghosted, the thorax cut coronally"],
      // The cardiovascular system's (M22 EJ, SPEC-circulatory.md §11 M22).
      ["heart", "Heart", "the heart only"],
      ["heart-great-vessels", "Heart and great vessels", "the heart, arteries and veins in the mediastinum"],
      ["arteries-upper-limb-left", "Arteries of the upper limb (left)", "the arteries in the left upper limb"],
      ["arteries-upper-limb-right", "Arteries of the upper limb (right)", "the arteries in the right upper limb"],
      ["arteries-lower-limb-left", "Arteries of the lower limb (left)", "the arteries in the left lower limb"],
      ["arteries-lower-limb-right", "Arteries of the lower limb (right)", "the arteries in the right lower limb"],
      // The nervous system's (M25 FA, SPEC-nervous.md §5.5).
      ["nerves-upper-limb-left", "Nerves of the upper limb (left)", "the nerves in the left upper limb"],
      ["nerves-upper-limb-right", "Nerves of the upper limb (right)", "the nerves in the right upper limb"],
      ["nerves-lower-limb-left", "Nerves of the lower limb (left)", "the nerves in the left lower limb"],
      ["nerves-lower-limb-right", "Nerves of the lower limb (right)", "the nerves in the right lower limb"],
      ["cranial-nerves", "Cranial nerves", "the cranial nerves isolated"],
      ["neurovascular-upper-limb-left", "Neurovascular: upper limb (left)", "the arteries, veins and nerves in the left upper limb, muscles ghosted"],
    ]);
    expect(presetModes("thorax-section")).toEqual({ bones: "ghost", cartilage: "off", ligaments: "off", muscles: "ghost", organs: "on", membranes: "off", lymph_nodes: "off", heart: "off", arteries: "off", veins: "off", nerves: "off", neuraxis: "off" });
    expect(presetDescriptor("thorax-section").region).toBe("thorax");
    expect(presetDescriptor("thorax-section").section).toEqual({ mode: "c", at: 0.5 });
    // The heart alone; the heart and great vessels in the mediastinum; a limb's arteries, by its region alone since M25 FB (the tree's limb group lacks the axillary artery).
    const off = Object.fromEntries(LAYER_IDS.map((l) => [l, "off"]));
    expect(presetModes("heart")).toEqual({ ...off, heart: "on" });
    expect(presetModes("heart-great-vessels")).toEqual({ ...off, heart: "on", arteries: "on", veins: "on" });
    expect(presetDescriptor("heart-great-vessels").region).toBe("mediastinum");
    for (const limb of ["upper", "lower"])
      for (const side of ["left", "right"]) {
        const p = presetDescriptor(`arteries-${limb}-limb-${side}` as PresetId);
        expect(presetModes(p.id as PresetId)).toEqual({ ...off, arteries: "on" });
        expect([p.group, p.region]).toEqual([undefined, `${limb}_limb_${side}`]);
      }
    // Skeleton = the default; Full = every layer On and the depth back to all.
    expect(presetModes("skeleton")).toEqual(DEFAULT_MODES);
    expect(Object.entries(presetModes("full")).every(([l, m]) => m === (layersOfSystem("musculoskeletal").includes(l as never) ? "on" : "off"))).toBe(true);
    expect(presetDescriptor("full").depths).toEqual({ muscles: 0 });
    expect(presetDescriptor("skeleton").depths).toBeUndefined();
  });
  it("every preset names registered layers and turns one of its own system's on", () => {
    // Since M18 DG a preset may set another system's layers as context ("Thorax in section" ghosts the bones and muscles).
    for (const s of SYSTEMS)
      for (const p of s.presets) {
        for (const l of Object.keys(p.modes)) expect(LAYER_IDS).toContain(l);
        expect(layersOfSystem(s.id).some((l) => (p.modes as Record<string, string>)[l] === "on")).toBe(true);
      }
  });
  it("a preset's region is a body region and its section a valid cut (M18 DG)", () => {
    for (const p of PRESETS) {
      if (p.region !== undefined) expect(isRegionKey(p.region)).toBe(true);
      if (p.section !== undefined) expect(p.section.at >= 0 && p.section.at <= 1).toBe(true);
    }
  });
  it("every layer belongs to exactly one registered system; groups in registry order", () => {
    expect(SYSTEMS.flatMap((s) => layersOfSystem(s.id))).toEqual([...LAYER_IDS]);
    for (const l of REGISTRY) expect(SYSTEMS.map((s) => s.id)).toContain(l.system);
  });
  it("the group control's state: one mode, or mixed", () => {
    expect(systemMode("musculoskeletal", DEFAULT_MODES)).toBe("mixed");
    expect(systemMode("musculoskeletal", presetModes("full"))).toBe("on");
    expect(systemMode("musculoskeletal", { bones: "ghost", cartilage: "ghost", ligaments: "ghost", muscles: "ghost", organs: "off", membranes: "off", lymph_nodes: "off", heart: "off", arteries: "off", veins: "off", nerves: "off", neuraxis: "off" })).toBe("ghost");
    expect(systemMode("musculoskeletal", { bones: "off", cartilage: "off", ligaments: "off", muscles: "off", organs: "off", membranes: "off", lymph_nodes: "off", heart: "off", arteries: "off", veins: "off", nerves: "off", neuraxis: "off" })).toBe("off");
  });
  it("the expanded state in localStorage: collapsed systems only, anything unreadable is all expanded", () => {
    expect(parseCollapsed(null).size).toBe(0);
    expect(parseCollapsed("not json").size).toBe(0);
    expect(parseCollapsed("[1]").size).toBe(0);
    expect([...parseCollapsed('{"musculoskeletal":false,"organs":true}')]).toEqual(["musculoskeletal"]);
    const c = toggleCollapsed(new Set(), "musculoskeletal");
    expect(formatCollapsed(c)).toBe('{"musculoskeletal":false}');
    expect(formatCollapsed(toggleCollapsed(c, "musculoskeletal"))).toBeNull();
    expect(parseCollapsed(formatCollapsed(c))).toEqual(c);
  });
});
