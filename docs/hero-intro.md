# Hero introduction — three-hero prototype (2026-12-09)

A short vintage title card that plays when the user deliberately selects a different hero.
It is a temporary layer over the page: it sweeps in from the left, shows the illustration and
name, then leaves toward the right and reveals the hero page, which has already rendered
underneath. Nothing on the hero page changes.

Status: **all 44 guide heroes**. Approved by the owner on the three-hero prototype, then
rolled out.

Look: a splash title card built from the game's own layers, like the official hero
release cards: the official **name logo** on the left, the hero's **background art** behind the
character on the right, on a near-black ground. Each layer animates on its own.

| Layer | Key | Source |
|---|---|---|
| Character | `intro:<name>` | Deadlock Graphical Library cutouts (23 heroes, same files as PR #7); Deadlock Wiki renders (21 heroes, owner decision 2026-12-09) |
| Background art | `intro-scene:<name>` | Game hero background (`heroes/backgrounds/<hero>_bg.png`, Deadlock asset API), 2048 px derivative |
| Name logo | `intro-name:<name>` | Official hero `name_image` **SVG** (vector, embedded as-is) |

Graphical Library cutouts and SVG logos are copied byte-for-byte from `art/full-body-renders`.
Wiki renders are downloaded by `docs/collect-wiki-cutouts.py` (a branch-only workflow), checked
against the hashes the art branch recorded where it had them, required to be transparent, and
reduced to 1200 px like the Graphical Library set; provenance in `wiki-cutouts.json`. Background art is
resized from the art-branch original (4096 px) to 2048 px WebP to keep the standalone small; the
manifest records the original's hash and the derivation. Roster and profile art are never used. The wiki renders for the 21 heroes **include the hero's
backdrop shards** around the character, so for those heroes the character arrives with a slice
of backdrop, and the full background art then builds behind it as usual.

## Files

| Path | Role |
|---|---|
| `src/features/hero-intro.js` | Trigger, decision, artwork preload, animation, cleanup, setting |
| `src/features/hero-names.js` | How each hero's name comes in, one move per hero. An exact copy of the practice app's (`trainer/app/names.js`); `tests/check.py` compares them |
| `src/features/hero-intro.css` | Splash composition, desktop and mobile |
| `src/features/usability.js` | One hook line: adds the *Introduction animations* switch to Settings |
| `src/index.html` | Include block only (stylesheet in head, script after feedback polish) |
| `tests/build.py` | Inlines `features/*.css` as well as `fx/*.css` |
| `tests/embed_game_art.py` | `pack_intro()`: embeds the hash-verified layers; SVG logos must be plain vector art (no script, event handlers or external references) |
| `docs/wiki/art/hero-renders/<hero>/render.webp` | Character layers: 23 Graphical Library cutouts, 21 wiki renders |
| `docs/wiki/art/hero-renders/intro-manifest.json` | Provenance and hashes for all 132 layers |
| `docs/wiki/art/hero-renders/wiki-cutouts.json` | Download record for the 21 wiki renders |
| `docs/collect-wiki-cutouts.py`, `.github/workflows/collect-wiki-cutouts.yml` | Branch-only collector for the wiki renders |
| `docs/wiki/art/hero-intros/<hero>/intro-background.webp` | Game background art, 2048 px |
| `docs/wiki/art/hero-wordmarks/<hero>/name.svg` | Official name logos (SVG) |
| `tests/offline_art_check.py` | Counts the 400 game images separately from `intro:` images |
| `tests/hero-intro.test.js` | Timing, prototype roster, navigation parsing, decision matrix, source hygiene |
| `tests/hero_intro_check.py` | Offline browser check of the standalone at 1440 px and 390 px, plus reduced motion |
| `docs/hero-intro/` | Stage stills, and the settled card for all 44 heroes on desktop and mobile |

## Sequence

| Stage | Time | What happens |
|---|---|---|
| A — Entrance | 0–600 ms | The character arrives **alone**, sweeping left to right across the dimmed page to its place on the right |
| Background | 0 ms | The dark ground and the game's background art are complete in the first frame, so the hero page is never seen before the splash (owner, 2026-12-31) |
| B — Name | 1000–1400 ms | The name logo comes in, then the three tags |
| B — Name | 850–1840 ms | The name comes in the hero's own way (owner, 2026-12-28); then the untouched logo takes over. If the letters can't be read, the logo wipes in, 1000–1400 ms |
| B — Hold | to 2300 ms | Settled splash card |
| C — Exit | 2300–3510 ms | Reverse of the build: the logo wipes out, the background art recedes, the ground shrinks back into the character. Then the character **bounces out**: a small wind-up to the left, then off to the right |
| D — Completion | 3510 ms | Layer removed; a cap removes it 300 ms after the sequence should end (timed from the first animation frame), with an absolute backstop 1.5 s after that |

Stage B timings live in the `STEPS` table and stage C timings in the `EXIT` table in `hero-intro.js`, for tuning. The owner lifted the
earlier 1.5 s limit; the hold gives the name time to read.

Transforms, opacity and clip-path only, driven by the Web Animations API. No
`requestAnimationFrame` loop, no interval, no particles. Grain is a static SVG noise tile.

## When it plays

Plays only for a click (pointer, touch or keyboard activation) on a control that navigates to a
**different** hero (`data-go="hero/<id>…"`). It does not play for:

- Overview / Abilities / Builds / Counters, or any link to the hero already shown.
- Refresh, a direct `#hero/<id>` link, a restored session, browser back or forward. These
  never pass through a click.
- *Introduction animations* off (Settings; stored in `localStorage` as
  `deadlock-hero-intro-enabled`, separate from the artwork setting).
- `prefers-reduced-motion: reduce`, or the app's own *Reduce motion* switch.
- Artwork hidden (`html.art-disabled`).
- A hero without suitable introduction artwork, or artwork that is not decoded yet. Navigation is
  never delayed: the intro is skipped and the image keeps loading for next time.

Click, tap or Escape dismisses it in 180 ms. A new hero selection replaces the current
intro immediately (never two at once); the latest request wins. Navigating elsewhere,
the page being hidden, or motion/artwork being switched off mid-sequence removes it.
If the requested hash change does not arrive within 600 ms (navigation cancelled), it is removed.

## Implementation decisions

- **No second router.** The module listens for the same `data-go` clicks the app already
  handles, in the capture phase, and starts the card in the same event. The app's own handler
  then calls `go()`, and the destination renders as usual underneath.
- **No second artwork loader.** Sources come from the existing registry first: `intro:<normalized
  name>` through `artCandidates()` (the standalone embeds these as data URIs). When running from
  `src/`, the repository copy is read by relative path. Images are decoded with `Image.decode()` at
  idle time after load, so the intro never waits. No new hosts or network requests.
- **Separate keys, no fallback.** Only `intro:` / `intro-scene:` / `intro-name:` layers are used.
  The cutout is required; without it the hero skips the intro. A missing background leaves the
  plain ground; a missing logo falls back to the hero name in type.
- **Composition.** Desktop: logo left (34% width, vertically centred), background art full-bleed
  anchored right, character on the right rising from the bottom edge. Mobile: background art and
  character on top, logo below. Artwork keeps its proportions (`object-fit`, never stretched).
- **Per-hero values** in `HEROES` (`hero-intro.js`): figure anchor (`x`, `y`), height `h` and box
  width `w` (default 0.56). Wide or airborne poses (Billy, Drifter, Mo & Krill, Paradox, Pocket,
  Vyper) sit higher; Abrams, Deadman Danny, Kelvin, McGinnis and The Doorman use a narrower
  box so the logo stays clear.
- **SVG logos.** The app's general image check admits only PNG/JPEG/WebP/GIF data, so the module
  reads the embedded SVG logo itself and accepts only a plain base64 SVG data URI, shown through
  `<img>` (which never runs scripts). The build refuses any SVG with active or external content.
- **Preloading.** After load, heroes' layers are decoded one at a time in idle moments (all 44
  ready about 5 s after the app on a desktop). Hovering, touching or focusing a hero card warms
  that hero first. If art is not decoded yet when clicked, the intro is skipped, never waited for.
