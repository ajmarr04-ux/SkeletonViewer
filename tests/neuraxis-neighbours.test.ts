import { describe, expect, it } from "vitest";
import file from "../assets/build/adjacency-nervous.json";
import raw from "../content/neuraxis-ids.json";
import { compileGraphFromDisk, readStructures } from "../scripts/lib/content-files";

// M26 session FI: the brain, cord, eye and ear's parts and measured neighbours (SPEC-nervous.md §5.1, §7.3).
const rows = raw as { id: string; kind: string; parent?: string; meshAvailable: boolean }[];
const own = new Map(rows.map((r) => [r.id, r]));
const pairs = file.pairs as { a: string; b: string; override?: string }[];
const kindOf = new Map(readStructures().map((r) => [r.id, r.kind]));
const near = (id: string) => pairs.flatMap((p) => (p.a === id ? [p.b] : p.b === id ? [p.a] : []));

describe("the neuraxis neighbours", () => {
  it("lie within the layer, or against a bone, a nerves' ganglion or an eye muscle", () => {
    const kinds = new Set(pairs.flatMap((p) => [p.a, p.b]).filter((id) => !own.has(id)).map((id) => kindOf.get(id)));
    expect([...kinds].sort()).toEqual(["bone", "ganglion", "muscle", "muscle_part"]);
    for (const p of pairs) expect(own.has(p.a) || own.has(p.b), `${p.a} ${p.b}`).toBe(true);
  });
  it("only what touches a great many things has more than 20", () => {
    const many = rows.filter((r) => near(r.id).length > 20).map((r) => r.id).sort();
    expect(many).toEqual(["lateral_fasciculus_proprius", "pons", "white_matter_of_cerebral_hemisphere_left", "white_matter_of_cerebral_hemisphere_right", "white_matter_of_spinal_cord"]);
  });
  it("a part and its own division are not neighbours, and no eye muscle reaches past the sclera", () => {
    for (const p of pairs) expect(own.get(p.a)?.parent !== p.b && own.get(p.b)?.parent !== p.a, `${p.a} ${p.b}`).toBe(true);
    for (const e of ["choroid", "retina", "ciliary_body", "vitreous_body"]) expect(near(`${e}_left`).filter((id) => !own.has(id)), e).toEqual([]);
    expect(near("sclera_left")).toContain("lateral_rectus_left");
  });
});

describe("the links", () => {
  const { edges } = compileGraphFromDisk();
  it("every part has one division, from the ID table", () => {
    const of = edges.filter((e) => e.type === "part_of_division");
    expect(of.map((e) => `${e.from}>${e.to}`).sort()).toEqual(rows.filter((r) => r.parent).map((r) => `${r.id}>${r.parent}`).sort());
  });
  it("27 nerves emerge from the brain, the cord or the eye", () => {
    const of = edges.filter((e) => e.type === "emerges_from" && own.has(e.to));
    expect(of).toHaveLength(27);
    expect(new Set(of.map((e) => e.to))).toEqual(new Set(["midbrain", "pons", "medulla_oblongata", "spinal_cord", "retina_left", "retina_right"]));
  });
});
