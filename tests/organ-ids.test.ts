import { describe, expect, it } from "vitest";
import organIds from "../content/organ-ids.json";
import softIds from "../content/soft-ids.json";
import boneIds from "../content/ids.json";
import mapping from "../assets/mapping/organ-to-id.json";
import audit from "../assets/audit/organs.json";

// M16 session CM: the organs system's ID list and its mapping to the source
// (SPEC-organs.md §3, §4.2, §4.3; docs/PLAN-milestone-16.md decisions 5–7).

type Organ = {
  id: string;
  name: string;
  latin: string | null;
  kind: "organ" | "organ_part" | "duct" | "gland" | "membrane";
  layer: "organs" | "membranes";
  side: "left" | "right" | "midline";
  group: string[];
  parent?: string;
  partType?: "lobe" | "segment" | "portion" | "layer" | "band";
  parts?: string[];
  inconstant?: boolean;
  meshAvailable: boolean;
};

const entries = organIds as Organ[];
const byId = new Map(entries.map((e) => [e.id, e]));
const map = mapping.map as Record<string, string[]>;
const missing = mapping.missing as Record<string, string>;
const excluded = mapping.excluded as Record<string, string>;
const notes = mapping.notes as Record<string, string>;
const objects = (audit as { objects: { name: string; sideFromX: string }[] }).objects;
const objectByName = new Map(objects.map((o) => [o.name, o]));
const taken = new Set([...(boneIds as { id: string }[]), ...(softIds as { id: string }[])].map((e) => e.id));

const LAYER_OF: Record<Organ["kind"], Organ["layer"]> = {
  organ: "organs",
  organ_part: "organs",
  duct: "organs",
  gland: "organs",
  membrane: "membranes",
};
const SYSTEMS = new Set(["respiratory", "digestive", "urinary", "endocrine"]);

describe("organ ID list", () => {
  it("has unique snake_case IDs that never collide with a musculoskeletal ID", () => {
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
    for (const e of entries) {
      expect(e.id).toMatch(/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/);
      expect(taken.has(e.id), e.id).toBe(false);
    }
  });

  it("puts the side suffix last, and only on sided structures", () => {
    for (const e of entries) {
      if (e.side === "midline") expect(e.id, e.id).not.toMatch(/_(left|right)$/);
      else expect(e.id.endsWith(`_${e.side}`), e.id).toBe(true);
    }
  });

  it("pairs left and right, except the lungs' own structures, each with a reason", () => {
    const sided = new Set(entries.filter((e) => e.side !== "midline").map((e) => e.id));
    const unpaired = [...sided].filter((id) => !sided.has(id.replace(/_(left|right)$/, (_, s) => (s === "left" ? "_right" : "_left"))));
    for (const id of unpaired) expect(notes[id], id).toMatch(/no twin: /);
    expect(unpaired.sort()).toEqual([
      "anteromedial_basal_segmental_bronchus_left",
      "apical_segmental_bronchus_right",
      "apicoposterior_segmental_bronchus_left",
      "inferior_lingular_segmental_bronchus_left",
      "intermediate_bronchus_right",
      "lateral_segmental_bronchus_right",
      "medial_segmental_bronchus_right",
      "middle_lobar_bronchus_right",
      "middle_lobe_lung_right",
      "posterior_segmental_bronchus_right",
      "superior_lingular_segmental_bronchus_left",
    ]);
  });

  it("files every kind in its layer and every entry in a known organ system", () => {
    for (const e of entries) {
      expect(e.layer, e.id).toBe(LAYER_OF[e.kind]);
      expect(e.group.length, e.id).toBeGreaterThan(0);
      for (const g of e.group) expect(SYSTEMS.has(g), `${e.id}: ${g}`).toBe(true);
    }
  });

  it("links parts and parent organs both ways, on the same side", () => {
    for (const e of entries.filter((x) => x.kind === "organ_part")) {
      const parent = byId.get(e.parent!);
      expect(parent?.kind, e.id).toBe("organ");
      expect(parent?.parts, e.id).toContain(e.id);
      expect(parent?.side, e.id).toBe(e.side);
      expect(e.partType, e.id).toBeDefined();
    }
    for (const e of entries.filter((x) => x.kind !== "organ_part")) expect(e.parent, e.id).toBeUndefined();
    for (const o of entries.filter((x) => x.parts)) {
      expect(o.kind, o.id).toBe("organ");
      for (const p of o.parts!) expect(byId.get(p)?.parent, p).toBe(o.id);
    }
  });

  it("has the spec's no-mesh parents, drawn as their parts (§3, §4.2)", () => {
    const parents = entries.filter((e) => !e.meshAvailable && e.parts).map((e) => e.id).sort();
    expect(parents).toEqual(["colon", "liver", "lung_left", "lung_right", "pharynx"]);
    expect(byId.get("lung_left")!.parts).toHaveLength(2);
    expect(byId.get("lung_right")!.parts).toHaveLength(3);
    expect(byId.get("pharynx")!.parts).toEqual(["laryngopharynx", "nasopharynx", "oropharynx"]);
  });

  it("takes spec §4.2's defaults: liver segments I–VIII as parts, the mucosa as the stomach's layer", () => {
    const liver = byId.get("liver")!;
    expect(liver.meshAvailable).toBe(false);
    expect(liver.parts).toEqual(["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"].map((r) => `liver_segment_${r}`));
    for (const p of liver.parts!) expect(byId.get(p)).toMatchObject({ side: "midline", partType: "segment", meshAvailable: true });
    expect(excluded["Liver"]).toMatch(/segments/);
    expect(byId.get("stomach_mucosa")).toMatchObject({ kind: "organ_part", parent: "stomach", partType: "layer" });
    expect(byId.get("stomach")?.meshAvailable).toBe(true);
    expect(mapping.policies).toMatchObject({ liver: { choice: "segments" }, stomach_mucosa: { choice: "part" } });
  });

  it("drops the Roman segment codes from the bronchi and keeps the lung's side as the ID's side", () => {
    expect(byId.get("superior_segmental_bronchus_right")).toMatchObject({ kind: "duct", side: "right", name: "Superior segmental bronchus" });
    expect(map["superior_segmental_bronchus_right"]).toEqual(["Superior segmental bronchus of right lung (BVI)"]);
    expect(map["apicoposterior_segmental_bronchus_left"]).toEqual(["Apicoposterior segmental bronchus of left lung (BI+BII)"]);
    for (const e of entries) expect(e.id, e.id).not.toMatch(/_b[ivx]+$/);
  });

  it("counts 112 IDs, 103 of them with a mesh", () => {
    expect(entries).toHaveLength(112);
    expect(entries.filter((e) => e.meshAvailable)).toHaveLength(103);
    expect(entries.filter((e) => e.layer === "membranes").map((e) => e.id).sort()).toEqual([
      "greater_omentum",
      "lesser_omentum",
      "meso_appendix",
      "mesocolon",
      "pleura",
    ]);
  });
});

