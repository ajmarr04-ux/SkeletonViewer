# Handoff — written 2026-11-28 at the end of M15 CC

## Next session
CD (design): `build.json` per layer (schema in `src/systems/buildSchema.ts`, the four layers' files plus the fixture's), `check-models` reading budgets from it through `LayerContent.build`, `budgets` off `ModelSpec`/`OverlaySpec`, the descriptor/`build.json` agreement test (plan step 2, decision 2). No Python change.
Done when: `check-models` output is identical before and after (save it first: `npx tsx scripts/check-models.ts > before.txt`, and the fixture's with `SKV_REGISTRY=fixture`); agreement test passes; main chunk measured (≤ 494,550 B expected).

## State
- Last commit: M15 CC (parity tool, baseline notes)
- `npm run check`: pass
- Open fan-out work: none

## Waiting on the user
none (CC reproduced the committed files, so no gate)

## Things the next session must know
- `npm run models:parity -- <dir>` compares a rebuild (`<dir>/models`, `<dir>/manifests`) with the committed files; CD/CE accept against the **committed** files. The CC baseline in `.cache/parity/m14/` is gone after this container.
- A rebuild never writes to `public/models/` or `assets/build/`: use `--manifest`/`--manifest-dir` and `OUT=` (recipe in CC's notes). Bones 47 s, soft 426 s, run in the background.
- AO noise is expected on `ethmoid_bone` and the two `extensor_digitorum_longus_tendon_*` (≤ 0.031); the manifests' cleanup hole lists come out in a different order. Neither is gated.
- `manifestFile(layer)` (`scripts/lib/model-checks.ts`) names the manifests; use it rather than a path.
- Main chunk 494,550 B (budget 500.1 kB). QUESTIONS: the next is 140. Kill stale `vite preview` servers before Playwright.
