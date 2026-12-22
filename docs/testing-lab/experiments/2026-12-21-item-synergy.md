# Item synergy on the Build and Abilities tabs (2026-12-21)

James asked to use the item pairing research (docs/item-ability-combos) on the site.

## What changed
- **Build tab, "Pairs with your build"**: under Your build, the 3 shop items that work best with what the build holds after upgrades (sum of item-chain scores). Same cards and + button as Suggested items (shared `suggestionCard`); a small line names the item it pairs with. Items already bought, their components and their upgrades are skipped.
- **Build tab, clash warning**: one line when two items in the build work against each other (today only Fury Trance with Refresher, Echo Shard, Shadow Weave, Radiant Regeneration, Surge of Power, Quicksilver Reload, Mercurial Magnum).
- **Abilities tab, "Scales with"**: under T1-T3, the 3 shop items each ability gets most from, with one word for the gain (Bigger, Longer, More often, Stronger, Gun buff, Triggers). Tap opens item Details, whose "With <hero>" section always lists that ability.
- **Build tab, "Buy together"** (James follow-up, same day: "buy these 3 together to get x, y, z"): the research's best 3-item set for the whole kit, the gun and each ability (a set identical to the whole-kit set is shown once). Each set: name, the 3 shop cards (each + adds one), its 3 biggest gains, and **Add all 3** (adds the missing ones; says In build when all are there). Save as Quick Buy then puts it in the buy list.
- No separate chains page.

## Data
- `tests/build_item_combos.py` adds `links` (item pairs with score) and `abilities` (hero → ability → items) to `src/data/item-combos.json`. Items that top most abilities (Ballistic Enchantment, Superior Duration...) are discounted (COMMON_PENALTY) so rows differ per ability. Street Brawl (tier 5) items are left out.
- `bundles` (hero → [target, 3 items, gains]) added to the same JSON.
- New `src/features/item-synergy.js` (data only, `window.CompanionSynergy`). The hosted build puts it and the data in `item-combos.js` (keeps index.html under 2 MB) and fires `companion-combos` when it arrives.
- Web index.html 1,995 KB (cap 2 MB): little room left.

## Limits (from the research)
Scores rank, they are not DPS. Text-based triggers (e.g. Healing Tempo on heals) are marked Needs test in the research.

Evidence: /mnt/project-files/item-synergy/ (before/after). `python tests/check.py`: 0 failures.
