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
  self-contained file that works offline, with verified game images embedded from the repository.
  Three unresolved item icons and distinct profile artwork can still use existing online lookups and fallbacks.
- **From source:** open `src/index.html`. The art and animation layers in `src/fx/` and the gun
  data in `src/features/` load next to it.

## Build and check

```
python tests/check.py   # smoke checks: includes, reduced-motion guards, no external calls, gun data covers every hero
python tests/build.py   # inlines src/fx and src/features into dist/Deadlock_Companion.html
```

## What's where

| Path | What |
|---|---|
| `src/index.html` | The app (data, pages, logic) |
| `src/fx/scene.*` | Original ambient art: banner scene, atmosphere, role cues, hero-page backdrop |
| `src/fx/motion.*` | Animation: page transitions, card entrance, hover tilt, count-ups, toasts |
| `src/features/weapon-feel.js` | Gun profiles for every hero (Fires, Range, Aiming, Magazine, Rhythm) |
| `src/features/contextual-learning.js` | Offline glossary, contextual help, explanation levels and draft score interpretation |
| `docs/clear-writing.md` | STE-inspired writing rules and browser acceptance checklist |
| `dist/` | Built single-file version |
| `.maps/` | Project records (task logs, save points) from the agents that built it |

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

The downloadable build embeds the manifest-verified hero cards, ability and item icons, promotional art and four city scenes. The source HTML keeps its existing runtime loader. See [artwork inventory](docs/art-resource-inventory.md) for provenance. Build with `python tests/build.py`; verify offline artwork with `python tests/offline_art_check.py` (Playwright Chromium required).
