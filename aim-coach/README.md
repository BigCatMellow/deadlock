# Aim Coach for Deadlock

Unofficial, free, fan-made aim trainer and sensitivity finder for Deadlock. Not affiliated with or endorsed by Valve.

- Owner: bt 7274
- Live copy: Claude artifact "Deadlock Aim Coach"
- Research notes, method and decisions: [BigCatMellow/aim_training](https://github.com/BigCatMellow/aim_training)
- Status: v4 (Deadlock edition, live sens tune), 2026-12-29

## Run

Open `index.html` in a browser. Click the play area to lock the mouse. On file:// Chrome needs `--allow-file-access-from-files` so the page can load `heroes.json`; a local server (`python -m http.server`) works too. The AI coach and cross-device sync only work inside the Claude artifact; elsewhere the built-in coach and local storage are used.

## What's in it

- **Heroes and guns** (`heroes.json`): every hero's gun from the community Deadlock API snapshot of 17 Dec 2026 (`docs/item-ability-combos/raw/items.json` `weapon_info`, `heroes.json` `starting_stats`). Damage, fire rate, bursts, clip/reload, bullet speed and drop, spread, crit bonus, falloff. Source inches converted to metres.
- **Scenarios** (`engine.js`): soul orbs, peeks, one-shot headshots, reaction, duel strafe, jumper (jumps + dashes), long range, teamfight (3 enemies), lane (secure souls, last-hit troopers).
- **Sensitivity**: Deadlock yaw 0.044 deg per count (2x CS2). FOV 90 is treated as Source 4:3 horizontal and converted by aspect (ASSUMED).
- **Live sens tune** (`app.js`, `newTuner` / `tuneStep`): every 4 flicks of 8 deg or more, sens goes down on overshoot (>10%) or many corrections (>1.8 per flick), up on undershoot (>12%) or slow arrival with few corrections. Step starts at 10% and halves each time the direction flips (min 1%). Ends at 5 flips with step <= 1.5%, or 5 holds in a row; result is the geometric mean of the last 4 flip points. Thresholds are guesses; in simulation the median lands within about 5% of the true optimum.
- **Coaching**: skill arcs (baseline, practice, transfer test the next day), assistance ladder, one correction per run.

## Known gaps

- Third-person camera offset not simulated; the crosshair is the eye ray.
- Tuner not yet checked with real hands, only in simulation and headless runs.
- Hero voice lines left out.

## Assets

All game art is Valve's, used under the project's artwork policy (see `/AGENTS.md`, Steam Subscriber Agreement 2.D). Copies made from images already in this repository:

| Path | From |
|---|---|
| `assets/plates/` | `trainer/assets/hero-plates/` (renamed to API hero ids) |
| `assets/art/` | `trainer/assets/hero-art/` (renamed to API hero ids) |
| `assets/names/` | `trainer/assets/hero-names/` (renamed, fill set to white) |
| `assets/ui/` | `trainer/assets/ui/` |
| `assets/nav/` | trainer mode glyphs |

Hero colours come from the API's `colors.style_hex`.
