// Descriptor types (SPEC-platform §3.2, M11 plan decision 2). Plain data plus
// small pure functions. This half is the runtime one and goes in the main
// chunk, so nothing here may import zod, three.js or React. The authoring half
// (`schema`, `bodyWords`, content folder) is `content.ts` in each layer folder
// (AV); fields later milestones fill (`tiers`, `panel`, the tree builder) are
// optional until then (`searchFields` became required in M14 BT).

import type { Graph } from "../graph/graph";
import type { EdgeTypeDescriptor, KindTiers } from "../graph/types";

export type LayerMode = "on" | "ghost" | "off";
export type Lod = "low" | "high";

/** Colours of a layer (spec §7; M14 extends this). */
export type ColourSpec = {
  /** Material colour (sRGB): the layer's one colour, and with `mode: "per-structure"` its Uniform setting. */
  material: string;
  /**
   * "per-structure" (M20 DN): each structure is drawn in its own colour, from the colour table its content half
   * names (`LayerContent.colours`), shipped in the layer's content chunk; Settings offers Natural (the table) and
   * Uniform (`material`). Absent: the layer's one colour (and its shades).
   */
  mode?: "per-structure";
  /** With `mode: "per-structure"`: the Settings row's label ("Organ colours"). */
  settingLabel?: string;
  /** The colour key's entry name, when it isn't the layer's label. */
  keyLabel?: string;
  /** Flat colour in M6's debug layer view (`?debug&layers=…`). */
  debug?: string;
  /**
   * Shades for subkinds (sRGB, M14 plan decision 7), by name: a part type's
   * `shade` names one (the muscles' `tendon`, spec §6.3). Checked against every
   * colour it can meet by tests/colourVision.test.ts.
   */
  shades?: Readonly<Record<string, string>>;
  /**
   * Context dimming (M14 plan decision 9, drawn from BY): how far the layer's
   * colours are mixed toward their own luminance when it is in the related set
   * of another layer's focus. Absent: never dimmed. Only the muscles are: the
   * ivory, the pale cartilage and the grey ligaments are already muted, and
   * dimming them makes them too like each other (BW notes).
   */
  dim?: number;
  /**
   * Layers this one is never visible with (M14 plan decision 7): the
   * colour-vision test skips their pairs. None today.
   */
  neverWith?: readonly string[];
  /**
   * The brightness rule (M24 EU, `SPEC-nervous.md` §4.4): layers this one's colours must also differ from in lightness,
   * by at least `min` L*, under every kind of colour vision. Lightness survives colour blindness, so it is the cue that
   * tells thin structures apart. Checked by tests/colourVision.test.ts.
   */
  lightness?: readonly { with: string; min: number }[];
  /**
   * The most opaque this layer's ghosts are drawn, whatever the Ghost opacity slider says (M24 EU, `SPEC-nervous.md`
   * §9). Absent: the slider's value. For a light colour that, half faded, looks like another layer's solid one.
   */
  ghostMax?: number;
};

/** A layer's model files (spec §6.3). Their budgets and how they are built are the layer's `build.json` (M15 plan decision 2); `file` and `chunking` must agree with it (tests/buildConfig.test.ts). */
export type ModelSpec = {
  /** File stem: `public/models/<file>-<lod>.glb`. */
  file: string;
  /** Loaded with the main chunk, before anything else (the bones); lazy layers load the first time they aren't Off. */
  eager: boolean;
  /**
   * "single": one file per LOD for the whole layer. "region" (M13 plan
   * decision 9): one file per coarse body region per LOD,
   * `<file>-<coarse>-<lod>.glb`, each structure in its home region's file;
   * the loader fetches only the regions in view.
   */
  chunking: "single" | "region";
  /** The build manifest, a chunk of its own fetched only by `?debug` (bounds check). */
  debugManifest?: () => Promise<unknown>;
};

/**
 * An optional peel control of the layer's own (the muscles; any layer since
 * M26 FF): stops 0 (all) to `stops.length - 1`. A structure's depth, 1 to
 * `stops.length`, comes from the content half's `depthFile`; stop n hides every
 * depth up to n, so the deepest is never peeled.
 */
export type DepthSpec = {
  /** The stop labels, in order. */
  stops: readonly string[];
  /** What each stop after the first is announced as, without the count: "Superficial muscles hidden". */
  hides: readonly string[];
  /** URL depth values from earlier builds, mapped to today's stops (`3` → 2). */
  legacy?: Readonly<Record<number, number>>;
};

