# Hero introduction — three-hero prototype (2026-12-09)

A short vintage title card that plays when the user deliberately selects a different hero.
It is a temporary layer over the page: it sweeps in from the left, shows the illustration and
name, then leaves toward the right and reveals the hero page, which has already rendered
underneath. Nothing on the hero page changes.

Status: **prototype for visual evaluation**. Wraith, Mo & Krill and Haze only. Do not expand to
the roster until the feel is approved.

## Files

| Path | Role |
|---|---|
| `src/features/hero-intro.js` | Trigger, decision, artwork preload, animation, cleanup, setting |
| `src/features/hero-intro.css` | Title-card composition, desktop and mobile, light and dark |
| `src/features/usability.js` | One hook line: adds the *Introduction animations* switch to Settings |
| `src/index.html` | Include block only (stylesheet in head, script after feedback polish) |
| `tests/build.py` | Inlines `features/*.css` as well as `fx/*.css` |
| `tests/hero-intro.test.js` | Timing, prototype roster, navigation parsing, decision matrix, source hygiene |
| `tests/hero_intro_check.py` | Offline browser check of the standalone at 1440 px and 390 px, plus reduced motion |
| `docs/hero-intro/` | Visual evidence: stage contact sheet, mobile and light theme, two GIFs |

## Sequence

| Stage | Time | What moves |
|---|---|---|
| A — Entrance | 0–250 ms | Card sweeps in from the left; illustration slides into its arch; page is dimmed |
| B — Reveal | 250–750 ms | Name wipes in, ornament rules draw, descriptor fades up; sunburst settles |
| C — Exit | 750–1050 ms | Card leaves to the right; the page is revealed behind its trailing edge |
| D — Completion | 1050 ms | Layer removed; a hard cap removes it at 1450 ms whatever happens |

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

Click, tap or Escape dismisses it in 160 ms. A new hero selection replaces the current
intro immediately (never two at once); the latest request wins. Navigating elsewhere,
the page being hidden, or motion/artwork being switched off mid-sequence removes it.
If the requested hash change does not arrive within 600 ms (navigation cancelled), it is removed.

## Implementation decisions

- **No second router.** The module listens for the same `data-go` clicks the app already
  handles, in the capture phase, and starts the card in the same event. The app's own handler
  then calls `go()`, and the destination renders as usual underneath.
- **No second artwork loader.** Sources come from the existing registry: `intro:<normalized
  name>` through `artCandidates()` first, then the embedded `hero:<name>` image, then the
  app's already-loaded or candidate `hero:` URLs. Images are decoded with `Image.decode()` at
  idle time after load, so the intro never waits for the network. No new hosts or requests.
- **Separate key.** `intro:<name>` takes priority as soon as dedicated artwork is registered;
  roster (`hero:`) and profile (`profile:`) art are untouched.
- **Interim artwork.** The embedded official illustrated hero card (280 × 380, transparent PNG)
  passes the visual bar for the prototype, so it is reused. It is shown in an arched window at
  its native proportions with `object-fit: cover`; it is never stretched.
- **Per-hero composition** in `HEROES` (`hero-intro.js`): focal point, window aspect, and a
  `tone` for dark artwork. Mo & Krill uses a wider window (0.92) and a lower focus; Haze gets
  a warmer, stronger backlight and slight lift so the silhouette reads.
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
  deliberate selection, page renders underneath, completes under 1.5 s, interface unblocked
  afterwards; no replay on subpages or same hero; Escape and click dismissal; three rapid
  selections never overlap and the last wins; hero without intro art navigates immediately;
  back/forward, reload and direct links do not play; Settings switch persists across reload and
  leaves the artwork switch alone; artwork-off and in-app reduce motion skip; all main routes
  still work; no console errors. Separate context with `prefers-reduced-motion: reduce`.
- `python tests/browser_check.py` and `python tests/offline_art_check.py` — unchanged, pass.
- Full-page pixel comparison against `main`'s standalone for `#heroes`, Wraith overview,
  Mo & Krill abilities, Haze builds and counters at both widths: identical.

## Remaining artwork dependencies

1. **Dedicated introduction illustrations.** Interim cards are 280 × 380; the desktop arch shows
   them at up to ~1.5× (560 px tall), so they are slightly soft. Target: illustrated (not 3D render),
   at least ~900 px tall, transparent or cleanly croppable to the arch, consistent style across
   the roster. Register as `intro:<normalized name>` (embedded via the existing
   `tests/embed_game_art.py` manifest flow, with provenance in `docs/art-resource-inventory.md`).
2. **Source.** Same open question as PR #7: no permitted, complete illustrated set is in the
   repository yet. Candidate families noted there (`hero_card_gloat` / `hero_card_critical`
   in the public image index; official release art) are unverified for style, size and
   permission. The network in this environment could not reach them, so none were added.
3. **Per-hero composition** for the other 41 heroes (focus, aspect, tone), set after review.
4. Wraith's and Mo & Krill's interim cards are cropped by the card frame (shoulder at the right
   edge; Mo cut on the left). Dedicated art would remove this.

## Failures and limitations

- The hero page renders in the same moment as the click, so during the 250 ms sweep the new page
  is visible (dimmed) on the not-yet-covered side. Holding the old page would mean touching
  routing, which this task forbids.
- Headless video capture is used for the GIFs; it can drop frames, so the real animation is
  smoother than the recording.
- Shell network access was blocked (proxy), so higher-resolution artwork could not be fetched or
  evaluated. Everything uses images already embedded in the repository.
