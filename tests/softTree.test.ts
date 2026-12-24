// M9 session AI: the soft-tissue tree (plan decision 11), soft groups, and the
// soft-tissue search with group synonyms (decision 12).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readSoftIds } from "../scripts/lib/content-files";
import { readSearchDocuments, readSoftSearchDocuments } from "../scripts/lib/search-data";
import { readSoftTree } from "../scripts/lib/soft-tree-data";
import {
  ancestorsOf,
  crumbGroups,
  groupAncestors,
  groupAnnouncement,
  groupCounts,
  groupLayer,
  groupOf,
  isGroupKey,
  registerSoftTree,
  resetSoftTree,
} from "../src/content/groups";
import { buildIndex, makeSearcher, mergeSearchers } from "../src/content/search";
import { looksLikeTreeGroup as looksLikeSoftGroup } from "../src/systems/registry";
import { isSoftNode, nodeMembers, type SoftTreeItem, type SoftTreeNode } from "../src/tree/types";
import { SOFT_ROOT_KEYS, TOP_KEYS, rowIdent, sidebarRows, systemRowKey, treeKey, typeAhead, visibleRows } from "../src/content/tree";
import { systemTree } from "../scripts/lib/soft-tree-data";
import { TREE_SYSTEMS } from "../src/systems/registry";
import { groupView } from "../src/scene/isolation";
import { parseUrlState, serialiseUrlState } from "../src/state/url";

const tree = readSoftTree();
const soft = readSoftIds();
const byId = new Map(soft.map((e) => [e.id, e]));

function find(key: string, nodes: readonly SoftTreeItem[] = tree.roots): SoftTreeNode | undefined {
  for (const n of nodes) {
    if (!isSoftNode(n)) continue;
    if (n.key === key) return n;
    const f = find(key, n.children);
    if (f) return f;
  }
  return undefined;
}
/** Every structure in the tree (leaves and parts), with how often it appears. */
function leafCounts(): Map<string, number> {
  const out = new Map<string, number>();
  const walk = (i: SoftTreeItem) => {
    if (isSoftNode(i)) return i.children.forEach(walk);
    out.set(i.id, (out.get(i.id) ?? 0) + 1);
    for (const p of i.parts ?? []) out.set(p.id, (out.get(p.id) ?? 0) + 1);
  };
  tree.roots.forEach(walk);
  return out;
}