- **Theme.** The card keeps the game's dark splash look in both app themes.
- **Accessibility.** The layer is `aria-hidden` and not focusable; focus and the page's
  accessibility tree are unchanged. It is marked `data-fx` so the offline export strips it.

## Verification (this branch)

- `python tests/check.py` — 0 failures, including 11 new hero-intro checks.
- `node tests/hero-intro.test.js` — timing, roster, parsing and 11 decision cases.
- `python tests/hero_intro_check.py` — offline standalone, 1440 × 900 and 390 × 844: plays on
  deliberate selection with the embedded 1200 px cutout, page renders underneath, completes before the cap, interface unblocked
  afterwards; no replay on subpages or same hero; Escape and click dismissal; three rapid
  selections never overlap and the last wins; a hero removed from the intro set (Abrams, Wraith in the test) navigates
  immediately;
  back/forward, reload and direct links do not play; Settings switch persists across reload and
  leaves the artwork switch alone; artwork-off and in-app reduce motion skip; all main routes
  still work; no console errors. Separate context with `prefers-reduced-motion: reduce`.
- `python tests/browser_check.py` and `python tests/offline_art_check.py` — unchanged, pass.
- Full-page pixel comparison against `main`'s standalone for `#heroes`, Wraith overview,
  Mo & Krill abilities, Haze builds and counters at both widths: identical.

## Remaining artwork dependencies

1. **Clean cutouts for 21 heroes** (Abrams, Baba, Bebop, Celeste, Deadman Danny, Graves, Holliday,
   Infernus, Lady Geist, McGinnis, Nurse Harrow, Paige, Rat King, Shiv, Silver, Solomon, Venator,
   Victor, Violet, Wraith, Yamato). They currently use Deadlock Wiki renders with the backdrop
   shards included, by owner decision "for now". If the Graphical Library releases them, swap the
   files and their manifest entries; nothing else changes.
2. **Offline export copies.** The in-app *Save offline artwork copy* re-packs only `allArtKeys()`
   in `index.html` (duma), so copies made that way skip the intro. The built `dist/` includes it.

## Failures and limitations

- The hero page renders in the same moment as the click, so while the figure enters alone the new
  page is covered from the first frame (since 2026-12-31) and shows again as the backdrop closes on the way out. Holding the old page would mean
  touching routing, which this task forbids.
- The standalone grows by about 11 MB for the 132 embedded layers (now about 25.7 MB in all).
  Smaller background derivatives would trim it if size matters.
