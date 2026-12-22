# Lab merge inventory (2026-12-22)

Second merge of `BigCatMellow-Archive/deadlock_testing` (the lab) into `BigCatMellow/deadlock`.
The first is recorded in [merge-inventory-2026-12-17.md](merge-inventory-2026-12-17.md).

**Rollback point: `main` at commit `ac714e9`** (the merge of PR #145).

## What came in

- Lab `main` at `1391795`, with full history. It already contained deadlock `ac714e9`, so there were no conflicts.
- PR #147 (official hero role tags and accent colours) is part of that history.
- Hero poster and full-body figures, hero-colour theme, full-body intro splash, Item Details redesign, item synergy rows (Pairs with your build, Scales with, Buy together), SVG ability icons, hero-colour gallery cards, folding ability upgrades. See [owner-decisions.md](owner-decisions.md) and the [experiment logs](experiments/README.md).

## Deliberate differences from the lab

- `README.md`, `AGENTS.md` and `docs/publish-wiki.py` keep the production versions (no lab banner, no fork boundary, Wiki publishing works).
- `index.html`: the offline file link says about 100 MB (it was 40 MB).

## Page size

The hosted page was 1,999,055 bytes against the 2,000,000 limit in `tests/check.py`. The voice line timings
now ship as `dist/web/hero-voice-data.js`, loaded at the same place in the script order. The page is 1,846,251 bytes.

The offline file is 100,738,107 bytes. GitHub rejects files over 104,857,600 bytes (100 MiB), so about 4 MB is left
before new embedded artwork needs to be made smaller.

## Check fixes

- `tests/build.py` creates `dist/web/` before writing its scripts. The game patch check failed without this.
- `tests/favorite_stamp_check.py` clicks the poster's star, since a hero page now shows two stars for the same hero.
