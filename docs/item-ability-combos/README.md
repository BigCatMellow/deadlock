# Item × ability combos

How Deadlock's shop items interact with hero abilities: which items make an ability bigger, longer, more frequent or stronger, and which combos change how an ability or your gun behaves. Everything here is built from the game data, so it can be re-run after a patch.

This is unofficial fan research for the companion app and is not affiliated with Valve. Game data belongs to Valve. It was fetched from the community [Deadlock API](https://api.deadlock-api.com), and stacking rules come from the [Deadlock wiki](https://deadlock.wiki/Scaling). The app itself is unchanged: nothing in `src/` or `dist/` reads these files.

- **Write-up:** [research.md](research.md) is an export of the research doc. It holds the v1 hand-picked notes and a v2 summary with 13 hand-checked finds.
- **Explorer:** [explorer/index.html](explorer/index.html) lets you browse the full v2 result set. It needs a local server (see below). A hosted copy lives at the [combo explorer](https://claude.ai/artifact/Wms8HzxZCB7Sr6dVzVCSTz).

## Results (17 Dec 2026 data)

| What | Count |
| --- | --- |
| Shop items × hero abilities scored | 173 × 176 = 30,448 pairs |
| Pairs that change something | 9,959 |
| Pairs that change behaviour, not just a number | 1,476 |
| Item sets scored on the way to the best set of each size (2 to 9 items) | 773,661 |
| Best sets kept | 1,398 ability sets, 352 whole-kit sets, 352 gun-speed sets |
| Item × item chains | 733 stat boosts, 309 triggers, 7 clashes |

## What's in this folder

| Path | Contents |
| --- | --- |
| `raw/heroes.json`, `raw/items.json` | Raw API dumps, fetched 17 Dec 2026. Every other file is derived from these two. |
| `scripts/fetch_assets.py` | Downloads `raw/` again from `/v1/assets/heroes` and `/v1/assets/items`. |
| `scripts/engine.py` | The v2 pipeline in four steps. It tags item effects and ability scaling, scores every pair, chains items and beam-searches sets of 2 to 9 items. It writes `output/`. |
| `scripts/split_explorer_data.py` | Writes `explorer/data/*.json` from `output/combos.json` and refreshes the explorer's header numbers. |
| `scripts/item_text.py` | Writes `catalogs/itemtext.txt`, one line of tooltip text per item. |
| `scripts/v1/` | v1 hand-research helpers. `abilities.py` writes `catalogs/abilities.txt`, `catalog.py` writes `catalogs/items.txt`, `blk.py` prints one ability block, and `itemstats.py` prints item stats. |
| `catalogs/` | Text dumps of every ability and item, used while researching v1. |
| `output/combos.json` | The full v2 result set: pairs, best sets, chains and reference lists. |
| `output/pairs.csv` | One row per effect of each item × ability pair, with hero, ability, item, score, kind, confidence and effect. |
| `output/builds.csv` | The best set for each ability, whole kit and gun speed, at each size from 2 to 9. |
| `explorer/` | The explorer page and its data, split into one record per line. |

## Re-run after a patch

```
cd docs/item-ability-combos/scripts
python3 -I fetch_assets.py          # raw/heroes.json, raw/items.json
python3 -I item_text.py             # catalogs/itemtext.txt
python3 -I v1/abilities.py          # catalogs/abilities.txt
python3 -I v1/catalog.py            # catalogs/items.txt
python3 -I engine.py run            # output/ (about 75 s)
python3 -I split_explorer_data.py   # explorer/data/ + header numbers
python3 -m http.server -d ../explorer 8000   # then open http://localhost:8000
```

On the 17 Dec 2026 data, these commands reproduce every file here byte for byte. After a patch, review what changed in `output/builds.csv` before trusting new results.

## How the model works

- **Abilities** are read at full upgrades, with 60 spirit from other sources. Upgrade values in the data are deltas added to the base.
- **Item stats** count fully when always on. Conditional stats count at 60% and active-item stats at 50%. Imbue items apply only to the imbued ability.
- **Stacking:** duration, range and radius use diminishing returns, 1 − Π(1 − bonus), and cooldown reduction is assumed to stack the same way. Spirit, fire rate and weapon damage add.
- **Weapon-damage scaling** adds `stat_scale × weapon damage %` to the base, following the wiki rule. Paradox's Kinetic Carbine scales from base weapon damage, so items are left out of it.
- **Triggers** come from item text: heals, spirit damage, casts, melee, bullets, low health, airborne and imbue effects. Derived effects are calculated from game data, for example extra hits = duration ÷ interval, or final size for growing abilities.
- **Sets:** every pair from each engine's top 36 items is scored. Sets then grow by beam search up to 9 items: width 16 for abilities, 14 for whole kits and 10 for gun speed. An upgrade never sits with the item it is built from. Street Brawl (tier 5) items are left out of sets.

## Confidence key

| Value | Meaning |
| --- | --- |
| `data` | The number comes straight from the game data. |
| `derived` | Calculated from game data with a simple rule. |
| `wiki` | A wiki page states it. |
| `test` | The item text suggests it, but it needs an in-game test. |

## Limits

- Scores rank combos against each other. They are not damage per second.
- Gun speed assumes no fire-rate cap and estimates how often each ability is cast in 18 s.
- There are about 10^14 possible 9-item sets. The best sets here are strong, not proven best.
- 806 effect lines rest on item text and are marked `test`.

## Goals of the Buy together sets

`goals.json` has one hand-written line per set (what the combo is for) and the items it was written for. If new data gives a set other items, `python tests/build_item_combos.py` stops and lists the lines to rewrite.