/** Extra geometry drawn for a layer's structures (the attachment patches). */
export type OverlaySpec = {
  id: string;
  /** M6's debug-view code letter. */
  debugCode: string;
  /** File stem, like `ModelSpec.file`. */
  file: string;
  colour: { debug: string };
  /** Wanted while a structure of this layer is selected at tier 1 or 2. */
  when: "selected-tier";
  debugManifest?: () => Promise<unknown>;
};

/** The two ends of a structure the tints colour (spec §5.3). */
export type TintEnd = "origin" | "insertion";
/** One attachment patch of an overlay (M6, `soft-to-id.json` `attachments`): the structures it serves, its end, the structure it lies on. */
export type Patch = { structures: readonly string[]; end: TintEnd; on: string | null };
/** One end of a structure's tints: patches drawn (`[patch ID, structure it lies on]`) and structures tinted whole. */
export type RoleSet = { p: [string, string][]; f: string[] };
export type Roles = { o: RoleSet; i: RoleSet };
/**
 * A kind's origin/insertion tints over the graph and its layer's patches
 * (M12 plan decision 8). The patch index is built once per patch list.
 */
export type RolesSpec = {
  index(patches: Readonly<Record<string, Patch>>): unknown;
  /** `index`: what `index` returned. */
  roles(graph: Graph, id: string, index: unknown): Roles;
};

// --- Info panel (SPEC-platform §5.1; M12 plan decision 11) ---

/** What every section has: its heading, the test ID the e2e specs select it by, and what it says when empty. */
type SectionBase = {
  title: string;
  /** `data-testid` of the section (the e2e specs select by it). */
  testId: string;
  /** Shown when the section has nothing (its file is written). "Not written yet" covers an unwritten file. */
  empty?: string;
};

/** How a links section orders its targets. */
export type LinksOrder =
  /** As the edges were written (an edge type's own order). */
  | "written"
  /** Sorted by ID. */
  | "id"
  /** Sorted by the label's name, then side, then ID (the bone's attached muscles). */
  | "name";

export type PanelSection = SectionBase &
  (
    | {
        render: "text";
        /** A field of the structure's content record. */
        field: string;
        /** `html`: compiled Markdown; `prose`: a paragraph; `line`: a short fact (an innervation). */
        format: "html" | "prose" | "line";
        /** While the field is empty, the parent's (a part's innervation), marked as inherited. */
        inherit?: "parent";
        /** Left out of a brief entry's panel (`entry: brief`, M20 DQ) unless the field is given. */
        fullOnly?: true;
      }
    | {
        render: "list";
        field: string;
        /** Shown inline (the landmarks). */
        inline?: boolean;
        /** A count field shown with the list (the landmarks with a 3D position), and its toggle's label ("Show landmarks"), off while the count is 0. */
        count?: { field: string; toggle: string };
        /** Display labels for the field's values (an organ's `organSystem` keys → "Respiratory"); a value without one is shown as written. */
        labels?: Readonly<Record<string, string>>;
        /** Left out of a brief entry's panel (`entry: brief`, M20 DQ) unless the field is given: a brief entry's Functions (SPEC-circulatory §6.1). */
        fullOnly?: true;
      }
    | {
        render: "links";
        /** Edge type IDs (forward), inverse labels (backward) or symmetric types. */
        edges: string | readonly string[];
        order?: LinksOrder;
        /** Leave out the targets of these step names (an antagonist that is also a synergist, M9 plan decision 7). */
        exclude?: string;
        /** Leave out edges whose meta has this key (a part's `also`). */
        exceptMeta?: string;
        /** Each link's detail: the name of the graph node in this meta key (an articulation's joint). */
        detail?: { meta: string };
        /** Hovering a link highlights the pair (the joint highlight). */
        highlight?: "pair";
        /** A second list under its own heading in the same section, whose targets leave the first (the neighbouring teeth). */
        also?: { title: string; edges: string };
        /** The target's name only, no link (a structure's joint, which isn't a structure). */
        nameOnly?: true;
        /** Left out of the panel while empty (a muscle without parts). */
        omitEmpty?: true;
        /** Empty ("Not written yet") while the structure's own file isn't written. */
        needsContent?: true;
        /** Listed under one heading per layer, in registry order (an organ's neighbours: "Bones", "Muscles"…; M17 CX). */
        groupBy?: "layer";
        /** With `groupBy`: the heading over links to body regions, last (a nerve's areas of skin); without it a region has no heading and is left out. */
        regionsTitle?: string;
      }
    | {
        render: "grouped-links";
        /** One group per edge name, in this order. */
        groups: readonly { edges: string; title: string; testId: string; role: string }[];
        /** Leave out edges whose meta has this key (a part's inherited attachments). */
        exceptMeta?: string;
        order?: LinksOrder;
        needsContent?: true;
        /**
         * A button under the panel that isolates the structure with everything in the groups (the bones' "Show attached
         * muscles", `grp=attached:<id>`): its text and title, its title and the reason line shown while every group is empty.
         */
        isolate?: { text: string; title: string; noneTitle: string; noneReason: string };
      }
    | {
        render: "actions-table";
        /** The content field holding `{ joint, movement, role }` rows. */
        field: string;
        /** Role labels ("prime" → "prime mover"). */
        roles: Readonly<Record<string, string>>;
        /** A part's rows its own don't replace, from its parent (same joint and movement replace). */
        inherit?: "parent";
        /** A list field shown when there are no rows (spec §4.3). */
        fallback?: string;
      }
    | {
        /** The escape hatch (at most two uses; M12 plan decision 11): `component` names the view, `model` builds its data. */
        render: "custom";
        component: string;
        model(ctx: PanelContext): unknown;
      }
  );

