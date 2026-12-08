# Usability overhaul

Backup: `backup/pre-usability-2026-12-08` preserves the complete pre-redesign tree, including root index, source and built standalone. Review: user-provided December 8 UI review; measured browser findings were reported by its author, not independently reproduced in the connector.

## Accepted changes implemented
- Compact shared roster; Weapon Feel remains a visible mode and legacy #weapons works.
- Direct hero navigation and build access; optional quick view.
- Filter dialog and counted chips, active removable filters.
- Item shop organized by category and tier; search highlights and dims nonmatches; mobile defaults to one color with selectable tabs.
- Shared native-dialog helper and hero/item pickers; original controls and domain logic retained.
- Draft segmented choices and auto-ranking once all three offers are filled; manual compare remains.
- Aligned compare table with no misleading winner labels and swap.
- Log playtest dialog keeps 1–10 rating scale and requires explicit scores.
- Settings gathers existing theme, artwork, explanation and backup controls.
- Version 3 backup envelope preserves core v2 data plus build ownership, artwork and explanation mode; v2 imports leave extra preferences untouched.
- Home uses existing ensemble banner, compact favorites and recent hero shortcut; repeated explore tiles hidden.
- Compact artwork accents on tool pages, sans tool titles, retained hero dossier and home branding.
- No new external asset hosts or gameplay data changes.

## Verification and follow-up
Connector-side JavaScript parse and model checks have passed. `tests/browser_check.py` is a real Chromium regression script covering desktop and phone widths, routes, filter and picker dialogs, focus, ownership export, settings and playtests. It must be executed on a checkout with Playwright; browser verification is not inferred from syntax checks. The connector cannot directly mount repository contents into the local Chromium environment. The branch is intentionally not merged until browser verification or explicit acceptance of that limitation. Grouped global search, mobile bottom navigation, detailed help-label consolidation, and richer Learn resume behavior remain follow-up, not claimed complete.
