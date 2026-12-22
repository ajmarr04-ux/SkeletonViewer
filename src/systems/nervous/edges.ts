// The nervous system's edge types (SPEC-nervous.md §5.1): none until M25, which
// adds the nerves' branching, origins and supply.
import type { EdgeTypeDescriptor } from "../../graph/types";

export const NERVOUS_EDGES = [] as const satisfies readonly EdgeTypeDescriptor[];
