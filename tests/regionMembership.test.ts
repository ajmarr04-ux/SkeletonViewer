// M13 BL: body-region membership (plan decisions 4 to 6): the pure rules, the
// spec §10 checks on bad inputs, the main chunk's wire format and the runtime lookups.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import ids from "../content/ids.json";
import { appGraph } from "../src/content/appGraph";
import { lazyEntries } from "../src/content/index";
import { decodeRegions, encodeRegions } from "../src/regions/codec";
import { isInRegion, membersOf, regionInfo, regionList, regionsOf, regionTriangles } from "../src/regions/index";
import {
  admittedMask,
  admitsSystem,
  applyOverrides,
  cavityMask,
  cavityPrecedence,
  checkMembership,
  checkOverrides,
  inheritAll,
  inheritRegions,
  memberIndices,
  round3,
  triangleTotals,
  vertexShares,
  type LocatedInFile,
  type MemberRegion,
  type Overrides,
  type StructureMembership,
} from "../src/regions/membership";
import type { OBox, RegionVolumes, Vec3 } from "../src/regions/volume";
import { boxPoints, centres } from "./fixtures/systems/demo/widgets/generate";
import { WIDGET_IDS, widgets } from "./fixtures/systems/demo/widgets/layer";
import { fixtureVolumes, PLACES, WIDGETS_MEMBERSHIP, widgetsMembership } from "./fixtures/systems/demo/widgets/membership";
import { LAYER_IDS, REGIONS, REGISTRY } from "../src/systems/registry";
import { layerCentrelinePoints } from "../scripts/lib/layer-models";

const box = (center: Vec3, half: Vec3): OBox => ({ type: "box", center, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], half });
// Two fine regions side by side (x < 0 and x > 0) in coarse "a", one above them in coarse "b".
const REGS: MemberRegion[] = [
  { key: "west", coarse: "a", shapes: [box([-1, 0, 0], [1, 1, 1])] },
  { key: "east", coarse: "a", shapes: [box([1, 0, 0], [1, 1, 1])] },
  { key: "up", coarse: "b", shapes: [box([0, 3, 0], [2, 1, 1])] },
];
const ORDER = REGS.map((r) => r.key);

describe("vertex shares and the threshold rule", () => {
  it("counts the share per fine region and picks the coarse region with most vertices", () => {
    // 3 points west, 1 east, 4 up.
    const pts = [-1, 0, 0, -1.5, 0, 0, -0.5, 0.5, 0, 1, 0, 0, 0, 3, 0, 1, 3, 0, -1, 3, 0, 0.5, 3.5, 0];
    const { shares, home } = vertexShares(pts, REGS, ["a", "b"]);
    expect(shares).toEqual([3 / 8, 1 / 8, 4 / 8]);
    expect(home).toBe("a"); // a tie (4 and 4) goes to the earlier coarse region
  });
  it("a vertex on a shared face counts in both fine regions, once in their coarse region", () => {
    const { shares, home } = vertexShares([0, 0, 0], REGS, ["a", "b"]);
    expect(shares).toEqual([1, 1, 0]);
    expect(home).toBe("a");
  });
  it("is located in every region at the threshold, else the single best, else none", () => {
    expect(memberIndices([0.15, 0.149, 0.7], 0.15)).toEqual([0, 2]);
    expect(memberIndices([0.05, 0.1, 0.02], 0.15)).toEqual([1]);
    expect(memberIndices([0, 0, 0], 0.15)).toEqual([]);
  });
});

