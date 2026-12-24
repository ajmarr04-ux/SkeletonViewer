// "Nerve supply" on the muscles' and muscle parts' panels (SPEC-nervous.md D9;
// M25 FB) and, by the user's answer to QUESTIONS 215, the organs', organ parts',
// ducts', glands' and teeth's: the inverse of the nerves' `innervates`, left out while empty. On a
// muscle it stands right after the free-text Innervation, which stays because it holds the
// spinal segments; `supplyAgrees` (./supplyRule.ts) keeps the two from
// contradicting each other. A part shows only the nerves that name it, as with
// its vessels. Panels only: no other system's tier follows the type.
//
// Each reading layer's chunk is sent the edges it reads (`edgeTypeShipLayers`;
// the eager layer's its content chunk), so the section fills with the nerves Off. Data only (main chunk).
import type { PanelSection } from "../types";

export const NERVE_SUPPLY = { title: "Nerve supply", testId: "nerve-supply", render: "links", edges: "innervated by", order: "name", omitEmpty: true } as const satisfies PanelSection;
