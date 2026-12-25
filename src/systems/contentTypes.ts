// The authoring half of a layer descriptor (M11 plan decision 2): what the
// content scripts, the content compiler and the Vite plugins need to read and
// check a layer's files. Imports zod, so only `registry.content.ts` and the
// layers' `content.ts` files import this; never the main chunk.

import type { z } from "zod";
import type { BodyWords } from "../content/entryLength";
import type { Edge, GraphNode } from "../graph/types";
import type { Patch } from "./types";

/**
 * What an edge source or rule may read (M12 plan decision 1): the authoring
 * JSON files, every structure's kind, the front matter compiled in this run
 * (by ID, all layers given) and every node ID.
 */
export type GraphContext = {
  readJson: (rel: string) => unknown;
  kindOf: (id: string) => string | undefined;
  fm: Readonly<Record<string, unknown>>;
  nodes: readonly string[];
};

/** Derived edges (spec §4.4): the edges so far → new ones. */
export type GraphRule = (edges: readonly Edge[], ctx: GraphContext) => readonly Edge[];

/** A row of a lazy layer's generated ID table (`idsFile`, e.g. content/soft-ids.json). */
export type IdRow = {
  id: string;
  name: string;
  latin: string | null;
  kind: string;
  layer: string;
  side: "left" | "right" | "midline";
  group: string[];
  meshAvailable: boolean;
  parent?: string | null;
  partType?: string;
  parts?: string[];
  alsoServes?: string[];
  inconstant?: boolean;
  /** A heart leaflet's valve (M21 DX). */
  valve?: string;
  /** A major vessel: a full content entry (M21 DX, SPEC-circulatory §6.2). */
  major?: boolean;
};

/**
 * What a kind's cross-file check may read (M12 plan decision 13): the file's
 * place in messages, its ID table row, every row, and the vocabularies the
 * validator has already read. `ref` is the common reference check (the ID
 * exists and isn't on the other side), as error lines.
 */
export type EntryCheck = {
  where: string;
  entry: IdRow;
  row: (id: string) => IdRow | undefined;
  known: (id: string) => boolean;
  ref: (field: string, id: string) => string[];
  /** A joint of articulations.json or joints.json. */
  isJoint: (id: string) => boolean;
  /** A body region key (fine or coarse), for a field whose edge type has `toRegion` (M20 DT). */
  isRegion: (key: string) => boolean;
  /** Is the ID an eager-layer structure (those have landmarks)? */
  eager: (id: string) => boolean;
  /** The landmark IDs of an eager structure's content file; undefined when it has none. */
  landmarksOf: (id: string) => ReadonlySet<string> | undefined;
  /** content/movements.json's movements (empty when that file didn't parse). */
  movements: ReadonlySet<string>;
  /** content/QUESTIONS.md. */
  questions: string;
};

/** What a layer's checks across its entries may read (M12 plan decision 13). */
export type LayerCheck = {
  /** Every row of the lazy layers' ID tables. */
  rows: readonly IdRow[];
  /** Parsed front matter by ID (valid files only, every lazy layer). */
  parsed: ReadonlyMap<string, unknown>;
  /** Missing files (and the rules that need them) are counted, not failed (M8 plan decision 10). */
  allowMissing: boolean;
  opposite: (id: string) => string | null;
  /** The validator's input by name (the vocabulary files it was given, e.g. `muscleHierarchy`). */
  input: Readonly<Record<string, unknown>>;
};

/** A kind's front matter schema and summary length (spec §4; M8 plan decision 5). */
export type KindContent = {
  schema: z.ZodType;
  /**
   * Words in the summary (the body below the front matter): one range, or (M20 DQ, SPEC-circulatory §6.1) a range
   * per entry length, `{ full, brief }`; then each file declares `entry: full | brief` (its schema must allow the
   * field) and is held to that range (`summaryLengthErrors`, `src/content/entryLength.ts`).
   */
  bodyWords: BodyWords;
  /** The edges one entry's front matter declares (spec §4.1; parsed by `schema` first). */
  edges?: (fm: never) => readonly Edge[];
  /** Cross-file checks of one entry (parsed by `schema` first), as error lines (M12 plan decision 13). */
  validate?: (fm: never, ctx: EntryCheck) => readonly string[];
};

