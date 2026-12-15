// The cardiovascular system's edge types (SPEC-circulatory.md §7.1): none until
// M22, which adds the heart's parts, branching and supply.
import type { EdgeTypeDescriptor } from "../../graph/types";

export const CARDIOVASCULAR_EDGES = [] as const satisfies readonly EdgeTypeDescriptor[];
