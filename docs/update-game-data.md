# Update Deadlock game data

Edit the shared JSON, rebuild the app and Wiki references, and verify the changed fact where players see it. Keep each item and ability ID fixed when its display name changes.

## Before you edit

- Start from the latest target branch that contains the shared game data. Record the commit you started from.
- Verify the change against official patch notes and the live game tooltip when available. Record the patch, source, and verification date in the PR.
- Leave unverified numbers out of the data. Update a verification date only when you have checked the corresponding values.
- Follow the [repository permission rules](../AGENTS.md#permission-envelope) for pushing or publishing.

## Where to edit

| Change | Edit this source |
| --- | --- |
| Hero name, weapon details, ability name or effect | [Hero records](../src/data/heroes.json) |
| Item name, effect, tier, stats, or upgrade components | [Item records](../src/data/items.json) |
| Suggested items for a hero | The hero's `stages` in [hero records](../src/data/heroes.json). Use item IDs. |
| Popular builds (Quick build and Build planner "Start from…") | Run `python tests/fetch_meta_builds.py`. It rewrites [meta-builds.json](../src/data/meta-builds.json) from the most-played in-game published builds of the last 30 days, with each author's section sizes and, for the most-played build per hero, its item notes on the first 20 items (needs network access to `api.deadlock-api.com`). Do not edit it by hand. |
| Hero role tags and colour (hero banner, introduction, hero chooser) | Run `python tests/fetch_hero_tags.py`. It rewrites [hero-tags.json](../src/data/hero-tags.json) from the game's hero data. Do not edit it by hand. |
| Level-up order, item buy/sell minutes, soul curve (Abilities tab, item Details, Build planner phases) | Run `python tests/fetch_game_insights.py`. It rewrites [game-insights.json](../src/data/game-insights.json) from match data (needs `api.deadlock-api.com`). Do not edit it by hand. |
| Item Details numbers (stats, passive/active text, cooldowns, Spirit scaling) | Run `python tests/fetch_item_details.py`. It rewrites [item-details.json](../src/data/item-details.json) from the in-game item data via `api.deadlock-api.com`. Do not edit it by hand. |
| Item Details combo notes ("With <hero>", "Works with") | Re-run the [item × ability combo pipeline](item-ability-combos/README.md), then `python tests/build_item_combos.py`. It rewrites [item-combos.json](../src/data/item-combos.json). Do not edit it by hand. |
| Ability upgrade text (T1/T2/T3 on each hero's Abilities tab) | Run `python tests/fetch_ability_upgrades.py`. It rewrites [ability-upgrades.json](../src/data/ability-upgrades.json) from the in-game ability data via `api.deadlock-api.com`. Do not edit it by hand. |
| Strategy or advice | The authored guide text outside the generated Wiki blocks. See the [clear-writing rules](clear-writing.md). |

Edit generated facts in JSON. The build writes the changes to the embedded data in `src/index.html`, both app builds, and the Wiki tables between the `game-data-reference` markers.

## Procedure

1. Edit the affected records. For verified item stats, use `[value, label]` pairs and set `statsVerifiedOn` to the date you checked them, in `YYYY-MM-DD` format.
2. If an item has had a previous rename, add its outgoing display name to `aliases`. The fixed ID already recognizes its original name. Keep aliases unique so each old name resolves to one item.
3. From the repository root, run the review command before committing. Use your recorded starting commit in place of `HEAD` if you have already committed any of the patch. Check the listed builds and guides for advice the game change makes outdated.

   ```bash
   python tests/review_game_patch.py HEAD
   ```

4. Generate the app and Wiki outputs.

   ```bash
   python tests/build.py
   ```

5. Run the repository checks.

   ```bash
   python tests/check.py
   ```

6. Open the affected screen and compare it with the updated Wiki table. Include the changed JSON, related guide edits, and regenerated files in the PR. Report the checks that ran and anything you could not verify.

## Worked example

Suppose a future patch changes Rapid Rounds' fire rate bonus from `+9%` to `+10%`.

1. Find `"id": "rapid-rounds"` in `src/data/items.json`.
2. Set the fire rate entry to `["+10%", "Fire rate"]`. Set `statsVerifiedOn` to the date you verified the new value.
3. Run the procedure above. Confirm that the item tooltip and generated Wiki catalog both show `Fire rate +10%`.

For a rename, removal, upgrade change, or save format change, run the regression below. It
requires Playwright and Chromium. The test creates a sample rename, checks the affected screens,
and loads an older save and backup.

```bash
python tests/game_patch_check.py
```

## If a check fails

| Failure | Action |
| --- | --- |
| Unknown item ID | Find the listed build stage or upgrade component. Correct the reference in JSON. Review affected builds before removing an item. |
| Ambiguous name or alias | Find the two item records that claim the same name. Keep the alias on the item that older saves refer to. |
| Artwork coverage check fails | Check the item or ability ID against the artwork manifest. For new records, follow the [artwork policy](../AGENTS.md#artwork-policy-owner-approved-2026-12-08). |
| Generated files are stale | Run the build after integrating the latest target branch. Include the regenerated files in the PR. |

The update is ready for review when the relevant screens and Wiki tables agree with the verified change, the required checks pass, and the PR names the source and verification date.
