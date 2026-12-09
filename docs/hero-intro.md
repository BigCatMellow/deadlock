# Hero introduction — three-hero prototype (2026-12-09)

A short vintage title card that plays when the user deliberately selects a different hero.
It is a temporary layer over the page: it sweeps in from the left, shows the illustration and
name, then leaves toward the right and reveals the hero page, which has already rendered
underneath. Nothing on the hero page changes.

Status: **prototype for visual evaluation**. Warden, Mo & Krill and Haze only. Do not expand to
the roster until the feel is approved.

Artwork: the full / half-body cutouts found for PR #7 (Deadlock Graphical Library), **not** the
roster card or profile art. Wraith has no cutout in that set, so Warden stands in as the
conventional upright composition; Wraith (and every hero without a cutout) opens without an intro.

## Files

| Path | Role |
|---|---|
| `src/features/hero-intro.js` | Trigger, decision, artwork preload, animation, cleanup, setting |
| `src/features/hero-intro.css` | Title-card composition, desktop and mobile, light and dark |
| `src/features/usability.js` | One hook line: adds the *Introduction animations* switch to Settings |
| `src/index.html` | Include block only (stylesheet in head, script after feedback polish) |
| `tests/build.py` | Inlines `features/*.css` as well as `fx/*.css` |
| `tests/embed_game_art.py` | `pack_intro()`: embeds hash-verified `intro:` art from its own manifest |
| `docs/wiki/art/hero-renders/` | The three cutouts (same bytes as PR #7) and `intro-manifest.json` |
| `tests/offline_art_check.py` | Counts the 400 game images separately from `intro:` images |
| `tests/hero-intro.test.js` | Timing, prototype roster, navigation parsing, decision matrix, source hygiene |
| `tests/hero_intro_check.py` | Offline browser check of the standalone at 1440 px and 390 px, plus reduced motion |
| `docs/hero-intro/` | Visual evidence: stage stills (current sequence); mobile and light stills of the settled card |

## Sequence

| Stage | Time | What happens |
|---|---|---|
| A — Entrance | 0–550 ms | The character arrives **alone**, left to right, over the dimmed page |
| B — Build | 450–1250 ms | The backdrop grows out from behind the figure (circle reveal from the arch centre), then the arch rises, the sunburst settles and the frame fades in |
| B — Name | 950–1500 ms | Name wipes in, ornament rules draw, descriptor fades up |
| B — Hold | to 2100 ms | Settled title card |
| C — Exit | 2100–3350 ms | Reverse of the build: descriptor, rules and name wipe out, frame fades, sunburst and arch recede, the backdrop shrinks back into the figure. Then the character **bounces out**: a small wind-up to the left, then off to the right |
| D — Completion | 3350 ms | Layer removed; a cap removes it 300 ms after the sequence should end (timed from the first animation frame), with an absolute backstop 1.5 s after that |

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
- **Separate key, no fallback.** Only `intro:` art is used. Roster (`hero:`) and profile
  (`profile:`) art are untouched and never shown in the intro; a hero without a cutout skips it.
- **Artwork.** Full / half-body cutouts (transparent WebP, 810–1200 px) from the Deadlock
  Graphical Library candidates already verified in PR #7; same files and SHA-256. Each figure
  stands in front of an Art Deco arch, rises from the bottom edge, and keeps its proportions
  (`object-fit: contain`, never stretched). Provenance: `docs/wiki/art/hero-renders/intro-manifest.json`
  and `docs/art-resource-inventory.md`.
- **Per-hero composition** in `HEROES` (`hero-intro.js`): anchor point, figure height and `tone`.
  Mo & Krill (wide, airborne pose) is anchored higher and allowed past the arch on mobile; Haze
  gets a stronger backlight so the dark figure reads.
- **Typography** follows the dossier header: Georgia, uppercase, large. The descriptor is the
  hero's existing role line, in the companion's condensed face. Long names are shrunk to fit,
  never wrapped or clipped (checked at 390 px).
- **Theme.** Dark and light use the existing palette (`--art-gold`, `--art-grade`, paper tones).
- **Accessibility.** The layer is `aria-hidden` and not focusable; focus and the page's
  accessibility tree are unchanged. It is marked `data-fx` so the offline export strips it.

## Verification (this branch)

- `python tests/check.py` — 0 failures, including 11 new hero-intro checks.
- `node tests/hero-intro.test.js` — timing, roster, parsing and 11 decision cases.
- `python tests/hero_intro_check.py` — offline standalone, 1440 × 900 and 390 × 844: plays on
  deliberate selection with the embedded 1200 px cutout, page renders underneath, completes before the cap, interface unblocked
  afterwards; no replay on subpages or same hero; Escape and click dismissal; three rapid
  selections never overlap and the last wins; heroes without intro art (Abrams, Wraith) navigate
  immediately;
  back/forward, reload and direct links do not play; Settings switch persists across reload and
  leaves the artwork switch alone; artwork-off and in-app reduce motion skip; all main routes
  still work; no console errors. Separate context with `prefers-reduced-motion: reduce`.
- `python tests/browser_check.py` and `python tests/offline_art_check.py` — unchanged, pass.
- Full-page pixel comparison against `main`'s standalone for `#heroes`, Wraith overview,
  Mo & Krill abilities, Haze builds and counters at both widths: identical.

## Remaining artwork dependencies

1. **Cutouts for the rest of the roster.** The Graphical Library set has 23 of 44 heroes
   (see PR #7 manifest). Missing include Wraith, Abrams, Baba, Bebop, Celeste, Deadman Danny,
   Graves, Holliday, Infernus, Lady Geist, McGinnis, Nurse Harrow, Paige, Rat King, Shiv, Silver,
   Solomon, Venator, Victor, Violet and Yamato.
2. **Visual review** of the other 20 available cutouts (current appearance, pose, crop) before
   they are registered as `intro:` keys.
3. **Per-hero composition** values (anchor, height, tone) for each added hero.
4. **Offline export copies.** The in-app *Save offline artwork copy* re-packs only the keys the
   app lists (`allArtKeys()` in `index.html`, owned by duma), so `intro:` art is not carried into
   copies made that way; those copies simply skip the intro. Adding `intro:` keys there is a
   one-line change for duma if wanted. The built `dist/` standalone does include them.

## Failures and limitations

- The hero page renders in the same moment as the click, so while the figure enters alone the new
  page is visible, dimmed, behind it until the backdrop covers it. Holding the old page would mean
  touching routing, which this task forbids.
- The cutouts are stylized game-render captures rather than painted illustrations; they were
  chosen by the owner for this layer. Their colors are muted slightly with the app's existing
  `--art-grade` filter so they sit in the palette.
- The standalone grows by about 440 KB for the three embedded cutouts.
