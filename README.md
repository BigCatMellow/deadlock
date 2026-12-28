# Deadlock Practice + Companion

Two free fan-made tools for **Deadlock**. Not made or approved by Valve.

| | What it is | Get it |
|---|---|---|
| **Deadlock Practice** | A Windows app to practice orbs, aim, parries, movement and good choices against bots, on your own PC | [**Download**](https://github.com/BigCatMellow/deadlock/releases/latest) |
| **Companion** | A web page with heroes, items, a draft helper and guides | [**Open it**](https://bigcatmellow.github.io/deadlock/) |

![The practice app: pick a practice, pick a hero, press play](trainer/docs/images/orb-doors.jpg)

## Deadlock Practice

1. Download the zip and unzip the whole folder, on the same drive as Deadlock but not inside the Deadlock folder.
2. Open **Deadlock Practice.exe**. Windows may warn you, because the app is not signed: click **More info**, then **Run anyway**.
3. Pick a practice, pick a hero, press **PLAY**. The first time takes longer.

You need Windows 10 or 11 and Deadlock from Steam.

- **What you can practice:** denying and saving orbs, managing your bullets, aim, parries, dodging, hero combos, movement, team fights, farming, pushing, the urn, the Mid Boss and shopping. [All practices explained](trainer/README.md).
- **It runs only on your PC.** Nobody can join, and it is not a matchmade game.
- **What it changes:** while you practice, one settings file of Deadlock (`gameinfo.gi`). It is put back when you close Deadlock.
- **After a Deadlock update** it can stop working until there is a new version.

It runs on [Deadworks](https://github.com/Deadworks-net/deadworks). The code is in [`trainer/`](trainer/).

## Companion

It covers heroes, items, a Street Brawl draft helper, hero comparison, a playtest tracker and a learn guide, with a **Weapon feel** browser that describes every hero's gun. No install and no account.

### Use it

- **Easiest:** download `dist/Deadlock_Companion.html` and open it in a browser. It's one
  self-contained file with manifest-verified game images embedded, plus 132 hero-introduction layers (44 heroes × character, background, name logo). Distinct profile artwork retains the existing fallback behavior.
- **Online:** the hosted site opens `dist/web/`, the same page with each image and sound as its
  own file, fetched only when shown, so it loads quickly on phones. Its "Save offline copy" button
  downloads the complete offline file.
- **From source:** open `src/index.html`. The art and animation layers in `src/fx/` and the gun
  data in `src/features/` load next to it.

### Build and check

```
python tests/check.py   # smoke checks: includes, reduced-motion guards, no external calls, gun data covers every hero
python tests/build.py   # inlines src/fx and src/features into dist/Deadlock_Companion.html, and writes the web build to dist/web/
python tests/web_build_check.py   # serves the repo locally and checks the web build (playwright)
python tests/hero_intro_check.py   # offline browser check of the hero introduction (playwright)
```

### What's where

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
| `trainer/` | The practice app |
| `.maps/` | Project records (task logs, save points) from the agents that built it |

Follow the [game data update procedure](docs/update-game-data.md) to edit, build, and verify a patch.
New exports use version 4 and store item IDs. The app can still read version 2 and 3 backups.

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
