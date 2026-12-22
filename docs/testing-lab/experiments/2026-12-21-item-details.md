# 2026-12-21 · Item Details redesign

- **Asked by:** James (2026-12-21): the item Details popup "looks really out of place now, especially with all the stuff we have available".
- **Baseline:** lab `main` fffedb2 (includes the "When?" buy-minute line from the Deadlock Labs list work).
- **Hypothesis:** borrowing the in-game shop tooltip layout (category colour, stat icons, cooldown in the block header) makes Details read at a glance and match the rest of the app.

## What changed

- **Header:** item art in a category-coloured frame (orange Weapon / green Vitality / purple Spirit, same paints as the Items shop), name, category, tier and soul cost. ✕ close, the same as every other dialog (was a "Close" text button).
- **Stats:** base stats as one line each (icon, value, label). Passive / Active are framed blocks with a tinted header band; the Active cooldown sits in the header like the game. Stat tiles carry the in-game property icons (`CompanionNativeUI`; one new icon, `stat-range` = range_aoe.svg).
- **Build path:** "Builds from" / "Upgrades into" use the shared shop card (`CompanionUX.shopTile`, same as Items and the Build tab). Tap a card to open that item.
- **With <hero>:** only when Details is opened on a hero page: up to two of that hero's abilities this item helps most, one short line each. Not a hero shortlist (that stays removed, owner 2026-12-17).
- **Works with:** up to four items that boost or trigger this one, plus any clash, one short line each.
- **When?** line from fffedb2 kept, styled to match.
- Phone: full-screen sheet (the sheet is the page; no box scrolling inside the page), stat tiles 2 per row.

## Data

`tests/build_item_combos.py` trims `docs/item-ability-combos/output/combos.json` to `src/data/item-combos.json` (~190 KB). `tests/game_data.py` validates it and writes it to its own `#item-combos` block. The hosted web build moves that block into `dist/web/item-combos.js` so `index.html` stays under the 2 MB check; the single offline file keeps it inline.

## Evidence

Before/after (desktop 1440, phone 390): `/mnt/project-files/item-details/`.
Checks: `tests/check.py`, `tests/browser_check.py`, `tests/ui_consistency_check.py`, `tests/offline_art_check.py` pass.

## Decision

Waiting on James (retain / revise / reject). Not promoted to deadlock `main`.
