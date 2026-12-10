# Deadlock sound archive

Independent audio reference library for the unofficial noncommercial companion. No companion UI or standalone build changes.

Open `sound-browser.html` locally. The seed contains 12 exact source-linked hero selection clips for Abrams, Haze, Pocket and Wraith. Playback and downloads have not been verified. Audio streams only on explicit Play. Filter by hero, category and filename; select candidates and export JSON. Selections are session-only.

Click **Load full API index** to retrieve the documented sound tree. If browser access fails, run from repository root:

```sh
python assets/audio/index_sounds.py
```

Import `raw-sounds.json` into the browser. Export the flattened catalog or selected clips. Classification is heuristic and internal IDs may differ from hero names; verify by listening. Unrecognized categories remain searchable under Other.

## Priorities
1. Three selection lines per hero, verifying coverage against the companion roster.
2. Short interface sounds for navigation, selection, confirmation and purchases.
3. Ability and weapon sound candidates.
4. Optional ambience.

## Curation gate
Before adding binaries to the public repo, verify applicable game/source terms and individual rights, confirm intended use in the companion, listen to each clip, and record source URL, credit, permission basis, local path, duration, format and SHA-256. Do not publish a standalone raw asset dump. Authorized curated clips may be organized under heroes/<hero>/, abilities/<hero>/, weapons/<hero>/, interface/, and environment/. Keep working copies under ignored local/. No raw audio downloaded or verified as of 2026-12-10.

See [CREDITS.md](CREDITS.md) and [manifest.json](manifest.json).
