// The registry (SPEC-platform §3.2, M11): every system and layer, in order.
// The list itself is `registered.ts`; this module holds the lookups everything
// else asks instead of naming a layer or kind. Main chunk: data only.

import { REGIONS, REGISTRY, SYSTEMS } from "./registered";
import type { Graph } from "../graph/graph";
import type { TierContext } from "../graph/query";
import { edgeTypeIndex } from "../graph/edgeTypes";
import type { EdgeTypeDescriptor, TierWording } from "../graph/types";
import type { ColourSpec, DepthSpec, HierarchyTreeSpec, KindDescriptor, LayerDescriptor, LayerMode, OverlaySpec, PresetDescriptor, PresetView, RolesSpec, SystemDescriptor, TreeSpec } from "./types";

export { REGIONS, REGISTRY, SYSTEMS };

type Registered = (typeof REGISTRY)[number];
export type LayerId = Registered["id"];
/** The layers loaded the first time they aren't Off (all but the bones today). */
export type LazyLayerId = Extract<Registered, { models: { eager: false } }>["id"];
/** The layer loaded with the main chunk (the bones). */
export type EagerLayerId = Extract<Registered, { models: { eager: true } }>["id"];
export type SystemId = (typeof SYSTEMS)[number]["id"];
/** Extra geometry files drawn for a layer's structures (the attachment patches). */
export type OverlayId = Extract<Registered, { overlays: readonly unknown[] }>["overlays"][number]["id"];

type RegisteredKind = Registered["kinds"][number];
/** Every kind. */
export type KindId = RegisteredKind["id"];
/** The eager layer's kinds (`content/ids.json`: bone, tooth). */
export type EagerKind = Extract<Registered, { models: { eager: true } }>["kinds"][number]["id"];
/** The lazy layers' kinds (`content/soft-ids.json`). */
export type SoftKind = Extract<Registered, { models: { eager: false } }>["kinds"][number]["id"];
/** A muscle part's `partType`. */
export type PartType = Extract<RegisteredKind, { partTypes: unknown }>["partTypes"][number]["id"];

const BY_ID = new Map<string, LayerDescriptor>(REGISTRY.map((l) => [l.id, l]));
const BY_CODE = new Map<string, LayerDescriptor>(REGISTRY.map((l) => [l.code, l]));

/** Every layer ID, in order. */
export const LAYER_IDS: readonly LayerId[] = REGISTRY.map((l) => l.id);

export const isLayerId = (x: string): x is LayerId => BY_ID.has(x);
export const layerDescriptor = (id: LayerId): LayerDescriptor => BY_ID.get(id)!;
export const layerByCode = (code: string): LayerId | undefined => BY_CODE.get(code)?.id as LayerId | undefined;

/** The lazy layers, in order. */
export const LAZY_LAYERS: readonly LazyLayerId[] = REGISTRY.filter((l) => !l.models.eager).map((l) => l.id as LazyLayerId);
export const isLazyLayer = (id: LayerId): id is LazyLayerId => !layerDescriptor(id).models.eager;

/** The one eager layer (its structures are the main chunk's `content/ids.json`). */
export const EAGER_LAYER: EagerLayerId = REGISTRY.find((l) => l.models.eager)!.id as EagerLayerId;
/** The eager layer's system (its tree sits under that system's sidebar row). */
export const EAGER_SYSTEM: SystemId = REGISTRY.find((l) => l.models.eager)!.system as SystemId;

/** The layers with a depth control of their own, in order (M26 FF; the muscles). */
export const DEPTH_LAYERS: readonly LayerId[] = LAYER_IDS.filter((l) => layerDescriptor(l).depth !== undefined);
/** A layer's depth control, or undefined for a layer without one. */
export const depthSpec = (layer: LayerId): DepthSpec | undefined => layerDescriptor(layer).depth;

/** Each layer's default mode (the Skeleton preset). */
export const DEFAULT_MODES: Readonly<Record<LayerId, LayerMode>> = Object.fromEntries(REGISTRY.map((l) => [l.id, l.defaultSetting])) as Record<LayerId, LayerMode>;

