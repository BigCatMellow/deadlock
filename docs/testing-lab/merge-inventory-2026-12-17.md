# Lab merge inventory (2026-12-17)

This records how `BigCatMellow-Archive/deadlock_testing` (the lab) became part of
`BigCatMellow/deadlock`, so we can show that nothing was lost.

## What came in

| Source | Ref | Files | Missing after merge |
|---|---|---|---|
| deadlock `main` (rollback point: commit 082c205) | 082c205 | 3,063 | 0 |
| Lab `main` (134 commits on top of deadlock 2317294; full history kept) | fd1bd49 | 3,042 | 0 |
| PR #143 coaching continuity | 50fd74d | 3,068 | 0 |
| PR #144 item and ability combo research | f72f61c | 3,086 | 0 |
| PR #141 Dec 13 design research (lab has the same 7 files plus `time-pressure-research.md`) | 156e512 | 7 docs | 0 |

All the other lab branches (`claude/*`, `experiment/companion-overhaul`, `claude/in-match-item-builder`) were already part of lab `main`. None had extra commits.

## Docs kept (count of files)

- `docs/testing-lab/` (5): lab guide, experiment logs (Dec 13 overhaul, Dec 14 in-match), owner decisions
- `docs/design-research/2026-12-13/` (8): design bible, synthesis, competitive and internal reports, experiment plan, time-pressure research
- `docs/moba-coaching/` (25): coaching method, foundations, learning arc, MOBA Mastery guide, research library, match notes, sessions (from main and PR #143)
- `docs/moba-research/` (31): credit, options, pressure, rifts, signals, synthesis studies with data and scripts (from main)
- `docs/item-ability-combos/` (23): research, raw data, engine and scripts, output CSV/JSON, explorer (PR #144)
- `AGENTS.md`: keeps the lab rules "Reuse established components" and "Don't undo owner decisions"

## Deliberate differences from the lab

These only stop production from calling itself the lab:

- `README.md`: production title and hosted link (no "Testing Lab" banner or link to the lab site)
- `AGENTS.md`: the "Testing-fork boundary" section is replaced by a "Testing lab history" note that links the records above
- `docs/publish-wiki.py`: keeps the production Wiki remote and `--push` (the lab disabled pushing)
- `src/features/usability.js`: no "Testing lab · Refined edition" label under the sidebar logo or on phones
- `.github/workflows/lab-build.yml`, `lab-preview.yml`: kept for the record. They only run in the lab repository.

## Tests brought up to the approved looks

The lab changed the UI without updating these browser checks. They now match `owner-decisions.md`:
`browser_check.py` (hero tabs, Heroes filters button, Quick Buy in-match view, the hidden connections panel, search Escape, Build planner on the hero Build tab, saved variants, the More menu; the drag-to-reorder test passes), `game_patch_check.py`, `game_sounds_check.py`, `threat_answer_check.py`, `ui_consistency_check.py`, `offline_art_check.py` (art count 404; this check was already failing on main). `lab_overhaul_check.py` (deeper Quick Buy checks) was already failing in the lab and is not part of CI. It still needs updating.
