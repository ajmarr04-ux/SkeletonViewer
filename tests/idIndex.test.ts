// M12 BB (plan decision 7): the always-loaded ID index. Vitest's setup file
// loads it as the app's entry does, so nothing here loads a chunk first.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readIndexData } from "../scripts/lib/index-plugin";
import { hasMesh, indexNode, isKnownId, layerOfId, lazyEntries } from "../src/content/index";
import { displayName } from "../src/content/names";
import { decodeIndex, encodeIndex, plainName } from "../src/content/indexCodec";
import { fixtureRegistry } from "./fixtures/systems/vite";
import { WIDGET_IDS } from "./fixtures/systems/demo/widgets/layer";

// Every lazy layer's ID file in registry order (M16 CQ: then content/organ-ids.json; M20 DS: then content/lymph-ids.json;
// M21 DY: then content/vessel-ids.json's heart rows; EA: its arteries' and veins' rows, each layer's in registry order; M24 ET: then content/nerve-ids.json; M26 FG: then content/neuraxis-ids.json).
const read = (f: string) => JSON.parse(readFileSync(f, "utf8")) as { id: string; layer: string; meshAvailable: boolean }[];
const SOFT = [...["content/soft-ids.json", "content/organ-ids.json", "content/lymph-ids.json"].flatMap(read), ...["heart", "arteries", "veins"].flatMap((l) => read("content/vessel-ids.json").filter((e) => e.layer === l)), ...read("content/nerve-ids.json"), ...read("content/neuraxis-ids.json")];

describe("the ID index", () => {
  it("answers for every layer's structures at once", () => {
    expect(isKnownId("femur_left")).toBe(true);
    expect(layerOfId("femur_left")).toBe("bones");
    expect(isKnownId("biceps_brachii_left")).toBe(true);
    expect(layerOfId("biceps_brachii_left")).toBe("muscles");
    expect(layerOfId("anterior_cruciate_ligament_left")).toBe("ligaments");
    expect(layerOfId("lateral_meniscus_left")).toBe("cartilage");
    expect(displayName("biceps_brachii_left")).toBe("Biceps brachii (left)");
    expect(hasMesh("biceps_brachii_long_head_left")).toBe(true);
    expect(hasMesh("tooth_18")).toBe(false);
    expect(isKnownId("not_a_structure")).toBe(false);
    expect(layerOfId("not_a_structure")).toBeNull();
  });

  it("holds the lazy layers in their file's order, mesh flags as generated", () => {
    expect(lazyEntries().map((e) => e.id)).toEqual(SOFT.map((e) => e.id));
    for (const e of SOFT) expect(hasMesh(e.id)).toBe(e.meshAvailable);
  });

  it("names the joint nodes, which aren't structures", () => {
    const n = indexNode("coronal_suture_left");
    expect(n).toEqual({ id: "coronal_suture_left", node: "joint", name: "Coronal suture" });
    expect(indexNode("shoulder_girdle_left")?.name).toBe("Joints of the shoulder girdle");
    expect(isKnownId("coronal_suture_left")).toBe(false);
    expect(readIndexData().nodes).toHaveLength(404);
  });

  it("the fixture build's ID file joins through the same plugin", () => {
    const data = readIndexData(fixtureRegistry);
    expect(data.eager).toBe("bones");
    expect(data.entries.slice(SOFT.length).map((e) => e.id)).toEqual([...WIDGET_IDS]);
  });
});

