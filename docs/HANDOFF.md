# Handoff — written 2026-12-02 at the end of M16 session CP

## Next session
CQ (design): register the organs system minimally, write both `build.json` (`src/systems/organs/{organs,membranes}/build.json`), build both layers, commit the models and manifests (plan step 6, decisions 1–4 and 10, CN's answer).
Done when: `check-models` passes for six files; **checkpoint: the user approves the new IDs' golden entries** (marked provisional for regions).
CR follows CQ (its anchors are organ meshes).

## State
- Last commit: M16 CP (region `admits`, anchors and structures from every layer's ID file)
- `npm run check`: passes (63 test files, 943 tests)
- Open fan-out work: none

## Waiting on the user
- Nothing from CP. Plan decisions 1–10 still built as written unless told otherwise.

## Things the next session must know
- `admits` is in place: walls, back and limb regions admit `["musculoskeletal"]` only. Once the organs are registered, CQ's provisional `npm run regions` will place organs only in head, neck, pelvis and perineum regions; organs whose vertices reach only the walls get **no region** and appear under "Not admitted" in `assets/build/REPORT-regions.md`. That is expected until CR adds the cavity regions (each `admits: ["organs"]`). `checkMembership` accepts those (a mesh with no region is fine when nothing it reaches admits it). Organ structures without a mesh that inherit nothing will fail `npm run regions` ("nothing to inherit from"): CQ may need to commit provisional membership with that noted, or wait for CR.
- The region scripts read every layer's `idsFile` (`scripts/lib/region-files.ts`), so the organs layer needs `idsFile: "content/organ-ids.json"` in its content half for anchors and membership to see it.
- Any `regions.json` edit changes `located-in.json`'s `sourceHash` line; re-run `npm run regions` and the fixture's `generate.ts` (its membership copies the hash).
- From CO: `curves` block `{ sides: 8, maxAngle: 10, cap: 10000, fillCaps: true, boundsTol: 0.0005 }` for the organs; the pancreatic ducts and oesophagus keep internal non-manifold edges (560/144/96), logged; the stomach's 78-edge window and cardia (26) / pylorus (36) rims stay open, so organs' `cleanup.holeMaxEdges` below 26.
- QUESTIONS: the next is 154.
