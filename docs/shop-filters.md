# Shop filters (Build tab and Items page)

Verified on 2026-12-31 against the installed Windows client, build 6965
(`game/citadel/steam.inf`). Companion starting commit `15b1db4`.

[The generated data](../src/features/shop-filters-data.js) covers all 156 tier
1-4 items selected by [the Build catalog](../src/features/build-planner.js).
The other 17 records in the embedded catalog fall outside those tiers. A
`limited` flag describes the item's documentation and does not exclude it.

## What the game does

The six menus contain 46 visible filters. Each filter matches at least one item
and each item has at least one visible match. There are 534 item-filter pairs.

| Source of a visible pair | Pairs | Share |
| --- | ---: | ---: |
| Explicit addition, including two also generated | 41 | 7.7% |
| Client rule only | 493 | 92.3% |

The shop combines `(generated & ~disabled) | additional`. The client writes
`m_eGeneratedShopFilters` at runtime. The VPK contains the inputs, including
`m_eDisableShopFilters` and `m_eAdditionalShopFilters`. This explains why
the API snapshot alone has so few tags. Of 38 shopable records with additions,
37 belong to this catalog. The other is Cloak of Opportunity. Eight catalog
items have disables. These remove nine generated visible matches.

The [generator](../tests/shop_filters/generate.py) implements the standard
shop rule. The two tables near the top give the property and display enum
mappings. Filter names there omit the common `EShopFilter` prefix.

1. Visit each tooltip section and attribute row in order. Read regular,
   important, then elevated property names. Resolve them case-insensitively
   in `m_mapAbilityProperties`. Important status names also set specific
   effects, including EMP for Silence and Disarmed for Disarm.
2. Set Active for activation above Passive and Imbue for a nonzero target
   ability effect. All nine target effects here are imbues.
3. Skip properties with zero value, `m_bIsNegativeAttribute`, or either
   required-upgrade bit in `0x82`. For other properties use the provided
   modifier type. Sign matters for some modifiers. For example negative
   healing amplification gives Anti-Healing. Use the display type only
   when the provided modifier is invalid or absent.
4. Apply the scaling rules. Healing scales add Healing unless Lifesteal is
   already present. Tech damage scales mark additional spirit damage.
   Base weapon damage scales mark additional physical damage. For properties
   without a modifier, the CSS classes `tech_damage` and `bullet_damage`
   also mark those damage types. A spirit damage property whose name contains
   `pct` or `percent`, case-insensitively, gets Health % Damage.
5. Remove disables, add explicit flags, then project onto visible menu leaves.
   For example Rebuttal loses both Weapon Damage and Spirit Power, while
   Warp Stone gets Teleport explicitly. Close Quarters (Range) and Majestic
   Leap (Jump/Dash/Slide) get the same match by both routes.

## Evidence and selection behavior

- The installed `pak01_dir.vpk` supplies `scripts/abilities.vdata_c` and
  `panorama/layout/citadel_ui_shop_filters.vxml_c`. The latter's
  `FilterMenus` determines hierarchy and order. Labels come from
  `resource/localization/citadel_main/citadel_main_english.txt`.
  Mobility groups Move Speed, Sprint, Stamina and Jump/Dash/Slide under
  Movement, followed by Teleport and Stealth. Misc disables its parent checkbox.
- Read-only static inspection of build 6965's `bin/win64/client.dll` identified
  the filter enum and schema fields. The tooltip walk and generated field
  assignment are at relative addresses `0x54da70-0x54e7db`. The provided and
  display type switches start at `0x54e264` and `0x54e4cb`. The shop combines
  the three fields at `0x1e76bab-0x1e76bbf`. The generator reads game data
  only and does not load the client library.
- **Default OR.** The client registers `citadel_shop_filters_and_mode` as
  false at `0x1dabe0`. The selected filter loop at `0x1e76ceb-0x1e76d4c`
  accepts any selected mask in OR mode and requires every selected mask in
  AND mode. Within one mask, any overlapping bit suffices. Separate required
  masks are checked first. The English AndTooltip and OrTooltip agree.
  The layout includes an AND/OR control, but the compiled shop filter CSS
  sets `#ActiveFiltersContainer #FilterAndOrSwitch` to `visibility: collapse`.
  A player's saved setting and runtime visibility are unknown.
- The [API snapshot](item-ability-combos/raw/items.json) provides the
  English name to game class join. All 156 active flags and all explicit
  additions and disables agree with the snapshot after normalizing names.

## Limits

No unresolved name joins or known missing visible filters. This is a static
reproduction. The results have not been compared row by row in a running
client. Swift Striker's BaseAttackDamagePercent and Rusted Barrel's Damage
have no value in the VPK. Intensifying Magazine has an empty base value but
a populated maximum. These empty values are treated as zero. Weakening
Headshot's differently capitalized HeadShotBonusDamage also has value zero.
Street Brawl overrides and server-side changes are outside this check.

Grounding is localized but has no visible menu entry. Knockdown, Phantom
Strike and Slowing Hex explicitly add it. Weapon, Spirit and Vitality color
buttons and the runtime Popular bit are separate from the six menus.

There is no observed per-hero item purchase percentage in the repository.
Embedded `metaBuilds` counts matches for published builds. `insights` stores
phases and a soul curve. [Item timing](../tests/fetch_game_insights.py) uses
aggregate match data across heroes for buy and sell times. None supplies a
hero-specific purchase numerator and match denominator.

## Regenerate after a patch

Run from the repository root with Python 3.10+ and the .NET 10 SDK.

```powershell
$game = 'C:\Program Files (x86)\Steam\steamapps\common\Deadlock\game\citadel'
python tests/shop_filters/generate.py $game
python tests/shop_filters/generate.py $game --check
node --check src/features/shop-filters-data.js
```

Use `--dotnet PATH` for a local SDK executable and `--offline` with a populated
NuGet cache. The reader reuses the ValveResourceFormat dependency from
`trainer/scripts/make-pictures` in a temporary project. Only the generated
JavaScript is written to the repository. The check mode compares without
writing. Review the diff, recheck the native rule when the build changes,
and refresh the API join for new or renamed items. The generator warns on
version changes and fails on missing joins, tier mismatches or empty filters.

## Bonus ladder

Souls spent in one category give a bonus: weapon damage (%), health (%) or spirit
power. The steps in [build-shop.js](../src/features/build-shop.js) come from
`m_MapModCostBonuses` in `scripts/heroes.vdata`, build 6965. All 68 hero entries have
the same table, and the weapon column matches James's screenshot 171502. The names
come from `Citadel_ModBonus_*InvestmentDesc`.

The shop counts the full price of the items you still have at the end of the build. An
item that went into an upgrade no longer counts; the upgrade does, in its own category.
That is how the planner already counted souls per category. It has not been compared
with the game for upgrades that change category.
