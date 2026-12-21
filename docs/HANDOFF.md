# Handoff: written 2026-12-21 after M23 EO

## Waiting on the user
- **QUESTIONS 196** (new, EO): the pulmonary trunk, the basilar venous plexus and the cavernous sinuses are open-ended meshes, so an oblique cut can look out through their ends. Default (a): leave them open, as the heart's shells (QUESTIONS 182). Option (b): a vessel rebuild with `holeMaxEdges: 48`. Pictures in `docs/batches/EO/`.
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking. It does **not** cover EM's entries.

## Next session
**EP** (design): `STATUS.md` (§1–§3 counts, §9 panels, §12 measurements, §13 differences from `SPEC-circulatory.md`, §14) and `docs/ADDING-A-SYSTEM.md` (the plan's gap list, plus the cross-system panel sections (EM) and the sidebar row identity (EN)) (`docs/PLAN-milestone-23.md`).

## State
- EO done: `cutInside` / `cutInsidePoints` (`src/state/section.ts`, debug `__viewer.cutInside(id, n)`), `cutPoints` in `tests/e2e/sectionCheck.ts`, `tests/e2e/heart-section.spec.ts` (the four chambers in every mode, the whole heart, the great vessels sagittal, coronal and Match view). The hole report gives each layer's hole cap and says when a hole under the cap stayed open because the fill made no faces for it (plan EO notes). Main chunk 515.9 kB.
- EN done: axe, keyboard and announcement e2e for the new states; sidebar row identity (`rowIdent`).
- EM done: 210 `panels.json` entries approved and written; `src/systems/cardiovascular/supply.ts`; `edgeTypeShipLayers` widened.
- QUESTIONS: 1–196, the next is 197.

## Things the next session must know
- `STATUS.md` §8 (cross-sections) still says "45 structures" have open edges; the report now says 54, with the heart and vessels. EP should take the figures from `assets/build/REPORT-sections.md`.
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- A layer whose panels read another system's `shipsWithOwnSystem` type gets those edges in its chunk (EM).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
