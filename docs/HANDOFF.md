# Handoff: written 2026-12-21 at the end of M22 EK

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186, 180.
- QUESTIONS 180 (the heart's colour: keep `#d2603c`, or go back to `#803020` now that the swatch ring exists) is EL's first step.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking, until the end of the cardiovascular work (the exact wording is in the plan's "Nothing else changes"). Count and list them in the session notes, and stop for the user if any other system's entry changes.

## Next session
**EL** (routine): the milestone's wrap-up (plan row EL).
- Heart colour (QUESTIONS 180, plan decision 4) and the colour-vision test (`tests/colourVision.test.ts`).
- The worst-case draw-call measurement (§10): every layer On, a muscle at tier 2 with antagonists, a section, and an artery at tier 2; under 20, and the aorta's tier 2 drawn inside it.
- The main chunk (EK: 514.2 kB gzipped, ≤ 519.7 kB).
- `npm run check` in a fresh clone; the full Playwright run; exit criteria ticked; the PR, merge and `/m22/` (then the M23 handover).
- The plan's still-open exit criterion "Edge types, tier rules, the heart's adjacency" was done in ED (check and tick it).

## State
- EK done: thin-structure interaction for every curve-built structure (picking along the centreline, hover brightening, centreline labels, `{` / `}`, section caps on the aorta and venae cavae). The centrelines ship as one lazy chunk per layer. No golden changed; `npm run check` passes.
- Quick hide done (QH-1 to QH-3).
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- `{` / `}` move the Tab cursor when there is one, else the selection (EK notes).
- Hover on a tube adds one draw call, the existing hover outline; the brightening itself is a colour.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
