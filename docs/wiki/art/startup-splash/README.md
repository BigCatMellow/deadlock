# Startup splash artwork

Resource collection only. No splash animation, application logic, or standalone build changes.

This folder holds selected original-resolution environment, map, ensemble, and branding images for potential use in the free unofficial companion. See `sources.json` for the verified source listings and `manifest.json` for actually retrieved files, dimensions, SHA-256 hashes, and any download failures. The source listing alone is not evidence of a successful download.

## Web copies used by the startup splash

`make_web.py` writes the downsized copies the companion embeds to `web/` (record: `web/manifest.json`). See [docs/startup-splash.md](../../../startup-splash.md).

## Existing reusable assets (do not duplicate)

- `../hero-renders/<hero>/render.webp` — 44 character layers.
- `../hero-intros/<hero>/intro-background.webp` — 44 character background layers.
- `../hero-wordmarks/<hero>/name.svg` — 44 individual hero wordmarks.
- `../hero-renders/intro-manifest.json` — authoritative intro asset inventory.
- `../game/environment/` — five already collected game screenshots.
- `../game/promotional/` — existing Valve promotional images and logo PNG.

## Usage notes

Keep the wordmark and emblem distinct. For an eventual startup design, city backgrounds and existing hero layers can be combined without creating duplicate renders. The complete title-screen image is primarily a visual reference because it contains original UI text. The city plaza is lower resolution but retained for its illustrated composition; do not upscale it or claim 4K resolution. Group images are static art, not a personalized rendering.

## Rights

Valve artwork remains Valve's property. See [Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/#2) and the owner-approved project artwork policy in [AGENTS.md](../../../../AGENTS.md). Wikimedia Commons identifies the text wordmark as public domain, subject to other restrictions such as trademark. The art is not covered by the project code licence. Use only for this noncommercial fan project; do not redistribute as a standalone asset dump.