/** What a kind's panel functions read: the structure, its content record, the layer's records and the graph. */
export type PanelContext = {
  id: string;
  name: string;
  kind: string;
  layer: string;
  side: "left" | "right" | "midline";
  /** The structure's parent (a part's muscle), if any. */
  parent: string | null;
  partType: string | null;
  /** The structure's content record (front matter plus compiled fields), or undefined while unwritten or unloaded. */
  record: Readonly<Record<string, unknown>> | undefined;
  /** Another structure's record from the same layer's content. */
  recordOf(id: string): Readonly<Record<string, unknown>> | undefined;
  /** A structure's (or graph node's) name. */
  nameOf(id: string): string;
  /** A link to a structure, labelled under this one (side only when it differs). */
  link(id: string): { id: string; label: string; region?: true };
  /** A landmark's written name on a structure (from that structure's layer content), if loaded. */
  landmarkName(structure: string, landmark: string): string | undefined;
  /** A graph node's name (a joint), else the ID in words. */
  nodeName(id: string): string;
};

/** Everything around the sections (spec §7): read from the kind instead of `if (kind === …)`. */
export type PanelChrome = {
  /** The line under the title when there is no Latin name. */
  typeLine(ctx: PanelContext): string;
  /** The classification badges, without the draft badge. */
  badges(ctx: PanelContext): readonly string[];
  /** The draft badge: always, or while the file says `reviewed: false` (or is unwritten). */
  draft: "always" | "unreviewed";
  /** The breadcrumb, and (kinds that can have a parent) which crumb names it, one level up, or null. */
  trail(ctx: PanelContext): { trail: string[]; parentCrumb?: number | null };
  /** Shown instead of the 3D view's Hide for a structure without a mesh (the wisdom teeth). */
  noModelNote?: string;
  /** Shown for a structure this project drew because the source model lacks it (the ID row's `drawn`; QUESTIONS 204). */
  drawnNote?: string;
  /** The "Part of" line under the title. */
  partOf?: true;
  /** The common name: always (a placeholder while unwritten) or only when the file names one. */
  common: "always" | "when-written";
  /** While the file is unwritten: every section with its placeholder, or the first only. */
  unwritten: "all-sections" | "first-section";
};

/**
 * How a layer's sidebar tree is built (SPEC-platform §5.2; M12 plan decision
 * 10). Each spec names a generic builder in `src/tree/`; the per-layer facts
 * (labels, kind order, names) are data here.
 */
export type TreeSpec = HierarchyTreeSpec | RegionCompartmentTreeSpec | ByJointTreeSpec | ByKindTreeSpec | ByFieldTreeSpec | ByRegionTreeSpec;