describe("soft tree (M9 plan decision 11)", () => {
  it("lists every soft-tissue structure exactly once (once per organ system for the organs: the pharynx), under its layer's root", () => {
    const counts = leafCounts();
    expect(counts.size).toBe(soft.length);
    // The organs' tree is byField on `group` (M17 CX): a structure, and so its parts, under each of its organ systems.
    const groups = (id: string): number => {
      const e = byId.get(id) as { group?: unknown; parent?: string | null } | undefined;
      const g = e?.parent ? (byId.get(e.parent) as { group?: unknown } | undefined)?.group : e?.group;
      return byId.get(id)!.layer === "organs" && Array.isArray(g) ? g.length : 1;
    };
    for (const [id, n] of counts) expect(n, id).toBe(groups(id));
    expect([...counts].filter(([, n]) => n > 1).map(([id]) => id).sort()).toEqual(["laryngopharynx", "nasopharynx", "oropharynx", "pharynx"]);
    tree.roots.forEach((r) => {
      for (const id of nodeMembers(r)) expect(byId.get(id)!.layer).toBe(r.key);
    });
  });
  it("Muscles: region → compartment → muscle (both sides) → parts", () => {
    const post = find("muscles.upper_limb.arm.arm_posterior")!;
    expect(post.label).toBe("Posterior compartment of the arm");
    const [left, right] = post.children as { id: string; label: string; parts?: { id: string; label: string }[] }[];
    expect(left).toMatchObject({ id: "triceps_brachii_left", label: "Triceps brachii (left)" });
    expect(right!.id).toBe("triceps_brachii_right");
    expect(left!.parts!.map((p) => p.label).sort()).toEqual(["Lateral head", "Long head", "Medial head"]);
    expect(find("muscles.upper_limb")!.name).toBe("Muscles of the upper limb");
    expect(find("muscles.upper_limb.shoulder.rotator_cuff")!.name).toBe("Rotator cuff");
  });
  it("puts a part with no muscle where the first muscle it serves is (linea alba)", () => {
    const wall = find("muscles.abdomen.anterolateral_abdominal_wall")!;
    expect(wall.children.some((c) => !isSoftNode(c) && c.id === "linea_alba")).toBe(true);
  });
  it("Ligaments: by functional joint, then pair joint; no joint → Other ligaments", () => {
    const knee = find("ligaments.knee_joint_left")!;
    expect(nodeMembers(knee)).toContain("anterior_cruciate_ligament_left");
    expect(nodeMembers(knee)).not.toContain("anterior_cruciate_ligament_right");
    const ac = find("ligaments.shoulder_girdle_left.acromioclavicular_joint_left")!;
    expect(nodeMembers(ac)).toEqual(expect.arrayContaining(["acromioclavicular_ligament_left", "conoid_ligament_left", "trapezoid_ligament_left"]));
    const other = find("ligaments.other")!;
    expect(nodeMembers(other)).toContain("inguinal_ligament_left");
    expect(tree.roots[1]!.children[tree.roots[1]!.children.length - 1]).toBe(other);
  });
  it("Cartilage: by kind, then joint (a joint with one structure has no level of its own)", () => {
    expect(tree.roots[2]!.children.map((c) => (c as SoftTreeNode).key)).toEqual(["cartilage.cartilage", "cartilage.disc", "cartilage.meniscus"]);
    expect(nodeMembers(find("cartilage.meniscus.knee_joint_left")!).sort()).toEqual(["lateral_meniscus_left", "medial_meniscus_left"]);
    const costal = find("cartilage.cartilage")!;
    expect(costal.children.some((c) => !isSoftNode(c) && c.id === "costal_cartilage_1_left")).toBe(true);
  });
  it("group keys have a recognisable form", () => {
    expect(looksLikeSoftGroup("muscles.upper_limb.shoulder.rotator_cuff")).toBe(true);
    expect(looksLikeSoftGroup("ligaments")).toBe(true);
    expect(looksLikeSoftGroup("axial.skull")).toBe(false);
    expect(looksLikeSoftGroup("attached:femur_left")).toBe(false);
  });
  it("the group synonyms' own sets add the right side", () => {
    const quads = tree.sets.find((s) => s.key === "muscles.sets.quadriceps_femoris")!;
    expect(quads.members).toHaveLength(8);
    expect(quads.members).toContain("vastus_medialis_right");
  });
  it("each layer whose tree holds sets keeps its own (M17 DA: the organs' sets)", () => {
    expect(tree.sets.find((s) => s.key === "organs.sets.small_intestine")).toEqual({ key: "organs.sets.small_intestine", label: "Small intestine", members: ["duodenum", "jejunum", "ileum"], root: "organs" });
    expect(tree.sets.find((s) => s.key === "organs.sets.pituitary_gland")!.members).toEqual(["adenohypophysis", "neurohypophysis"]);
    expect(tree.sets.filter((s) => s.key.startsWith("muscles.")).every((s) => s.root === "muscles")).toBe(true);
  });
});

