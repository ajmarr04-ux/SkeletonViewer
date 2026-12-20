// The cardiovascular system's search fields: name, common name, synonyms (the
// aorta, venae cavae, jugular, carotid, saphenous and portal terms, M22 EI) and
// Latin name, as every other system's structures have.
import type { SearchField } from "../types";

export const CARDIOVASCULAR_SEARCH = ["name", "common", "synonyms", "latin"] as const satisfies readonly SearchField[];