/** A lazy layer's own sidebar root: its key is the layer's ID (group keys are `<layer>.<path>`). */
export type TreeRootSpec = {
  /** The root row's label ("Muscles"). */
  label: string;
  /** The root group's name ("All muscles"). */
  name: string;
  /** Position among the lazy layers' roots, which follow the eager layer's (lowest first). */
  order: number;
};

/** The eager layer's tree: a hierarchy file's nodes, plus groups of one kind by their last group segment ("All molars"). */
export type HierarchyTreeSpec = {
  builder: "hierarchy";
  /** Labels that only qualify their parent ("Left", "Upper"): a group's name joins them on ("Carpals, left"). Lower case. */
  qualifiers: readonly string[];
  /** Node keys that are a classification, not a place: left out of the names. */
  skipInNames: readonly string[];
  /** Extra groups shown under one node, after its children. */
  typeGroups?: {
    /** The node they sit under. */
    parent: string;
    /** The kind of entry they collect. */
    kind: string;
    groups: readonly { key: string; label: string; name: string; /** The entry's last group segment. */ segment: string }[];
  };
};

/** Region → compartment → structure → parts, from a hierarchy file of nodes and structure IDs (left or midline). */
export type RegionCompartmentTreeSpec = {
  builder: "regionCompartment";
  root: TreeRootSpec;
  /** The hierarchy file (repo path), read at build time. */
  file: string;
  /** The name of a node with nodes under it ("Muscles of the shoulder"), from its label. */
  innerName(label: string): string;
  /** This root holds the group synonyms' own sets (content/synonyms.json `groups` with `members`). */
  sets?: true;
};

/** By functional joint, then pair joint, from each structure's joint field; structures without one under `other`. */
export type ByJointTreeSpec = {
  builder: "byJoint";
  root: TreeRootSpec;
  /** The front-matter field naming the structure's joint. */
  field: string;
  /** A joint node's name, from its label ("Ligaments of the elbow joint (left)"). */
  nodeName(label: string): string;
  other: { key: string; label: string };
};

/** By kind, then joint (a joint with one structure needs no level of its own). */
export type ByKindTreeSpec = {
  builder: "byKind";
  root: TreeRootSpec;
  /** The front-matter field naming the structure's joint. */
  field: string;
  /** The kinds in tree order, with their node labels. */
  kinds: readonly { kind: string; label: string }[];
  /** A joint node's name under a kind ("Discs: Intervertebral joint L4–L5"). */
  nodeName(kindLabel: string, jointLabel: string): string;
};

/**
 * By a field of the ID table rows (M17 CU): value → structure → parts. A
 * structure with several values (a list field) is listed under each; parts sit
 * under their structure. Group keys are `<layer>.<value>`.
 */
export type ByFieldTreeSpec = {
  builder: "byField";
  root: TreeRootSpec;
  /** The ID table field (one value or a list of values); with a list of fields, the first the row has a value for (M22 EJ: a heart part's `valve`, else its `partType`). */
  field: string | readonly string[];
  /** Every value the field may have, in tree order, with its node's label and name ("Respiratory", "Respiratory system"). */
  values: readonly {
    value: string;
    label: string;
    name: string;
    /** Side-free IDs listed first, in this order; the rest follow in table order (M25 FA: the cranial nerves by number). */
    first?: readonly string[];
    /**
     * With `trunks`: side-free IDs that form one node (one per side) instead of trunks, listed in this order. What leaves
     * them is a trunk of its own (M25 FA: the brachial plexus and the nerves that leave it).
     */
    network?: { ids: readonly string[]; label: string; name: string };
  }[];
  /**
   * Within a value, by trunk (M25 FA: the nerves; as `byRegion` within a region): a structure goes under the highest one up
   * its tree with the same value, one step up being the first of these front-matter links (a list's first entry). A trunk
   * with a tree is a node (`<layer>.<value>.<trunk>`) holding the trunk and its tree, depth first; a trunk alone is a leaf.
   */
  trunks?: { up: readonly { field: string; inverse?: true }[]; name(label: string): string };
  /** Where a structure without a value goes; without it, such a structure is an error. */
  other?: { key: string; label: string; name: string };
  /** This root holds the group synonyms' own sets keyed `<layer>.sets.<name>` (M17 DA: the small intestine). */
  sets?: true;
  /**
   * `grouped` (M22 EJ): the parts are grouped by the field instead of the structures (the heart's parts by
   * chamber and valve). Each structure with parts is listed first as a leaf without them, then the value nodes.
   */
  parts?: "grouped";
};