describe("overrides and inheritance", () => {
  const fresh = () =>
    new Map<string, StructureMembership>([
      ["x", { regions: ["west", "up"], home: "a" }],
      ["y", { regions: ["east"], home: "a" }],
    ]);
  it("adds in region order and removes, keeping what was computed", () => {
    const m = fresh();
    const o: Overrides = { add: [{ id: "y", region: "west", reason: "r" }], remove: [{ id: "x", region: "up", reason: "r" }] };
    expect(applyOverrides(m, o, ORDER, () => true)).toEqual([]);
    expect(m.get("y")).toEqual({ regions: ["west", "east"], home: "a", computed: ["east"] });
    expect(m.get("x")).toEqual({ regions: ["west"], home: "a", computed: ["west", "up"] });
  });
  it("refuses an override that changes nothing", () => {
    const o: Overrides = { add: [{ id: "x", region: "west", reason: "r" }], remove: [{ id: "y", region: "up", reason: "r" }] };
    expect(applyOverrides(fresh(), o, ORDER, () => true)).toEqual([
      "overrides add x → west: changes nothing (already in it)",
      "overrides remove y → up: changes nothing (not in it)",
    ]);
  });
  it("checks each override's reason, structure and region", () => {
    const o: Overrides = {
      add: [
        { id: "x", region: "west", reason: " " },
        { id: "nope", region: "west", reason: "r" },
      ],
      remove: [{ id: "x", region: "south", reason: "r" }],
    };
    expect(checkOverrides(o, (id) => id === "x", new Set(ORDER))).toEqual([
      "overrides add x → west: no reason",
      "overrides add nope → west: unknown structure",
      "overrides remove x → south: unknown fine region",
    ]);
  });
  it("a structure with parts takes their union; any other the regions most neighbours share", () => {
    const of = (id: string) => ({ p: ["west"], q: ["east", "up"], j: ["west", "east", "up"], t: ["east"] })[id];
    expect(inheritRegions(["p", "q"], () => [], of, ORDER)).toEqual({ regions: ["west", "east", "up"], home: null, inherited: "parts", from: ["p", "q"] });
    // A wisdom tooth: its jaw is in three regions, its neighbouring tooth in one; both share "east".
    expect(inheritRegions([], () => ["j", "t", "unknown"], of, ORDER)).toEqual({ regions: ["east"], home: null, inherited: "neighbours", from: ["j", "t"] });
    expect(inheritRegions([], () => ["p", "t"], of, ORDER).regions).toEqual(["west", "east"]); // no majority: all of them
  });
  it("a structure without a mesh inherits from another, whatever the order (M17 CZ: anal canal ← rectum ← sigmoid colon)", () => {
    const out = new Map([["s", { regions: ["east"], home: "east" }]]) as Map<string, ReturnType<typeof inheritRegions>>;
    const links: Record<string, string[]> = { a: ["r"], r: ["a", "s"] };
    inheritAll([{ id: "a" }, { id: "r" }], (id) => links[id] ?? [], out, ORDER);
    expect(out.get("r")).toMatchObject({ regions: ["east"], from: ["a", "s"] });
    expect(out.get("a")).toMatchObject({ regions: ["east"], from: ["r"] });
    // A cycle with nothing to inherit ends with no regions, not a loop.
    const lone = new Map() as Map<string, ReturnType<typeof inheritRegions>>;
    inheritAll([{ id: "x" }, { id: "y" }], (id) => (id === "x" ? ["y"] : ["x"]), lone, ORDER);
    expect(lone.get("x")!.regions).toEqual([]);
  });
});

