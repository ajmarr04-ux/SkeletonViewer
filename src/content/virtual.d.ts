declare module "virtual:skeleton-content" {
  const content: import("./compile").CompiledContent;
  export default content;
  /** The edges between the eager layer and the lazy ones its panels read (M12 BD). */
  export const edges: import("../graph/codec").EdgeWire;
}
declare module "virtual:skeleton-search-importers" {
  /** One loader per layer, in registry order: its search index chunk (its content half's `searchChunk`; M14 plan decision 4). */
  const importers: Readonly<Record<string, () => Promise<{ default: import("./search").SearchData }>>>;
  export default importers;
}
declare module "virtual:skeleton-centreline-importers" {
  /** One loader per layer with curve-built structures: its packed centreline samples (scripts/lib/centreline-plugin.ts; M22 EK). */
  const importers: Readonly<Record<string, () => Promise<{ default: import("../scene/centrelineCodec").PackedCentrelines }>>>;
  export default importers;
}
declare module "virtual:skeleton-attribution" {
  const html: string;
  export default html;
}
declare module "virtual:skeleton-model-versions" {
  /** File stem (`muscles-high`) → content hash (scripts/lib/model-versions-plugin.ts). */
  const versions: Record<string, string>;
  export default versions;
  /** File stem → size in bytes. */
  export const sizes: Record<string, number>;
}
declare module "virtual:skeleton-index" {
  /** The always-loaded ID index's lazy half: the lazy layers' trimmed entries and the joint nodes, packed (scripts/lib/index-plugin.ts, src/content/indexCodec.ts; M12 plan decision 7). */
  const data: import("./indexCodec").PackedIndex;
  export default data;
  /** The body regions and every structure's `located_in` (src/regions/codec.ts; M13 plan decision 5). */
  export const regions: import("../regions/codec").PackedRegions;
}
declare module "virtual:skeleton-region-map" {
  /** The region picker's body maps (surface front and back; inside front and back when a region doesn't admit the eager system, M16 CR) and each region's box (src/regions/bodyMap.ts; M13 plan decision 8). Lazy: the picker's chunk only. */
  const map: import("../regions/bodyMap").BodyMap;
  export default map;
}
declare module "virtual:skeleton-chunks" {
  /** The chunked layers' chunk table (src/regions/chunks.ts, scripts/lib/index-plugin.ts; M13 plan decision 9): `{}` when no layer is chunked. Lazy: the layer chunk only. */
  const table: import("../regions/chunks").ChunkTable;
  export default table;
}
declare module "virtual:skeleton-graph" {
  /** The eager layer's edges, for the main chunk (scripts/lib/content-plugin.ts, src/graph/codec.ts; M12 plan decision 3). */
  const edges: import("../graph/codec").EdgeWire;
  export default edges;
}
declare module "virtual:skeleton-soft-content-*" {
  /** A lazy layer's content chunk, its descriptor's `contentChunk`: content/<folder>/*.md compiled (src/content/softCompile.ts; M8 plan decision 11). */
  const content: import("./softCompile").SoftLayerContent;
  export default content;
}
declare module "virtual:skeleton-layer-importers" {
  /** Layer → its content chunk's `import()`, generated from the registry (scripts/lib/content-plugin.ts, M11 AV); none for a layer without a `contentChunk`. */
  const importers: Partial<Record<import("../systems/registry").LazyLayerId, () => Promise<{ default: import("./softCompile").SoftLayerContent }>>>;
  export default importers;
}
declare module "virtual:skeleton-tree-importers" {
  /** System → its tree chunk's `import()` (`virtual:skeleton-tree-<system>`: that system's lazy roots and sets, src/tree/; M14 plan decision 6), generated from the registry. */
  const importers: Partial<Record<string, () => Promise<{ default: import("../tree/types").SoftTreeData }>>>;
  export default importers;
}
