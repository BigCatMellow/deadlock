# Startup splash

A short title card shown once each time the companion loads, in the spirit of the game's title screen.

- **What shows:** a random city scene, the Deadlock emblem over the wordmark with an "Unofficial companion" line, and one hero. The hero is a random pick from the saved favorites that have character art; with none, any hero.
- **Timing:** about 3 seconds. The city fades up and settles, the emblem turns into place, the wordmark wipes in, the hero steps in from the right, then the card fades to the page underneath.
- **Skip:** a click, tap or any key fades it out at once. The click does not reach the page.
- **Settings:** "Startup splash" switch (on by default), stored as `deadlock-startup-splash-enabled`.
- **Off when:** the switch is off, artwork is hidden, or the page loads in a background tab.
- **Reduced motion** (system or the app's setting): no movement; the card fades in, holds and fades out (1.6 s).
- **Offline:** all layers are embedded in the standalone file; from `src/` they load from the repository copies. No network requests.
- **Art:** see [art-resource-inventory.md](art-resource-inventory.md#startup-splash-artwork-2026-12-10). Hero layers come from the hero introduction. Wiki renders, which carry the hero's backdrop shards, get a soft fade on their square-cut top edge.

Files: `src/features/startup-splash.js`, `src/features/startup-splash.css`. Tests: `tests/startup-splash.test.js` (model), `tests/startup_splash_check.py` (browser). Other browser checks stub the splash out with an init script.