describe("admits (M16 CP, SPEC-organs §5.2)", () => {
  // "west" takes only system s1, "east" every system, "up" only s2.
  const LIMITED: MemberRegion[] = [{ ...REGS[0]!, admits: ["s1"] }, REGS[1]!, { ...REGS[2]!, admits: ["s2"] }];
  it("a region without admits takes every system; one with it, only those listed", () => {
    expect(admittedMask(LIMITED, "s1")).toEqual([true, true, false]);
    expect(admittedMask(LIMITED, "s2")).toEqual([false, true, true]);
    expect(admittedMask(LIMITED, "s3")).toEqual([false, true, false]);
    expect(admitsSystem({}, "anything")).toBe(true);
  });
  it("filters the candidates before both the threshold rule and the best-region fallback", () => {
    const shares = [0.5, 0.2, 0.3];
    expect(memberIndices(shares, 0.15)).toEqual([0, 1, 2]);
    expect(memberIndices(shares, 0.15, admittedMask(LIMITED, "s1"))).toEqual([0, 1]);
    expect(memberIndices(shares, 0.15, admittedMask(LIMITED, "s3"))).toEqual([1]);
    // Below the threshold everywhere: the best admitted region, not the best overall.
    expect(memberIndices([0.1, 0.02, 0.05], 0.15, admittedMask(LIMITED, "s2"))).toEqual([2]);
    // Admitted by no region it reaches: none (never a forced region).
    expect(memberIndices([0.6, 0, 0.4], 0.15, admittedMask(LIMITED, "s3"))).toEqual([]);
  });
  it("leaves the shares and the home coarse region geometric", () => {
    const { shares, home } = vertexShares([-1, 0, 0, 0, 3, 0], LIMITED, ["a", "b"]);
    expect(shares).toEqual([0.5, 0, 0.5]);
    expect(home).toBe("a");
  });
  it("inheritance takes only admitted regions; an override can't add a region that doesn't admit the structure", () => {
    const of = (id: string) => ({ p: ["west"], q: ["east", "up"] })[id];
    expect(inheritRegions(["p", "q"], () => [], of, ORDER, (r) => r !== "west").regions).toEqual(["east", "up"]);
    expect(inheritRegions([], () => ["p", "q"], of, ORDER, (r) => r === "up")).toEqual({ regions: ["up"], home: null, inherited: "neighbours", from: ["q"] });
    const m = new Map<string, StructureMembership>([["x", { regions: ["east"], home: "a" }]]);
    const o: Overrides = { add: [{ id: "x", region: "west", reason: "r" }], remove: [] };
    expect(applyOverrides(m, o, ORDER, () => true, (_, r) => r !== "west")).toEqual(["overrides add x → west: the region doesn't admit its system"]);
    expect(m.get("x")!.regions).toEqual(["east"]);
  });
  it("the checks: no structure in a region that doesn't admit it; a mesh with no region only when nothing it reaches admits it", () => {
    const file = (structures: Record<string, StructureMembership>): LocatedInFile => ({
      $comment: "",
      threshold: 0.15,
      sourceHash: "",
      regions: ORDER,
      coarse: [{ key: "a", regions: ["west", "east"] }, { key: "b", regions: ["up"] }],
      structures,
      triangles: {},
    });
    const admitted = (id: string, r: string) => r !== "west" || id !== "m2";
    const check = (structures: Record<string, StructureMembership>) =>
      checkMembership({ file: file(structures), overrides: { add: [], remove: [] }, ids: Object.keys(structures), meshIds: new Set(["m1", "m2"]), regionKeys: ORDER, admitted });
    expect(check({ m1: { regions: ["west", "east"], home: "a" }, m2: { regions: [], shares: { west: 0.9 }, home: "a" }, n: { regions: ["up"], home: null } })).toEqual([]);
    expect(check({ m1: { regions: ["east", "up"], home: "a" }, m2: { regions: ["west"], home: "a" } })).toEqual(["m2: located in west, which doesn't admit its system"]);
    expect(check({ m1: { regions: ["west", "east", "up"], home: "a" }, m2: { regions: [], shares: { west: 0.5, east: 0.1 }, home: "a" } })).toEqual(["m2: has a mesh but no located_in region"]);
  });
});

describe("admits on the fixture (M16 CP)", () => {
  const read = <T,>(rel: string) => JSON.parse(readFileSync(rel, "utf8")) as T;
  const volumes = read<RegionVolumes>(REGIONS.volumesFile);
  const base = read<LocatedInFile>(REGIONS.membershipFile);
  const points = centres().map(boxPoints);
  const committed = read<LocatedInFile>(WIDGETS_MEMBERSHIP);
  const row = (m: Omit<LocatedInFile, "$comment">, kind: number) => WIDGET_IDS.slice(4 * kind, 4 * kind + 4).map((id) => m.structures[id]!);

  it("with the real admits only, the demo widgets leave the walls and limbs (no region, the same home); the face, admitting every system, keeps its gears", () => {
    const real = widgetsMembership(volumes, base, points, 12);
    expect(row(real, 0).map((m) => m.regions)).toEqual(row(committed, 0).map((m) => m.regions));
    for (const k of [1, 2])
      row(real, k).forEach((m, i) => {
        expect(m.regions).toEqual([]);
        expect(m.home).toBe(PLACES[k]!.coarse);
        expect(m.shares).toEqual(row(committed, k)[i]!.shares);
      });
  });
  it("the fixture's own additions (its places also admit demo) give the committed file", () => {
    const now = widgetsMembership(fixtureVolumes(volumes), base, points, 12);
    expect(now.structures).toEqual(committed.structures);
    expect(fixtureVolumes(volumes).regions.filter((r) => r.admits?.includes(widgets.system)).map((r) => r.key)).toEqual(["thoracic_wall", "thigh_left"]);
  });
  it("a fixture region admitting only demo takes the widgets and no musculoskeletal structure at the same points", () => {
    const only = { ...volumes, regions: volumes.regions.map((r) => (r.key === "face" ? { ...r, admits: [widgets.system] } : r)) };
    const demo = widgetsMembership(only, base, points, 12);
    for (const m of row(demo, 0)) expect(m.regions).toContain("face");
    // A bone made of the gears' vertices: the same shares, but the face no longer admits it.
    const regions: MemberRegion[] = only.regions;
    const face = regions.findIndex((r) => r.key === "face");
    const bones = REGISTRY.find((l) => l.models.eager)!.system;
    for (let i = 0; i < 4; i++) {
      const { shares } = vertexShares(points[i]!, regions, base.coarse.map((c) => c.key));
      expect(shares[face]).toBeGreaterThan(0.15);
      expect(memberIndices(shares, only.threshold, admittedMask(regions, bones))).not.toContain(face);
      expect(memberIndices(shares, only.threshold, admittedMask(regions, widgets.system))).toContain(face);
    }
  });
});

