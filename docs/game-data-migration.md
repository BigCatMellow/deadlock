# Deadlock game data migration

A routine Deadlock patch should take one edit per changed fact. Hero profiles, Compare, Items, Builds, and factual Wiki references should read or generate from the same checked-in data. The hosted app and the downloadable copy should work with the same snapshot, including offline.

## Starting point

The app already shares a core hero and item dataset. The remaining work is to make that dataset easy to edit and bring related facts into the same update path.

The baseline is commit `8eefaa12000c00cc1d151c69eab48822f42f434f`, after the UI consistency changes. The first change makes the hero and item JSON editable and regenerates the existing HTML data block so `src/index.html` still opens directly from disk.

Item and ability IDs now stay fixed across display name changes. Item records hold verified tooltip stats and upgrade components. The build generates the item catalog and the ability tables on existing hero Wiki pages. Version 4 backups and browser storage store ownership by ID, and older name-based saves still load.

| Current source | What moves or stays |
| --- | --- |
| `src/index.html`, the `data` block | Move hero, ability, weapon, and item facts to structured data files. Move advice and build choices into a separate file keyed by the same IDs. |
| `src/features/weapon-feel.js` | Bring factual weapon attributes into the shared data. Keep range judgments, aiming advice, and rhythm descriptions with editorial guidance. |
| `src/features/item-tooltips.js` and `item-connections.js` | Bring verified item stats and upgrade paths into item records. Keep suggested synergies and related-item rules with recommendations. |
| `docs/wiki/Gameplay-*.md` and in-app Learn content | Generate clearly marked factual reference sections. Keep lesson prose and recommendations editable, with dependencies flagged when relevant facts change. |
| `tests/build.py` and existing CI | Extend the existing builder and freshness checks to cover the new data and generated references. |

## Migration sequence

1. **Preserve the working version.** After the concurrent work lands, record the exact merged commit and check the hosted and standalone builds. Capture representative desktop and phone states for Heroes, a hero profile, Builds, Items, Compare, and Team Builder. Verify an existing saved state and backup round-trip. Point a backup branch and dated tag at the verified commit. Start the migration branch from that same commit.
2. **Extract the data with value parity.** Start with checked-in hero and item JSON under `src/data/` and reuse the existing builder. Generate the data block in `src/index.html` and carry it into both release builds. Compare the extracted records against the baseline before moving feature consumers. Keep hero IDs, routes, abilities in their existing order, and all displayed values through this step.
3. **Unify how features look up facts.** Add stable item and ability IDs and wire the catalog, tooltips, builds, comparisons, and related-item links to those records. Treat display names as labels so a rename leaves references intact. Builds currently save item names, so migrate old names through explicit aliases and test loading both existing browser state and older exported backups. Treat removals and replacements as explicit changes. Preserve old playtest history and saved hero references where applicable.
4. **Generate the factual references and check them in CI.** Begin with the item catalog and hero ability tables in the Wiki. Keep the existing publishing step separate. Add validation for duplicate IDs, invalid relationships, and missing references from builds, upgrades, and abilities. Surface affected authored guidance for review when the patch changes mechanics it relies on. A snapshot carries its source and verification date. Keep unverified fields visibly unknown.
5. **Run a trial patch.** In a disposable worktree, change a familiar item such as Rapid Rounds in the dataset. Verify that a stat and name change flow through the Items catalog, tooltip, Builds, Compare where listed, both app builds, and the generated Wiki reference where shown. Verify that a saved owned-item mark survives the rename. Also change one Wraith ability summary and verify that the factual views update and any connected authored guidance is surfaced for review.

## Normal patch workflow

1. Verify the change with official patch notes and in-game tooltips where available. An external feed may propose changes later, once its coverage and IDs are verified.
2. Apply the changed facts to the relevant records and review any flagged guidance. Record the source and verification date for the affected data.
3. Run `python tests/build.py` to validate the data and regenerate the hosted build, standalone copy, and factual references. Run `python tests/review_game_patch.py HEAD` before committing to see which builds and authored Wiki guidance may need review.
4. Review the diff and run the existing browser smoke checks. A routine balance pass requires zero edits to UI code. New mechanics may require code when they introduce behavior the companion cannot already represent.

The first implementation should be the baseline and parity extraction. Review it independently before switching consumers. Defer automated feeds and bulk Wiki conversion until the trial patch demonstrates that the manual workflow works end to end.
