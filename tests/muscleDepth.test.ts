import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { depthOf, peeled, sideFree, type DepthEntry } from "../src/content/layerDepth";
import { validateDepth, validateDepthFiles } from "../src/content/layerDepthRules";
import { peeledAt, peeledIn } from "../src/content/softRegistry";
import { trimSoftIds, type RawSoftId } from "../src/layers/softIds";
import { FULL_VIEW, shownIn, viewOf } from "../src/scene/isolation";
import { depthAnnouncement, peeledCounts } from "../src/content/announce";
import { DEFAULT_MODES, layerDescriptor } from "../src/systems/registry";

// M7 session V, step 7 (plan decisions 9 and 10): muscle depth.

const raw = JSON.parse(readFileSync("content/soft-ids.json", "utf8")) as RawSoftId[];
const depths = JSON.parse(readFileSync("content/muscle-depth.json", "utf8")) as Record<string, number>;
const validateMuscleDepth = (table: unknown, entries: readonly DepthEntry[]) => validateDepth(layerDescriptor("muscles"), "content/muscle-depth.json", table, entries);

describe("content/muscle-depth.json", () => {
  it("passes the rules: every muscle has a depth, keys are real and side-free", () => {
    expect(validateMuscleDepth(depths, raw)).toEqual([]);
  });
  it("gives every muscle and every part a depth once resolved (parts inherit)", () => {
    const table = trimSoftIds(raw, { muscles: depths });
    const muscular = table.filter((e) => e.kind === "muscle" || e.kind === "muscle_part");
    expect(muscular.filter((e) => e.depth === undefined)).toEqual([]);
    expect(table.filter((e) => e.kind === "ligament").every((e) => e.depth === undefined)).toBe(true);
    const by = new Map(table.map((e) => [e.id, e]));
    expect(by.get("deltoid_acromial_part_left")!.depth).toBe(1); // inherits deltoid
    expect(by.get("triceps_brachii_medial_head_right")!.depth).toBe(2); // overrides triceps (1)
    expect(by.get("transversus_abdominis_left")!.depth).toBe(3);
  });
});

describe("the rules on fixtures", () => {
  const entries: DepthEntry[] = [
    { id: "deltoid_left", kind: "muscle", layer: "muscles" },
    { id: "deltoid_right", kind: "muscle", layer: "muscles" },
    { id: "deltoid_acromial_part_left", kind: "muscle_part", layer: "muscles", parent: "deltoid_left" },
    { id: "linea_alba", kind: "muscle_part", layer: "muscles", parent: null },
    { id: "inguinal_ligament_left", kind: "ligament", layer: "ligaments" },
  ];
  it("reports a muscle (or a part without a muscle) with no depth", () => {
    expect(validateMuscleDepth({ deltoid: 1 }, entries)).toEqual(["muscle-depth.json: muscle part linea_alba has no depth"]);
    expect(validateMuscleDepth({ linea_alba: 1 }, entries)).toContain("muscle-depth.json: muscle deltoid has no depth");
  });
  it("rejects sided keys, unknown keys, non-muscles, redundant part entries and bad values", () => {
    const errs = validateMuscleDepth({ deltoid: 1, linea_alba: 1, deltoid_left: 2, biceps: 1, inguinal_ligament: 2, deltoid_acromial_part: 1 }, entries);
    expect(errs).toContain("muscle-depth.json deltoid_left: write the key without the side");
    expect(errs).toContain("muscle-depth.json biceps: no such structure in the muscles layer");
    expect(errs).toContain("muscle-depth.json inguinal_ligament: no such structure in the muscles layer");
    expect(errs).toContain("muscle-depth.json deltoid_acromial_part: same depth as its parent deltoid; leave it out");
    expect(validateMuscleDepth({ deltoid: 4, linea_alba: 1 }, entries)[0]).toMatch(/^muscle-depth\.json deltoid:/);
  });
  it("a control needs a file and a file a control, with one announcement per stop", () => {
    const m = layerDescriptor("muscles");
    const read = (f: string) => (f === "d" ? { deltoid: 1, linea_alba: 1 } : entries);
    expect(validateDepthFiles([m], { muscles: { depthFile: "d", idsFile: "i" } }, read)).toEqual([]);
    expect(validateDepthFiles([m], { muscles: { idsFile: "i" } }, read)).toHaveLength(1);
    expect(validateDepthFiles([{ ...m, depth: undefined }], { muscles: { depthFile: "d", idsFile: "i" } }, read)).toHaveLength(1);
    expect(validateDepthFiles([{ ...m, depth: { stops: ["All", "One"], hides: [] } }], { muscles: { depthFile: "d", idsFile: "i" } }, read)[0]).toMatch(/hides/);
  });
  it("resolves and peels", () => {
    expect(sideFree("deltoid_left")).toBe("deltoid");
    expect(depthOf(entries[2]!, { muscles: { deltoid: 1 } })).toBe(1);
    expect(depthOf(entries[2]!, { muscles: { deltoid: 1, deltoid_acromial_part: 2 } })).toBe(2);
    expect(depthOf(entries[4]!, { muscles: { inguinal_ligament: 1 } })).toBeUndefined();
    expect([0, 1, 2].map((s) => peeled(1, s))).toEqual([false, true, true]);
    expect([0, 1, 2].map((s) => peeled(2, s))).toEqual([false, false, true]);
    expect([0, 1, 2].map((s) => peeled(3, s))).toEqual([false, false, false]);
    expect(peeled(undefined, 2)).toBe(false);
  });
});

