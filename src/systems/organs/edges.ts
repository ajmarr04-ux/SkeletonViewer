// The organs system's edge types (SPEC-organs.md §6): none until M17, which adds
// the organs' relationships. Registered minimally in M16 (plan decision 1).
import type { EdgeTypeDescriptor } from "../../graph/types";

export const ORGANS_EDGES = [] as const satisfies readonly EdgeTypeDescriptor[];
