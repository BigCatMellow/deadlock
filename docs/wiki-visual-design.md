# Wiki field-guide design — December 11, 2026

Owner outcome: make the existing GitHub Wiki more visual with the repository's
Deadlock assets, while keeping the learning path and short instructions readable.

## Changes

- Existing city panorama as a shallow cover; illustrated six-stage learning links.
- Two-column featured-hero grid using official portraits and nameplates.
- Consistent portrait/nameplate header for all 44 hero pages.
- Dark backing for white name lettering, 176 ability icons and 170 item icons.
- Smaller environment images above learning chapters.
- Optional sections for longer Fundamentals reference material and practice examples.
- A conceptual positioning diagram, explicitly identified as an example rather
  than an actual game-map location.
- Shared Wiki footer for learning, practice, heroes, items, terms and artwork credits.

No app behavior, game values or original source artwork changes. All presentation
uses GitHub-compatible Markdown and permitted HTML; no custom CSS or JavaScript.

## Evidence and limits

- Structural checks pass for 71 projected pages including Home, sidebar and footer.
- Existing headings, lesson tables and ability descriptions survive presentation.
- Every nameplate and ability panel has checked source/output hashes.
- Ability panels contain the unchanged source PNG bytes.
- The publisher preview passes and refuses unmanaged/symlink footer collisions.
- Independent read-only review passed. Assets must reach main before Wiki publication.
- CI renders light/dark desktop/phone previews. Live GitHub rendering is the final check.

The local environment had no working browser binary, and browser download was
blocked. Browser rendering is therefore assigned to CI and final live inspection.
This is a presentation revision, not a full game-data audit.

## Preview correction

The first CI screenshots exposed white navigation icons on the light background.
Those six icons now use the same dark backing. The structural check requires all
six backed navigation images, and checks their embedded source bytes as well.
Phone screenshots showed readable hero headers/cards without horizontal page overflow.
GitHub's own SVG preview rendered an embedded ability PNG correctly.

The same contrast correction covers the item reference. Learning navigation reuses
those backed item icons. The browser matrix includes the item reference as well.