/** Every overlay, with the layer it belongs to. */
export const OVERLAYS: readonly (OverlaySpec & { id: OverlayId; layer: LayerId })[] = REGISTRY.flatMap((l) =>
  ((l as LayerDescriptor).overlays ?? []).map((o) => ({ ...o, id: o.id as OverlayId, layer: l.id })),
);
export const isOverlayId = (x: string): x is OverlayId => OVERLAYS.some((o) => o.id === x);

/** The layer each kind belongs to. */
const KIND_LAYER = new Map<string, LayerId>(REGISTRY.flatMap((l) => l.kinds.map((k) => [k.id, l.id] as const)));
export const layerOfKind = (kind: string): LayerId | undefined => KIND_LAYER.get(kind);

const KIND = new Map<string, KindDescriptor>(REGISTRY.flatMap((l) => (l.kinds as readonly KindDescriptor[]).map((k) => [k.id, k] as const)));
export const kindDescriptor = (kind: KindId): KindDescriptor => KIND.get(kind)!;
/** A kind's origin/insertion tints (M12 plan decision 8), or undefined. */
export const rolesSpecOf = (kind: string): RolesSpec | undefined => KIND.get(kind)?.roles;

// ---------------------------------------------------------------------------
// Tier rules over the graph (M12 plan decisions 5 and 6)

/**
 * The ID index's order (`anatomical` in tier rules): the eager layer's
 * structures as its ID file lists them, then each other layer in registry
 * order, its IDs sorted. `entries` = every structure with its kind, in any order
 * apart from the eager layer's.
 */
