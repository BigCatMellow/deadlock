/* Owner-supplied Deadlock_Game_UI (4): profile + navigation adaptation.
   Keep original data, artwork keys, app actions and state. */
(() => {
  'use strict';
  // Curated qualitative pairings based on the retained ability and item summaries.
  // These are optional build ideas, not verified interactions or fixed purchase orders.
  const abilityPairings={
    "abrams": {"Siphon Life":[["Healing Booster","Improve recovery from the ability's healing."],["Spirit Lifesteal","Recover health from eligible Spirit damage."]],"Shoulder Charge":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Close Quarters","Follow up the close-range ability with stronger gunfire."]],"Infernal Resilience":[["Extra Health","Add a larger health buffer before committing."],["Extra Regen","Recover between engagements or health-cost casts."]],"Seismic Impact":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Cold Front","Add a separate nearby damage-and-slow effect after engaging."]]},
    "apollo": {"Disengaging Sigil":[["Enduring Speed","Improve movement and resistance to slows when repositioning."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Riposte":[["Bullet Resilience","Reduce incoming gun damage while you commit."],["Extra Stamina","Keep stamina available for entry, repositioning or escape."]],"Flawless Advance":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."],["Cold Front","Add a separate nearby damage-and-slow effect after engaging."]],"Itani Lo Sahn":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Refresher","Consider another ultimate window under the item's cooldown-reset rules."]]},
    "baba": {"Threadsap":[["Intensifying Magazine","Reward continuous shooting during the ability's weapon follow-up."],["Mystic Shot","Add periodic Spirit damage to actual weapon hits."]],"Granny Long Legs":[["Extra Stamina","Keep stamina available for entry, repositioning or escape."],["Enduring Speed","Improve movement and resistance to slows when repositioning."]],"Baba's Brew":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."],["Divine Barrier","Add shielding before a risky engagement or protect an ally."]],"Feed The Birds":[["Duration Extender","Extend the effect if this ability supports duration scaling."],["Refresher","Consider another ultimate window under the item's cooldown-reset rules."]]},
    "bebop": {"Exploding Uppercut":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Cold Front","Add a separate nearby damage-and-slow effect after engaging."]],"Sticky Bomb":[["Mystic Burst","Add damage when a Spirit hit meets the item threshold."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Grapple Arm":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Close Quarters","Follow up the close-range ability with stronger gunfire."]],"Hyper Beam":[["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."],["Diviner's Kevlar","Gain defenses when using an eligible ultimate."]]},
    "billy": {"Bashdown":[["Cold Front","Add a separate nearby damage-and-slow effect after engaging."],["Melee Charge","Support a separate heavy melee follow-up and gun uptime."]],"Rising Ram":[["Close Quarters","Follow up the close-range ability with stronger gunfire."],["Bullet Resilience","Reduce incoming gun damage while you commit."]],"Blasted":[["Melee Lifesteal","Recover health with actual melee hits; not necessarily with the ability itself."],["Titanic Magazine","Increase magazine capacity to sustain the shooting window."]],"Chain Gang":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Cold Front","Add a separate nearby damage-and-slow effect after engaging."]]},
    "calico": {"Gloom Bombs":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Mystic Burst","Add damage when a Spirit hit meets the item threshold."]],"Leaping Slash":[["Healing Booster","Improve recovery from the ability's healing."],["Spirit Lifesteal","Recover health from eligible Spirit damage."]],"Ava":[["Enduring Speed","Improve movement and resistance to slows when repositioning."],["Warp Stone","Keep a separate teleport available for entry or escape."]],"Return to Shadows":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Cold Front","Add a separate nearby damage-and-slow effect after engaging."]]},
    "celeste": {"Light Eater":[["Spirit Lifesteal","Recover health from eligible Spirit damage."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Dazzling Trick":[["Extra Health","Add a larger health buffer before committing."],["Divine Barrier","Add shielding before a risky engagement or protect an ally."]],"Radiant Daggers":[["Extra Spirit","Increase Spirit power; check the ability's scaling."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Shining Wonder":[["Refresher","Consider another ultimate window under the item's cooldown-reset rules."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]]},
    "deadman-danny": {"Strix Salvo":[["Long Range","Strengthen weapon follow-up from longer distances."],["Headshot Booster","Reward accurate follow-up headshots."]],"Chimera Mk1":[["Extra Stamina","Keep stamina available for entry, repositioning or escape."],["Enduring Speed","Improve movement and resistance to slows when repositioning."]],"Jettison Fuel":[["Warp Stone","Keep a separate teleport available for entry or escape."],["Extra Stamina","Keep stamina available for entry, repositioning or escape."]],"Close The Deal":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Bullet Resilience","Reduce incoming gun damage while you commit."]]},
    "drifter": {"Rend":[["Cold Front","Add a separate nearby damage-and-slow effect after engaging."],["Spirit Lifesteal","Recover health from eligible Spirit damage."]],"Stalker's Mark":[["Close Quarters","Follow up the close-range ability with stronger gunfire."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Bloodscent":[["Enduring Speed","Improve movement and resistance to slows when repositioning."],["Extra Stamina","Keep stamina available for entry, repositioning or escape."]],"Eternal Night":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Shadow Weave","Provide another concealment option for setting up an ambush."]]},
    "dynamo": {"Kinetic Pulse":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Quantum Entanglement":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."],["Rescue Beam","Provide a separate way to heal and reposition an ally."]],"Rejuvenating Aurora":[["Healing Booster","Improve the healing you provide."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]],"Singularity":[["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."],["Diviner's Kevlar","Gain defenses when using an eligible ultimate."]]},
    "graves": {"Jar of Dead":[["Extra Spirit","Increase Spirit power; check the ability's scaling."],["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."]],"Grasping Hands":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Essence Theft":[["Intensifying Magazine","Reward continuous shooting during the ability's weapon follow-up."],["Extended Magazine","Keep firing longer before a reload."]],"Borrowed Decree":[["Divine Barrier","Situational defense during a team fight; the retained summary does not establish a direct interaction."]]},
    "grey-talon": {"Charged Shot":[["Mystic Burst","Add damage when a Spirit hit meets the item threshold."],["Extra Spirit","Increase Spirit power; check the ability's scaling."]],"Rain of Arrows":[["Rapid Rounds","Increase rate of fire to support repeated weapon hits."],["Titanic Magazine","Increase magazine capacity to sustain the shooting window."]],"Spirit Snare":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Guided Owl":[["Refresher","Consider another ultimate window under the item's cooldown-reset rules."],["Tankbuster","Add damage on sufficiently strong Spirit hits against durable targets."]]},
    "haze": {"Sleep Dagger":[["Slowing Hex","Restrict movement after the target wakes to support the follow-up."],["Close Quarters","Strengthen close-range gunfire once you choose to end the sleep."]],"Smoke Bomb":[["Shadow Weave","Provide another concealment option for setting up an ambush."],["Enduring Speed","Improve movement and resistance to slows when repositioning."]],"Fixation":[["Rapid Rounds","Increase rate of fire to support repeated weapon hits."],["Intensifying Magazine","Reward continuous shooting during the ability's weapon follow-up."]],"Bullet Dance":[["Diviner's Kevlar","Consider an extra defensive buffer during the ultimate."],["Unstoppable","Use protection from many disables before committing to the ultimate; check timing."]]},
    "holliday": {"Powder Keg":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Mystic Burst","Add damage when a Spirit hit meets the item threshold."]],"Bounce Pad":[["Extra Stamina","Keep stamina available for entry, repositioning or escape."],["Majestic Leap","Gain height for an aerial approach or escape."]],"Crackshot":[["Headshot Booster","Reward accurate follow-up headshots."],["Sharpshooter","Improve ranged weapon pressure from safe sightlines."]],"Spirit Lasso":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]]},
    "infernus": {"Napalm":[["Mystic Slow","Spirit damage can add movement pressure to help keep targets in reach."],["Healbane","Add healing reduction when eligible Spirit damage hits."]],"Flame Dash":[["Spirit Lifesteal","Recover health from eligible Spirit damage."],["Enduring Speed","Improve movement and resistance to slows when repositioning."]],"Afterburn":[["Rapid Rounds","Increase rate of fire to support repeated weapon hits."],["Healbane","Add healing reduction when eligible Spirit damage hits."]],"Concussive Combustion":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]},
    "ivy": {"Entangling Thorns":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Mystic Slow","Spirit damage can add movement pressure to help keep targets in reach."]],"Kudzu Connection":[["Heroic Aura","Empower nearby allies' gunfire and movement during team engagements."],["Healing Nova","Add a separate nearby team heal."]],"Stone Form":[["Cold Front","Add a nearby damage-and-slow effect after landing."],["Extra Stamina","Keep movement available to leave after the landing stun."]],"Air Drop":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Rescue Beam","Provide a separate way to heal and reposition an ally."]]},
    "kelvin": {"Frost Grenade":[["Healing Booster","Improve the healing you provide."],["Greater Expansion","Increase eligible radius or range to catch more targets."]],"Ice Path":[["Enduring Speed","Improve movement and resistance to slows when repositioning."],["Extra Stamina","Keep stamina available for entry, repositioning or escape."]],"Arctic Beam":[["Mystic Slow","Spirit damage can add movement pressure to help keep targets in reach."],["Escalating Exposure","Repeated Spirit pressure can build vulnerability."]],"Frozen Shelter":[["Healing Booster","Improve the healing you provide."],["Diviner's Kevlar","Gain defenses when using an eligible ultimate."]]},
    "lady-geist": {"Essence Bomb":[["Extra Regen","Recover between engagements or health-cost casts."],["Mystic Burst","Add damage when a Spirit hit meets the item threshold."]],"Life Drain":[["Healing Booster","Improve recovery from the ability's healing."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]],"Malice":[["Extra Regen","Recover between engagements or health-cost casts."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Soul Exchange":[["Extra Health","Add a larger health buffer before committing."],["Diviner's Kevlar","Gain defenses when using an eligible ultimate."]]},
    "lash": {"Ground Strike":[["Majestic Leap","Gain height for an aerial approach or escape."],["Mystic Burst","Add damage when a Spirit hit meets the item threshold."]],"Grapple":[["Extra Stamina","Keep stamina available for entry, repositioning or escape."],["Majestic Leap","Gain height for an aerial approach or escape."]],"Flog":[["Healing Booster","Improve recovery from the ability's healing."],["Spirit Lifesteal","Recover health from eligible Spirit damage."]],"Death Slam":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]},
    "mcginnis": {"Mini Turret":[["Extra Spirit","Increase Spirit power; check the ability's scaling."],["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."]],"Medicinal Specter":[["Healing Booster","Improve the healing you provide."],["Greater Expansion","Consider a wider healing area if the ability supports radius scaling."]],"Spectral Wall":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Heavy Barrage":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Escalating Exposure","Repeated Spirit pressure can build vulnerability."]]},
    "mina": {"Rake":[["Close Quarters","Support close-range gunfire after the ability; exact ability behavior is not verified."]],"Sanguine Retreat":[["Warp Stone","Keep a separate teleport available for entry or escape."],["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."]],"Love Bites":[["Spirit Shredder","Use weapon hits to set up subsequent Spirit damage."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Nox Nostra":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]]},
    "mirage": {"Fire Scarabs":[["Healing Booster","Improve recovery from the ability's healing."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Dust Devil":[["Bullet Resilience","Reduce incoming gun damage while you commit."],["Extra Stamina","Keep stamina available for entry, repositioning or escape."]],"Djinn's Mark":[["Rapid Rounds","Increase rate of fire to support repeated weapon hits."],["Extended Magazine","Keep firing longer before a reload."]],"Traveler":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Heroic Aura","Empower nearby allies' gunfire and movement during team engagements."]]},
    "mo-krill": {"Scorn":[["Healing Booster","Improve recovery from the ability's healing."],["Spirit Lifesteal","Recover health from eligible Spirit damage."]],"Burrow":[["Cold Front","Add a separate nearby damage-and-slow effect after engaging."],["Enduring Speed","Improve movement and resistance to slows when repositioning."]],"Sand Blast":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Close Quarters","Follow up the close-range ability with stronger gunfire."]],"Combo":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]},
    "nurse-harrow": {"Leech Therapy":[["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."],["Decay","Extend pressure on the target with a separate damage-over-time and anti-heal effect."]],"Wretched Vapors":[["Rescue Beam","Provide a separate way to heal and reposition an ally."],["Divine Barrier","Add shielding before a risky engagement or protect an ally."]],"Healing Needles":[["Rapid Recharge","Improve recovery if the ability uses eligible charges."],["Healing Booster","Improve the healing you provide."]],"Lurking Terrors":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]},
    "paige": {"Bookwyrm":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Plot Armor":[["Divine Barrier","Add shielding before a risky engagement or protect an ally."],["Heroic Aura","Empower nearby allies' gunfire and movement during team engagements."]],"Captivating Read":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Rallying Charge":[["Healing Booster","Improve the healing you provide."],["Refresher","Consider another ultimate window under the item's cooldown-reset rules."]]},
    "paradox": {"Pulse Grenade":[["Escalating Exposure","Repeated Spirit pressure can build vulnerability."],["Mystic Slow","Spirit damage can add movement pressure to help keep targets in reach."]],"Time Wall":[["Long Range","Strengthen weapon follow-up from longer distances."],["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."]],"Kinetic Carbine":[["Long Range","Strengthen weapon follow-up from longer distances."],["Armor Piercer","Strengthen gun follow-up against armored targets."]],"Paradoxical Swap":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Warp Stone","Keep a separate teleport available for entry or escape."]]},
    "pocket": {"Barrage":[["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."],["Extra Spirit","Increase Spirit power; check the ability's scaling."]],"Flying Cloak":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."],["Warp Stone","Keep a separate teleport available for entry or escape."]],"Enchanter's Satchel":[["Cold Front","Add a separate nearby damage-and-slow effect after engaging."],["Bullet Resilience","Reduce incoming gun damage while you commit."]],"Affliction":[["Healbane","Add healing reduction when eligible Spirit damage hits."],["Refresher","Consider another ultimate window under the item's cooldown-reset rules."]]},
    "rat-king": {"Scrap Grenade":[["Escalating Exposure","Repeated Spirit pressure can build vulnerability."],["Greater Expansion","Increase eligible radius or range to catch more targets."]],"Rat Swarm":[["Intensifying Magazine","Reward continuous shooting during the ability's weapon follow-up."],["Armor Piercer","Strengthen gun follow-up against armored targets."]],"Royal Pestments":[["Bullet Resilience","Reduce incoming gun damage while you commit."],["Extra Health","Add a larger health buffer before committing."]],"Rule, Ratannia!":[["Heroic Aura","Empower nearby allies' gunfire and movement during team engagements."],["Diviner's Kevlar","Gain defenses when using an eligible ultimate."]]},
    "rem": {"Pillow Toss":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."]],"Tag Along":[["Rescue Beam","Provide a separate way to heal and reposition an ally."],["Divine Barrier","Add shielding before a risky engagement or protect an ally."]],"Lil Helpers":[["Heroic Aura","Empower nearby allies' gunfire and movement during team engagements."],["Healing Nova","Add a separate nearby team heal."]],"Naptime":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]},
    "seven": {"Lightning Ball":[["Escalating Exposure","Repeated Spirit pressure can build vulnerability."],["Greater Expansion","Increase eligible radius or range to catch more targets."]],"Static Charge":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Power Surge":[["Rapid Rounds","Increase rate of fire to support repeated weapon hits."],["Spiritual Overflow","Sustained gunfire builds Spirit-related benefits for the combined playstyle."]],"Storm Cloud":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]},
    "shiv": {"Serrated Knives":[["Escalating Exposure","Repeated Spirit pressure can build vulnerability."],["Healbane","Add healing reduction when eligible Spirit damage hits."]],"Slice and Dice":[["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."],["Cold Front","Add a separate nearby damage-and-slow effect after engaging."]],"Bloodletting":[["Extra Health","Add a larger health buffer before committing."],["Extra Regen","Recover between engagements or health-cost casts."]],"Killing Blow":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Warp Stone","Keep a separate teleport available for entry or escape."]]},
    "silver": {"Slam Fire":[["Intensifying Magazine","Reward continuous shooting during the ability's weapon follow-up."],["Extended Magazine","Keep firing longer before a reload."]],"Boot Kick":[["Close Quarters","Support a close-range gun follow-up; check the ability's current behavior."]],"Entangling Bola":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Duration Extender","Extend the effect if this ability supports duration scaling."]],"Lycan Curse":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Bullet Resilience","Reduce incoming gun damage while you commit."]]},
    "sinclair": {"Vexing Bolt":[["Mystic Burst","Add damage when a Spirit hit meets the item threshold."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Spectral Assistant":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."],["Warp Stone","Keep a separate teleport available for entry or escape."]],"Rabbit Hex":[["Duration Extender","Extend the effect if this ability supports duration scaling."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Audience Participation":[["Diviner's Kevlar","Consider protection on ultimate use; the copied ultimate determines its value and eligibility."]]},
    "solomon": {"Setup Bishop":[["Greater Expansion","Increase eligible radius or range to catch more targets."],["Escalating Exposure","Repeated Spirit pressure can build vulnerability."]],"Kingside Knight":[["Divine Barrier","Add shielding before a risky engagement or protect an ally."],["Rescue Beam","Provide a separate way to heal and reposition an ally."]],"Rook Battery":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Greater Expansion","Increase eligible radius or range to catch more targets."]],"Develop Queen":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Greater Expansion","Increase eligible radius or range to catch more targets."]]},
    "the-doorman": {"Call Bell":[["Mystic Burst","Add damage when a Spirit hit meets the item threshold."],["Greater Expansion","Increase eligible radius or range to catch more targets."]],"Doorway":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."],["Warp Stone","Keep a separate teleport available for entry or escape."]],"Luggage Cart":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Cold Front","Add a separate nearby damage-and-slow effect after engaging."]],"Hotel Guest":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]]},
    "venator": {"Consecrating Grenade":[["Healbane","Add healing reduction when eligible Spirit damage hits."],["Escalating Exposure","Repeated Spirit pressure can build vulnerability."]],"Gutshot":[["Close Quarters","Follow up the close-range ability with stronger gunfire."],["Bullet Resilience","Reduce incoming gun damage while you commit."]],"Hex-Lined Snap Trap":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."]],"Ira Domini":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Headshot Booster","Reward accurate follow-up headshots."]]},
    "victor": {"Pain Battery":[["Extra Health","Add a larger health buffer before committing."],["Mystic Burst","Add damage when a Spirit hit meets the item threshold."]],"Jumpstart":[["Extra Regen","Recover between engagements or health-cost casts."],["Healing Booster","Improve recovery from the ability's healing."]],"Aura of Suffering":[["Spirit Lifesteal","Recover health from eligible Spirit damage."],["Extra Regen","Recover between engagements or health-cost casts."]],"Shocking Reanimation":[["Extra Health","Add a larger health buffer before committing."],["Diviner's Kevlar","Gain defenses when using an eligible ultimate."]]},
    "vindicta": {"Stake":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Duration Extender","Extend the effect if this ability supports duration scaling."]],"Flight":[["Sharpshooter","Improve ranged weapon pressure from safe sightlines."],["Rapid Rounds","Increase rate of fire to support repeated weapon hits."]],"Crow Familiar":[["Intensifying Magazine","Reward continuous shooting during the ability's weapon follow-up."],["Extended Magazine","Keep firing longer before a reload."]],"Assassinate":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Refresher","Consider another ultimate window under the item's cooldown-reset rules."]]},
    "violet": {"Living Ink":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."]],"Flow State":[["Healing Booster","Improve the healing you provide."],["Greater Expansion","Increase eligible radius or range to catch more targets."]],"Still Life":[["Superior Cooldown","Reduce eligible cooldowns so the ability is available more often."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Abstract Landscape":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Greater Expansion","Increase eligible radius or range to catch more targets."]]},
    "viscous": {"Splatter":[["Mystic Slow","Spirit damage can add movement pressure to help keep targets in reach."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"The Cube":[["Healing Booster","Improve recovery from the ability's healing."],["Rescue Beam","Provide a separate way to heal and reposition an ally."]],"Puddle Punch":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Cold Front","Add a separate nearby damage-and-slow effect after engaging."]],"Goo Ball":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]},
    "vyper": {"Screwjab Dagger":[["Escalating Exposure","Repeated Spirit pressure can build vulnerability."],["Mystic Slow","Spirit damage can add movement pressure to help keep targets in reach."]],"Lethal Venom":[["Healbane","Add healing reduction when eligible Spirit damage hits."],["Mystic Vulnerability","Make targets more vulnerable to Spirit follow-up damage."]],"Slither":[["Extra Stamina","Keep stamina available for entry, repositioning or escape."],["Fleetfoot","Move more freely while following up with gunfire."]],"Petrifying Bola":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]]},
    "warden": {"Alchemical Flask":[["Mystic Slow","Spirit damage can add movement pressure to help keep targets in reach."],["Slowing Hex","Restrict movement to make the follow-up or escape easier."]],"Willpower":[["Divine Barrier","Add shielding before a risky engagement or protect an ally."],["Enduring Speed","Improve movement and resistance to slows when repositioning."]],"Binding Word":[["Slowing Hex","Restrict movement to make the follow-up or escape easier."],["Duration Extender","Extend the effect if this ability supports duration scaling."]],"Last Stand":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]},
    "wraith": {"Card Trick":[["Rapid Rounds","More frequent weapon hits support the weapon-damage card generation loop."],["Spirit Shredder","Use weapon hits to set up Spirit follow-up damage; check individual card effects."]],"Project Mind":[["Superior Cooldown","Reduce eligible cooldowns to make the teleport available more often."],["Warp Stone","Keep a separate repositioning tool available so you need not spend Project Mind on every escape."]],"Full Auto":[["Titanic Magazine","Increase magazine capacity to make use of the firing-speed window."],["Intensifying Magazine","Reward sustained fire while the weapon buff is active."]],"Telekinesis":[["Slowing Hex","Restrict movement before the lift or after the target lands."],["Diviner's Kevlar","Consider an extra defensive buffer when committing the ultimate."]]},
    "yamato": {"Power Slash":[["Mystic Burst","Add damage when a Spirit hit meets the item threshold."],["Extra Spirit","Increase Spirit power; check the ability's scaling."]],"Flying Slash":[["Close Quarters","Follow up the close-range ability with stronger gunfire."],["Extra Stamina","Keep stamina available for entry, repositioning or escape."]],"Crimson Slash":[["Healing Booster","Improve recovery from the ability's healing."],["Spirit Lifesteal","Recover health from eligible Spirit damage."]],"Shadow Transformation":[["Diviner's Kevlar","Gain defenses when using an eligible ultimate."],["Unstoppable","Use protection from many disables before a vulnerable commitment; check timing."]]}
  };
  function abilityItems(hero,ability,lookup){
    return (abilityPairings[hero]?.[ability]||[]).map(([name,reason])=>({item:lookup(name),reason})).filter(x=>x.item);
  }
  if(typeof module==='object'&&module.exports){module.exports={abilityItems,abilityPairings};return}
  const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;n.dataset.fx='prototype-ui';return n};
  // Styles are loaded once from fx/companion.css before rendering.
  const nav=document.getElementById('nav');
  if(nav){
    // The aim trainer is its own page (aim-coach/), so its entry opens a new tab (owner, 2026-12-29).
    const aim=make('a','','Aim trainer'),mark=make('span','','◎');mark.setAttribute('aria-hidden','true');aim.prepend(mark);
    aim.href='https://bigcatmellow.github.io/deadlock/aim-coach/';aim.target='_blank';aim.rel='noopener';aim.dataset.nav='aim';nav.append(aim);
    for(const [label,ids] of [['Browse',['home','heroes','items']],['Tools',['compare','team','aim','tracker']],['Guide',['learn']]]){
      const g=make('div','proto-group',label);g.setAttribute('aria-hidden','true');nav.append(g);
      for(const id of ids){const a=nav.querySelector('[data-nav="'+id+'"]');if(a)nav.append(a)}
    }
    const utilities=nav.querySelector('.ux-sidebar-tools');if(utilities)nav.append(utilities);
  }
  const ink={'single shots':'single','bursts':'burst','full auto':'auto','spread':'spread','beam':'beam','splash':'splash'};
  const profile=document.getElementById('profileContent');
  function playGuide(panel,h){
    const guide=window.CompanionHowToPlay[h.id];
    const move=(id,title,text)=>{
      const ability=h.abilities.find(a=>a.id===id);
      const row=make('li','vs-watch'),disc=make('span','vs-disc'),img=make('img');
      img.alt='';img.dataset.art=abilityKey(h,ability);img.decoding='async';
      disc.append(img);
      const words=make('div','vs-words');
      words.append(make('span','play-move',ability.name),make('b','',title));
      if(text)words.append(make('span','vs-do',text));
      row.append(disc,words);
      return row;
    };
    const combo=make('ol','play-combo'),tips=make('ul','play-tips');
    combo.setAttribute('aria-label','Combo');
    tips.setAttribute('aria-label','Tips');
    guide.combo.forEach(step=>combo.append(move(...step)));
    guide.tips.forEach(tip=>tips.append(move(...tip)));
    panel.append(make('h2','play-plan',guide.plan),combo,tips);
  }
  function enhance(){
    if(!profile||!currentHero)return;
    profile.dataset.labTab=profileTab;
    document.getElementById('profile').dataset.labTab=profileTab;
    const header=profile.querySelector('.profile-head');
    if(!header||header.classList.contains('proto-profile'))return;
    const h=currentHero,copy=Array.from(header.children).find(n=>n.querySelector('h1'));
    const favorite=header.querySelector('button[data-star]');
    const tabs=profile.querySelector('.tabbar');
    if(!copy||!tabs)return;
    header.classList.add('proto-profile');copy.classList.add('proto-copy');
    const gun=WF.profile(h),fire=gun?.fires||h.weaponClass;
    const stamps=make('div','proto-stamps');
    stamps.append(make('span','proto-stamp '+(ink[String(fire).toLowerCase()]||''),fire));
    if(gun?.range)stamps.append(make('span','proto-stamp range',gun.range+' range'));
    // In-game splash look: official role tags as stickers in the hero's accent colour (hero-splash.js),
    // falling back to the app's own two tags on the brass rule when the game data has none.
    const look=window.CompanionHeroSplash;
    look?.paintAccent(document.getElementById('profile'),h);
    const deco=look?.stickers(h)||make('div','proto-deco',h.tags.slice(0,2).join(' ◆ '));
    // The role line lives in the Overview Playstyle box (zip7-ui adds it there when the banner has none).
    const existing=copy.querySelector('p.muted');if(existing)existing.hidden=true;
    const abilities=make('div','proto-abilities');abilities.setAttribute('role','group');abilities.setAttribute('aria-label','Hero abilities');
    h.abilities.forEach((a,i)=>{
      const btn=make('button','proto-ability');btn.type='button';btn.title=a.name;btn.setAttribute('aria-label','Ability '+(i+1)+': '+a.name);
      const initial=make('span','proto-ability-initial',a.name[0]);initial.setAttribute('aria-hidden','true');
      const image=make('img');image.alt='';image.dataset.art=abilityKey(h,a);image.decoding='async';image.referrerPolicy='no-referrer';
      const key=make('small','',String(i+1));key.setAttribute('aria-hidden','true');
      btn.append(initial,image,key);
      // Opens the Abilities tab at this ability's card.
      btn.onclick=()=>{const t=tabs.querySelector('[data-tab="abilities"]'),switching=t&&t.getAttribute('aria-pressed')!=='true';if(switching)t.click();
        // The tab renders on its own schedule, so look for the card for a few frames.
        let tries=30;const find=()=>{const card=profile.querySelectorAll('.proto-ability-cards > .ability')[i];
          if(!card){if(--tries>0)requestAnimationFrame(find);return}
          card.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});const pick=card.querySelector('.proto-ability-detail');pick?.click();pick?.focus({preventScroll:true})};
        // A tab switch routes and re-renders after the hash changes; start looking once that has settled.
        if(switching)setTimeout(find,320);else requestAnimationFrame(find)};
      abilities.append(btn);
    });
    copy.append(deco,abilities);
    // Ink stamps sit on the portrait's base line. The base box mirrors the portrait's grid cell
    // and size, so the stamps' middle runs through the picture's bottom edge.
    // Character count lets CSS size the stamps to fit the portrait's width.
    stamps.style.setProperty('--stamp-chars',String(stamps.textContent.length));
    const base=make('div','proto-stamp-base');base.append(stamps);copy.after(base);
    // No action row: Builds is a tab, Compare and Playtests live in the navigation.
    // The favorite star stays in the banner's top-right corner (.profile-head>.star).
    if(favorite&&favorite.parentElement!==header)header.append(favorite);
    const panel=tabs.nextElementSibling;
    if(panel?.classList.contains('panel')){
      if(profileTab==='play')playGuide(panel,h);
      if(profileTab==='abilities'){
        panel.classList.add('proto-ability-panel');
        const cards=make('div','proto-ability-cards');cards.setAttribute('role','list');cards.setAttribute('aria-label',h.name+' abilities');
        // No "Four core abilities" heading any more (owner, 2026-12-21): the cards open the panel.
        const head=panel.querySelector(':scope > h2');if(head)head.after(cards);else panel.prepend(cards);
        // One ability is picked, as in the Match App: its card fills with the hero's colour and what it upgrades to and
        // pairs well with stands below all four. The four texts share one place, so nothing jumps (owner, 2026-12-28).
        const show=make('div','ab-show');show.id='ab-show';cards.after(show);
        // No Level-up order row (owner, 2026-12-21: "not needed").
        [...panel.querySelectorAll('.ability')].forEach((row,i)=>{
          const ability=h.abilities[i];if(!ability)return;
          const [icon,copy]=row.children;
          const header=make('div','proto-ability-header');
          row.setAttribute('role','listitem');
          if(ability.name.length>14)row.classList.add(ability.name.length>18?'ab-xlong':'ab-long');
          const slot='Ability '+String(i+1).padStart(2,'0');
          const trigger=make('button','proto-ability-detail');trigger.type='button';
          trigger.dataset.abilitySlot=slot;trigger.setAttribute('aria-controls','ab-show');
          trigger.setAttribute('aria-label',slot+': '+ability.name);
          const art=make('span',icon.className);art.append(...icon.childNodes);
          const image=art.querySelector('img');
          if(image){
            image.loading='eager';
            // Optical centering, adapted from the supplied prototype. Cache only
            // the current image's computed offset; unreadable images stay centered.
            const center=()=>{
              if(!image.naturalWidth)return;
              try{
                const n=64,c=document.createElement('canvas');c.width=c.height=n;
                const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0,n,n);
                const data=x.getImageData(0,0,n,n).data;
                let sx=0,sy=0,sw=0,x0=n,y0=n,x1=0,y1=0;
                for(let j=0;j<n*n;j++){const w=data[j*4+3];if(w>8){const px=j%n,py=Math.floor(j/n);sx+=(px+.5)*w;sy+=(py+.5)*w;sw+=w;x0=Math.min(x0,px);y0=Math.min(y0,py);x1=Math.max(x1,px+1);y1=Math.max(y1,py+1)}}
                if(sw){const dx=.5-((x0+x1)/2+sx/sw)/2/n,dy=.5-((y0+y1)/2+sy/sw)/2/n;
                  const offset=v=>Math.max(-.14,Math.min(.14,v))*100+'%';
                  image.style.setProperty('--ab-dx',offset(dx));image.style.setProperty('--ab-dy',offset(dy))}
              }catch(_){image.style.removeProperty('--ab-dx');image.style.removeProperty('--ab-dy')}
            };
            image.addEventListener('load',center);if(image.complete)center();
          }
          trigger.append(art);row.onclick=()=>pickAbility(panel,h.id,i,true);
          copy.classList.add('proto-ability-copy');
          trigger.setAttribute('aria-describedby','lab-ability-effect-'+i);
          const effectCopy=copy.querySelector('p');if(effectCopy)effectCopy.id='lab-ability-effect-'+i;
          const name=copy.querySelector('h3');name.classList.add('proto-ability-name');
          const caption=make('div','proto-ability-caption');caption.append(name);
          const artField=make('div','proto-ability-art-field');artField.append(trigger);
          const number=make('span','ab-num',String(i+1));number.setAttribute('aria-hidden','true');artField.append(number);
          artField.prepend(caption);
          header.append(artField,copy);row.replaceChildren(header);
          // What each upgrade tier does, as the game words it (src/data/ability-upgrades.json).
          const more=make('div','proto-ability-more');more.setAttribute('role','group');more.setAttribute('aria-label',ability.name+': upgrades and items');
          if(ability.upgrades?.length===3){
            const list=make('ol','proto-ability-upgrades');list.setAttribute('aria-label',ability.name+' upgrades');
            ability.upgrades.forEach((text,t)=>{const li=make('li');const tier=make('span','ab-tier','T'+(t+1));li.append(tier,make('span','',text));list.append(li)});
            more.append(list);
          }
          more.dataset.scalesHero=h.id;more.dataset.scalesAbility=ability.id;scalesRow(more);
          show.append(more);cards.append(row);
        });
        pickAbility(panel,h.id,picked.hero===h.id?picked.i:0);
      }
      if(profileTab==='overview'){
        panel.classList.add('proto-overview');
        for(const key of ['draft','track','compare']){const duplicate=panel.querySelector('button[data-'+key+']');if(duplicate)duplicate.hidden=true}
      }
    }
    artRefresh();
  }
  let picked={hero:'',i:0};
  const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('companion-reduce-motion');
  function pickAbility(panel,hero,i,byHand){
    const changed=picked.hero!==hero||picked.i!==i;picked={hero,i};
    panel.querySelectorAll('.proto-ability-cards>.ability').forEach((card,n)=>{card.classList.toggle('is-picked',n===i);card.querySelector('.proto-ability-detail')?.setAttribute('aria-pressed',String(n===i))});
    const texts=[...panel.querySelectorAll('.ab-show>.proto-ability-more')];texts.forEach((t,n)=>t.classList.toggle('is-shown',n===i));
    if(!byHand||!changed||calm())return;
    const move=(e,frames,duration,delay)=>e?.animate(frames,{duration,delay,easing:'cubic-bezier(.16,.84,.3,1)',fill:'backwards',id:'small-move'});
    const card=panel.querySelectorAll('.proto-ability-cards>.ability')[i];
    move(card?.querySelector('.proto-ability-detail'),[{transform:'scale(.8)'},{transform:'scale(1.12)',offset:.5},{transform:'none'}],260,0);
    texts[i]?.querySelectorAll('.proto-ability-upgrades li,.ab-scale').forEach((e,n)=>move(e,[{transform:'translateX(-18px)',opacity:0},{transform:'none',opacity:1}],220,40+n*35));
  }
  // "Scales with": the shop items this ability gets most from (item combo research, item-synergy.js),
  // as small item chips with one word for the gain. Tapping one opens its Details, which says how.
  function scalesRow(card){
    if(card.querySelector('.proto-ability-scales'))return;
    const picks=window.CompanionSynergy?.scales(card.dataset.scalesHero,card.dataset.scalesAbility)||[];
    if(!picks.length)return;
    const box=make('div','proto-ability-scales');box.append(make('h4','ab-scales-title','Pairs well with'));
    const list=make('ul','ab-scales-list');
    for(const {item,gain} of picks){
      const li=make('li'),b=make('button','ab-scale');b.type='button';b.dataset.color=item.color;
      b.setAttribute('aria-label',item.name+(gain?', '+gain:'')+'. Show item details');
      b.innerHTML=itemArt(item);b.append(make('span','ab-scale-name',item.name));if(gain)b.append(make('small','ab-scale-gain',gain));
      b.onclick=()=>openItem(item.name);li.append(b);list.append(li);
    }
    box.append(list);card.append(box);artRefresh();
  }
  // The hosted page loads the combo data after first paint.
  addEventListener('companion-combos',()=>document.querySelectorAll('[data-scales-ability]').forEach(scalesRow));
  if(profile){new MutationObserver(enhance).observe(profile,{childList:true});enhance()}
})();
