# Deadlock Companion

An unofficial, personal companion app for the game **Deadlock**. It's a single web page with no
install and no account. It covers heroes, items, a Street Brawl draft helper, hero comparison,
a playtest tracker and a learn guide. On top of that it adds original art, animation and a
**Weapon feel** browser: every hero's gun is described by Fires, Range, Aiming, Magazine and
Rhythm, and you can filter heroes by gun and playstyle together.

**Contextual learning:** select Help / glossary to search game terms or change explanation level.
Use the help controls next to build mixes, weapon labels, and other mechanics. New explanations
follow the [clear-writing standard](docs/clear-writing.md).

## Use it

- **Easiest:** download `dist/Deadlock_Companion.html` and open it in a browser. It's one
  self-contained file with 400 manifest-verified game images embedded, plus 132 hero-introduction layers (44 heroes × character, background, name logo). Three unresolved item icons and distinct profile artwork retain the existing fallback behavior.
- **Online:** the hosted site opens `dist/web/`, the same page with each image and sound as its
  own file, fetched only when shown, so it loads quickly on phones. Its "Save offline copy" button
  downloads the complete offline file.
- **From source:** open `src/index.html`. The art and animation layers in `src/fx/` and the gun
  data in `src/features/` load next to it.

## Build and check

```
python tests/check.py   # smoke checks: includes, reduced-motion guards, no external calls, gun data covers every hero
python tests/build.py   # inlines src/fx and src/features into dist/Deadlock_Companion.html, and writes the web build to dist/web/
python tests/web_build_check.py   # serves the repo locally and checks the web build (playwright)
python tests/hero_intro_check.py   # offline browser check of the hero introduction (playwright)
```

## What's where

| Path | What |
|---|---|
| `src/index.html` | The app (pages, logic, generated game snapshot for direct opening) |
| `src/data/heroes.json`, `src/data/items.json` | Editable hero, ability, build, and item reference records |
| `src/fx/companion.css` | Static companion UI styles |
| `src/fx/scene.*` | Original ambient art: banner scene, atmosphere, role cues, hero-page backdrop |
| `src/fx/motion.*` | Animation: page transitions, card entrance, hover tilt, count-ups, toasts |
| `src/features/weapon-feel.js` | Gun profiles for every hero (Fires, Range, Aiming, Magazine, Rhythm) |
| `src/features/contextual-learning.js` | Offline glossary, contextual help, explanation levels and draft score interpretation |
| `src/features/hero-intro.*` | Splash introduction when selecting a different hero (all 44 heroes), built from the game's layers; see [docs/hero-intro.md](docs/hero-intro.md) |
| `docs/clear-writing.md` | STE-inspired writing rules and browser acceptance checklist |
| `dist/` | Built single-file version |
| `.maps/` | Project records (task logs, save points) from the agents that built it |

To update a hero or item record, edit the corresponding JSON and run `python tests/build.py`.
For an item with verified default stats, update its `stats` pairs and `statsVerifiedOn` date
after checking the linked item reference and the in-game tooltip where available.
Keep item and ability IDs fixed when the display name changes. Build stages and upgrade
components use item IDs. If an item has been renamed before, add its outgoing name to
`aliases` to keep older name-based backups readable.
New exports use version 4 and store item IDs. The app can still read version 2 and 3 backups.
Include the regenerated `src/index.html`, both builds, and any updated Wiki reference tables
in the change. See the
[game data migration plan](docs/game-data-migration.md) for stats, upgrades, and Wiki references.
Run `python tests/review_game_patch.py HEAD` before committing a patch to list affected builds
and authored Wiki guidance.

## Notes

- Free, noncommercial fan project. Not affiliated with Valve. Game artwork belongs to
  Valve Corporation. The [artwork policy](AGENTS.md#artwork-policy-owner-approved-2026-12-08)
  permits suitable local copies and runtime images subject to applicable terms.
  See the [asset inventory](docs/art-resource-inventory.md) for source credits.
  Project illustrations remain original; game artwork is not relicensed as project code.
- Gameplay info is a December 2026 snapshot. Range, aiming and rhythm labels are editorial
  judgements. Check live tooltips after patches.
- Accessibility: respects the "reduce motion" setting, and has light and dark themes plus an
  artwork-off mode.