describe("the spec §10 region checks", () => {
  const file = (structures: Record<string, StructureMembership>): LocatedInFile => ({
    $comment: "",
    threshold: 0.15,
    sourceHash: "",
    regions: ORDER,
    coarse: [
      { key: "a", regions: ["west", "east"] },
      { key: "b", regions: ["up"] },
    ],
    structures,
    triangles: {},
  });
  const none: Overrides = { add: [], remove: [] };
  const input = (structures: Record<string, StructureMembership>, overrides = none) => ({
    file: file(structures),
    overrides,
    ids: Object.keys(structures),
    meshIds: new Set(["m1", "m2"]),
    regionKeys: ORDER,
  });
  it("passes a good file", () => {
    expect(checkMembership(input({ m1: { regions: ["west", "east"], home: "a" }, m2: { regions: ["up"], home: "b" } }))).toEqual([]);
  });
  it("every structure with a mesh has a region; one without a mesh may not", () => {
    const errors = checkMembership(input({ m1: { regions: ["west", "east", "up"], home: "a" }, m2: { regions: [], home: null }, n: { regions: [], home: null } }));
    expect(errors).toEqual(["m2: has a mesh but no located_in region"]);
  });
  it("every region contains a structure", () => {
    expect(checkMembership(input({ m1: { regions: ["west"], home: "a" }, m2: { regions: ["up"], home: "b" } }))).toEqual(["region east: contains no structure"]);
  });
  it("every override has a reason, and has been applied", () => {
    const s = { m1: { regions: ["west", "east"], home: "a" }, m2: { regions: ["up"], home: "b" } };
    expect(checkMembership(input(s, { add: [], remove: [{ id: "m1", region: "up", reason: "" }] }))).toEqual([
      "overrides remove m1 → up: no reason",
      "overrides remove m1 → up: not applied, or changes nothing (run npm run regions)",
    ]);
  });
  it("names unknown structures and regions", () => {
    const errors = checkMembership({ ...input({ m1: { regions: ["west", "north"], home: "a" }, m2: { regions: ["east", "up"], home: "a" } }), ids: ["m1"] });
    expect(errors).toEqual(["m1: located in unknown region north", "m2: in located-in.json but not a structure"]);
  });
});

describe("triangle totals", () => {
  it("sums each region's members and counts a structure once per coarse region", () => {
    const regions: Record<string, string[]> = { s: ["west", "east"], t: ["up"] };
    const t = triangleTotals(["s", "t"], (id) => regions[id]!, { high: (id) => (id === "s" ? 100 : 10), low: (id) => (id === "s" ? 50 : 5) }, [
      { key: "a", regions: ["west", "east"] },
      { key: "b", regions: ["up"] },
    ]);
    expect(t.high).toEqual({ west: 100, east: 100, up: 10, a: 100, b: 10 });
    expect(t.low.a).toBe(50);
    expect(t.total).toEqual({ high: 110, low: 55 });
  });
});

// ---------------------------------------------------------------- the real data

const real = JSON.parse(readFileSync(REGIONS.membershipFile, "utf8")) as LocatedInFile;
const order = [...(ids as { id: string }[]).map((e) => e.id), ...lazyEntries().map((e) => e.id)];