describe("soft groups, registered", () => {
  const partsOf = (id: string) => byId.get(id)?.parts ?? [];
  const hasMesh = (id: string) => byId.get(id)?.meshAvailable === true;
  beforeAll(() => registerSoftTree(tree));
  afterAll(() => resetSoftTree());

  it("are unknown until the tree registers, then known", () => {
    resetSoftTree();
    expect(isGroupKey("muscles.upper_limb.shoulder.rotator_cuff")).toBe(false);
    expect(visibleRows(new Set(["muscles"])).filter((r) => r.parent === "muscles")).toEqual([]);
    expect(visibleRows(new Set()).find((r) => r.key === "muscles")!.count).toBeNull();
    registerSoftTree(tree);
    expect(isGroupKey("muscles.upper_limb.shoulder.rotator_cuff")).toBe(true);
    expect(isGroupKey("muscles.sets.quadriceps_femoris")).toBe(true);
  });
  it("carry their layer, trail, members and ancestors", () => {
    const g = groupOf("muscles.upper_limb.shoulder.rotator_cuff")!;
    expect(g).toMatchObject({ label: "Rotator cuff", name: "Rotator cuff", layer: "muscles", parent: "muscles.upper_limb.shoulder" });
    expect(g.trail).toEqual(["Muscles", "Upper limb", "Shoulder", "Rotator cuff"]);
    expect(g.members).toHaveLength(8);
    expect(groupLayer("ligaments.knee_joint_left")).toBe("ligaments");
    expect(groupLayer("attached:femur_left")).toBe("muscles");
    expect(groupLayer("axial.skull")).toBeNull();
    expect(groupAncestors("muscles.upper_limb.shoulder.rotator_cuff")).toEqual(["muscles", "muscles.upper_limb", "muscles.upper_limb.shoulder"]);
    expect(ancestorsOf("triceps_brachii_long_head_left")).toEqual(["muscles", "muscles.upper_limb", "muscles.upper_limb.arm", "muscles.upper_limb.arm.arm_posterior"]);
    expect(ancestorsOf("anterior_cruciate_ligament_left")).toEqual(["ligaments", "ligaments.knee_joint_left"]);
  });
  it("count and announce what is drawn before the ID table loads", () => {
    expect(groupCounts("muscles.upper_limb.arm.arm_posterior")).toEqual({ shown: 2, total: 2 });
    expect(groupAnnouncement("muscles.upper_limb.shoulder.rotator_cuff")).toBe("Rotator cuff: 8 shown.");
  });
  it("draw a muscle with parts as its parts", () => {
    const v = groupView("muscles.upper_limb.arm.arm_posterior", "ghost", hasMesh, partsOf);
    expect([...v.solid!].sort()).toEqual([...partsOf("triceps_brachii_left"), ...partsOf("triceps_brachii_right")].sort());
  });
  it("make the soft panel's region crumb a link", () => {
    expect(crumbGroups(["Muscles", "Upper limb", "Triceps brachii"], ancestorsOf("triceps_brachii_left"))).toEqual(["muscles", "muscles.upper_limb", null]);
  });
  it("tree rows: the roots, then a muscle that opens to its parts", () => {
    const open = new Set(["muscles", "muscles.upper_limb", "muscles.upper_limb.arm", "muscles.upper_limb.arm.arm_posterior"]);
    const rows = visibleRows(open);
    expect(rows.slice(0, 3).map((r) => r.key)).toEqual([...TOP_KEYS]);
    const tri = rows.find((r) => r.key === "triceps_brachii_left")!;
    expect(tri).toMatchObject({ kind: "leaf", expandable: true, level: 5, soft: true, drawn: true });
    expect(rows.some((r) => r.key === "triceps_brachii_long_head_left")).toBe(false);
    expect(treeKey(rows, open, "triceps_brachii_left", "ArrowRight")).toEqual({ kind: "open", key: "triceps_brachii_left" });
    const opened = new Set([...open, "triceps_brachii_left"]);
    const rows2 = visibleRows(opened);
    const long = rows2.find((r) => r.key === "triceps_brachii_long_head_left")!;
    expect(long).toMatchObject({ kind: "leaf", label: "Long head", level: 6, parent: "triceps_brachii_left" });
    expect(treeKey(rows2, opened, "triceps_brachii_left", "ArrowLeft")).toEqual({ kind: "close", key: "triceps_brachii_left" });
    expect(treeKey(rows2, opened, "triceps_brachii_long_head_left", "ArrowLeft")).toEqual({ kind: "focus", key: "triceps_brachii_left", at: rows2.indexOf(rows2.find((r) => r.key === "triceps_brachii_left")!) });
    expect(rows2.find((r) => r.key === "muscles")!.count).toBe(nodeMembers(tree.roots[0]!).length);
    expect(SOFT_ROOT_KEYS).toEqual(["muscles", "ligaments", "cartilage", "organs", "membranes", "lymph_nodes", "heart", "arteries", "veins", "nerves", "neuraxis"]);
  });
  it("sidebar rows (M14 plan decision 6): one system row, the same forest one level down", () => {
    const [ms] = TREE_SYSTEMS;
    // M16 CQ: the organs system's row follows, with its own chunk; M20 DS: then the lymphatic system's; M21 DY: the cardiovascular.
    expect(TREE_SYSTEMS.map((s) => [s.label, s.eager])).toEqual([["Musculoskeletal", true], ["Organs", false], ["Lymphatic", false], ["Cardiovascular", false], ["Nervous", false]]);
    expect(ms).toMatchObject({ label: "Musculoskeletal", eager: true, chunk: `virtual:skeleton-tree-${ms!.id}` });
    const sys = systemRowKey(ms!.id);
    const open = new Set([sys, ...TOP_KEYS, "muscles", "muscles.upper_limb", "muscles.upper_limb.arm", "muscles.upper_limb.arm.arm_posterior", "triceps_brachii_left"]);
    const forest = visibleRows(open);
    const rows = sidebarRows(open);
    expect(rows[0]).toEqual({ key: sys, kind: "system", label: "Musculoskeletal", level: 1, parent: null, pos: 1, size: 5, count: null });
    // M16 CQ: the organs system's row follows the musculoskeletal forest, its roots under it.
    const next = rows.findIndex((r, i) => i > 0 && r.kind === "system");
    expect(rows[next]).toMatchObject({ kind: "system", label: "Organs", level: 1, pos: 2, size: 5 });
    // M20 DS: collapsed, its roots show when it opens; then the lymphatic system's row, and (M21 DY) the cardiovascular's last.
    expect(rows.slice(next + 1)).toEqual([
      { key: systemRowKey("lymphatic"), kind: "system", label: "Lymphatic", level: 1, parent: null, pos: 3, size: 5, count: null },
      { key: systemRowKey("cardiovascular"), kind: "system", label: "Cardiovascular", level: 1, parent: null, pos: 4, size: 5, count: null },
      { key: systemRowKey("nervous"), kind: "system", label: "Nervous", level: 1, parent: null, pos: 5, size: 5, count: null },
    ]);
    const msRows = rows.slice(1, next);
    expect(msRows.map((r) => r.key)).toEqual(forest.slice(0, msRows.length).map((r) => r.key));
    // Under its system row a top row counts its own system's siblings (6), not the whole forest's (8).
    const tops = msRows.filter((r) => r.level === 2).length;
    msRows.forEach((r, i) => expect(r).toEqual({ ...forest[i]!, level: forest[i]!.level + 1, parent: forest[i]!.parent ?? sys, ...(forest[i]!.level === 1 ? { size: tops } : {}) }));
    expect(tops).toBe(6);
    expect(rows.find((r) => r.key === "triceps_brachii_long_head_left")!.level).toBe(7);
    // Left from a layer root goes to the system row; the system row closes.
    expect(treeKey(rows, open, "muscles", "ArrowLeft")).toEqual({ kind: "close", key: "muscles" });
    expect(treeKey(rows, open, TOP_KEYS[0]!, "ArrowUp")).toEqual({ kind: "focus", key: sys, at: 0 });
    expect(treeKey(rows, new Set(), "ligaments", "ArrowLeft")).toEqual({ kind: "focus", key: sys, at: 0 });
    expect(treeKey(rows, open, sys, "ArrowLeft")).toEqual({ kind: "close", key: sys });
    // Collapsed: the system rows alone.
    expect(sidebarRows(new Set(TOP_KEYS)).map((r) => r.key)).toEqual([sys, systemRowKey(TREE_SYSTEMS[1]!.id), systemRowKey(TREE_SYSTEMS[2]!.id), systemRowKey(TREE_SYSTEMS[3]!.id), systemRowKey(TREE_SYSTEMS[4]!.id)]);
    // Each chunk holds its own system's lazy roots and sets (M16 CQ: two systems).
    expect(systemTree(ms!.id, tree)).toEqual({ roots: tree.roots.slice(0, 3), sets: tree.sets.filter((s) => s.root === "muscles") });
    expect(systemTree(TREE_SYSTEMS[1]!.id, tree).roots.map((r) => r.key)).toEqual(["organs", "membranes"]);
    expect(systemTree(TREE_SYSTEMS[1]!.id, tree).sets.map((s) => s.key)).toEqual(["organs.sets.small_intestine", "organs.sets.large_intestine", "organs.sets.pituitary_gland"]);
    expect(systemTree("other", tree)).toEqual({ roots: [], sets: [] });
  });
  it("a soft group key round-trips through the URL", () => {
    const q = serialiseUrlState({ grp: "muscles.upper_limb.shoulder.rotator_cuff" }, "");
    expect(q).toBe("?grp=muscles.upper_limb.shoulder.rotator_cuff");
    expect(parseUrlState(q, () => true, isGroupKey).grp).toBe("muscles.upper_limb.shoulder.rotator_cuff");
  });
});

