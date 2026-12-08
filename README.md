# Deadlock Companion

An unofficial, personal companion app for the game **Deadlock**. It's a single web page with no
install and no account. It covers heroes, items, a Street Brawl draft helper, hero comparison,
a playtest tracker and a learn guide. On top of that it adds original art, animation and a
**Weapon feel** browser: every hero's gun is described by Fires, Range, Aiming, Magazine and
Rhythm, and you can filter heroes by gun and playstyle together.

## Use it

- **Easiest:** download `dist/Deadlock_Companion.html` and open it in a browser. It's one
  self-contained file that works offline. Game artwork loads from public asset hosts when
  you're online.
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
| `dist/` | Built single-file version |
| `.maps/` | Project records (task logs, save points) from the agents that built it |

## Notes

- Not affiliated with Valve. Game artwork belongs to Valve Corporation and is not stored in
  this repo; the page fetches it at runtime. All other art here is original (CSS, SVG and canvas).
- Gameplay info is a December 2026 snapshot. Range, aiming and rhythm labels are editorial
  judgements. Check live tooltips after patches.
- Accessibility: respects the "reduce motion" setting, and has light and dark themes plus an
  artwork-off mode.
