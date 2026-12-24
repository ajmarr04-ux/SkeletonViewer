import { describe, expect, it } from "vitest";
import ids from "../content/neuraxis-ids.json";
import nerveIds from "../content/nerve-ids.json";
import vesselIds from "../content/vessel-ids.json";
import lymphIds from "../content/lymph-ids.json";
import organIds from "../content/organ-ids.json";
import softIds from "../content/soft-ids.json";
import boneIds from "../content/ids.json";
import mapping from "../assets/mapping/neuraxis-to-id.json";
import namesFile from "../content/neuraxis/names.json";
import awaiting from "../content/nerves/awaiting.json";
import joinsReport from "../assets/audit/neuraxis-joins.json";
import audit from "../assets/audit/nervous.json";

// M26 session FD: the brain's, cord's, eyes' and ears' ID list and its mapping to the source (SPEC-nervous.md §3, §6.1).

type Row = { id: string; name: string; latin: string | null; kind: string; layer: string; side: "left" | "right" | "midline"; group: string[]; parent?: string; partType?: string; parts?: string[]; meshAvailable: boolean };
const rows = ids as Row[];
const byId = new Map(rows.map((r) => [r.id, r]));
const map = mapping.map as Record<string, string[]>;
const joins = mapping.joins as Record<string, string>;
const objects = (audit as unknown as { objects: { name: string; place: string; centroid: number[] }[] }).objects.filter((o) => o.place === "neuraxis");
const twinOf = (id: string) => id.replace(/_(left|right)$/, (_, s: string) => (s === "left" ? "_right" : "_left"));
const bare = (id: string | undefined) => id?.replace(/_(left|right)$/, "");
const tally = (key: (r: Row) => string) => {
  const out: Record<string, number> = {};
  for (const r of rows) out[key(r)] = (out[key(r)] ?? 0) + 1;
  return out;
};

describe("the neuraxis ID list (M26 FD)", () => {
  it("has 345 IDs, 319 with a mesh", () => {
    expect(rows).toHaveLength(345);
    expect(rows.filter((r) => r.meshAvailable)).toHaveLength(319);
    expect(tally((r) => r.kind)).toEqual({ brain_division: 23, brain_part: 243, spinal_cord_part: 30, meninx: 3, eye_part: 32, ear_part: 14 });
    expect(new Set(rows.map((r) => r.layer))).toEqual(new Set(["neuraxis"]));
  });

  it("IDs are snake_case, unique, and clash with no other layer's", () => {
    expect(byId.size).toBe(rows.length);
    const others = new Set([boneIds, softIds, organIds, lymphIds, vesselIds, nerveIds].flatMap((l) => (l as { id: string }[]).map((e) => e.id)));
    for (const r of rows) {
      expect(r.id).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/);
      expect(others.has(r.id), r.id).toBe(false);
    }
  });

  it("every sided ID has a twin that matches it", () => {
    for (const r of rows) {
      if (r.side === "midline") continue;
      expect(r.id.endsWith(`_${r.side}`)).toBe(true);
      const t = byId.get(twinOf(r.id))!;
      expect(t, r.id).toBeDefined();
      expect([t.name, t.kind, t.group, t.partType, bare(t.parent), t.meshAvailable, t.parts?.length], r.id).toEqual([r.name, r.kind, r.group, r.partType, bare(r.parent), r.meshAvailable, r.parts?.length]);
    }
  });

  it("parents and parts agree, one level deep, on the same side", () => {
    for (const r of rows) {
      if (r.parent) {
        const p = byId.get(r.parent)!;
        expect(p.kind, r.id).toBe("brain_division");
        expect(p.parent).toBeUndefined();
        expect(p.parts).toContain(r.id);
        if (p.side !== "midline") expect(p.side).toBe(r.side);
      }
      expect(rows.filter((c) => c.parent === r.id).map((c) => c.id)).toEqual(r.parts ?? []);
      if (r.kind === "brain_division") expect(r.parts!.length, r.id).toBeGreaterThan(0);
    }
    expect(byId.get("pons")!.meshAvailable).toBe(true);
    expect(byId.get("cerebellum")!.parts).toHaveLength(31);
  });

  it("has a structure for every origin the nerves are waiting for", () => {
    const waiting = awaiting.targets.map((t) => t.key);
    expect(waiting).toHaveLength(5);
    for (const k of waiting) expect(byId.has(k) || byId.has(`${k}_left`), k).toBe(true);
  });
});

