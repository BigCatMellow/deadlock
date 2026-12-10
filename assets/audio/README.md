# Deadlock sound archive

Independent audio reference browser for the unofficial noncommercial companion. No companion runtime changes.

Open **[sound-browser.html](sound-browser.html)** locally to audition **757 API-matched candidates**. All 44 companion heroes have 8–10 selection lines. Search by hero, filename, category or UI event name. Audio streams only when you press Play. Select favorites and export JSON. Selections persist in the same browser when storage is available; export to move them between devices.

**58 representative recordings downloaded and decoded successfully**, including one selection line per hero. Listening reviews and real-browser streaming checks remain pending. See [acquisition evidence and limitations](ACQUISITION-STATUS.md) and [sample verification metadata](audio-verification.json).

[playable-catalog.json](playable-catalog.json) contains resolved URLs, coverage and unresolved references. [roster-catalog.html](roster-catalog.html) / [roster-catalog.json](roster-catalog.json) retain the full pinned source-file reference catalog, including unavailable clips and event definitions. [ROSTER-COVERAGE.md](ROSTER-COVERAGE.md) documents that original discovery snapshot. The earlier 18 wiki URLs in `manifest.json` are historical unverified seeds; the browser now uses actual API-matched URLs.

## Refresh and check

Run from repository root. The raw metadata response is ignored; it is approximately 19 MB and contains no audio bytes.

```sh
python assets/audio/index_sounds.py
```

```sh
python assets/audio/resolve_sounds.py
```

The resolver refreshes `playable-catalog.json` and the browser's embedded metadata. It only uses URLs present in the response, retains shared event names, and records missing resources without guessing. Full API indexing in the browser remains optional; import the raw JSON if browser API loading fails.

```sh
python assets/audio/test_audio.py
```

```sh
node assets/audio/test_browser.cjs
```

To repeat the bounded 58-clip sample download and full decode, install ffprobe and ffmpeg, then run:

```sh
python assets/audio/verify_audio.py
```

This writes ignored working copies under `local/` and refreshes `audio-verification.json`. It samples candidates mechanically; it does not mark them listened or suitable. It never downloads the full asset tree.

## Before public audio publication

Listen to selected clips and record context, credit, source URL, permission basis, local path, duration, format and SHA-256. Check current game membership and applicable rights for the intended companion use. Keep uncertain working copies in ignored `local/`; do not publish a standalone raw asset dump. See [CREDITS.md](CREDITS.md). No audio binaries are included in this PR.

## Companion sounds

The companion plays a small set of these clips (on by default; switch off in Settings > Game sounds):
`companion-sounds.json` lists them, about 140 in all: the shop buy sound per item category for
*Mark as owned*, the shop category click for selecting an item on Items, the starred click for
favourites, the sell sound for *Reset match*, and three character-select lines per hero.

```sh
python assets/audio/fetch_companion_sounds.py   # downloads into src/audio/, writes the clip map
python tests/build.py                           # inlines them into the standalone file
```

Until the clips are fetched the app stays silent and hides the switch. Listening review is still
pending; swap any clip by editing its URL/file in `companion-sounds.json` and re-running the fetch.
