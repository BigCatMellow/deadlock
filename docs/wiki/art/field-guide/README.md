# Wiki field-guide artwork

The Wiki reuses existing repository art. Original files remain unchanged.

- `nameplates/`: all 44 official name SVGs fitted inside a dark panel. The
  backing keeps white lettering readable in GitHub's light and dark themes.
- `abilities/`: the 176 existing ability PNGs embedded unchanged inside small
  dark SVG panels, for the same contrast requirement.
- `items/`: all 170 existing item icons backed by the same dark panel, used in
  the item reference. Six also illustrate learning links, not purchase recommendations.
- `positioning.svg`: original conceptual teaching diagram. It does not depict
  an actual map location, guarantee a safe fight, or add a game mechanic.

Regenerate the panels from the repository root:

```sh
python docs/make-wiki-panels.py
```

`manifest.json` records each panel's original source URL, local source path,
source checksum, output checksum and derivation. Original provenance is in
[the intro manifest](../hero-renders/intro-manifest.json) and
[the game artwork inventory](../game/manifest.json).

Additional reused art:

| Use | Existing local file | Source / credit |
| --- | --- | --- |
| City cover | `../startup-splash/city-panorama.jpg` | Valve; [Deadlock Wiki](https://deadlock.wiki/File:City_buildings.jpg). Source/hash: startup-splash/manifest.json. |
| Hero portraits | `../game/heroes/<hero>/card.png` | Valve. Source/hash: game/manifest.json. |
| Learning navigation icons | `../game/items/*.png` | Valve. Source/hash: game/manifest.json. These illustrate navigation, not item purchase advice. |
| Chapter environment images | `../game/environment/*.jpg` | Valve. Source/hash: game/manifest.json. |

Valve artwork remains Valve's property. Use is for the owner-approved,
noncommercial, unofficial fan guide under the project's artwork policy and
[Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/#2).
It is not relicensed as project code. See [AGENTS.md](../../../../AGENTS.md).