/**
 * By body region, then by trunk (M22 EJ: the arteries and veins). Each structure goes under its home coarse region
 * (the membership file's `home`; a structure with none takes the first home up its tree), and within the region under
 * its trunk: the highest structure up its tree in the same region. A trunk with branches in the region is a node
 * holding the trunk and its tree, depth first in table order; a trunk alone is a leaf. Group keys are
 * `<layer>.<region>` and `<layer>.<region>.<trunk>`.
 */
export type ByRegionTreeSpec = {
  builder: "byRegion";
  root: TreeRootSpec;
  /** The membership file (repo path): `structures[id].home`, a coarse region key. */
  membership: string;
  /** The region volumes file (repo path): its `coarse` list (key, name) gives the regions' order and labels. */
  volumes: string;
  /** The front-matter links one step up the tree, in order: a field naming the structure above, or (`inverse`) a field of the structure above naming this one. */
  up: readonly { field: string; inverse?: true }[];
  /** A region node's name from its label ("Arteries of the upper limb (left)"). */
  regionName(label: string): string;
  /** A trunk node's name from its trunk's label ("Subclavian artery (left) and its branches"). */
  trunkName(label: string): string;
  /** Where a structure with no home up its tree goes. */
  other: { key: string; label: string; name: string };
};

/** A kind's subtype (a muscle part's `partType`). */
export type PartTypeSpec = {
  id: string;
  /** In the type badge ("Muscle part: head"). */
  label: string;
  /** Drawn in this shade of the layer's `colour.shades` (the muscles' tendons, spec §6.3). */
  shade?: string;
};

/**
 * A search document's fields (M14 plan decision 4): the name, the common name
 * and the Latin name from the content, the curated synonyms (content/synonyms.json,
 * written under the left or midline twin), and the FDI number (teeth: `tooth_36` → "36").
 */
export type SearchField = "name" | "common" | "synonyms" | "latin" | "fdi";

export type KindDescriptor = {
  id: string;
  /** Its type badge ("Ligament", "Intervertebral disc"). */
  label: string;
  /** False where the name says the side already (teeth: "Upper right first molar"). */
  sideInName?: false;
  /** For announcements ("3 parts"). Kinds with the same noun are counted together (a tooth counts as a bone). */
  noun: { one: string; many: string };
  /**
   * Lower comes first. The layer whose kinds rank first is the labels' focus
   * layer when nothing is selected (M10 plan decision 2: the topmost layer that
   * is On); announcements count the eager layer's kinds first, then the others
   * in this order.
   */
  labelPriority: number;
  /**
   * Thin structures (SPEC-circulatory §8.3, M22 EK): "centreline" anchors a label at the seen centreline sample
   * nearest the middle of the seen run, not the box centre (a long vessel's centre can be off the vessel). Only for
   * curve-built structures; without a centreline the usual anchor.
   */
  labelAnchor?: "centreline";
  /**
   * The Tab cursor's `{` / `}` (SPEC-circulatory §8.4, M22 EK): the step names (an edge type ID forward, or an inverse
   * label backward) one step up the branching tree, in order of preference. Down is each step flipped, in the same
   * order: `}` goes to the first structure found.
   */
  treeWalk?: { up: readonly string[] };
  /** The fields its search documents fill (M14 plan decision 4); the others stay empty. */
  searchFields: readonly SearchField[];
  /**
   * Muscle → part: a click selects the parent first, then the part (spec §5.1); `maxParts` = the most parts any parent has (one outline each).
   * `via`: the parts are the structures with a `type` edge to the parent, except edges whose meta has `except` (M12: tier rules' parts expansion).
   */
  parentOf?: { childKind: string; selection: "nested"; maxParts: number; via: { type: string; except?: string } };
  /** Tier rules (SPEC-platform §4.3; M12 plan decision 6): `t1`, `t2`, and other sets a feature asks for (`ant`). */
  tiers?: KindTiers;
  /** The values of the entries' `partType`, in order. */
  partTypes?: readonly PartTypeSpec[];
  /** Origin and insertion tints (spec §5.3), from the graph and the layer's attachment patches. */
  roles?: RolesSpec;
  /** The info panel's sections in render order (M12 plan decision 11). */
  panel?: readonly PanelSection[];
  /** Everything else in the panel. */
  chrome?: PanelChrome;
};

