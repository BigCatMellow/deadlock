# Assets for agents working from GitHub

For the additional property icons, critical expressions, buttons, panels, keyboard and mouse glyphs, and hero rank badges, see the [Companion interface artwork](../../docs/wiki/art/game/companion-ui/README.md) and its [217-file manifest](../../docs/wiki/art/game/companion-ui/manifest.csv). The [transparent portrait previews](../../docs/wiki/art/hero-renders/cutout-previews/README.md) cover all 21 heroes on the cutout tracker.

Start with [repo-assets.csv](repo-assets.csv). Each row points to a file in the checkout and records its source, byte count, and SHA-256. It covers 138 converted visuals, four audio clips, and 132 hero images across the card, icon, and minimap sets.

| Need | Where to look |
| --- | --- |
| Vertical portraits, expressions, hero backdrops, menu icons, and paper texture | Filter `type=visual` in the CSV. Open the listed file in `dist/web/art/`. |
| Startup music, Home ambience, and UI cues | Filter `type=audio`. The MP3s are in `src/audio/`. |
| Hero card, selection icon, and minimap marker | Filter `type=hero-card`, `hero-icon`, or `hero-minimap`. The PNGs are in `docs/wiki/art/game/heroes/`. |
| Existing item, ability, and other guide art | See the [guide art manifest](../../docs/wiki/art/game/manifest.json). |
| The full set of 514 selected Steam originals | Search [manifest.csv](manifest.csv) for archive paths and checksums. Use the importer on a machine with the matching Steam build. |

A GitHub checkout is sufficient to use the listed PNG, WebP, SVG, and MP3 files and run the hosted and offline builds. To review a specific Steam asset without access to the install, send its exact manifest path and intended app placement to the collaborator with Steam access. Follow the [project artwork policy](../../AGENTS.md) for any additional imports.

Game artwork and sound belong to Valve. See the [Steam asset notes](README.md) for attribution and the local extraction process.
