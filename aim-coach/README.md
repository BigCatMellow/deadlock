# Aim Coach for Deadlock

Unofficial, free, fan-made aim trainer and sensitivity finder for Deadlock. Not affiliated with or endorsed by Valve.

- Owner: bt 7274
- Live copy: Claude artifact "Deadlock Aim Coach"
- Research notes, method and decisions: [BigCatMellow/aim_training](https://github.com/BigCatMellow/aim_training)
- Status: v5 (coach-led sessions), 2026-12-29

## Run

Open `index.html` in a browser. Click the play area to lock the mouse. On file:// Chrome needs `--allow-file-access-from-files` so the page can load `heroes.json`; a local server (`python -m http.server`) works too. The AI coach and cross-device sync only work inside the Claude artifact; elsewhere the built-in coach and local storage are used.

## How it works

You don't pick drills. Press **Start session** and the coach builds it, explaining each block.

1. **First look**: seven fixed-difficulty drills to build a profile.
2. **Sens**: tuned during the next sessions (a staircase: down on overshoot or many corrections, up on stopping short or slow arrival), then locked. Re-checked after 30 days; only changes if the difference is over 5%. Changing sens often teaches the hand nothing sticks.
3. **One habit at a time** (`FLAWS` in `app.js`): the habit that repeats most in the last 12 runs, weighted by size and importance, goes through the Five-A stages (Carson & Collins 2011):
   - **Feel it**: do the habit on purpose, then its opposite (old way / new way contrast).
   - **Fix it**: easier targets, explicit fix, feedback after every run. More support if it stalls.
   - **Automatic**: normal varied targets, mixed drills, one short cue, feedback only when it slips. Needs 75% of normal runs in range on two different days.
   - **Prove it**: pressure runs (smaller, faster, one try), a cold start and a tired finish. Has to hold in all three.
   - **Holding**: cold re-checks after 7 and 30 days. A slip (in a check or in 2 of 3 later runs, free play included) brings the habit back straight into Automatic.
4. Runs done on purpose or on easier targets are kept out of scores, the profile and habit detection.

Habits measured: sliding through targets, too many corrections, overshooting, stopping short, wrong start direction, waiting on target, firing before on target, firing while off target, body shots, trailing, late on direction changes, uneven flicks, drifting off head height, playing too safe.

Other parts:

- **Heroes and guns** (`heroes.json`): every hero's gun from the community Deadlock API snapshot of 17 Dec 2026. Unlimited ammo, no reloading. Holding fire widens the spread up to the gun's own maximum (`penMin`, `penMax` in degrees, from `m_AimingShootSpreadPenalty` in the game's `abilities.vdata`). Shotguns fire the game's own pellet pattern (`pat`, degrees right and up of the crosshair) with a little spread around each pellet (`patSpread`), and the first pellet goes dead centre. The game files do not name the unit or say which way is up; degrees and up are assumed. Drifter's pellets do their damage once per shot (`once`). Check: `tests/aim_spread_check.py`.
- **Paper targets** (`range.js`): enemies are torn paper sheets on a stake, and bullets leave holes. The drawn hero is the hit area: every part inside the red edge counts, coat and weapon too, and the red ring is the head. Empty paper does not count. Smaller and larger targets have smaller and larger pictures. Heroes without a sheet, and the page opened as a file, use a plain shape. Check: `tests/aim_hit_area_check.py`. 26 upright heroes have a sheet. A plain figure shows until the pictures load.
- **Sounds**: each hero's own gun (three shots and an echo; Bebop and Graves hold a beam), and the game's hit, headshot, kill and orb sounds. Only the picked hero's files are loaded. Opened as a file, or before they are loaded, plain sounds play. Check: `tests/aim_sound_check.py`.
- **Shooting range**: mixed paper heroes and floating orbs. It does not feed the sens tuner, the habits or the flick statistics.
- **Your mouse**: the first visit asks for mouse DPI and Deadlock sens, once, and only while both are still the starting guess (800 and 0.8). It waits for the sync, so an answer never replaces synced settings. Check: `tests/aim_first_question_check.py`.
- **Orb timing**: soul orbs with the game's own window. They are dim and can't be hit for 0.65 s, then light up and can be hit for 0.70 s (measured in the real game, see `trainer/AGENTS.md`). A ring shows the moment for the first half of the orbs. It tells you per orb: seconds after it lit up, too early, too slow or missed. Early means the bullet would arrive before the orb lights up. One round of 12 is in every session after the first look. Orb lane has the same window. Soul orbs does not: the sens tests and habits are measured with it. How high and fast orbs rise is a guess. Check: `tests/aim_orb_timing_check.py`.
- **Free play**: any drill; still watched for habits and slips.
- **Sens tools**: live tune and blind test by hand; using a result locks it.
- **AI coach**: explains the data and can suggest which habit to work on next; the sessions themselves are rule-based and work without it.
- `?debug` exposes internals on `window.__aim` for headless tests.

## Known gaps

- Third-person camera offset not simulated; the crosshair is the eye ray.
- Tuner and habit thresholds are educated guesses, checked only in simulation and headless runs.
- Hero voice lines left out.

## Assets

All game art is Valve's, used under the project's artwork policy (see `/AGENTS.md`, Steam Subscriber Agreement 2.D). Copies made from images already in this repository:

| Path | From |
|---|---|
| `assets/plates/` | `trainer/assets/hero-plates/` (renamed to API hero ids) |
| `assets/art/` | `trainer/assets/hero-art/` (renamed to API hero ids) |
| `assets/range/` | `docs/wiki/art/hero-fullbody/`, made smaller by `tests/make_range_art.py`. AI-assisted full-body reconstructions; credits in that folder's `manifest.json` |
| `assets/names/` | `trainer/assets/hero-names/` (renamed, fill set to white) |
| `assets/ui/` | `trainer/assets/ui/` |
| `assets/sound/` | the installed game, by `tests/aim_sounds/generate.py`; `sounds.json` lists the game path of every file |
| `assets/nav/` | trainer mode glyphs |

Hero colours come from the API's `colors.style_hex`.
