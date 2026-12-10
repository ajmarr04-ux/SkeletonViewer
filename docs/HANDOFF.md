# Handoff: written 2026-12-10 at the end of M20 DS

## Next session
DT (design): the lymphatic descriptors (layer, kinds, colour, tree, search, panels with the Inconstant badge), edge types (`part_of_lymphoid_organ`, `drains_lymph_from`, `lymph_adjacent_to`), region-target edges, tier rules, adjacency (stomach ↔ spleen) (`SPEC-circulatory.md` §3, §7.1–7.2, §9).
Done when: colour-vision passes; adjacency finds stomach ↔ spleen (closes QUESTIONS 155); region-target edge test (plan `docs/PLAN-milestone-20.md`).

## State
- DS done: the audit (`assets/audit/REPORT-lymph.md`), the mapping (`content/lymph-ids.json`, 164 IDs; `assets/mapping/lymph-to-id.json`), the build (`public/models/lymph-{high,low}.glb`, 69,902 and 24,920 triangles), the minimal registration (system `lymphatic`, layer `lymph_nodes`, code `y`, placeholder kinds, `contentPending: "M20 DU"`), `AdjacencySpec.targets`. See the plan's DS notes.
- `npm run check`: everything passes except the goldens (`tests/golden.test.ts`, and `tests/graphTiers.test.ts` "covers every ID the golden holds"), which wait for the user's approval of the new IDs' entries. All differences are additive, and no existing ID's entry changed (the DS notes list them).
- QUESTIONS: 1–161; the next is 162. 160 is the nested node sub-groups; 161 is the lymph structures placed in the wrong region by the thoracic boxes.
- Main chunk 507.9 kB (cap 519.7).
- `deploy/pages.json`: `current` 20; `m19` frozen at `f269971`.

## Waiting on the user
- **Approve the new golden entries** (164 lymphatic IDs in tiers, panels and regions; the "diaphragm" search; `lymph_nodes: "off"` in every URL state; the new tree root). On approval: `npm run golden -- --write --force`, then `npm run check`, then commit. Otherwise DT starts by doing it.
- QUESTIONS 161 (the region misplacements): (a) per-ID overrides for lymph structures, (b) refit the thoracic boxes (a golden change for organs), (c) accept until DT (the default).
- QUESTIONS 160 (default: separate IDs).

## Things the next session must know
- The goldens are rewritten again in DT/DV once the real kinds, tiers and panels replace the placeholders.
- The lymph node kind (DT) uses `bodyWords: { full: { min: 40, max: 80 }, brief: { min: 12, max: 35 } }`, `entry: entryField` in its schema, and Functions marked `fullOnly`.
- `lymph_adjacent_to` is the lymph nodes' own adjacency (sources: `lymph_nodes`). The organs' `targets` exclude it on purpose, so the organs' `adjacent_to` stays as it was; DT decides whether that holds.
- The layer's file stem is `lymph` (no `_` allowed); every tool reads it through `fileStem`.
