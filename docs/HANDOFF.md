# Handoff: written 2026-12-22 after M23 EP

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186.
- Should a lymphoid organ's tier 2 show the vessels that supply or drain it, as `SPEC-circulatory.md` §7.2 asks? It was left out of M22 and changes lymphatic goldens (the spleen, thymus and tonsils). Default: leave it as a recorded difference (`STATUS.md` §13, §14).

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking. It does **not** cover lymphatic IDs.

## Next session
**EPA** (design): bring the main chunk from 523.2 kB back under 519.7 kB (`SPEC-circulatory.md` §2.4: compact the ID index's wire format first, generic and tested; don't raise the ceiling), and add a check that fails when the limit is passed. Start from `src/content/indexCodec.ts` and `scripts/lib/index-plugin.ts`; the index data is about 31 kB gzipped. Then **EQ** (`docs/HANDOVER-M23.md`, wrap-up).

## State
- EP done: `STATUS.md` and `docs/ADDING-A-SYSTEM.md` cover M20–M23 (plan EP notes).
- The outline patches on cut faces are fixed (`outlineSectionOffset`, plan EO notes).
- EM, EN, EO done; QUESTIONS 196 answered and built.
- QUESTIONS: 1–196, the next is 197.

## Things the next session must know
- **Measure the main chunk** with `gzip -9` over every script `dist/index.html` names (`index` **and** `registry`). Vite's printed size of `index` leaves `registry` out; that is how M22 and M23 recorded about 515 kB.
- A heart part selected alone still draws its sibling parts (the whole's view); a test that needs one part alone hides the others (`hid=`).
- A layer whose panels read another system's `shipsWithOwnSystem` type gets those edges in its chunk (EM).
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Playwright's web server rebuilds `dist/` when nothing is on port 4173, so to test another build, serve it yourself and check that the old server has really stopped (stop vite's own process, not the `npx` around it).
- Run `bash scripts/setup-blender.sh` first.
