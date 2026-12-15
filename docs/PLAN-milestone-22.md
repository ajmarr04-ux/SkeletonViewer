# Milestone 22 Plan: Cardiovascular relationships, content and interaction (SPEC-circulatory M22), plus Quick hide

Source of truth: `SPEC-circulatory.md` (M20–M23), §11 M22, with §6, §7.1–7.2, §8, §9 and §10. Quick hide is `SPEC-quick-hide.md`, an add-on the user scheduled into this milestone as its own session group. The steps follow `docs/ADDING-A-SYSTEM.md`; note every gap it has (M23 fixes the doc).

`SPEC-circulatory.md` wins over the earlier specs where they conflict. `CLAUDE.md`'s ground rules and `docs/WORKFLOW_NEW.md` still apply. QUESTIONS continue at **186**.

Subagents: content-writer batches for the vessels (EF–EI, waves of at most 3), as in M20 DU. Everything else runs in the main session.

## Goal

The cardiovascular system made usable: relationships, content, panels, tree, search and presets. Also the generic interaction that thin structures need, and the Quick hide add-on.

- **Relationships (§7.1–7.2):**
  - the 9 cardiovascular edge types;
  - the front-matter schemas for `heart`, `heart_part`, `artery` and `vein`, with their extractors and cross-file checks;
  - the heart layer as an adjacency source (`heart_adjacent_to`; arteries and veins are not, the user's decision);
  - tier rules with their wording ("Show branches" / "Show territory", "Show tributaries" / "Show drainage area").
- **Content (§6):**
  - link seeds from the geometry (`vessel-parents.json`, the centrelines) for the writers;
  - the heart and its parts written in the main session;
  - the vessels in a pilot, then waves: full entries for the 173 `major`, brief for the rest;
  - right sides mirrored;
  - synonyms (aorta, vena cava, jugular, carotid, saphenous, portal vein);
  - `contentPending` removed.
- **Panels, tree, search, presets:**
  - the tree groups arteries and veins by region, then by trunk, and the heart by chambers and valves;
  - six presets: "Heart", "Heart and great vessels", "Arteries of the upper limb (left/right)" and "Arteries of the lower limb (left/right)".
- **Thin structures (§8, generic):**
  - centreline picking tolerance (8 px mouse, 20 px touch);
  - hover brightening as a tint;
  - `labelAnchor: "centreline"`;
  - `{` / `}` tree-walk keys, announced;
  - section caps confirmed on the aorta and venae cavae;
  - tested on the organs' ducts as well.
- **Quick hide (`SPEC-quick-hide.md`):**
  - Shift+click to hide;
  - the structure menu (right-click, long press, Shift+F10);
  - hide undo/redo;
  - the hidden list.
- **Heart colour and colour vision (§9).** The worst-case draw-call measurement (§10).

**Nothing else changes:**
- Existing goldens stay identical, apart from the cardiovascular IDs' own entries as their content arrives. Every changed entry is listed for the user's approval.
- Quick hide changes no golden.
- No regression with the new layers Off.
- The main chunk stays ≤ 519.7 kB (§2.4). It was 515.1 kB at M21. The tree-walk and menu code is small, but measure it in EK and QH.

## Progress

| Session | Kind | Serial task (one sentence) | Fan-out | Inputs | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| (handover) | routine | Freeze `m21` at the #46 merge (`a06759f`), `current` 22, this plan | none | the user (`/m21/` live) | `m21` frozen, plan written | **Done** (2026-12-15) |
| ED | design | The cardiovascular edge types, front-matter schemas, extractors and cross-file checks; the heart as adjacency source; tier rules and wording (kinds stay `contentPending`) | none | §7.1, §7.2, `src/systems/organs/` and `lymphatic/` as models | unit tests on fixtures of front matter; `npm run adjacency` measures `heart_adjacent_to`; tier tests on synthetic edges | Not started |
| EE | design | Link seeds (`scripts/vessels/seed-links.ts` → `assets/build/vessel-link-seeds.json`) from `vessel-parents.json` and the centrelines; the writer brief and item lists in `docs/batches/`; the heart's 21 entries written in the main session | none | §6, `assets/mapping/vessel-parents.json` | seeds reported (each a suggestion, never copied blindly); brief and items committed; heart entries validate | Not started |
| EF | routine | Vessel pilot batch (one region, full and brief entries), checked in full, brief fixed, tokens recorded | 1 content-writer | EE's brief | pilot validates; brief amended | Not started |
| EG–EI | routine | Vessel waves (≤ 3 batches each, about 8 batches in all: left and midline, 111 full and 226 brief), then the mirror, synonyms, `contentPending` removed, goldens listed for the user's approval | ≤ 3 content-writers per wave | EF's brief | `validate-content` passes; every left and midline vessel written; goldens approved and written | Not started |
| EJ | design | Panels, tree, search and the six presets for the cardiovascular kinds | none | §6, §11 M22 | panel and tree tests; presets in `tests/layers.test.ts`; goldens listed and approved | Not started |
| QH-1 | routine | Quick hide: Shift+click to hide, the hide undo/redo stack (Ctrl+Z / Ctrl+Shift+Z, 50 steps), its toast and announcements | none | `SPEC-quick-hide.md` | unit and e2e tests; no golden changes; existing gestures unchanged | Not started |
| QH-2 | routine | Quick hide: the structure menu (right-click, 500 ms long press, Shift+F10) | none | `SPEC-quick-hide.md` | e2e on mouse, touch and keyboard; axe-core on the menu | Not started |
| QH-3 | routine | Quick hide: the hidden list, the optional compact `hz=` URL, docs (STATUS, CLAUDE.md) | none | `SPEC-quick-hide.md` | e2e; URL round trip; docs updated | Not started |
| EK | design | Thin-structure interaction (§8): centreline picking tolerance, hover brightening, `labelAnchor: "centreline"`, `{` / `}` tree walk, section caps on the aorta and venae cavae | none | §8, the centreline files (M21 DW) | unit and e2e tests, also on the organs' ducts; draw calls unchanged | Not started |
| EL | routine | Heart colour (QUESTIONS 180), colour-vision test; the worst-case draw-call measurement; wrap-up, `/m22/` | none | §9, §10 | colour-vision test passes; worst case < 20 draw calls; exit criteria ticked | Not started |

## Exit criteria

- [ ] Edge types, tier rules, the heart's adjacency.
- [ ] Link seeds; content written (pilot, then waves); validation; synonyms (aorta, vena cava, jugular, carotid, saphenous, portal vein).
- [ ] Panels, tree (arteries and veins grouped by region, then by trunk; the heart by chambers and valves), search, presets ("Heart", "Heart and great vessels", "Arteries of the upper limb (left/right)", and the same for the lower limb).
- [ ] Thin-structure interaction (§8): picking tolerance, hover brightening, centreline labels, tree-walk keys.
- [ ] Quick hide (`SPEC-quick-hide.md`): Shift+click, the structure menu, hide undo/redo, the hidden list; no golden changes.
- [ ] Heart colour; colour-vision test.
- [ ] The worst-case draw-call measurement (every layer On, a muscle at tier 2 with antagonists, a section, an artery at tier 2): under 20, and the aorta's tier 2 renders inside it.
- [ ] Main chunk ≤ 519.7 kB.
- [ ] `npm run check` passes in a fresh clone; the full Playwright run passes.
- [ ] **Hosted copy is live and linked below**: `/m22/`: https://ajmarr04-ux.github.io/SkeletonViewer/m22/

## Decisions

1. **The kinds stay `contentPending` until their content is done.** The placeholder panels stay until then.
2. **`branchOf` / `tributaryOf` come from the seeds and are confirmed by the writer.** The seeds are `vessel-parents.json` and the centreline ends that meet. A writer never copies them blindly, and a doubtful link goes in QUESTIONS.
3. **Arteries and veins are not adjacency sources** (the user's decision, §7.1). Their links are written.
4. **Heart colour:** `#d2603c` stays unless the user picks otherwise in EL. QUESTIONS 180 asks whether to go back to `#803020` now that the swatch ring exists.
5. **The limb presets focus the region** (`PresetDescriptor.region`) and isolate the arteries' tree group.
6. **Quick hide is generic** (it names no layer or kind) and has its own commits. It changes no golden; if it would, stop and ask.
7. **Key choice:** `{` / `}` walk the branching tree. `[` / `]` keep jumping layers (M13 BQ).

## Session notes

(Added as each session finishes.)