describe("admits on the real data (M16 CP)", () => {
  it("every structure is located only in regions that admit its system", () => {
    const volumes = JSON.parse(readFileSync(REGIONS.volumesFile, "utf8")) as RegionVolumes;
    const byKey = new Map(volumes.regions.map((r) => [r.key, r]));
    const system = new Map<string, string>([...(ids as { id: string }[]).map((e) => [e.id, REGISTRY.find((l) => l.models.eager)!.system] as const), ...lazyEntries().map((e) => [e.id, REGISTRY.find((l) => l.id === e.layer)!.system] as const)]);
    for (const [id, m] of Object.entries(real.structures)) for (const r of m.regions) expect(admitsSystem(byKey.get(r)!, system.get(id)!), `${id} in ${r}`).toBe(true);
  });
});

describe("cavity precedence (M20 DR, SPEC-circulatory §5.1)", () => {
  // Three regions in a row along x: a wall (yields), a cavity, and a neutral region (neither), all in coarse "a".
  const ROW: MemberRegion[] = [
    { key: "wall", coarse: "a", yieldsToCavity: true, shapes: [box([-2, 0, 0], [1, 1, 1])] },
    { key: "cavity", coarse: "a", cavity: true, shapes: [box([0, 0, 0], [1, 1, 1])] },
    { key: "neutral", coarse: "a", shapes: [box([2, 0, 0], [1, 1, 1])] },
  ];
  const MASK = cavityMask(ROW);
  it("the mask: cavity 1, yields -1, neither 0", () => {
    expect(MASK).toEqual([-1, 1, 0]);
  });
  it("a cavity over the threshold drops the walls and limbs, never a neutral region", () => {
    expect(cavityPrecedence([0, 1, 2], MASK)).toEqual([1, 2]);
    expect(cavityPrecedence([0, 1], MASK)).toEqual([1]);
    expect(cavityPrecedence([1, 2], MASK)).toEqual([1, 2]);
  });
  it("no cavity over the threshold: nothing dropped", () => {
    expect(cavityPrecedence([0, 2], MASK)).toEqual([0, 2]);
    expect(cavityPrecedence([0], MASK)).toEqual([0]);
  });
  it("memberIndices applies it to the regions over the threshold only, never to the single best", () => {
    // 40 % wall, 40 % cavity, 20 % neutral.
    expect(memberIndices([0.4, 0.4, 0.2], 0.15, undefined, MASK)).toEqual([1, 2]);
    expect(memberIndices([0.4, 0.4, 0.2], 0.15)).toEqual([0, 1, 2]);
    // Nothing over the threshold: the single best is a wall, and stays.
    expect(memberIndices([0.1, 0.05, 0], 0.15, undefined, MASK)).toEqual([0]);
    // A cavity under the threshold doesn't beat a wall over it.
    expect(memberIndices([0.6, 0.1, 0], 0.15, undefined, MASK)).toEqual([0]);
  });
  it("only where both admit the system: a cavity that doesn't admit it can't win", () => {
    const admits = [{ admits: ["s1", "s2"] }, { admits: ["s2"] }, {}];
    expect(memberIndices([0.5, 0.5, 0], 0.15, admittedMask(admits, "s1"), MASK)).toEqual([0]);
    expect(memberIndices([0.5, 0.5, 0], 0.15, admittedMask(admits, "s2"), MASK)).toEqual([1]);
  });
  it("from vertices: a structure straddling a wall and a cavity is in the cavity alone", () => {
    const pts = [-2, 0, 0, -1.5, 0, 0, -0.5, 0, 0, 0, 0, 0, 0.5, 0, 0];
    const { shares } = vertexShares(pts, ROW, ["a"]);
    expect(memberIndices(shares, 0.15, undefined, cavityMask(ROW)).map((k) => ROW[k]!.key)).toEqual(["cavity"]);
  });
});

