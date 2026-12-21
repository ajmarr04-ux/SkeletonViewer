# Handoff: written 2026-12-21 after the M23 handover

## Waiting on the user
- With defaults, QUESTIONS 194, 193, 192, 191, 189, 187, 186.

**Standing approval (2026-12-18):** golden changes confined to cardiovascular IDs and caused by cardiovascular content or descriptors may be written without asking. It does **not** cover M23's supply and drainage sections, which change other systems' panel entries: EM lists them for the user's approval.

## Next session
**EM** (design): "Blood supply" and "Venous drainage" panel sections on the organ, muscle and bone kinds (`docs/PLAN-milestone-23.md`, row EM and decisions 1–4).
- Inverse `supplies` / `drains_blood_from`, hidden when empty, no tier change.
- Count and list every changed `panels.json` entry by kind; QUESTIONS 195 for which kinds get the sections (default in decision 1).
- Stop for the user's approval before `npm run golden -- --write --force`.
- Measure the main chunk (514.8 kB at M22, ≤ 519.7 kB).

## State
- M22 merged (#47, `61468b1`) and frozen; `/m22/` live. `current` 23.
- A first count from the vessels' front matter: about 230 structures supplied or drained (about 160 muscles, 40 organs, 13 bones, a few others).
- QUESTIONS: 1–194, the next is 195.

## Things the next session must know
- The multi-outline relies on `gl_VertexID` being the index value under `drawElements` and on a BatchedMesh's vertices being contiguous per geometry (three 0.187). Re-check it if three is upgraded.
- A no-mesh vessel whose neighbours change moves region: re-run `npm run regions` and `npm run docs:tables` before `npm run check`.
- Run `bash scripts/setup-blender.sh` first.
