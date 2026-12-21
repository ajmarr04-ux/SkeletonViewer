# Handoff: written 2026-12-21 after M23 EN

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking. It does **not** cover EM's entries.

## Next session
**EO** (routine): sections through the heart and great vessels (each mode, the cut faces and picking on them); the hole report updated for the cardiovascular layers (`docs/PLAN-milestone-23.md`).

## State
- EN done: axe, keyboard and announcement e2e for the lymphatic and cardiovascular states; the sidebar's rows now have an identity (`rowIdent`) because the heart root and the heart share the key `heart` (plan EN notes).
- EM done: 210 `panels.json` entries approved and written (bones, teeth, muscles, parts, the cruciate ligaments, organs, organ parts, glands; QUESTIONS 195 answered). `src/systems/cardiovascular/supply.ts`, the bones', muscles', ligaments' and organs' panel lists, `edgeTypeShipLayers` widened to the layers whose panels read a type (registry), `tests/supplyPanels.test.ts`. Main chunk 514.8 kB.
- QUESTIONS: 1–195, the next is 196.

## Things the next session must know
- A layer whose panels read another system's `shipsWithOwnSystem` type now gets those edges in its chunk (EM). Adding such a section to a kind changes that layer's chunk.
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
