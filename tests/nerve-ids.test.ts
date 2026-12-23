import { describe, expect, it } from "vitest";
import nerveIds from "../content/nerve-ids.json";
import vesselIds from "../content/vessel-ids.json";
import lymphIds from "../content/lymph-ids.json";
import organIds from "../content/organ-ids.json";
import softIds from "../content/soft-ids.json";
import boneIds from "../content/ids.json";
import mapping from "../assets/mapping/nerve-to-id.json";
import nerveParents from "../assets/mapping/nerve-parents.json";
import majorList from "../content/nerves/major.json";
import drawnFile from "../content/nerves/drawn.json";
import audit from "../assets/audit/nervous.json";

// M24 session ER: the nerves' ID list and its mapping to the source (SPEC-nervous.md §3, §4.1).

type Nerve = {
  id: string;
  name: string;
  latin: string | null;
  kind: "nerve" | "ganglion";
  layer: "nerves";
  side: "left" | "right" | "midline";
  group: string[];
  major?: boolean;
  meshAvailable: boolean;
  /** Drawn by this project, not the source (QUESTIONS 204). */
  drawn?: boolean;
};
type AuditRow = { name: string; type: string; place: string; parent: string; centroid: number[]; sideFromX: string; rebuilt?: Record<string, { tris: number }> };

const entries = nerveIds as Nerve[];
const byId = new Map(entries.map((e) => [e.id, e]));
const map = mapping.map as Record<string, string[]>;
const missing = mapping.missing as Record<string, string>;
const drawn = mapping.drawn as Record<string, string>;
const curves = drawnFile.curves as unknown as Record<string, { radiusMm: number; taper?: number; splines: [number, number, number][][] }>;
const major = mapping.major as Record<string, string[]>;
const parents = nerveParents.parents as Record<string, { sourceParent: string | null; parent: string | null; sourceGroup?: string; byGroup?: boolean }>;
const all = (audit as unknown as { objects: AuditRow[] }).objects;
const objects = all.filter((o) => o.place === "nerve" || o.place === "peripheral");
const objectByName = new Map(objects.map((o) => [o.name, o]));
const twinOf = (id: string) => id.replace(/_(left|right)$/, (_, s: string) => (s === "left" ? "_right" : "_left"));
const count = (list: Nerve[], key: (e: Nerve) => string) => {
  const out: Record<string, number> = {};
  for (const e of list) out[key(e)] = (out[key(e)] ?? 0) + 1;
  return out;
};

describe("the nerves' ID list (M24 ER)", () => {
  it("has 311 IDs, 297 with a mesh (42 drawn by us) and 14 without", () => {
    expect(entries).toHaveLength(311);
    expect(entries.filter((e) => e.meshAvailable)).toHaveLength(297);
    expect(entries.filter((e) => e.drawn)).toHaveLength(42);
    expect(count(entries, (e) => e.kind)).toEqual({ nerve: 305, ganglion: 6 });
    expect(count(entries, (e) => e.side)).toEqual({ midline: 1, left: 155, right: 155 });
    expect(new Set(entries.map((e) => e.layer))).toEqual(new Set(["nerves"]));
  });

  it("IDs are snake_case, unique, and clash with no other system's", () => {
    expect(byId.size).toBe(entries.length);
    const others = new Set([boneIds, softIds, organIds, lymphIds, vesselIds].flatMap((l) => (l as { id: string }[]).map((e) => e.id)));
    for (const e of entries) {
      expect(e.id).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/);
      expect(others.has(e.id), e.id).toBe(false);
    }
  });

  it("every sided ID has a twin with the same name, kind, group, mesh and entry size", () => {
    for (const e of entries) {
      if (e.side === "midline") {
        expect(e.id).toBe("cauda_equina");
        continue;
      }
      expect(e.id.endsWith(`_${e.side}`)).toBe(true);
      const t = byId.get(twinOf(e.id));
      expect(t, e.id).toBeDefined();
      expect({ ...t, id: "", side: "" }).toEqual({ ...e, id: "", side: "" });
    }
  });

  it("the twelve cranial nerves carry their numbers in the name, not the ID", () => {
    const numbered = entries.filter((e) => e.side === "left" && /\([IVX]+\)$/.test(e.name));
    expect(numbered).toHaveLength(12);
    expect(new Set(numbered.map((e) => e.name.match(/\((.+)\)/)![1])).size).toBe(12);
    for (const e of numbered) expect(e.group).toEqual(["cranial"]);
    expect(byId.get("vagus_nerve_left")!.name).toBe("Vagus nerve (X)");
  });

  it("groups by plexus or division", () => {
    expect(count(entries.filter((e) => e.side !== "right"), (e) => e.group.join("+"))).toEqual({
      cranial: 36,
      cervical_plexus: 5,
      brachial_plexus: 55,
      thoracic: 2,
      lumbar_plexus: 14,
      sacral_plexus: 31,
      spinal_nerves: 7,
      autonomic: 6,
    });
  });

  it("major: the twelve cranial nerves and the hand list, both sides", () => {
    const left = entries.filter((e) => e.major && e.side !== "right").map((e) => e.id);
    expect(left).toHaveLength(12 + Object.keys(majorList.add).length);
    for (const id of Object.keys(majorList.add)) expect(left).toContain(id);
    expect(Object.keys(major).sort()).toEqual(entries.filter((e) => e.major).map((e) => e.id).sort());
  });
});

