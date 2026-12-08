# City art direction — implementation, 2026-12-08

The notes below record the earlier implementation. The current [owner-approved artwork policy](../AGENTS.md#artwork-policy-owner-approved-2026-12-08) now permits suitable repository-local game images for noncommercial fan use, subject to applicable terms. Source-specific restrictions still apply.

The site uses four visually inspected official Steam store screenshots from Valve's existing CDN: street, hideout, amber shrine and blue shrine. Source pages: [Deadlock Steam page](https://store.steampowered.com/app/1422450/Deadlock/) and [official screenshot links indexed by HiddenKing](https://hiddenking.gg/wallpapers/). The exact image identifiers, focal points and 44 hero assignments are in `src/features/city-art.js`. All four images are 1920 × 1080 JPG; byte sizes not independently measured. No image binaries committed.

The earlier inventory identifies city concept art and community cutouts. The wiki [media policy](https://deadlock.wiki/Deadlock_Wiki:Images_and_media_policy) restricts uploaded media to use on its site. Its images are therefore reference-only; no hotlinking to the wiki. Community cutout permission and actual alpha remain unverified. The current implementation layers and feather-masks existing hero portraits over environment art; it does not claim true full-body cutouts. The hero-to-scene pairings are aesthetic choices, not lore claims.

## Behavior

- Each of the eight main sections and all 44 hero profiles has an environment assignment.
- Hero headers, the home masthead and section banners use the selected official screenshot; a low-opacity wallpaper extends behind the page.
- The original procedural skyline and existing illustrations remain visible until the new art loads; artwork-off and offline operation still work.
- Builds and draft panels remain opaque. No build, draft, glossary, routing or tracker logic changed.
- Images are registered through the existing loader and limited to the already allowlisted Steam CDN. No new external host or fetch mechanism; new requests are for the four selected image URLs when art is enabled.
- The art layer is decorative, stationary, responsive and noninteractive. Source credits link to the Steam page.
- Offline artwork packing does not embed the new environment screenshots; the feature rebuilds them on reopen and falls back to original art offline.

## Verification

Compile JavaScript, run `python tests/build.py` and `python tests/check.py` (including `node tests/city-art.test.js`). Browser review: open all routes, switch heroes, switch Builds/Overview, compare heroes, toggle artwork, light/dark theme, narrow viewport, offline, failed image requests and export. Verify readable text, controls, focus, no stale art, no extra requests to wiki or community Drive, and no console errors.

Connector-side verification passed all 44 hero assignments, route assignments, URL allowlist, JS compilation and standalone reconstruction. Actual browser verification remains outstanding.

## Wallpaper visibility correction

The initial wallpaper was nested in the animated page and heavily dimmed. Move the single fixed wallpaper directly under body, outside the route animation's stacking and containing context. Use the same selected scene key for the wallpaper and header, with full image opacity and a separate theme-specific contrast veil. Keep cards readable and match tools opaque. The existing art-off and offline fallback remain in place. Browser review must confirm visible viewport coverage, scrolling, route changes, both themes and artwork-off.

## Art hierarchy redesign

Supersedes the same-image wallpaper experiment. Header art and wallpaper use different existing Steam scenes. Wallpaper is softened, desaturated and darkened separately; immersive, atmospheric and functional modes control intensity. Home and character dossiers emphasize feature art, browsing pages use distinct color accents and surface treatments, and Builds / Draft use compact mastheads and quiet backgrounds. Compare emphasizes opposing portrait panels. No new asset URLs, host, network mechanism or gameplay changes. Existing portrait crops remain the foreground; true cutouts still require verification. The pure design test exercises all eight main routes and 44 × four hero tabs (184 cases). Browser appearance and real-image rendering still require review.

## Home banner restoration

Home uses the original `banner` artwork from the core loader rather than a replacement city screenshot. The separate hideout wallpaper and every other page's scene remain unchanged. The route test enforces the special home feature key. No new artwork or source host added.
