// The organs system's search fields (spec §7.2): name, common name, synonyms
// and Latin name, as the musculoskeletal structures have.
import type { SearchField } from "../types";

export const ORGAN_SEARCH = ["name", "common", "synonyms", "latin"] as const satisfies readonly SearchField[];
