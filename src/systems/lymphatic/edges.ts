// The lymphatic system's edge types (SPEC-circulatory.md §7.1): none until M20 DT,
// which adds `part_of_lymphoid_organ`, `drains_lymph_from` and `lymph_adjacent_to`.
import type { EdgeTypeDescriptor } from "../../graph/types";

export const LYMPHATIC_EDGES = [] as const satisfies readonly EdgeTypeDescriptor[];
