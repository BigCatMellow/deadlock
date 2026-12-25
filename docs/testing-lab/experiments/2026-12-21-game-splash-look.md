# 2026-12-21 · Look like the game's hero splash

- **Baseline:** lab `main` after syncing with deadlock `main` (ac714e9) and the hero tags data from deadlock PR 147 (branch `data/hero-tags`). Sync commit 5fa154e.
- **Asked by:** James (2026-12-20/21): make the site feel more like the in-game "Introducing <hero>" splash (role tags such as Morbid / Area Denial / Necromancer, the ability icon row) as an influence, not a redo. Try it on the lab first so the main site keeps working.
- **Hypothesis:** the game's own role words and colours make each hero recognisable at a glance, without adding reading.
- **Non-goals:** no stats or win rates from other sites; no game font (the existing free/system condensed stack is used); no new network calls.

## What changed

- `src/data/hero-tags.json` (official tags + `colors.style` accent per hero) is attached at build time as `gameTags` and `accent` (`tests/game_data.py`). The app's own `tags` (used by filters) are unchanged.
- New `src/features/hero-splash.js`: shared sticker builder and accent painter, used by both places below.
- **Hero page banner (every tab):** the brass "Control ◆ Gunplay" line is replaced by the three official role tags as stickers in the hero's accent colour (dark or cream ink picked by contrast). Under them, the four abilities as round cream discs with the official icons. A disc opens the Abilities tab at that ability's card. The banner frame takes a tint of the accent. Heroes without game tags keep the old brass line.
- **Hero introduction:** the same stickers slap in under the name logo just after it wipes in, and leave with it.
- Overview's ability quick reference keeps its controls; the banner keeps a copy of the disc row so it looks the same on every tab.

## Evidence

Before/after pairs (desktop 1440×900, phone 390×844): `/mnt/project-files/game-splash-look/`.
Checks: `tests/check.py`, `tests/browser_check.py` (updated: four banner discs, stickers match `currentHero.gameTags`, accent set), `tests/hero_intro_check.py`, `tests/ui_consistency_check.py`, `tests/offline_art_check.py` all pass.

## Decision

Waiting on James (retain / revise / reject). Not promoted to deadlock `main`.

## Batch 2 (same day): the rest of the Deadlock Labs list

James asked for the rest of the "could do next" list on the lab.

- **Data:** new `tests/fetch_game_insights.py` → `src/data/game-insights.json` (level-up order per hero, usual buy/sell minute per item, average soul curve). `tests/fetch_meta_builds.py` now also keeps each author's section sizes and, for the most-played build per hero, the author's item notes (first 20 items, 80 characters; page-weight limit keeps the web build under 2 MB). Popular builds were refreshed in the process.
- **Abilities tab:** "Level-up order" row: four cream discs numbered in the order the most-played path maxes them, plus "Max X first, then Y."
- **Build planner:** Lane · 0–10 / Mid · 10–22 / Late · 22+ min marks where the running soul total reaches each phase of an average game; a Core tag on items in the opening dozen of 4 of 5 popular builds; an "Author note" toggle per item that opens the popular build author's note.
- **Quick build › Popular builds:** in-game build code with a Copy button.
- **Item Details:** "When? Usually bought around N min, often sold by M min."
- **Hero chooser:** role tag stickers under each name logo. **Quick Buy:** Buy next card has a top edge in the hero's colour.
- **Dropped with reason:** "Best bought after N min" from win rate by buy minute. Late buys come from long or losing games, so the raw numbers mislead (Healbane "wins" 53% bought before 10 min and 42% after 30). The plain buy/sell minute is shown instead.
- **Not done:** splash restyle toward the game's poster layout (optional, wants James's call); named sections in the planner (data is kept for it).

Evidence: `/mnt/project-files/game-splash-look/batch2/`.

## Batch 3: full-page poster, Graves only

James liked the poster mockup and asked to "try it for one hero all the way". `src/features/hero-poster.js` + `hero-poster.css`: for heroes in `POSTER` (only `graves`), every hero tab opens with a full-height "Introducing" poster (role line sticker, name logo, role tags, ability discs that open the ability card, Plan a build / Quick Buy buttons, background art and character), and every tab below is themed in the hero's colour (tabs, panel edges, sticker headings, ability cards, planner phase marks, Buy next card and I bought it button, sticky bar). The normal banner stays in the DOM hidden, so its ability buttons, Overview and the sticky bar (which now watches the poster) keep working. Art off: no poster. Other heroes unchanged. Known cost, on purpose: on Quick Buy the Buy next card sits a full screen down (more on phone). Screenshots: `/mnt/project-files/game-splash-look/poster-live/`.

Parked the same night (James): the poster is switched off (`POSTER` is empty) and written up in [parked/hero-poster.md](../parked/hero-poster.md) so it can come back later. The hero-colour theme from the poster stays on, now for every hero (class `hero-themed`), because James liked it.

Later the same day James saw the site without the poster and picked "All heroes": the poster is now on for every hero (`ALL = true` in `hero-poster.js`). All 44 heroes were checked on desktop and phone.
