# Startup splash

A short title card shown once each time the companion loads, in the spirit of the game's title screen.

- **What shows:** a random city scene with the Deadlock emblem over the wordmark and an "Unofficial companion" line, centred and large, as on the game's title screen.
- **Hero layer (switched off):** the code can also show one hero (a random favorite with character art, otherwise any hero) stepping in on the right. It is off (`SHOW_HERO = false` in `startup-splash.js`) because about half the character layers carry their backdrop shards, which look pasted on over a city scene. Turn it back on once every hero has a clean cutout.
- **Timing:** about 4.7 seconds. In: the city fades up and settles, the emblem turns into place, the wordmark wipes in left to right, then the line under it. The complete card holds for about a second. Out, in reverse: the line goes, the wordmark erases left to right, the emblem turns back and swells until it fills the screen as it fades while the city dims, and only then does the dark card lift and the site fade in.
- **Skip:** a click, tap or any key fades it out at once. The click does not reach the page.
- **Settings:** "Startup splash" switch (on by default), stored as `deadlock-startup-splash-enabled`.
- **Off when:** the switch is off, artwork is hidden, or the page loads in a background tab.
- **Reduced motion** (system or the app's setting): no movement; the card fades in, holds and fades out (2.4 s).
- **Offline:** all layers are embedded in the standalone file; from `src/` they load from the repository copies. No network requests.
- **Art:** see [art-resource-inventory.md](art-resource-inventory.md#startup-splash-artwork-2026-12-10). When enabled, hero layers come from the hero introduction.

Files: `src/features/startup-splash.js`, `src/features/startup-splash.css`. Tests: `tests/startup-splash.test.js` (model), `tests/startup_splash_check.py` (browser). Other browser checks stub the splash out with an init script.