export type LayerDescriptor = {
  id: string;
  system: string;
  /** One URL letter, stable forever (`layers=b:on,…`). */
  code: string;
  label: string;
  /** Draw order among ghost batches (0 first). */
  ghostOrder: number;
  colour: ColourSpec;
  models: ModelSpec;
  /** The layer's content chunk (virtual module name); none for a layer whose content is in the main chunk. */
  contentChunk?: string;
  defaultSetting: LayerMode;
  depth?: DepthSpec;
  /**
   * How the other parts of a selected part's whole are drawn (M26 FH). Absent: solid, as a muscle's other heads (spec §5.1
   * rule 2). "ghost": like everything else, for a layer whose parts lie inside each other (the sclera would hide the lens).
   */
  siblings?: "ghost";
  overlays?: readonly OverlaySpec[];
  tree?: TreeSpec;
  /**
   * Search's generic words for this layer beyond its first kind's noun (M14
   * plan decision 3): words that never match alone and, next to another word,
   * keep only this layer's results. None today.
   */
  searchStopWords?: readonly string[];
  kinds: readonly KindDescriptor[];
};

export type PresetDescriptor = {
  /** Stable: the button's test ID is `layers-preset-<id>`. */
  id: string;
  label: string;
  /** Announced as "<label>: <summary>." ("Skeleton: bones only."). */
  summary: string;
  /** Mode per layer; layers not named are Off. */
  modes: Readonly<Record<string, LayerMode>>;
  /** The depth stops the preset sets, per layer with a depth control; a layer not named keeps its depth. */
  depths?: Readonly<Record<string, number>>;
  /**
   * A tree group the preset isolates after setting the modes (M17 CU; the
   * organ systems). Pressed only while that group is isolated; a preset
   * without one leaves the isolation as it is.
   */
  group?: string;
  /**
   * A body region (a coarse or fine key) the preset focuses after the modes
   * and the group (M18 DG, plan decision 11). Pressed only while that region
   * is focused; a preset without one leaves the region focus as it is.
   */
  region?: string;
  /**
   * The cross-section the preset sets last, locked to the region (M18 DG;
   * the URL's `cut=` letters; Match view has no fixed direction, so it can't
   * be a preset's). Pressed only while that section, locked, still holds; a
   * preset without one leaves the section as it is.
   */
  section?: PresetSection;
};

/** A preset's cross-section: transverse, sagittal or coronal, at 0–1 from the mode's 0 end. */
export type PresetSection = { mode: "t" | "s" | "c"; at: number; flip?: boolean };

/** What a preset's group, region and section are compared with (the store's `grp`, `reg`, `section`, `sectionLock`). */
export type PresetView = {
  grp?: string | null;
  reg?: string | null;
  section?: { mode: string; at: number; flip: boolean } | null;
  sectionLock?: boolean;
};

export type SystemDescriptor = {
  id: string;
  /** The Layers panel's group header ("Musculoskeletal"). */
  label: string;
  /** The system's relationship types (SPEC-platform §4.2; M12 plan decision 1). */
  edgeTypes?: readonly EdgeTypeDescriptor[];
  /** Layer presets, shown above the groups. */
  presets?: readonly PresetDescriptor[];
};

/**
 * The body regions (SPEC-platform §6; M13 plan decisions 4 and 5): a platform
 * feature, not a system's. Regions are graph nodes of their own kind of node;
 * a structure's membership is the `located_in` edge, computed at build time
 * from the meshes' vertices and shipped with the ID index.
 */
export type RegionsDescriptor = {
  /** The membership edge type (never derived at run time, not symmetric). */
  edgeType: EdgeTypeDescriptor;
  /** The graph node kind of a region (`GraphNode.node`). */
  node: string;
  /** The generated membership file (repo path): `npm run regions` writes it. */
  membershipFile: string;
  /** The resolved volumes (repo path), with the regions' names: `npm run regions:volumes` writes it. */
  volumesFile: string;
};

/** Keeps the literal types (`id: "muscles"`), so `LayerId` is a union the compiler checks. */
export const defineLayer = <const D extends LayerDescriptor>(d: D): D => d;
export const defineSystem = <const D extends SystemDescriptor>(d: D): D => d;
export const defineRegions = <const D extends RegionsDescriptor>(d: D): D => d;