describe("cavity precedence on the real data (M20 DR)", () => {
  const volumes = JSON.parse(readFileSync(REGIONS.volumesFile, "utf8")) as RegionVolumes;
  const regions = volumes.regions as MemberRegion[];
  const mask = cavityMask(regions);
  const keys = regions.map((r) => r.key);
  const systemOf = new Map<string, string>([...(ids as { id: string }[]).map((e) => [e.id, REGISTRY.find((l) => l.models.eager)!.system] as const), ...lazyEntries().map((e) => [e.id, REGISTRY.find((l) => l.id === e.layer)!.system] as const)]);
  it("the nine cavities, and the cranium, walls, back and limbs that yield to them (not the perineum, M24 ES: the pelvic cavity's box reaches over it, and the pudendal vessels and nerve belong to both)", () => {
    expect(regions.filter((r) => r.cavity).map((r) => r.key)).toEqual(["cranial_cavity", "mediastinum", "pleural_cavity_left", "pleural_cavity_right", "abdominal_cavity_upper", "abdominal_cavity_lower", "retroperitoneum", "pelvic_cavity", "vertebral_canal"]);
    expect(regions.filter((r) => r.yieldsToCavity).length).toBe(27);
    expect(mask[keys.indexOf("cranium")]).toBe(-1);
    // The neck, head and bony pelvis admit every system and neither win nor yield: the trachea stays in the neck, the bladder in the pelvis.
    for (const k of ["anterior_neck", "posterior_neck", "pelvis", "perineum", "oral_cavity"]) expect(mask[keys.indexOf(k)], k).toBe(0);
  });
  it("every region admits the cardiovascular and nervous systems, and all but three the lymphatic (M24 ES)", () => {
    for (const s of ["cardiovascular", "nervous"]) expect(regions.filter((r) => !admitsSystem(r, s)).map((r) => r.key), s).toEqual([]);
    expect(regions.filter((r) => !admitsSystem(r, "lymphatic")).map((r) => r.key)).toEqual(["cranial_cavity", "perineum", "vertebral_canal"]);
  });
  // A system no cavity and no yielding region both admit (the musculoskeletal system) can't be touched by the rule. The organs are, since M24 ES, in the skull only.
  const both = (s: string) => regions.some((r) => r.cavity && admitsSystem(r, s)) && regions.some((r) => r.yieldsToCavity && admitsSystem(r, s));
  it("changes no structure of a system it can't touch (every M19 structure): recomputed from the stored shares, with and without precedence, the same regions", () => {
    expect(both("musculoskeletal")).toBe(false);
    expect(both("lymphatic")).toBe(true);
    let applied = 0;
    const organs: string[] = [];
    for (const [id, m] of Object.entries(real.structures)) {
      if (!m.shares || (both(systemOf.get(id)!) && systemOf.get(id) !== "organs")) continue;
      const shares = keys.map((k) => m.shares![k] ?? 0);
      const admitted = admittedMask(regions, systemOf.get(id)!);
      const without = memberIndices(shares, real.threshold, admitted);
      const withRule = memberIndices(shares, real.threshold, admitted, mask);
      if (systemOf.get(id) === "organs" && String(withRule) !== String(without)) organs.push(id);
      else expect(withRule, id).toEqual(without);
      applied++;
    }
    expect(applied).toBe(1175);
    expect(organs.sort()).toEqual(["adenohypophysis", "neurohypophysis", "pineal_gland"]);
  });
  it("a system admitted to both is held to it: the ascending colon's vertices, as a new system's, leave the walls and the hip", () => {
    const m = real.structures["ascending_colon"]!;
    const shares = keys.map((k) => m.shares![k] ?? 0);
    const admitted = admittedMask(regions, "lymphatic");
    expect(memberIndices(shares, real.threshold, admitted).map((k) => keys[k])).toEqual(["thoracic_wall", "abdominal_wall", "posterior_abdominal_wall", "abdominal_cavity_lower", "pelvis", "hip_gluteal_right"]);
    expect(memberIndices(shares, real.threshold, admitted, mask).map((k) => keys[k])).toEqual(["abdominal_cavity_lower", "pelvis"]);
  });
});

