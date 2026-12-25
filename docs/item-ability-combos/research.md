# Item × ability combos (research)

Dec 17, 2026. Exported from the [live doc](https://claude.ai/artifact/VUa5zS9pTvu9BiwzEhgafs); the doc may have changed since. Hand-picked v1 notes plus the v2 systematic search summary.

## Summary

Items reach abilities through hidden scaling tags in the game data, and the fun combos come from tags that do more than their name says. This covers all 44 heroes (176 abilities) against the 173 shop items. Combos run from 2-item cores to full 9-slot builds.

- **Duration that adds hits:** on abilities that pulse, tick or fire on a timer, duration items add hits, not just time. Heavy Barrage fires 6 rockets a second for 8s, so +28% duration is about 13 more rockets.
- **Spirit power that isn’t damage:** some abilities turn spirit into gun stats. Paige’s Plot Armor gives up to 3 allies +55% weapon damage and +30% fire rate at 100 spirit.
- **Cooldown reduction on things with no cooldown:** it speeds Wraith’s card generation, Nurse Harrow’s needle charges and Victor’s Pain Battery, and makes Graves’ Jar cheaper.
- **Heals that become fire rate:** Healing Tempo gives +35% fire rate to anyone an ability heals, so any healer who buys it becomes a fire-rate support.
- **Multishot multiplies:** Grey Talon’s Rain of Arrows (5 arrows) times Split Shot (5×) fires 25 arrows per shot.
- **Recommendation:** auto-generate a “Scales with” row for each ability from game data, because that part is reliable. Keep combo lists hand-picked, because many of the best ones still need an in-game test.

## Systematic search (v2)

A program scored all 173 shop items against all 176 hero abilities, then grew the best sets of 2 to 9 items for every ability, every hero’s whole kit and every hero’s gun speed. Of 30,448 pairs, 9,959 change something and 1,476 change how an ability or your gun behaves, not just a number. About 774,000 item sets were scored on the way to the best set at each size.

Everything is searchable in the [combo explorer](https://claude.ai/artifact/Wms8HzxZCB7Sr6dVzVCSTz): top finds, best set per ability and size, whole-kit and gun-speed sets per hero, item lookup and item-to-item chains. The sections after this one are the hand-picked v1 notes.

A few items dominate the searched sets. Ballistic Enchantment is in 116 of 175 best 4-item ability sets, Superior Duration in 92 and Spiritual Overflow in 65. For 9-item whole-kit sets, Magic Carpet is in all 44, because its passive +15% duration and +14 spirit count everywhere.

### Top finds

Thirteen results from the search, checked by hand against the item and ability text. Each is the clearest example of a pattern that repeats across many heroes.

| Combo | What happens | Confidence |
| --- | --- | --- |
| Ballistic Enchantment imbued on a wide-area ability (Seven’s Storm Cloud, Abrams’ Seismic Impact, Viscous’ Goo Ball) | +22% range and radius on that ability, and each hero it hits gives you +20% weapon damage for 20s. An area spell becomes a gun buff. | Game data |
| Superior Duration on a pulsing ability (Graves’ Borrowed Decree, Nurse Harrow’s Lurking Terrors, Deadman Danny’s Jettison Fuel) | Same tick interval, longer duration, so whole extra hits: about 71 → 91, 67 → 86 and 20 → 26 ticks per cast (calculated from duration and interval). | Game data |
| Healing Tempo with a healing ability (Dynamo’s Rejuvenating Aurora, McGinnis’ Medicinal Specter, Ivy’s Kudzu Connection, Kelvin’s Frost Grenade) | Every heal gives the healed hero +35% fire rate for 7s, allies included. | Wiki |
| Recharging Rush with a charge ability (Holliday’s Bounce Pad, Sinclair’s Vexing Bolt, Venator’s Consecrating Grenade) | About 200 gun damage within 3.5s refunds a charge (25s item cooldown), so shooting reloads the ability. | Game data |
| Rapid Recharge on a one-charge ability (the same three) | 1 → 3 charges and 30% shorter delay between charges. | Game data |
| Echo Shard on a permanent-stack ability (Violet’s Still Life, Bebop’s Sticky Bomb) | About 44% and 25% more casts, and each extra cast adds stacks you keep for the match. | Game data |
| Spellslinger with a spammable ability (Wraith’s Card Trick, Lady Geist’s Malice) | About 6 casts in 18s maxes Spellslinger’s 6 stacks: +66% fire rate and faster reload. The cast count is an estimate. | Needs test |
| Melee items on an ability that counts as melee (Billy’s Bashdown with Crushing Fists, Lifestrike or Spirit Snatch) | The ability hit triggers the melee item. | Game data |
| Blood Tribute with Victor’s Pain Battery | Blood Tribute drains your own health, and Pain Battery charges from any damage you take. | Needs test |
| Spirit-on-bullets abilities (Seven’s Power Surge, Mina’s Love Bites) with spirit-damage items (Healbane, Suppressor, Escalating Exposure) | Your gun deals spirit damage, so those items should trigger from shooting. | Needs test |
| Superior Duration or Transcendent Cooldown with active items | Both also work on items: Cultist Sacrifice’s buff 160 → 205s, Unstoppable 5.5 → 7s, Refresher’s cooldown 300 → 225s, Healing Rite’s 70 → 52.5s. | Game data |
| Fury Trance with cast-based items (Spellslinger, Surge of Power, Echo Shard, Refresher) | Clash: Fury Trance silences you, so those items sit idle while it runs. | Game data |
| Wraith’s fire-rate stack (Spellslinger, Healing Tempo, Frenzy, Glass Cannon, Burst Fire, Swift Striker) | About 10.6 → 32.7 shots/s: Card Trick’s casts feed Spellslinger and its heart heals feed Healing Tempo. Burst guns such as Paradox keep only about 40% of fire rate bonuses. | Needs test |

### How it was searched

1. Tag. Every item effect was read from the game data (duration, range, radius, cooldown, charges, spirit, fire rate, weapon damage, imbue type) and marked always on, conditional or active. Every ability property was read at full upgrades with what it scales with. Item triggers (heals, spirit damage, casts, melee, bullets, low health, airborne) come from the item text.
2. Score pairs. Each item was applied to each ability: before and after for every property it touches, derived effects such as extra hits and final size, and trigger rules such as a heal feeding Healing Tempo. Behaviour changes score above plain number boosts.
3. Grow sets. For each of the 176 abilities, starting from its 36 best items, every pair was scored, then sets grew one item at a time to 9, keeping the best 16 at each size. The same ran for each hero’s whole kit (40 items) and gun speed (fire-rate items). An upgrade never sits with the item it is built from.
4. Chain items. Every item pair was checked for one item feeding another: 733 cases of one item’s duration, range or item cooldown stat boosting another item, plus heal, spirit-damage, multishot, cast and self-damage triggers, and Fury Trance’s silence as a clash.

### What the data can’t confirm

The scores rank combos against each other; they are not damage per second. 806 effect lines across the pairs are marked Needs test because they rest on item text, not numbers.

- Conditional item stats count at 60% and active-item stats at 50%, with 60 spirit assumed from other sources.
- Duration, range and radius stack with diminishing returns. Cooldown reduction is assumed to stack the same way. Spirit, fire rate and weapon damage add.
- Weapon-damage scaling uses the wiki rule that the scaled value is added to the base ([deadlock.wiki](https://deadlock.wiki/Scaling)). The in-game size of that bonus is not confirmed. Paradox’s Kinetic Carbine scales from base weapon damage, so items are left out of it.
- Gun speed assumes no fire-rate cap and estimates casts per 18s.
- A few ability numbers are rates whose direction the data leaves open, such as Card Trick’s card summon rate under cooldown reduction.
- There are about 10^14 possible 9-item sets. The search keeps the best 16 at each size, so a better set can exist.
- Numbers come from the 17 Dec 2026 asset dump. After a patch, re-run `python3 -I engine.py <asset_dir> <out_dir> run` (scripts/engine.py in this folder).

## How items reach abilities

Every number on an ability carries a tag that names the stat scaling it. An item changes an ability only through these tags.

| Tag on the ability | Main items that feed it |
| --- | --- |
| Duration | Superior Duration 28%, Duration Extender 22% (one ability), Magic Carpet 15%, Diviner’s Kevlar 15%, Arcane Surge 15% (next cast), Spiritual Overflow 13% |
| Range and radius | Greater Expansion 30%, Ballistic Enchantment 22% (one ability), Mystic Expansion 20% (one ability), Arcane Surge 12% (next cast), Cultist Sacrifice 12% (after its active) |
| Cooldown | Transcendent Cooldown 25%, Superior Cooldown 20%, Compress Cooldown 18% (one ability), Rapid Recharge 14% (charged abilities), Witchmail 7%, Spellslinger 5% |
| Charges | Rapid Recharge +2, Extra Charge +1, Cultist Sacrifice +1 |
| Channel time | Duration items, because channels carry both tags |
| Weapon damage | Weapon damage items, on abilities that deal weapon damage (Venator, Kinetic Carbine, Scrap Grenade) |
| Spirit power | Spirit power items. Usually damage, sometimes fire rate, range or duration (see below) |

Rules that decide the maths:

- **Duration and range shrink as they stack.** Total = 1 − (1 − a)(1 − b)…, so 28% + 15% + 15% gives 48%, not 58%.
- **Fire rate adds up.** +20% and +35% gives +55%. Burst guns (Paradox, Seven, Lash, Sinclair) gain much less from it than the number says.
- **Upgrading eats the part.** Buying Superior Duration consumes Duration Extender, so you never hold both. Same for Mystic Expansion, Compress Cooldown and Extra Charge. Greater Expansion plus Ballistic Enchantment is legal: both are full items.
- **Imbues pick one ability.** Passives only take Mystic Expansion and Duration Extender. Echo Shard can’t go on an ultimate.
- **Duration often means more hits.** If an ability pulses, ticks or fires on a timer, longer means more pulses, not just more time.
- **Item effects ride the same tags.** Ricochet’s bounce range, Tesla’s jump radius and Torment Pulse’s radius all grow with range items.

## Combo patterns

Ten patterns produce almost every good combo. Each row names the item core that switches it on.

| Pattern | How it works | Best examples | Core items |
| --- | --- | --- | --- |
| Duration adds hits | Abilities that pulse, tick or fire on a timer get more hits, not just more time | Heavy Barrage: +13 rockets at +28%. Pulse Grenade: extra pulses that also grow its radius. Shiv: bleed stacks last longer | Superior Duration, Magic Carpet, Diviner’s Kevlar |
| Spirit scales non-damage stats | Some abilities turn spirit into fire rate, duration or distance | Paige’s Plot Armor (ally fire rate and weapon damage). Haze’s Smoke Bomb (+0.1s per spirit). Doorman’s doors. Rat King’s bullet reflect chance | Boundless Spirit, Surge of Power imbued on that ability |
| Cooldown reduction on passives | Cooldown items speed up generators that have no button | Wraith’s card generation. Nurse Harrow’s needle charges. Victor’s Pain Battery. Mina’s and Mirage’s per-target cooldowns. Graves’ Jar cost | Transcendent Cooldown, Spellslinger |
| Heals become fire rate | Healing Tempo gives +35% fire rate for 7s to anyone your ability heals | Dynamo’s Aurora (whole team). McGinnis’ Specter (turrets too). Ivy’s Kudzu (always on). Nurse Harrow’s needles | Healing Tempo |
| Charges multiply casts | Charged abilities take +2 from Rapid Recharge and +1 from Cultist Sacrifice’s buff | With Rapid Recharge: Shiv 6 knives, Holliday 5 barrels, Venator 5 traps, Paradox 5 Time Walls, McGinnis 5 turrets | Rapid Recharge, Cultist Sacrifice |
| Fire rate and multishot | No playable gun is semi-auto in the data. Fire rate bonuses add up, and multishot sources multiply | Silver’s Slam Fire: +300% for 3 shots. Apollo’s Sigil T1 buff made permanent by cooldown reduction. Grey Talon: Rain of Arrows × Split Shot = 25 arrows | Spellslinger, Swift Striker, Burst Fire, Split Shot |
| Gun items on abilities | Abilities that deal weapon damage scale with gun items, not spirit | Venator’s grenade, Gutshot and ult. Kinetic Carbine. Jettison Fuel’s spray and Chimera’s blast. Scrap Grenade. Haze’s Fixation T3 | Weapon damage items |
| Spirit damage on bullets | Guns that deal spirit damage per bullet can trigger spirit-damage items | Vindicta in Flight. Wraith’s Full Auto. Mina’s Love Bites. Baba with stolen spirit. Infernus’ Afterburn | Escalating Exposure, Bullet Resist Shredder, Mystic Slow |
| Range as control | Range items stretch distances that hold enemies, not just reach | Warden’s Binding Word escape distance (20m to 26m). Doorman’s door distance. Time Wall’s size | Greater Expansion, Ballistic Enchantment |
| Ally engines | Abilities that put your stats or items on an ally | Paige’s Plot Armor. Ivy’s Kudzu. Rem napping (self-cast items land on the ally). Nurse Harrow’s T3 needles extend ally buffs. Time Wall T2: +65% ally bullet damage | Spirit, duration, Healing Tempo |

The spirit-bullet pattern still needs an in-game test. The rest come from the game data or the wiki.

## Full builds: every slot on one engine

Six builds where up to all 9 slots feed one ability engine. Numbers assume fully upgraded abilities and the stacking rule above.

### Paige: every gun on the team

- **Engine:** Plot Armor. Up to 3 allies get a barrier, and while it holds they gain weapon damage (25% + 0.3 per spirit) and fire rate (14% + 0.16 per spirit).
- **9 items:** Boundless Spirit, Surge of Power (imbued on Plot Armor), Enchanter’s Emblem, Witchmail, Magic Carpet, Diviner’s Kevlar, Superior Duration, Transcendent Cooldown, Healing Tempo.
- **Payoff:** about 115 spirit on Plot Armor gives 3 allies +60% weapon damage and +32% fire rate for 10.4s, roughly every 20s. Rallying Charge with Healing Tempo adds +35% fire rate to the whole team.
- **Confidence:** game data, Healing Tempo trigger from the wiki.

### Ivy: the always-on fire-rate link

- **Engine:** Kudzu Connection T2 and T3 (always active). The link gives fire rate (10% + 0.18 per spirit + 8%) and lifesteal (15% + 0.15 per spirit + 8%). The wiki says Kudzu keeps Healing Tempo running.
- **7 items:** Healing Tempo, Boundless Spirit, Surge of Power (imbued on Kudzu), Spiritual Overflow, Enchanter’s Emblem, Infuser, Swift Striker.
- **Payoff:** at about 120 spirit, Ivy and her partner both get about 75% fire rate (40% Kudzu, 35% Healing Tempo) and 41% lifesteal, all game long.
- **Confidence:** game data for Kudzu, wiki for permanent Healing Tempo.

### McGinnis: turret factory

- **Engine:** Mini Turret fully upgraded (3 charges, +10m range, +25% turret fire rate, 47s lifetime). Medicinal Specter also heals turrets.
- **9 items:** Rapid Recharge, Cultist Sacrifice, Superior Duration, Magic Carpet, Diviner’s Kevlar, Greater Expansion, Healing Tempo, Boundless Spirit, Superior Cooldown.
- **Payoff:** 5 to 6 turrets stored, each living about 70s and shooting from 52m. Specter plus Healing Tempo adds +35% turret fire rate on top of T3’s +25%. Heavy Barrage runs 11.8s: about 71 rockets instead of 48.
- **Confidence:** game data and wiki. Whether turret fire-rate bonuses add up, and whether turrets have a cap, needs a test.

### Wraith: card engine

- **Engine:** Card Trick, where shooting builds cards and card generation scales with cooldown reduction, plus Full Auto with T3 unlimited ammo.
- **9 items:** Spellslinger, Transcendent Cooldown, Rapid Recharge, Swift Striker, Burst Fire, Mercurial Magnum (imbued on Full Auto), Superior Duration, Boundless Spirit, Escalating Exposure.
- **Payoff:** a loop. Shots make cards, each throw stacks Spellslinger (up to +66% fire rate), and faster fire makes cards faster. Total fire rate passes +150% during a 10s Full Auto, and Rapid Recharge holds 2 more cards.
- **Confidence:** card generation from game data and wiki. Whether each card throw counts as a cast for Spellslinger needs a test.

### Haze: ghost dancer

- **Engine:** Smoke Bomb (8s + 0.1s per spirit, T2 two charges) and Bullet Dance (3.5s + 0.03s per spirit, 16m radius).
- **9 items:** Boundless Spirit, Spiritual Overflow, Magic Carpet, Diviner’s Kevlar, Superior Duration, Greater Expansion, Rapid Recharge, Swift Striker, Burst Fire.
- **Payoff:** at about 100 spirit and 55% duration, Smoke Bomb lasts about 28s with 4 charges, and Bullet Dance about 10s across 21m.
- **Confidence:** game data. Whether spirit and duration multiply each other needs a test.

### Paradox: time bubble

- **Engine:** Pulse Grenade T3 (a pulse every 0.8s, +1m radius per pulse, +8% Paradox damage per pulse) and Time Wall T3 (3 charges).
- **9 items:** Superior Duration, Magic Carpet, Diviner’s Kevlar, Arcane Surge, Greater Expansion, Ballistic Enchantment (imbued on Pulse Grenade), Echo Shard (imbued on Pulse Grenade), Rapid Recharge, Superior Cooldown.
- **Payoff:** after a dash-jump, a grenade runs 10 pulses instead of 6 and ends about 22m wide instead of 10.5m, stacking about 80% damage amp. Echo Shard throws a second. 5 Time Walls, each about 14m wide. Ballistic Enchantment’s +20% weapon damage per hero hit also feeds Kinetic Carbine.
- **Confidence:** game data, pulse count from the wiki.

## Traps

These look like combos but pay off far less than they seem to.

- **Fire rate on burst guns:** at +50% fire rate, Paradox gains only about 16% more shots, Seven 23% and Lash 24%, because only the gap between bursts shrinks.
- **Piling on duration or range:** four 15% items give 48%, not 60%. Each extra item adds less.
- **An imbue plus its own upgrade:** Superior Duration consumes Duration Extender, so plan on one or the other. Same for Mystic Expansion, Compress Cooldown and Extra Charge.
- **Split Shot on one hero:** each target is hit once per multishot. Grey Talon’s 25 arrows cover an area; they don’t hit one hero 25 times.
- **Lifesteal into Healing Tempo:** lifesteal and regen never trigger it. Only real heals do.
- **Duration on fixed timers:** Healing Tempo’s 7s, Split Shot’s 5s and Celeste’s 30s dagger stacks ignore duration items.
- **Spirit on weapon-damage abilities:** Kinetic Carbine, Scrap Grenade’s shrapnel and Jettison Fuel’s spray don’t scale with spirit power.
- **Proc items with Affliction:** Pocket’s Affliction does not apply item procs.
- **Echo Shard on an ultimate:** not allowed.

## Best combo per hero

Every hero has at least one combo worth knowing. Set Confidence to Tested in game once you’ve tried one.

| Hero | Items and ability | What happens | Confidence |
| --- | --- | --- | --- |
| Abrams | Ballistic Enchantment on Siphon Life, Healing Tempo | Draining 2 heroes gives +40% weapon damage for 20s, and the heal adds +35% fire rate | Wiki |
| Apollo | Disengaging Sigil T1, Transcendent Cooldown, Spellslinger | The 11s cooldown drops under 8s, so the +25% fire rate buff never ends | Game data |
| Baba | Threadsap, Escalating Exposure | While she holds stolen spirit her bullets deal spirit damage, which should stack spirit amp | Needs test |
| Bebop | Sticky Bomb, Echo Shard, cooldown items | Each hero hit adds permanent Sticky Bomb damage, so extra casts are permanent damage | Game data |
| Billy | Bashdown, Melee Charge or Crushing Fists | Bashdown counts as light melee, so melee items boost it | Game data |
| Calico | Leaping Slash T3, Echo Shard, Return to Shadows T3 | Slash refunds 60% on a hero hit, Echo Shard resets it, the ult refunds everything: chained slashes | Needs test |
| Celeste | Radiant Daggers T3, Rapid Recharge | 5 charges reach 6 stacks fast: +66% spirit damage and +54% fire rate | Game data |
| Deadman Danny | Jettison Fuel, Chimera, weapon damage items | The fuel spray and Chimera’s blast deal weapon damage, so gun items scale them | Game data |
| Drifter | Eternal Night T3, Superior Duration | 9.25s of isolated targets becomes about 11.8s | Game data |
| Dynamo | Rejuvenating Aurora T3, Healing Tempo | The team heal becomes +35% team fire rate, and T3 lets Dynamo move and cast during it | Wiki |
| Graves | Jar, Transcendent Cooldown | Cooldown reduction also cuts the Jar’s 120 cost | Game data |
| Grey Talon | Rain of Arrows, Split Shot | 5 × 5 = 25 arrows per shot while gliding | Wiki |
| Haze | Smoke Bomb, Bullet Dance, spirit items | +0.1s invisibility and +0.03s Bullet Dance per spirit: 18s and 6.5s at 100 spirit | Game data |
| Holliday | Powder Keg T2, Rapid Recharge | 5 barrels; overlapping burns stack and barrels set each other off | Game data |
| Infernus | Afterburn, Escalating Exposure | Afterburn’s spirit ticks come from your gun, so shooting should stack spirit amp | Needs test |
| Ivy | Kudzu Connection T3, Healing Tempo, spirit items | A permanent link: you and an ally get about 40% (Kudzu) plus 35% (Healing Tempo) fire rate | Wiki |
| Kelvin | Ice Path T3, Superior Duration | +30% and +20 spirit while on the path; a longer path is a longer window | Game data |
| Lady Geist | Malice T1, Spellslinger | A 3s Malice keeps all 6 Spellslinger stacks up: +66% fire rate | Game data |
| Lash | Majestic Leap, Ground Strike T3 | Ground Strike damage grows per metre fallen with no cap, so leap first | Needs test |
| McGinnis | Medicinal Specter, Healing Tempo | The Specter heals turrets, so they get +35% fire rate too | Wiki |
| Mina | Love Bites, cooldown items | A shorter per-target cooldown means more procs, and each proc on a hero adds 2 permanent Nox Nostra bats (up to 50) | Game data |
| Mirage | Djinn’s Mark, cooldown items | A shorter 2.75s per-target cooldown: marks double faster | Game data |
| Mo & Krill | Combo T3, Superior Duration | The 3.1s hold becomes about 4s: longer stun, more damage | Game data |
| Nurse Harrow | Healing Needles T3, Healing Tempo | Each needle heal should add +35% ally fire rate, and T3 extends ally buffs 6% per shot | Needs test |
| Paige | Plot Armor T3, spirit items | Up to 3 allies gain +0.3% weapon damage and +0.16% fire rate per spirit | Game data |
| Paradox | Pulse Grenade, duration and radius items | Extra pulses also grow the radius: about 20m instead of 10.5m | Game data |
| Pocket | Flying Cloak T3, Superior Duration | The 5.4s cloak lifetime becomes about 6.9s: longer teleports | Game data |
| Rat King | Royal Pestments T2, spirit items, Superior Duration | Bullet reflect chance 35% + 0.1% per spirit (45% at 100) for about 12.8s | Game data |
| Rem | Tag Along T2, self-cast items | While napping, self-cast items land on the ally with +35% range, duration and barrier | Needs test |
| Seven | Power Surge, Greater Expansion | Shocks bounce to enemies within 13m instead of 10m | Game data |
| Shiv | Serrated Knives T2, Rapid Recharge, Superior Duration | 6 knives, and each bleed stack lasts about 9s instead of 7s | Game data |
| Silver | Lycan Curse, spirit items, Superior Duration | Lycan’s fire rate bonus grows 0.45% per spirit, and the form lasts about 19s | Game data |
| Sinclair | Spectral Assistant T3, fire rate items | The Assistant fires whenever you fire, so your fire rate should drive it too | Needs test |
| Solomon | Setup Bishop, Greater Expansion | Piece move distance (12m) scales with range | Game data |
| The Doorman | Doorway T3, spirit and range items | Doors up to 105m apart plus 0.15m per spirit, also scaled by range | Game data |
| Venator | Snap Trap T3, Rapid Recharge, Superior Duration | 5 traps; reveals last about 7.7s, and revealed targets take +30% damage from you | Game data |
| Victor | Pain Battery, cooldown items | Battery charging speeds up with cooldown reduction | Game data |
| Vindicta | Flight, active items | Items get +50% cast range while flying, and bullets deal spirit damage | Game data |
| Violet | Living Ink T2, Rapid Recharge | 4 charges to keep 5 fire-rate stacks up: +50% fire rate | Needs test |
| Viscous | Puddle Punch, Melee Charge, Spirit Snatch | Puddle Punch counts as melee, and its T3 heavy melee works with melee items | Wiki |
| Vyper | Lethal Venom T3, fire rate items | Bullets build venom, at the fastest fire rate in the game (14 shots/s) | Game data |
| Warden | Binding Word, Greater Expansion | The 20m escape distance becomes 26m: much harder to escape | Game data |
| Wraith | Card Trick, Transcendent Cooldown, Spellslinger | Faster cards, and each throw should stack Spellslinger | Wiki |
| Yamato | Crimson Slash, Healing Tempo | The heal from Crimson Slash adds +35% fire rate | Wiki |

## Street Brawl only

The 17 tier-5 items ($9,999) exist only in Street Brawl, and several break the normal limits.

- **Omnicharge Signet:** imbue one non-ultimate ability. Charged abilities get +4 charges, and abilities without charges gain some. With Rapid Recharge, Paradox could hold 9 Time Walls and McGinnis 9 turrets.
- **Mystic Conduit:** +40% range and radius, 40% cooldown reduction and +40 spirit in one slot, with reduced values for nearby allies.
- **Frostbite Charm:** imbue one ability with −50% cooldown and +70 spirit; its damage also freezes the target.
- **Unstable Concoction with Victor:** +150 spirit and +150% weapon damage, then you die and explode. Victor’s Shocking Reanimation revives him after lethal damage, which may let him explode and come back. Needs a test.
- **Electric Slippers:** +60% fire rate while sliding.
- **Infinite Rounds:** infinite ammo and +35% fire rate, which removes reloads from small-magazine guns.
- **Runed Gauntlets:** every heavy melee cuts your current cooldowns, so melee heroes like Billy, Viscous and Calico cycle abilities faster.

## How it could look in the app

Generate a “Scales with” row for every ability from game data, and keep combos as a short hand-picked list per hero.

- **Scales with row (generated):** small stat icons under each ability on the hero Abilities tab: duration, range, radius, cooldown, charges, spirit, weapon damage. It uses the same API fields as this research, so a data refresh after a patch keeps it right.
- **Combos (hand-picked):** 1 to 3 per hero on the Build tab. Each shows the item tiles, the ability, one line of payoff and the confidence tag, with “Add to build” to drop the items into the planner.
- **Reverse lookup:** an item’s Details dialog lists “Boosts these abilities” for the current hero, generated from the same tags.
- **Not recommended:** auto-generated combo lists. The fun combos depend on rules the data doesn’t state, such as multishot limits, heal triggers and proc behaviour.

All three reuse the existing item tiles and Details dialog, so no new component is needed.

## Sources

- **Game data:** [api.deadlock-api.com](https://api.deadlock-api.com) hero and item assets (`/v1/assets/heroes`, `/v1/assets/items`), fetched 17 Dec 2026. Scaling tags, upgrades, item stats and components come from here.
- **Community wiki pages:** [Ability Duration](https://deadlock.wiki/Ability_Duration), [Ability Range](https://deadlock.wiki/Ability_Range), [Fire Rate](https://deadlock.wiki/Fire_Rate), [Imbue](https://deadlock.wiki/Imbue), [Components](https://deadlock.wiki/Components), [Legendary items](https://deadlock.wiki/Legendary_items), [Healing Tempo](https://deadlock.wiki/Healing_Tempo), [Spellslinger](https://deadlock.wiki/Spellslinger), [Pulse Grenade](https://deadlock.wiki/Pulse_Grenade), [Kinetic Carbine](https://deadlock.wiki/Kinetic_Carbine), [Kudzu Connection](https://deadlock.wiki/Kudzu_Connection), [Rain of Arrows](https://deadlock.wiki/Rain_of_Arrows), [Ground Strike](https://deadlock.wiki/Ground_Strike), [Slam Fire](https://deadlock.wiki/Slam_Fire), [Puddle Punch](https://deadlock.wiki/Puddle_Punch), [Bashdown](https://deadlock.wiki/Bashdown), [Djinn’s Mark](https://deadlock.wiki/Djinn%27s_Mark), [Card Trick](https://deadlock.wiki/Card_Trick), [Flight](https://deadlock.wiki/Flight), [Seraphim Wings](https://deadlock.wiki/Seraphim_Wings).
- **Burst guns and fire rate:** [kremovtort’s burst-fire analysis](https://kremovtort.gitlab.io/blog/deadlock-burst-fire).
- **Confidence key:** Game data = read from the API. Wiki = stated on a wiki page. Needs test = inferred from ability text; try it in a match.

* **Full search (v2):** [combo explorer](https://claude.ai/artifact/Wms8HzxZCB7Sr6dVzVCSTz). Script, raw data, CSVs and JSON are in this folder: scripts/engine.py, raw/, output/pairs.csv, output/builds.csv, output/combos.json.
* **Scaling rule:** [deadlock.wiki/Scaling](https://deadlock.wiki/Scaling) (scaled value added to the base; Kinetic Carbine scales from base weapon damage).