describe("the nerves' mapping (M24 ER)", () => {
  it("maps every nerve curve and peripheral mesh of collection 7 exactly once", () => {
    expect(objects).toHaveLength(255);
    const mapped = Object.entries(map).filter(([id]) => !drawn[id]).flatMap(([, names]) => names);
    expect([...mapped].sort()).toEqual(objects.map((o) => o.name).sort());
    for (const list of Object.values(map)) expect(list).toHaveLength(1);
    expect(mapping.excluded).toEqual({});
    expect(Object.keys(map).sort()).toEqual(entries.filter((e) => e.meshAvailable).map((e) => e.id).sort());
    // The rest of the collection is M26's, bar one lettering mesh.
    expect(all).toHaveLength(585);
    expect(mapping.policies.neuraxis).toBe(329);
    expect(all.filter((o) => o.place === "lettering").map((o) => o.name)).toEqual(["Nervous system & Sense organs.g"]);
  });

  it("the 7 nerves with no mesh, on both sides, have a reason and the QUESTIONS numbers", () => {
    expect(Object.keys(missing).sort()).toEqual(entries.filter((e) => !e.meshAvailable).map((e) => e.id).sort());
    for (const reason of Object.values(missing)) expect(reason).toMatch(/^not in the source: .{10,} \(QUESTIONS 20[12]\); not drawn: .{10,} \(QUESTIONS 204\)$/);
    expect(Object.keys(missing)).toHaveLength(14);
  });

  it("the 21 drawn nerves, on both sides: ours, marked, mapped to their own curve", () => {
    const ids = entries.filter((e) => e.drawn).map((e) => e.id).sort();
    expect(Object.keys(curves).sort()).toEqual(ids);
    expect(Object.keys(drawn).sort()).toEqual(ids);
    for (const id of ids) {
      expect(map[id]).toEqual([`drawn:${id}`]);
      expect(missing[id], id).toBeUndefined();
    }
  });

  it("each drawn curve is on its own side, as thick as the source's nerves, and joined up", () => {
    for (const [id, c] of Object.entries(curves)) {
      const sign = byId.get(id)!.side === "left" ? 1 : -1;
      expect(c.radiusMm, id).toBeGreaterThanOrEqual(0.3);
      expect(c.radiusMm, id).toBeLessThanOrEqual(1.7);
      const twin = curves[twinOf(id)]!;
      expect([twin.radiusMm, twin.splines.length], id).toEqual([c.radiusMm, c.splines.length]);
      const all = c.splines.flat();
      expect(all.reduce((s, p) => s + p[0], 0) * sign, id).toBeGreaterThan(0);
      for (const s of c.splines) for (let i = 1; i < s.length; i++) expect(Math.hypot(...s[i]!.map((v, k) => v - s[i - 1]![k]!)), id).toBeLessThan(20);
    }
  });

  it("a side by name agrees with the geometry, but for the right vagus nerve", () => {
    const off: string[] = [];
    for (const [id, [source]] of Object.entries(map)) {
      if (drawn[id]) continue;
      const e = byId.get(id)!;
      const o = objectByName.get(source!)!;
      const suffix = source!.match(/\.([lr])$/)?.[1];
      if (suffix) expect(e.side, id).toBe(suffix === "l" ? "left" : "right");
      if (e.side === "midline") expect(o.sideFromX).toBe("midline");
      else if (o.sideFromX !== e.side && !(o.sideFromX === "midline" && o.centroid[0]! > 0 === (e.side === "left"))) off.push(source!);
    }
    expect(off).toEqual(["Vagus nerve (X).r"]);
    expect(map.cochlear_nerve_right).toEqual(["Cochlear nerve"]);
    expect(map.common_plantar_digital_branches_of_medial_plantar_nerve_right).toEqual(["Common plantar digital branches of medial plantar nerve"]);
  });

  it("nerve-parents.json: the source parent as an ID, never across the midline", () => {
    expect(Object.keys(parents).sort()).toEqual(Object.keys(map).filter((id) => !drawn[id]).sort());
    for (const [id, p] of Object.entries(parents)) {
      const o = objectByName.get(map[id]![0]!)!;
      if (p.byGroup) expect(p.sourceGroup).toBeDefined();
      else if (objectByName.has(o.parent)) expect(map[p.parent!]).toEqual([o.parent]);
      else expect(p.parent, id).toBeNull();
      if (p.parent) expect(byId.get(p.parent)!.side, id).toBe(byId.get(id)!.side);
    }
    expect(parents.tibial_nerve_left!.parent).toBe("sciatic_nerve_left");
    expect(parents.anterior_division_of_mandibular_nerve_right!.parent).toBe("mandibular_nerve_right");
  });

  it("the audit's triangle totals: high 302,532 at 8 / 10°, low 35 % of it at 6 / 30°", () => {
    const curves = objects.filter((o) => o.type === "CURVE");
    expect(curves).toHaveLength(246);
    const sum = (k: string) => curves.reduce((s, o) => s + o.rebuilt![k]!.tris, 0);
    expect(sum("8/10")).toBe(302_532);
    expect(sum("6/30")).toBe(104_876);
  });
});
