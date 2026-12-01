# Handoff — written 2026-12-01 at the end of M16 planning

## Next session
CL (design): the organ audit additions (overlaps, curves, sides) by one committed script → `assets/audit/REPORT-organs.md`; delete `.claude/agents/mesh-auditor.md` and `verifier.md`.
Done when: `assets/audit/organs.json` and `REPORT-organs.md` committed; `npm run audit-organs` works; `npm run check` passes.

## State
- Last commit: M16 planning (`SPEC-organs.md` added, `current` 16, `docs/PLAN-milestone-16.md`)
- `npm run check`: unchanged since M15 (docs and config only)
- Open fan-out work: none (no subagents planned in M16)

## Waiting on the user
- Plan decisions 1–10 in `docs/PLAN-milestone-16.md`, especially 1 (register the organs in M16), 2 (golden approvals), 3 (codes `o`/`p`) and 6 (salivary glands, mouth, epiglottis, nasal mucosa, caecum). Sessions build them as written unless told otherwise.

## Things the next session must know
- Run `bash scripts/setup-blender.sh` first. Collection is `8: Visceral systems`; the M10 rows are in `assets/audit/body-systems.json`.
- The script lives in `src/systems/organs/mapping/` (registry isolation: nothing organ-specific outside `src/systems/organs/**`).
- QUESTIONS: the next is 141.
- The planning session's attempt to delete the two agent files was refused by the tool permissions; CL does it (or the user).
