// The lymphatic system's search fields: name, common name, synonyms and Latin
// name, as every other system's structures have.
import type { SearchField } from "../types";

export const LYMPH_SEARCH = ["name", "common", "synonyms", "latin"] as const satisfies readonly SearchField[];