describe("soft-tissue search (M9 plan decision 12)", () => {
  const softDocs = readSoftSearchDocuments();
  const softSearch = makeSearcher(buildIndex(softDocs), softDocs);
  const boneDocs = readSearchDocuments();
  const search = mergeSearchers(makeSearcher(buildIndex(boneDocs), boneDocs), softSearch);
  const ids = (q: string) => search(q).map((h) => h.id);

  it("indexes every structure and every group synonym", () => {
    expect(softDocs.filter((d) => !d.group)).toHaveLength(soft.length);
    expect(softDocs.filter((d) => d.group).map((d) => d.id).sort()).toEqual([
      "muscles.back.erector_spinae",
      "muscles.lower_limb.thigh.thigh_medial",
      "muscles.lower_limb.thigh.thigh_posterior",
      "muscles.sets.quadriceps_femoris",
      "muscles.sets.triceps_surae",
      "muscles.upper_limb.shoulder.rotator_cuff",
      "organs.sets.large_intestine",
      "organs.sets.pituitary_gland",
      "organs.sets.small_intestine",
    ]);
  });
  it("finds abbreviations, on both sides, and narrows by side", () => {
    expect(ids("ACL").slice(0, 2).sort()).toEqual(["anterior_cruciate_ligament_left", "anterior_cruciate_ligament_right"]);
    expect(ids("left ACL")[0]).toBe("anterior_cruciate_ligament_left");
    expect(ids("MCL").slice(0, 4)).toEqual(expect.arrayContaining(["tibial_collateral_ligament_deep_part_left", "tibial_collateral_ligament_superficial_part_right"]));
    expect(search("ACL")[0]).toMatchObject({ label: "Anterior cruciate ligament (left)", match: "ACL", group: false, drawn: true });
  });
  it("group synonyms resolve to a group, first", () => {
    expect(search("rotator cuff")[0]).toMatchObject({ id: "muscles.upper_limb.shoulder.rotator_cuff", group: true, label: "Rotator cuff" });
    expect(search("hamstrings")[0]).toMatchObject({ id: "muscles.lower_limb.thigh.thigh_posterior", group: true, match: "Hamstrings" });
    expect(ids("quadriceps")[0]).toBe("muscles.sets.quadriceps_femoris");
    // The organs' sets (M17 DA), and the ID synonyms (both sides of the suprarenal gland).
    expect(search("small intestine")[0]).toMatchObject({ id: "organs.sets.small_intestine", group: true, label: "Small intestine" });
    expect(ids("pituitary gland")[0]).toBe("organs.sets.pituitary_gland");
    expect(ids("adrenal gland").slice(0, 2).sort()).toEqual(["suprarenal_gland_left", "suprarenal_gland_right"]);
    expect(ids("food pipe")[0]).toBe("oesophagus");
    expect(ids("erector spinae")[0]).toBe("muscles.back.erector_spinae");
    expect(ids("left rotator cuff")).not.toContain("muscles.upper_limb.shoulder.rotator_cuff");
  });
  it("finds names, Latin and common names, and marks structures with nothing drawn", () => {
    expect(ids("triceps brachii").slice(0, 2).sort()).toEqual(["triceps_brachii_left", "triceps_brachii_right"]);
    expect(search("Achilles tendon")[0]!.id).toMatch(/^calcaneal_tendon_/);
    expect(search("patellar ligament").find((h) => h.id === "patellar_ligament_left")!.drawn).toBe(false);
  });
  it("bone results keep their place in the merged list", () => {
    expect(ids("femur").slice(0, 2).sort()).toEqual(["femur_left", "femur_right"]);
    expect(ids("kneecap").slice(0, 2).sort()).toEqual(["patella_left", "patella_right"]);
    expect(ids("left femur")[0]).toBe("femur_left");
  });
});

