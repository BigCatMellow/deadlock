# Companion graphics library

[City guide and minimap](../../docs/wiki/art/city-guide/README.md) · [Searchable catalog](catalog.csv) · [Lovely’s original library](https://drive.google.com/drive/folders/1PvXmXNP9MLTSjOmg7fUGChsqaE3hxyh7) · [Creator’s notes](https://docs.google.com/document/d/1GlJF35nvhPRPUsr6J27vsJfyJo1glhJQwnBkadd0-NM/edit?usp=drivesdk)

The catalog tracks 1,008 records. Each row lists the local path, original source, byte count, SHA-256 digest and any published guide file. Open the CSV on GitHub and use its filter to find a filename or category.

| Source | Records | How to use it |
| --- | ---: | --- |
| Graphical Library | 938 | Open the Drive link for each original. This includes 77 fonts, 33 signs and paintings, nine map references and the creator’s README. |
| Local Steam install | 46 | The source column identifies the compiled texture inside game/citadel/pak01_dir.vpk. |
| RGB views | 14 | These show the color channels of Steam textures whose alpha channel hides the artwork in ordinary viewers. |
| Minimap project | 10 | Extract MAP_3-7.zip with its folder structure intact to get the PSD and nine PSB components. |

The README checksum describes the local plain-text copy with its links appended. The original is a Google Doc. Older assets retain their source folders marked Deprecated. The catalog includes alternate names for identical content.

## Local use

Run from the repository root with Python 3.11 or newer. The first command verifies the tracked guide images. The second takes one or more local source folders. The last checks the complete local collection.

```sh
python assets/graphics/library.py
python assets/graphics/library.py "/path/to/graphics" "/path/to/local/font/folder"
python assets/graphics/library.py --check
```

The importer compares content by size and SHA-256, leaves existing files untouched and reports gaps. It accepts partial collections and returns a nonzero status when records are missing or changed. The generated index at `assets/graphics/local/Index.html` is available after importing. The local directory is ignored by Git and excluded from the app builds. The importer does not download anything, install fonts or open Photoshop files.

## Credit and use

Unofficial, noncommercial Deadlock Companion. Game artwork © Valve Corporation. Lovely compiled the Graphical Library and recreated community resources including the minimap. Font and other third-party rights remain with their creators. The selected illustrations support the city guide under the [project artwork rules](../../AGENTS.md) and [Steam fan-art terms](https://store.steampowered.com/subscriber_agreement/#2). Catalog entries document provenance only. Keep source archives, raw game sheets and fonts local unless the relevant distribution rights are confirmed.