export function indexRank(entries: readonly { id: string; kind: string }[]): (id: string) => number {
  const layerIndex = (kind: string) => LAYER_IDS.indexOf(layerOfKind(kind) ?? ("" as LayerId));
  const ordered = entries
    .map((e, i) => ({ ...e, i, l: layerIndex(e.kind) }))
    .sort((a, b) => a.l - b.l || (a.l === LAYER_IDS.indexOf(EAGER_LAYER) ? a.i - b.i : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const rank = new Map(ordered.map((e, i) => [e.id, i]));
  return (id) => rank.get(id) ?? Infinity;
}

/** The tier engine's context: each structure's kind (its rules, its parts) and layer from the registry. */
export function tierContext(graph: Graph, lookup: { kindOf(id: string): string | undefined; rank(id: string): number }): TierContext {
  const partsOf = (id: string): readonly string[] => {
    const k = lookup.kindOf(id);
    const via = k === undefined ? undefined : KIND.get(k)?.parentOf?.via;
    if (!via) return [];
    return graph
      .in(id, via.type)
      .filter((e) => via.except === undefined || e.meta?.[via.except] === undefined)
      .map((e) => e.from);
  };
  return {
    graph,
    rulesOf: (id) => {
      const k = lookup.kindOf(id);
      return k === undefined ? undefined : KIND.get(k)?.tiers;
    },
    partsOf,
    kindOf: lookup.kindOf,
    layerOf: (id) => {
      const k = lookup.kindOf(id);
      return k === undefined ? undefined : layerOfKind(k);
    },
    rank: lookup.rank,
  };
}

/** Does the layer have kinds whose parts are selected through their parent (muscles → parts)? */
export const hasNestedParts = (id: LayerId): boolean => layerDescriptor(id).kinds.some((k) => "parentOf" in k);
/** The most parts any structure of the layer has (one selection outline each); 0 for a layer without parts. */
export const maxPartsOf = (id: LayerId): number =>
  Math.max(0, ...(layerDescriptor(id).kinds as readonly KindDescriptor[]).map((k) => k.parentOf?.maxParts ?? 0));
/** The layer whose structures have parts (the muscles): their attachments, functional groups and antagonists. */
export const NESTED_LAYER: LazyLayerId = REGISTRY.find((l) => hasNestedParts(l.id))!.id as LazyLayerId;

/** The lazy layers with a sidebar root of their own (M12 plan decision 10), in sidebar order: key = the layer's ID. */
export const TREE_ROOTS: readonly { key: LazyLayerId; label: string; name: string; system: SystemId }[] = REGISTRY.flatMap((l) => {
  const t = (l as LayerDescriptor).tree as TreeSpec | undefined;
  return t && t.builder !== "hierarchy" ? [{ key: l.id as LazyLayerId, label: t.root.label, name: t.root.name, order: t.root.order, system: l.system as SystemId }] : [];
})
  .sort((a, b) => a.order - b.order)
  .map(({ key, label, name, system }) => ({ key, label, name, system }));
/** The lazy tree chunk of a system (M14 plan decision 6): its lazy layers' roots and sets. */
export const treeChunk = (system: string): string => `virtual:skeleton-tree-${system}`;
/**
 * The sidebar's top-level rows (M14 plan decision 6): every system with a tree, in registry order. `eager`: the
 * eager layer's tree sits under it (shipped in the main chunk); `chunk`: its lazy roots' chunk, if it has any.
 */
export const TREE_SYSTEMS: readonly { id: SystemId; label: string; eager: boolean; chunk: string | null }[] = SYSTEMS.flatMap((s) => {
  const eager = EAGER_SYSTEM === s.id && EAGER_TREE_SPEC() !== undefined;
  const lazy = TREE_ROOTS.some((r) => r.system === s.id);
  return eager || lazy ? [{ id: s.id as SystemId, label: s.label, eager, chunk: lazy ? treeChunk(s.id) : null }] : [];
});
/** The system whose tree holds a lazy group key (`muscles.upper_limb` → its layer's system), if it looks like one. */
export const treeSystemOf = (key: string): SystemId | undefined => TREE_ROOTS.find((r) => r.key === key.split(".", 1)[0])?.system;
/** The eager layer's tree spec (its hierarchy file and type groups). */
function EAGER_TREE_SPEC(): HierarchyTreeSpec | undefined {
  const t = (layerDescriptor(EAGER_LAYER) as LayerDescriptor).tree;
  return t?.builder === "hierarchy" ? t : undefined;
}
export const EAGER_TREE: HierarchyTreeSpec | undefined = EAGER_TREE_SPEC();
/** Is this a lazy layer's group key by its form (`<layer>` or `<layer>.<path>`)? Whether it exists is known once the tree has loaded. */
export const looksLikeTreeGroup = (key: string): boolean => {
  const head = key.split(".", 1)[0]!;
  return TREE_ROOTS.some((r) => r.key === head) && /^[a-z0-9_]+(\.[a-z0-9_]+)*$/.test(key);
};

/**
 * The group synonyms' own sets (content/synonyms.json `groups` with `members`): each sits under the root of the layer
 * whose tree spec says `sets` and whose ID starts its key, `<layer>.sets.<name>` (M17 DA: more than one layer may
 * hold sets). Its members are that layer's whole structures: any of its kinds that isn't another kind's part.
 */
export const SYNONYM_SETS: readonly { layer: string; prefix: string; memberKinds: readonly string[]; noun: string }[] = REGISTRY.flatMap((x) => {
  const l = x as LayerDescriptor;
  if (!(l.tree as { sets?: true } | undefined)?.sets) return [];
  const kinds = l.kinds as readonly KindDescriptor[];
  const children = new Set(kinds.flatMap((k) => (k.parentOf ? [k.parentOf.childKind] : [])));
  const whole = kinds.filter((k) => !children.has(k.id));
  return [{ layer: l.id, prefix: `${l.id}.sets.`, memberKinds: whole.map((k) => k.id), noun: whole.length === 1 ? whole[0]!.noun.one : "whole structure" }];
});
/** The layer whose sets a key names (`<layer>.sets.<name>`), if any. */
export const synonymSetOf = (key: string) => SYNONYM_SETS.find((s) => key.startsWith(s.prefix));

/** Every part type, in order (the content schema's enum). */
export const PART_TYPES: readonly PartType[] = [...KIND.values()].flatMap((k) => (k.partTypes ?? []).map((t) => t.id as PartType));
const SHADE = new Map(
  REGISTRY.flatMap((l) =>
    (l.kinds as readonly KindDescriptor[]).flatMap((k) =>
      (k.partTypes ?? []).flatMap((t) => {
        if (t.shade === undefined) return [];
        const c = (l.colour as ColourSpec).shades?.[t.shade];
        if (!c) throw new Error(`part type ${t.id} names shade ${t.shade}, which layer ${l.id} lacks`);
        return [[t.id, c] as const];
      }),
    ),
  ),
);
/** A part type's shade colour (its layer's `colour.shades`), if it has one: tendons and aponeuroses. */
export const partTypeShade = (t: string | undefined): string | undefined => (t === undefined ? undefined : SHADE.get(t));

/** "bone" / "bones". */
export const kindNoun = (kind: KindId, n = 1): string => (n === 1 ? kindDescriptor(kind).noun.one : kindDescriptor(kind).noun.many);
const byPriority = (a: KindDescriptor, b: KindDescriptor) => a.labelPriority - b.labelPriority;
/** The kind a structure is counted as: the first kind with its noun (a tooth counts as a bone). */
const COUNT_AS = new Map([...KIND.values()].map((k) => [k.id, [...KIND.values()].find((o) => o.noun.one === k.noun.one)!.id as KindId]));
export const countKind = (kind: KindId): KindId => COUNT_AS.get(kind)!;
/** The counted kinds in announcement order: the eager layer's first, then the others by `labelPriority`. */
export const COUNT_ORDER: readonly KindId[] = [
  ...(layerDescriptor(EAGER_LAYER).kinds as readonly KindDescriptor[]),
  ...[...KIND.values()].filter((k) => layerOfKind(k.id) !== EAGER_LAYER).sort(byPriority),
]
  .map((k) => k.id as KindId)
  .filter((k) => countKind(k) === k);

/** What `t1` and `t2` are called for a kind whose rules don't say (the fixture's widgets). */
const DEFAULT_WORDING: Readonly<Record<string, TierWording>> = {
  t1: { label: "related structures", button: { text: "Show related", title: "Show the related structures", shown: "Shown" } },
  t2: { label: "region", button: { text: "Expand region", title: "Show the surrounding region", shown: "Shown" } },
};
/** A kind's tier wording (M12 plan decision 12: announcements and the panel's tier buttons); `t1`/`t2` fall back to a generic wording, any other tier is undefined without its own. */
export const tierWording = (kind: string, tier: string): TierWording | undefined => KIND.get(kind)?.tiers?.[tier]?.wording ?? DEFAULT_WORDING[tier];
/** Whether a kind has a tier rule by this name (`ant`: the antagonist toggle). */
export const hasTier = (kind: string, tier: string): boolean => KIND.get(kind)?.tiers?.[tier] !== undefined;
const CHILD_KINDS = new Set([...KIND.values()].flatMap((k) => (k.parentOf ? [k.parentOf.childKind] : [])));
/** What a tier's set is counted as: the first kind (by `labelPriority`) with the rule that isn't a part kind (parts count as their parent: the antagonists are "4 muscles"). */
export function tierCountKind(tier: string): KindId | undefined {
  const k = [...KIND.values()].filter((x) => x.tiers?.[tier] !== undefined && !CHILD_KINDS.has(x.id)).sort(byPriority)[0];
  return k ? countKind(k.id as KindId) : undefined;
}
const WHOLE_OF = new Map([...KIND.values()].flatMap((k) => (k.parentOf ? [[k.parentOf.childKind as string, k.id as KindId] as const] : [])));
/** The kind a depth stop counts a structure as: a part standing alone counts as its whole ("41 muscles", the linea alba among them). */
export const wholeKind = (kind: KindId): KindId => countKind(WHOLE_OF.get(kind) ?? kind);

/** Layers in label order: the topmost first (the labels' focus layer when nothing is selected). */
const layerRank = (l: LayerDescriptor) => Math.min(...l.kinds.map((k) => k.labelPriority));
export const LABEL_ORDER: readonly LayerId[] = [...REGISTRY].sort((a, b) => layerRank(a) - layerRank(b)).map((l) => l.id);

/** The layer's name in the Layers panel, announcements and badges ("Muscles"). */
export const layerLabel = (id: LayerId): string => layerDescriptor(id).label;
/** The layer's material colour (sRGB). */
export const layerColour = (id: LayerId): string => layerDescriptor(id).colour.material;
/** The opacity a layer's ghosts are drawn at: the slider's, held to the layer's own limit (`colour.ghostMax`, M24 EU). */
export const ghostOpacityFor = (id: LayerId, slider: number): number => Math.min(slider, layerDescriptor(id).colour.ghostMax ?? 1);

/** A layer's or overlay's debug facts by file name (`?debug` bounds and M6's debug view): its build manifest and flat colour. */
export function debugFacts(name: string): { manifest?: () => Promise<unknown>; colour?: string } | undefined {
  const l = BY_ID.get(name);
  if (l) return { manifest: l.models.debugManifest, colour: l.colour.debug };
  const o = OVERLAYS.find((x) => x.id === name);
  return o && { manifest: o.debugManifest, colour: o.colour.debug };
}

/** M6's debug-view codes (`layers=m,l,c,a`): each layer's URL code and each overlay's debug code → its name. */
export const DEBUG_CODES: ReadonlyMap<string, string> = new Map([...REGISTRY.map((l) => [l.code, l.id] as const), ...OVERLAYS.map((o) => [o.debugCode, o.id] as const)]);

// ---------------------------------------------------------------------------
// Systems and presets (the Layers panel's groups; M11 plan decision 5)

/** Every system's ID, in registry order. */
export const SYSTEM_IDS: readonly SystemId[] = SYSTEMS.map((s) => s.id);
/** The system a layer belongs to (region `admits` reads it, M16 CP). */
export const systemOfLayer = (layer: LayerId): SystemId => REGISTRY.find((l) => l.id === layer)!.system as SystemId;
/** The layers of a system, in registry order. */
/**
 * Colour-by-region pauses while a layer of another system than the eager
 * layer's is drawn (On or Ghost): the region colours are the bones' only, and
 * the other systems' colours were chosen without them (SPEC-organs.md §7.3,
 * pulled into M16 CQ with the organs' registration).
 */
export const pausesRegionColours = (modes: Readonly<Record<LayerId, LayerMode>>): boolean =>
  REGISTRY.some((l) => l.system !== EAGER_SYSTEM && modes[l.id as LayerId] !== "off");

export const layersOfSystem = (system: SystemId): readonly LayerId[] => REGISTRY.filter((l) => l.system === system).map((l) => l.id);
/** Every system's edge types, in system order (M12 plan decision 1), then the body regions' `located_in` (M13). */
export const EDGE_TYPES: readonly EdgeTypeDescriptor[] = [
  ...SYSTEMS.flatMap((s): readonly EdgeTypeDescriptor[] => ("edgeTypes" in s ? s.edgeTypes : [])),
  REGIONS.edgeType,
];
/**
 * The lazy layers an edge type may ship in: its own system's, for a type with
 * `shipsWithOwnSystem` (M17 CW, plan decision 7), and any other lazy layer
 * whose panels read it (M23 EM: a muscle's "Blood supply" reads the vessels'
 * `supplies`, so the muscles' chunk carries the edges that reach a muscle);
 * undefined for any other type. The eager layer's panels get theirs from its
 * content chunk (`readEagerContentEdges`), never the main chunk.
 */
export function edgeTypeShipLayers(type: string): ReadonlySet<LayerId> | undefined {
  const s = SYSTEMS.find((x) => "edgeTypes" in x && (x.edgeTypes as readonly EdgeTypeDescriptor[]).some((t) => t.id === type && t.shipsWithOwnSystem));
  if (!s) return undefined;
  const readers = LAZY_LAYERS.filter((l) => layerDescriptor(l).system !== s.id && panelEdgeTypes(l).has(type));
  return new Set([...layersOfSystem(s.id).filter((l) => l !== EAGER_LAYER), ...readers]);
}
/** The body regions' membership edge type's ID (`located_in`). */
export const LOCATED_IN: string = REGIONS.edgeType.id;

/**
 * A kind's tree-walk step names (SPEC-circulatory §8.4, M22 EK): its `treeWalk.up` as written, or flipped for down
 * (a type ID ↔ its inverse label; a symmetric or inverse-less type has no direction and is dropped); null for a
 * kind without a tree walk.
 */
let edgeIndex: ReturnType<typeof edgeTypeIndex> | null = null;
export function treeWalkSteps(kind: KindId, dir: "up" | "down"): string[] | null {
  const up = kindDescriptor(kind)?.treeWalk?.up;
  if (!up) return null;
  const index = (edgeIndex ??= edgeTypeIndex(EDGE_TYPES));
  if (dir === "up") return [...up];
  return up.flatMap((name) => {
    const n = index.byLabel(name);
    if (!n || n.type.symmetric) return [];
    const flipped = n.inverse ? n.type.id : n.type.inverse;
    return flipped === null ? [] : [flipped];
  });
}

/** The edge type IDs a layer's panels read (its kinds' sections: links, groups, exclusions). */
const panelTypes = new Map<LayerId, ReadonlySet<string>>();
export function panelEdgeTypes(id: LayerId): ReadonlySet<string> {
  const known = panelTypes.get(id);
  if (known) return known;
  const index = edgeTypeIndex(EDGE_TYPES);
  const names = layerDescriptor(id).kinds.flatMap((k) =>
    (k.panel ?? []).flatMap((s) => {
      if (s.render === "links") return [...(typeof s.edges === "string" ? [s.edges] : s.edges), ...(s.also ? [s.also.edges] : []), ...(s.exclude ? [s.exclude] : [])];
      if (s.render === "grouped-links") return s.groups.map((g) => g.edges);
      return [];
    }),
  );
  const types = new Set(names.map((n) => index.byLabel(n)!.type.id));
  panelTypes.set(id, types);
  return types;
}

export const systemDescriptor = (system: SystemId): SystemDescriptor => SYSTEMS.find((s) => s.id === system)!;

/** The system's layers all in one mode, or "mixed" when they differ. */
export function systemMode(system: SystemId, modes: Readonly<Record<LayerId, LayerMode>>): LayerMode | "mixed" {
  const [first, ...rest] = layersOfSystem(system).map((l) => modes[l]);
  return first !== undefined && rest.every((m) => m === first) ? first : "mixed";
}

type RegisteredPreset = (typeof SYSTEMS)[number]["presets"][number];
export type PresetId = RegisteredPreset["id"];
/** Every system's presets, in order (the buttons above the groups). */
export const PRESETS: readonly (PresetDescriptor & { id: PresetId })[] = SYSTEMS.flatMap((s): readonly RegisteredPreset[] => s.presets);

/** The modes a preset sets: the layers it names, every other layer Off. */
export function presetModes(id: PresetId): Record<LayerId, LayerMode> {
  const p = PRESETS.find((x) => x.id === id)!;
  return Object.fromEntries(LAYER_IDS.map((l) => [l, p.modes[l] ?? "off"])) as Record<LayerId, LayerMode>;
}
export const presetDescriptor = (id: PresetId): PresetDescriptor => PRESETS.find((x) => x.id === id)!;

/** Does the view hold a preset's group, region and section (each only if the preset has one)? */
export function presetViewHolds(p: PresetDescriptor, view: PresetView): boolean {
  if (p.group !== undefined && p.group !== (view.grp ?? null)) return false;
  if (p.region !== undefined && p.region !== (view.reg ?? null)) return false;
  if (p.section !== undefined) {
    const s = view.section ?? null;
    if (s === null || view.sectionLock === false || s.mode !== p.section.mode || Math.abs(s.at - p.section.at) > 1e-9 || s.flip !== (p.section.flip ?? false)) return false;
  }
  return true;
}

/** A preset that sets more than the modes: a group, a region or a section. */
export const presetIsSpecific = (p: PresetDescriptor): boolean => p.group !== undefined || p.region !== undefined || p.section !== undefined;

/**
 * The preset the layers (and the view: the isolated group, the focused
 * region, the section) match, if any: a preset with a group, region or
 * section that all still hold comes first (M17 CU, M18 DG); otherwise the
 * first preset with none of them whose modes match (the isolation, region
 * and section don't matter to it). A bare string is the group (`grp`).
 */
export function presetOf(modes: Readonly<Record<LayerId, LayerMode>>, view: PresetView | string | null = null): PresetId | null {
  const v: PresetView = typeof view === "string" || view === null ? { grp: view } : view;
  const matches = (p: PresetDescriptor & { id: PresetId }) => {
    const want = presetModes(p.id);
    return LAYER_IDS.every((l) => modes[l] === want[l]);
  };
  for (const p of PRESETS) if (presetIsSpecific(p) && presetViewHolds(p, v) && matches(p)) return p.id;
  for (const p of PRESETS) if (!presetIsSpecific(p) && matches(p)) return p.id;
  return null;
}