describe("organ mapping", () => {
  it("maps every ID with a mesh to one source object, and gives every other ID a reason or parts", () => {
    for (const e of entries) {
      if (e.meshAvailable) expect(map[e.id], e.id).toHaveLength(1);
      else {
        expect(map[e.id], e.id).toBeUndefined();
        expect(Boolean(missing[e.id]) !== Boolean(e.parts?.length), e.id).toBe(true);
      }
    }
    expect(Object.keys(missing).sort()).toEqual(["anal_canal", "caecum", "ileum", "rectum"]);
  });

  it("accounts for every geometry object of collection 8 exactly once (mapped or excluded)", () => {
    const seen = [...Object.values(map).flat(), ...Object.keys(excluded)];
    expect(new Set(seen).size).toBe(seen.length);
    expect(new Set(seen)).toEqual(new Set(objects.map((o) => o.name)));
    expect(objects).toHaveLength(121);
  });

  it("excludes the male genital organs, the urethra and the marks (spec §3)", () => {
    expect(Object.keys(excluded)).toHaveLength(18);
    expect(Object.values(excluded).filter((r) => r.startsWith("male genital organ"))).toHaveLength(14);
    expect(excluded["Urethra"]).toBeDefined();
    expect(excluded["Visceral systems.g"]).toBeDefined();
    expect(excluded["Pharynx.j"]).toBeDefined();
  });

  it("agrees with the geometry on every sided ID's side", () => {
    for (const e of entries.filter((x) => x.side !== "midline" && x.meshAvailable)) {
      expect(objectByName.get(map[e.id]![0]!)?.sideFromX, e.id).toBe(e.side);
    }
  });

  it("lists the curve-built IDs and the source's tree for the curve stage and M17", () => {
    const curves = mapping.curves as string[];
    expect(curves).toHaveLength(39);
    for (const id of curves) expect(byId.get(id)?.meshAvailable, id).toBe(true);
    const parents = mapping.sourceParents as Record<string, string>;
    expect(parents["superior_segmental_bronchus_right"]).toBe("inferior_lobar_bronchus_right");
    expect(parents["main_bronchus_left"]).toBeUndefined();
    for (const [c, p] of Object.entries(parents)) expect(byId.has(c) && byId.has(p), `${c} → ${p}`).toBe(true);
  });
});
