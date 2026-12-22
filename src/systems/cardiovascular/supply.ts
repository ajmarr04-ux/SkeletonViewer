// "Blood supply" and "Venous drainage" on other systems' panels
// (SPEC-circulatory.md §7.3; M23 EM): the inverse of the vessels' `supplies`
// and `drains_blood_from`, each left out while empty. The organ, muscle and
// bone kinds and the ligaments (the user's answer to QUESTIONS 195) list them
// in their `panel` (after their relationship sections, before Functions and
// the clinical note; plan decisions 1 and 3). Panels only:
// no tier rule of those kinds follows these types (§7.3).
//
// A layer whose panels read a type is sent that type's edges in its own chunk
// (`edgeTypeShipLayers`; the eager layer's in its content chunk), so the
// sections fill with the vessel layers Off. Data only (main chunk).
import type { PanelSection } from "../types";

export const BLOOD_SUPPLY = { title: "Blood supply", testId: "blood-supply", render: "links", edges: "supplied by", order: "name", omitEmpty: true } as const satisfies PanelSection;
export const VENOUS_DRAINAGE = { title: "Venous drainage", testId: "venous-drainage", render: "links", edges: "drained by", order: "name", omitEmpty: true } as const satisfies PanelSection;
