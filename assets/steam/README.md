# Companion art and sound sources

This unofficial fan guide uses a selection from [Deadlock on Steam](https://store.steampowered.com/app/1422450/Deadlock/), build 27330758. Game artwork and audio belong to Valve. The [inventory](manifest.csv) records candidates for review, not confirmed visual matches or a redistribution licence. Follow the [project artwork policy](../../AGENTS.md) before incorporating individual assets. Keep raw resources local.

| Folder | Files | Companion use |
| --- | ---: | --- |
| Portrait | 56 | Vertical cards for profiles and comparison |
| Expression | 90 | Critical and gloat variants for draft cards |
| Hero backdrop | 45 | Profile panels |
| Panel | 16 | Paper, grain and menu backgrounds |
| UI | 280 | Icons, glyphs, buttons and badges |
| Sound | 27 | Selection, navigation and feedback cues |

Counts refer to files. Internal names may include aliases or unused content. The sound selection excludes matching filenames from the companion sound manifest. No tutorial videos are included.

## Working from GitHub

See the [remote asset handoff](REMOTE.md) and [direct file index](repo-assets.csv) for assets available without a Steam install.

## Restore from Steam

Run with Python 3.10+ from the repository root. Omit the argument for the default Windows Steam library.

```sh
python assets/steam/import_assets.py "D:/SteamLibrary/steamapps/common/Deadlock"
```

Allow 1.8 GB free. The importer reads the local VPK, checks sizes, VPK CRCs and manifest SHA-256 hashes, then verifies files under `assets/steam/local/<Group>/<Path>`. It preserves existing files and stops on a mismatch. If Steam updates an asset, review the changed build before updating its manifest entry.

Files retain Source 2 formats. Review textures, vectors and sounds in a compatible viewer before exporting selected web versions. Record credit and provenance for each approved derivative. Keep the offline fallback and artwork and sound controls.

## Companion presentation

The [derivative inventory](presentation.json) lists Valve source paths, output byte counts and SHA-256 digests for the app. Art keys correspond to presentation-data.js. Audio paths are relative to src. Source and credit are as above. These are for the unofficial noncommercial Companion under the project artwork policy.

With the pinned build installed, restore the local folder first. Run `python assets/steam/prepare.py` with Python 3.10+ and Pillow (generated with 13.0.0), then `python tests/build.py` and `python tests/check.py`. Use `node tests/presentation.test.js` for sound and splash model checks.

The splash defaults to the centered title. Settings → Show character on intro enables a character and prefers favorites. The intro plays the opening of the title track when the browser allows audio. Replay from Settings supplies a user gesture. Home ambience is off by default and loops a two-minute menu excerpt with a four-second equal-power crossfade. Both follow Game sounds. The vertical portraits appear in Compare, the expression variants in Draft and on favorites, and 43 matching backdrops on profiles and cards. Paige keeps the existing fallback. Keep tutorial videos out of this build.