describe("the index's wire format", () => {
  const sorted = (x: unknown) => JSON.parse(JSON.stringify(x, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v)));
  it("round-trips the real and the fixture data exactly", () => {
    for (const d of [readIndexData(), readIndexData(fixtureRegistry)]) expect(sorted(decodeIndex(encodeIndex(d)))).toEqual(sorted(d));
  });
  it("sends no row for a mirrored right side listed after its left (a reference, or the left row's flag when it follows)", () => {
    const p = encodeIndex(readIndexData());
    const ids = SOFT.map((e) => e.id);
    const leftFirst = ids.filter((id, i) => id.endsWith("_right") && ids.indexOf(id.replace(/_right$/, "_left")) < i).length;
    expect(leftFirst).toBe(430 + 31 + 55 + 274 + 155 + 144); // the two wrist collateral ligaments list their right side first; 31 organ pairs (M16 CQ); 55 lymphatic pairs (M20 DS); 274 vessel right sides (M21 EA: 267 pairs and 7 twinless lung vessels, which `indexOf` also counts); 155 nerve pairs (M24 ET); 144 brain, eye and ear pairs (M26 FG)
    // 8 organ right sides aren't mirrors of their left (the right lung's lobes and bronchi differ from the left's), so they keep a row (M16 CQ).
    // M21 EA: 10 vessel right sides keep a row too: the 7 twinless lung vessels, and 3 whose mesh flag differs from the left's (the source lacks one side: QUESTIONS 172–173).
    // M22 EI: 9, since QUESTIONS 190 gave the right descending branch of the lateral circumflex femoral artery its mesh.
    const rows = SOFT.length - leftFirst + 8 + 9;
    expect(p.entries.ids.split(" ")).toHaveLength(rows);
    expect([p.entries.kind[1], p.entries.layer[1], p.entries.partType[1], p.entries.mesh, p.entries.depth, p.entries.parts].map((c) => c.length)).toEqual(Array(6).fill(rows));
    expect(p.nodes.back.filter((b) => b > 0)).toHaveLength(165);
    expect(p.nodes.ids.split(" ")).toHaveLength(404 - 165);
  });
  it("sends a name only where it isn't the ID's own words (M23 EPA)", () => {
    expect(plainName("femoral_artery_left")).toBe("Femoral artery");
    const p = encodeIndex(readIndexData());
    const sent = p.entries.names.split("|");
    p.entries.ids.split(" ").forEach((id, i) => expect(sent[i] === plainName(id), id).toBe(false));
    expect(sent.filter((n) => n === "").length).toBeGreaterThan(sent.length * 0.75);
  });
  it("keeps a right side that isn't a mirror, and refuses a parent its muscle doesn't list", () => {
    const base = { kind: "muscle", layer: "muscles", mesh: true } as const;
    const d = {
      eager: "bones" as const,
      entries: [
        { ...base, id: "m_left", name: "M", side: "left" as const, parts: ["p_left"] },
        { ...base, id: "p_left", name: "P", side: "left" as const, parent: "m_left" },
        { ...base, id: "m_right", name: "M (odd)", side: "right" as const, parts: ["p_right"] },
        { ...base, id: "p_right", name: "P", side: "right" as const, parent: "m_right" },
      ],
      nodes: [],
    };
    const p = encodeIndex(d);
    expect(p.entries.ids).toBe("m_left p_left m_right");
    expect(p.entries.side).toEqual([1, 1, 3, 4]); // left, left, right (not a mirror), the mirror of …
    expect(p.entries.back).toEqual([2]); // … the entry two back
    expect(p.entries.parts).toEqual([[1], 0, [1]]);
    expect(sorted(decodeIndex(p))).toEqual(sorted(d));
    expect(() => encodeIndex({ ...d, entries: [d.entries[0]!, { ...d.entries[1]!, parent: undefined }] })).toThrow(/p_left/);
    // What the format can't write is refused, not lost.
    const one = (e: Partial<(typeof d.entries)[number]>) => () => encodeIndex({ ...d, entries: [{ ...base, id: "a", name: "A", side: "midline", ...e } as (typeof d.entries)[number]] });
    expect(one({})).not.toThrow();
    expect(one({ name: "A|B" })).toThrow(/A\|B/);
    expect(one({ name: "" })).toThrow(/can't write/);
    expect(one({ parts: ["gone"] })).toThrow(/gone/);
  });
});
