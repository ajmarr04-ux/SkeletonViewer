// The nervous system's search fields: name, common name, synonyms (the cranial
// nerves' numbers, funny bone, peroneal…, M25 EZ) and Latin name, as every other
// system's structures have.
import type { SearchField } from "../types";

export const NERVOUS_SEARCH = ["name", "common", "synonyms", "latin"] as const satisfies readonly SearchField[];