describe("the shipped index (main chunk)", () => {
  it("round-trips every structure's regions, mirroring right sides", () => {
    const packed = encodeRegions(real, {}, order);
    expect(packed.loc.filter((x) => x === 0).length).toBeGreaterThan(400);
    const back = decodeRegions(packed, order);
    for (const id of order) expect(back.located.get(id) ?? [], id).toEqual(real.structures[id]!.regions);
  });
  it("answers regionsOf, membersOf and the totals from the first frame", () => {
    for (const id of order) expect(regionsOf(id)).toEqual(real.structures[id]!.regions);
    expect(regionList().filter((r) => r.fine).map((r) => r.key)).toEqual(real.regions);
    expect(regionInfo("forearm_left")).toEqual({ key: "forearm_left", name: "Forearm (left)", fine: true, coarse: "upper_limb_left", side: "left" });
    expect(regionInfo("head")?.fine).toBe(false);
    expect(membersOf("forearm_left")).toContain("radius_left");
    expect(membersOf("forearm_left")).not.toContain("radius_right");
    // A coarse region: each member of its fine regions once.
    const limb = membersOf("upper_limb_left");
    expect(new Set(limb).size).toBe(limb.length);
    expect(limb).toEqual(expect.arrayContaining([...membersOf("arm_left"), ...membersOf("wrist_hand_left")]));
    expect(isInRegion("tooth_18", "oral_cavity")).toBe(true);
    expect(isInRegion("tooth_18", "head")).toBe(true);
    expect(isInRegion("tooth_18", "neck")).toBe(false);
    for (const layer of LAYER_IDS) {
      expect(regionTriangles(layer, "high", null)).toBe(real.triangles[layer]!.total.high);
      expect(regionTriangles(layer, "low", "thorax")).toBe(real.triangles[layer]!.low.thorax);
    }
    expect(regionTriangles("nope", "high", null)).toBe(0);
  });
  it("the graph follows located_in both ways", () => {
    const g = appGraph();
    expect(g.neighbours("radius_left", REGIONS.edgeType.id)).toEqual(regionsOf("radius_left"));
    expect(g.neighbours("forearm_left", REGIONS.edgeType.inverse!)).toEqual(expect.arrayContaining(["radius_left", "ulna_left"]));
  });
  it("whole-layer totals are the build manifests' (the governor's estimate, decision 10)", () => {
    const sum = LAYER_IDS.reduce((s, l) => s + regionTriangles(l, "high", null), 0);
    // The musculoskeletal 1,499,634 / 449,623 plus the organs and membranes (M16 CQ).
    // M20 DS: the lymph nodes (69,902 / 24,920).
    // M21 DY: the heart (59,990 / 19,991). M21 EA: the arteries (510,044 / 180,932) and veins (269,998 / 89,998). M26 FG: the brain, cord, eye and ear.
    expect(sum).toBe(1_499_634 + 249_974 + 60_000 + 69_902 + 59_990 + 510_086 + 270_000 + 273_992 + 329_802);
    expect(LAYER_IDS.reduce((s, l) => s + regionTriangles(l, "low", null), 0)).toBe(449_623 + 75_230 + 17_996 + 24_920 + 19_991 + 180_974 + 89_998 + 108_994 + 149_909);
  });
});

describe("centreline membership on the real data (M21 EB, SPEC-circulatory §5.2)", () => {
  const volumes = JSON.parse(readFileSync(REGIONS.volumesFile, "utf8")) as RegionVolumes;
  const regions = volumes.regions as MemberRegion[];
  const keys = regions.map((r) => r.key);
  const coarse = volumes.coarse.map((c) => c.key);
  const lines = new Map(LAYER_IDS.flatMap((l) => [...layerCentrelinePoints(l)]));

  it("places every curve-built structure by its samples, and nothing else", () => {
    const by = Object.entries(real.structures).filter(([, m]) => m.by === "centreline").map(([id]) => id);
    expect(by.sort()).toEqual([...lines.keys()].sort());
    expect(by.length).toBe(930); // 39 organ ducts and tubes, 391 arteries, 212 veins, 288 nerves (M24 ET)
  });

  it("its stored shares and home are the samples' (so a tube's radius can't spill it)", () => {
    for (const [id, p] of lines) {
      const { shares, home } = vertexShares(p, regions, coarse);
      const touched = Object.fromEntries(shares.flatMap((v, k) => (round3(v) > 0 ? [[keys[k]!, round3(v)]] : [])));
      expect({ shares: real.structures[id]!.shares, home: real.structures[id]!.home }, id).toEqual({ shares: touched, home });
    }
  });

  it("§5.3's re-measure: no lung or heart vessel is in a shoulder region (cavity precedence holds them in the chest), so the shoulders aren't refitted", () => {
    const thoracic = /lung|heart|cardiac|ventric|pulmonary|coronary|atri/;
    const inShoulder = Object.entries(real.structures).filter(([id, m]) => thoracic.test(id) && m.regions.some((r) => r.startsWith("shoulder_")));
    expect(inShoulder.map(([id]) => id)).toEqual([]);
  });
});
