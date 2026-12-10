import { describe, expect, it } from "vitest";
import lymphIds from "../content/lymph-ids.json";
import organIds from "../content/organ-ids.json";
import softIds from "../content/soft-ids.json";
import boneIds from "../content/ids.json";
import mapping from "../assets/mapping/lymph-to-id.json";
import audit from "../assets/audit/lymph.json";

// M20 session DS: the lymphatic system's ID list and its mapping to the source
// (SPEC-circulatory.md §3, §4.1; docs/HANDOVER-M19.md §6).

type Lymph = {
  id: string;
  name: string;
  latin: string | null;
  kind: "lymph_node" | "lymphoid_organ";
  layer: "lymph_nodes";
  side: "left" | "right" | "midline";
  group: string[];
  parent?: string;
  partType?: "lobe";
  parts?: string[];
  inconstant?: boolean;
  meshAvailable: boolean;
};
type AuditRow = { name: string; place: string; sideFromX: string; boundaryEdges: number; tris: number; bracketed: boolean; regionGroup: string | null };

const entries = lymphIds as Lymph[];
const byId = new Map(entries.map((e) => [e.id, e]));
const map = mapping.map as Record<string, string[]>;
const excluded = mapping.excluded as Record<string, string>;
const objects = (audit as { objects: AuditRow[] }).objects;
const objectByName = new Map(objects.map((o) => [o.name, o]));

describe("the lymphatic ID list (M20 DS)", () => {
  it("has 164 IDs: 158 lymph nodes and 6 lymphoid organs, 163 with a mesh", () => {
    expect(entries).toHaveLength(164);
    expect(entries.filter((e) => e.kind === "lymph_node")).toHaveLength(158);
    expect(entries.filter((e) => e.kind === "lymphoid_organ").map((e) => e.id).sort()).toEqual(
      ["lobe_of_thymus_left", "lobe_of_thymus_right", "palatine_tonsil_left", "palatine_tonsil_right", "spleen", "thymus"],
    );
    expect(entries.filter((e) => !e.meshAvailable).map((e) => e.id)).toEqual(["thymus"]);
    for (const e of entries) expect(e.layer).toBe("lymph_nodes");
  });

  it("IDs are unique snake_case, and collide with no other system's", () => {
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
    const taken = new Set([...(boneIds as { id: string }[]), ...(softIds as { id: string }[]), ...(organIds as { id: string }[])].map((e) => e.id));
    for (const e of entries) {
      expect(e.id).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/);
      expect(taken.has(e.id), e.id).toBe(false);
    }
  });

  it("a sided ID ends in its side and has a twin; every sided source name maps to one", () => {
    for (const e of entries.filter((x) => x.side !== "midline")) {
      expect(e.id.endsWith(`_${e.side}`), e.id).toBe(true);
      const twin = e.id.replace(/_(left|right)$/, (_, s: string) => (s === "left" ? "_right" : "_left"));
      expect(byId.get(twin)?.name, e.id).toBe(e.name);
    }
    for (const [id, [source]] of Object.entries(map)) {
      const side = /\.l$/.test(source!) ? "left" : /\.r$/.test(source!) ? "right" : null;
      if (side) expect(byId.get(id)!.side, id).toBe(side);
    }
  });

  it("the thymus is a no-mesh parent of its two lobes (partType lobe)", () => {
    expect(byId.get("thymus")!.parts).toEqual(["lobe_of_thymus_left", "lobe_of_thymus_right"]);
    for (const p of byId.get("thymus")!.parts!) expect(byId.get(p)).toMatchObject({ parent: "thymus", partType: "lobe", meshAvailable: true });
    expect(entries.filter((e) => e.parent || e.parts).map((e) => e.id).sort()).toEqual(["lobe_of_thymus_left", "lobe_of_thymus_right", "thymus"]);
  });

  it("the 19 bracketed source names are inconstant, with the brackets dropped", () => {
    const inconstant = entries.filter((e) => e.inconstant);
    expect(inconstant).toHaveLength(19);
    for (const e of inconstant) {
      expect(e.kind).toBe("lymph_node");
      expect(e.name).not.toMatch(/[()]/);
      expect(objectByName.get(map[e.id]![0]!)!.bracketed).toBe(true);
    }
    expect(byId.get("anterior_tibial_node_left")).toMatchObject({ name: "Anterior tibial node", inconstant: true });
  });

  it("groups: the lymphoid organs, else the node's source region group", () => {
    const counts: Record<string, number> = {};
    for (const e of entries) counts[e.group[0]!] = (counts[e.group[0]!] ?? 0) + 1;
    expect(counts).toEqual({ lymphoid_organs: 6, head: 18, neck: 24, thorax: 16, upper_limb: 20, abdomen: 32, pelvis: 28, lower_limb: 20 });
    for (const e of entries) expect(e.group).toHaveLength(1);
  });
});

describe("the mapping (M20 DS)", () => {
  it("every geometry object of collection 6 is mapped once or excluded with a reason", () => {
    const mapped = Object.values(map).flat();
    expect(new Set(mapped).size).toBe(mapped.length);
    for (const ids of Object.values(map)) expect(ids).toHaveLength(1);
    const accounted = new Set([...mapped, ...Object.keys(excluded)]);
    expect([...accounted].sort()).toEqual(objects.map((o) => o.name).sort());
    expect(objects).toHaveLength(164);
    expect(Object.keys(excluded)).toEqual(["Lymphoid organs.g"]);
    for (const reason of Object.values(excluded)) expect(reason.length).toBeGreaterThan(10);
    expect(mapping.missing).toEqual([]);
    expect(mapping.missingNoId).toEqual([]);
  });

  it("maps exactly the IDs with a mesh, and every mapped mesh is closed", () => {
    expect(Object.keys(map).sort()).toEqual(entries.filter((e) => e.meshAvailable).map((e) => e.id).sort());
    for (const [id, [source]] of Object.entries(map)) expect(objectByName.get(source!)!.boundaryEdges, id).toBe(0);
    expect(Object.values(map).reduce((s, [source]) => s + objectByName.get(source!)!.tris, 0)).toBe(128_353 - 671);
  });

  it("a named side agrees with the geometry, except the right thymic lobe (a reason recorded)", () => {
    const off = Object.entries(map).filter(([id, [source]]) => byId.get(id)!.side !== "midline" && objectByName.get(source!)!.sideFromX !== byId.get(id)!.side);
    expect(off.map(([id]) => id)).toEqual(["lobe_of_thymus_right"]);
    expect(Object.keys(mapping.notes.sideChecks)).toEqual(["Right lobe of thymus"]);
  });
});