describe("peeling in the view", () => {
  const st = (stop: number, sel: string | null = null) => ({
    sel,
    tier: 0 as const,
    ghostMode: "ghost" as const,
    grp: null,
    joint: null,
    layers: { ...DEFAULT_MODES, muscles: "on" as const },
    hidden: new Set<string>(),
    depths: { muscles: stop },
  });
  const hasMesh = () => true;
  it("hides (not ghosts) the peeled muscles; deeper ones stay solid", () => {
    expect(shownIn(viewOf(st(0), hasMesh), "muscles", "deltoid_acromial_part_left")).toBe("solid");
    expect(shownIn(viewOf(st(1), hasMesh), "muscles", "deltoid_acromial_part_left")).toBe("hidden");
    expect(shownIn(viewOf(st(1), hasMesh), "muscles", "supraspinatus_left")).toBe("solid");
    expect(shownIn(viewOf(st(2), hasMesh), "muscles", "supraspinatus_left")).toBe("hidden");
    expect(shownIn(viewOf(st(2), hasMesh), "muscles", "subscapularis_left")).toBe("solid");
  });
  it("never peels the selected structure, ligaments or bones", () => {
    expect(shownIn(viewOf(st(2, "deltoid_acromial_part_left"), hasMesh), "muscles", "deltoid_acromial_part_left")).toBe("solid");
    expect(shownIn(viewOf(st(2), hasMesh), "ligaments", "inguinal_ligament_left")).toBe("hidden"); // the ligaments layer is Off
    expect(shownIn(viewOf(st(2), hasMesh), "bones", "femur_left")).toBe("solid");
    expect(viewOf({ ...st(0), depths: undefined }, hasMesh).hidden.size).toBe(0);
    expect(FULL_VIEW.isolated).toBe(false);
  });
  it("counts and announces", () => {
    const n1 = peeledCounts("muscles", 1).muscle!;
    const n2 = peeledCounts("muscles", 2).muscle!;
    expect(n1).toBeGreaterThan(50);
    expect(n2).toBeGreaterThan(n1);
    expect(peeledAt({ muscles: 1 }).has("deltoid_acromial_part_left")).toBe(true);
    expect(peeledAt({ muscles: 1 })).toBe(peeledIn("muscles", 1));
    expect(peeledAt({}).size).toBe(0);
    // Everything counts as a muscle, the parts without one too.
    expect(Object.keys(peeledCounts("muscles", 2))).toEqual(["muscle"]);
    expect(depthAnnouncement("muscles", 1, { muscle: 41 })).toBe("Superficial muscles hidden: 41 muscles.");
    expect(depthAnnouncement("muscles", 2, { muscle: 150 })).toBe("Superficial and intermediate muscles hidden, deep muscles only: 150 muscles.");
    expect(depthAnnouncement("muscles", 0, null)).toBe("All muscles shown.");
    expect(depthAnnouncement("muscles", 1, null)).toBe("Superficial muscles hidden.");
  });
});