describe("a group key that is also a structure's ID (M23 EN: the heart layer's root and the heart)", () => {
  beforeAll(() => registerSoftTree(tree));
  afterAll(() => resetSoftTree());
  // The sidebar with the heart root open: the root's key and the heart's ID are both "heart".
  const open = new Set([...TOP_KEYS, ...TREE_SYSTEMS.map((t) => systemRowKey(t.id)), "heart"]);
  const rowsNow = () => sidebarRows(open);
  const bothIn = (rows: ReturnType<typeof sidebarRows>) => rows.map((r, i) => [r, i] as const).filter(([r]) => r.key === "heart");
  it("both rows are there, with distinct identities", () => {
    const rows = rowsNow();
    const both = bothIn(rows);
    expect(both.map(([r]) => r.kind)).toEqual(["group", "leaf"]);
    expect(new Set(rows.map(rowIdent)).size).toBe(rows.length);
  });
  it("the keys move from the row the focus is on, not the first with its key", () => {
    const rows = rowsNow();
    const [[, root], [leaf, at]] = bothIn(rows) as unknown as [[unknown, number], [ReturnType<typeof sidebarRows>[number], number]];
    expect(treeKey(rows, open, "heart", "ArrowDown", root)).toEqual({ kind: "focus", key: "heart", at });
    expect(treeKey(rows, open, "heart", "ArrowDown", at)).toEqual({ kind: "focus", key: rows[at + 1]!.key, at: at + 1 });
    expect(treeKey(rows, open, "heart", "ArrowUp", at)).toEqual({ kind: "focus", key: "heart", at: root });
    // Left from the heart goes to its parent, the root (one level up), not to itself.
    expect(leaf.parent).toBe("heart");
    expect(treeKey(rows, open, "heart", "ArrowLeft", at)).toEqual({ kind: "focus", key: "heart", at: root });
    // Type-ahead from the root finds the heart's row after it, not the root again.
    expect(typeAhead(rows, "heart", "heart", true, root + 1)).toBe(leaf);
  });
});