describe("the neuraxis mapping (M26 FD)", () => {
  it("maps or excludes every one of the 329 source objects", () => {
    expect(objects).toHaveLength(329);
    // The left zonular fibres are the right ones' mirror image, so their own broken object isn't used.
    const used = Object.values(map).flat().map((s) => (s === "mirror:Zonular fibres.r" ? "Zonular fibres.l" : s));
    expect([...used, ...Object.keys(mapping.excluded)].sort()).toEqual(objects.map((o) => o.name).sort());
    expect(Object.keys(mapping.excluded)).toHaveLength(4);
    expect(Object.keys(map).sort()).toEqual(rows.filter((r) => r.meshAvailable).map((r) => r.id).sort());
    expect(Object.keys(mapping.missing).sort()).toEqual(rows.filter((r) => !r.meshAvailable).map((r) => r.id).sort());
  });

  it("joins exactly the six midline structures the source draws in two", () => {
    expect(joins).toEqual({ midbrain: "midline", pons: "midline", medulla_oblongata: "midline", optic_chiasm: "midline", tentorium_cerebelli: "plain", central_canal_of_spinal_cord: "plain" });
    for (const [id, sources] of Object.entries(map)) expect(sources, id).toHaveLength(joins[id] ? 2 : 1);
  });

  it("the trial join takes the whole midline wall off and keeps the volume within 1 %", () => {
    expect(Object.keys(joinsReport.joins)).toHaveLength(4);
    for (const [name, j] of Object.entries(joinsReport.joins)) {
      expect(j.wallLeftCm2, name).toBe(0);
      expect(j.openEdges, name).toBeLessThanOrEqual(16);
      expect(Math.abs(j.volumeCm3 / j.halvesVolumeCm3 - 1), name).toBeLessThan(0.01);
    }
  });

  it("a side by name agrees with the geometry", () => {
    const at = new Map(objects.map((o) => [o.name, o.centroid[0]!]));
    for (const [id, [source]] of Object.entries(map)) {
      const side = byId.get(id)!.side;
      if (side !== "midline" && !source!.startsWith("mirror:")) expect(at.get(source!)! > 0, id).toBe(side === "left");
    }
  });

  it("puts all 63 cortex patches in a lobe, with a reason wherever the source has none", () => {
    const lobes = Object.values(mapping.policies.lobes) as { name: string; lobe: string; why?: string }[];
    expect(lobes).toHaveLength(63);
    expect(lobes.filter((l) => l.why)).toHaveLength(11);
    for (const l of lobes) expect(rows.find((r) => r.name === l.name && r.side === "left")!.parent).toBe(`${l.lobe}_lobe_left`);
  });

  it("no name keeps the source's atlas shorthand, and a mesh renamed in meaning says why", () => {
    for (const [source, n] of Object.entries(namesFile.names as Record<string, { name: string; from: string }>)) {
      expect(n.name, source).toMatch(/^[A-Z][A-Za-z-]*( [A-Za-z-]+)*$/);
      expect(n.name).not.toMatch(/Lat_Fis|interm_prim/);
      expect(n.from.length).toBeGreaterThan(5);
    }
    expect(map.internal_capsule_left).toEqual(["Lentiform nucleus.l"]);
    expect(byId.get("lentiform_nucleus_left")!.parts).toEqual(["globus_pallidus_left", "putamen_left"]);
    expect(Object.keys(mapping.policies.renamed)).toContain("Lentiform nucleus");
  });
});