export type LayerContent = {
  /** `content/<folder>/<id>.md`. */
  folder: string;
  /** The layer's build configuration (`build.json`, `src/systems/buildSchema.ts`; M15 plan decision 2), relative to the repository root. */
  build: string;
  /** The layer's search index, a lazy chunk of its own (virtual module name; M14 plan decision 4): `virtual:skeleton-search-<layer>`. */
  searchChunk: string;
  /** One entry per kind of the layer's descriptor (checked by tests/registry.test.ts). */
  kinds: Readonly<Record<string, KindContent>>;
  /**
   * The milestone that writes the layer's content files, while none exist yet
   * (M16 CQ: a system registered for its geometry before its content). Missing
   * files are then a warning, not an error; remove it once they are written.
   */
  contentPending?: string;
  /** A lazy layer's generated ID table (`[{ id, name, kind, layer, side, meshAvailable, … }]`, relative to the repository root); entries of other layers in the same file are left to those layers. */
  idsFile?: string;
  /** The layer's depth table (`content/…`: side-free ID → depth), for a layer whose descriptor has `depth`. */
  depthFile?: string;
  /** Rules for derived edges, run after every extracted edge (M12 plan decision 4). */
  rules?: readonly GraphRule[];
  /** The content chunk's derived lists (`SoftDerived`), read off the compiled edges for this layer's IDs; the layers with none ship `derived: null`. */
  derivedLists?: (edges: readonly Edge[], ids: readonly string[]) => unknown;
  /** Checks across the layer's entries (and its vocabulary files), as error lines; run after every file is parsed. */
  validate?: (ctx: LayerCheck) => readonly string[];
  /** As `validate`, but what it returns is printed as warnings: work that waits for a later milestone (M25 EW). */
  warn?: (ctx: LayerCheck) => readonly string[];
  /**
   * Side-free keys of left/right twins whose anatomy differs, so both files are written by hand (M17 CY: the right
   * lung has three lobes, the right main bronchus is shorter and steeper). `content:mirror` skips them and the
   * mirror check doesn't apply; both sides must exist in the ID table.
   */
  handWrittenTwins?: readonly string[];
  /** Side-free keys the layer's rules name (allow-lists); each must be in its ID table. */
  listedKeys?: readonly string[];
  /** The attachment patches its overlay draws (M9 plan decision 6), shipped in the layer's content chunk for the tints (M12 plan decision 8). */
  patches?: (readJson: (rel: string) => unknown) => Record<string, Patch>;
  /**
   * The colour table of a layer whose descriptor has `colour.mode: "per-structure"` (M20 DN; repository path, a
   * `ColourTable`, `src/content/structureColours.ts`): resolved over the layer's ID table and shipped in its content
   * chunk as `colours`.
   */
  colours?: string;
  /**
   * What covers each buried structure of a layer with a depth control (M26 FH; repository path, a `PeelFile`,
   * `src/content/peel.ts`), shipped in its content chunk as `peel`: the panel's "Inside: Pons. Peel to see".
   */
  peel?: string;
};

/** A system's authoring half: edges from files that aren't one structure's front matter, the non-structure nodes, rules across its layers. */
export type SystemContent = {
  id: string;
  /** Each source names its file, for the error messages. */
  sources?: (ctx: GraphContext) => readonly { where: string; edges: readonly Edge[] }[];
  nodes?: (ctx: GraphContext) => readonly GraphNode[];
  /** Run after every layer's rules. */
  rules?: readonly GraphRule[];
  /** Neighbours from geometry (SPEC-organs §6.3, M17 CV): what `npm run adjacency` measures for this system. */
  adjacency?: AdjacencySpec;
};

/**
 * `npm run adjacency` for one system (M17 plan decision 6). Every structure
 * with a mesh in a `sources` layer is measured against every structure with a
 * mesh in every `targets` layer (default every layer), on the committed
 * high-LOD models.
 */
export type AdjacencyTarget = string | { layer: string; kinds?: readonly string[]; ids?: readonly string[] };
export type AdjacencySpec = {
  /** The layers whose structures are measured (layer IDs of this system). */
  sources: readonly string[];
  /**
   * The layers measured against (layer IDs of any system; default every
   * registered layer). M20 DS: the organs name the layers they were measured
   * against in M17, so registering a layer (the lymph nodes) doesn't change
   * their edges; whether they measure against it is decided with that
   * system's own adjacency (M20 DT). A target may be a layer's structures of
   * some kinds, or by ID (M26 FI: the nerves' ganglia, the eye's muscles).
   */
  targets?: readonly AdjacencyTarget[];
  /** The generated edge file, the report and the hand overrides (repository paths). */
  out: string;
  report: string;
  overrides: string;
  /** Within this distance (metres; default 0.004)… */
  distance?: number;
  /** …of at least this share of the samples (default 0.05)… */
  share?: number;
  /** …of at most this many evenly strided vertices per source structure (default 4,000). */
  samples?: number;
  /**
   * The report's sanity checks: each ID of `a` (a structure without a mesh is
   * read as its parts) should have a neighbour among `b`. `absent`: the pair
   * can't be measured, with why (a structure that isn't built). A missing pair
   * is reported, and goes to content/QUESTIONS.md (`question`), never to an
   * override from memory.
   */
  checks?: readonly { label: string; a: readonly string[]; b: readonly string[]; absent?: string; question?: number }[];
};

export const defineLayerContent = <const D extends LayerContent>(d: D): D => d;
export const defineSystemContent = <const D extends SystemContent>(d: D): D => d;
