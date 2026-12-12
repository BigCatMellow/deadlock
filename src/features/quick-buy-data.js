/* Passive item bonuses from the Deadlock Wiki snapshot. Item IDs come from Steam localization. */
window.CompanionQuickBuyData = {
  "source": "https://deadlock.wiki/Data:ItemHeroEffects.json",
  "snapshot": "2026-11-19",
  "definitions": {
    "BaseWeaponDamageIncrease": [
      "Base weapon damage",
      "%",
      "damage_weapon",
      true
    ],
    "FireRate": [
      "Fire rate",
      "%",
      "fire_rate",
      true
    ],
    "ClipSizeIncrease": [
      "Max ammo",
      "%",
      "ammo_clip_size",
      true
    ],
    "BulletSpeedIncrease": [
      "Bullet velocity",
      "%",
      "bullet_velocity",
      true
    ],
    "MeleeDamagePct": [
      "Melee damage",
      "%",
      "damage_melee",
      true
    ],
    "MaxHealth": [
      "Bonus health",
      "",
      "health",
      true
    ],
    "BaseHealthRegen": [
      "Health regen",
      "/s",
      "health_regen",
      true
    ],
    "OOCHealthRegen": [
      "Out-of-combat regen",
      "/s",
      "health_regen",
      true
    ],
    "Stamina": [
      "Stamina",
      "",
      "move_stamina",
      true
    ],
    "SprintSpeed": [
      "Sprint speed",
      " m/s",
      "move_sprint",
      true
    ],
    "MaxMoveSpeed": [
      "Move speed",
      " m/s",
      "move_speed",
      true
    ],
    "TechPower": [
      "Spirit power",
      "",
      "spirit",
      true
    ],
    "BulletResist": [
      "Bullet resist",
      "%",
      "resist_bullet",
      false
    ],
    "TechResist": [
      "Spirit resist",
      "%",
      "resist_spirit",
      false
    ],
    "MeleeResist": [
      "Melee resist",
      "%",
      "resist_melee",
      false
    ],
    "DebuffResist": [
      "Debuff resist",
      "%",
      "debuff_remove",
      false
    ],
    "TechCooldown": [
      "Cooldown reduction",
      "%",
      "cooldown",
      false
    ],
    "TechRange": [
      "Ability range",
      "%",
      "range",
      false
    ],
    "TechDuration": [
      "Ability duration",
      "%",
      "duration",
      false
    ],
    "BulletLifesteal": [
      "Bullet lifesteal",
      "%",
      "health_stealing_bullets",
      false
    ],
    "TechLifesteal": [
      "Spirit lifesteal",
      "%",
      "health_stealing_spirit",
      false
    ]
  },
  "items": {
    "active-reload": [
      [
        "ClipSizeIncrease",
        20
      ]
    ],
    "alchemical-fire": [
      [
        "TechPower",
        10
      ]
    ],
    "arcane-surge": [
      [
        "Stamina",
        1
      ]
    ],
    "arctic-blast": [
      [
        "TechResist",
        10
      ]
    ],
    "armor-piercer": [
      [
        "BulletSpeedIncrease",
        60
      ],
      [
        "BaseWeaponDamageIncrease",
        8
      ]
    ],
    "ballistic-enchantment": [],
    "battle-vest": [
      [
        "BulletResist",
        18
      ],
      [
        "OOCHealthRegen",
        3
      ]
    ],
    "berserker": [
      [
        "BulletResist",
        8
      ]
    ],
    "blood-tribute": [
      [
        "DebuffResist",
        8
      ],
      [
        "TechResist",
        8
      ],
      [
        "OOCHealthRegen",
        4
      ]
    ],
    "boundless-spirit": [
      [
        "TechPower",
        30
      ],
      [
        "MaxHealth",
        75
      ],
      [
        "OOCHealthRegen",
        4
      ]
    ],
    "bullet-lifesteal": [
      [
        "BulletLifesteal",
        15
      ],
      [
        "MaxHealth",
        90
      ],
      [
        "BaseWeaponDamageIncrease",
        10
      ]
    ],
    "bullet-resilience": [
      [
        "BulletResist",
        35
      ],
      [
        "OOCHealthRegen",
        5
      ]
    ],
    "bullet-resist-shredder": [
      [
        "BulletResist",
        9
      ],
      [
        "BaseWeaponDamageIncrease",
        9
      ]
    ],
    "burst-fire": [
      [
        "FireRate",
        10
      ]
    ],
    "capacitor": [
      [
        "FireRate",
        5
      ]
    ],
    "cheat-death": [
      [
        "MaxHealth",
        200
      ],
      [
        "BulletResist",
        15
      ]
    ],
    "close-quarters": [
      [
        "MeleeResist",
        20
      ]
    ],
    "cold-front": [
      [
        "TechResist",
        6
      ]
    ],
    "colossus": [
      [
        "BaseWeaponDamageIncrease",
        15
      ]
    ],
    "compress-cooldown": [],
    "counterspell": [
      [
        "MaxHealth",
        50
      ],
      [
        "TechPower",
        5
      ]
    ],
    "crippling-headshot": [
      [
        "MaxHealth",
        125
      ]
    ],
    "crushing-fists": [
      [
        "MeleeDamagePct",
        22
      ],
      [
        "BulletResist",
        12
      ]
    ],
    "cultist-sacrifice": [
      [
        "OOCHealthRegen",
        2
      ]
    ],
    "debuff-reducer": [
      [
        "MaxHealth",
        90
      ],
      [
        "DebuffResist",
        25
      ]
    ],
    "decay": [
      [
        "TechPower",
        8
      ],
      [
        "MaxHealth",
        65
      ]
    ],
    "disarming-hex": [
      [
        "MaxHealth",
        75
      ],
      [
        "SprintSpeed",
        0.75
      ]
    ],
    "dispel-magic": [
      [
        "TechResist",
        10
      ]
    ],
    "divine-barrier": [
      [
        "TechRange",
        10
      ],
      [
        "OOCHealthRegen",
        1.5
      ]
    ],
    "diviner-s-kevlar": [
      [
        "TechDuration",
        15
      ]
    ],
    "duration-extender": [],
    "echo-shard": [
      [
        "TechResist",
        5
      ],
      [
        "BulletResist",
        5
      ]
    ],
    "electric-slippers": [
      [
        "Stamina",
        2
      ]
    ],
    "enchanter-s-emblem": [
      [
        "TechResist",
        18
      ],
      [
        "OOCHealthRegen",
        2
      ],
      [
        "TechPower",
        15
      ],
      [
        "TechCooldown",
        5
      ]
    ],
    "enduring-speed": [
      [
        "MaxMoveSpeed",
        2
      ],
      [
        "OOCHealthRegen",
        2
      ]
    ],
    "escalating-exposure": [
      [
        "TechResist",
        17
      ]
    ],
    "escalating-resilience": [
      [
        "ClipSizeIncrease",
        35
      ],
      [
        "MaxHealth",
        75
      ],
      [
        "BaseWeaponDamageIncrease",
        18
      ]
    ],
    "express-shot": [
      [
        "BulletSpeedIncrease",
        60
      ],
      [
        "BaseWeaponDamageIncrease",
        8
      ]
    ],
    "extended-magazine": [
      [
        "ClipSizeIncrease",
        30
      ],
      [
        "BaseWeaponDamageIncrease",
        8
      ]
    ],
    "extra-charge": [],
    "extra-health": [
      [
        "MaxHealth",
        210
      ]
    ],
    "extra-regen": [
      [
        "BaseHealthRegen",
        2.5
      ],
      [
        "OOCHealthRegen",
        1.5
      ]
    ],
    "extra-spirit": [
      [
        "TechPower",
        10
      ]
    ],
    "extra-stamina": [
      [
        "Stamina",
        1
      ]
    ],
    "fleetfoot": [
      [
        "BaseWeaponDamageIncrease",
        6
      ],
      [
        "BulletResist",
        6
      ]
    ],
    "focus-lens": [
      [
        "FireRate",
        10
      ]
    ],
    "fortitude": [
      [
        "MaxHealth",
        375
      ]
    ],
    "frenzy": [
      [
        "MaxHealth",
        160
      ],
      [
        "FireRate",
        15
      ],
      [
        "BulletLifesteal",
        10
      ]
    ],
    "fury-trance": [
      [
        "BulletLifesteal",
        15
      ],
      [
        "MaxHealth",
        100
      ],
      [
        "BaseWeaponDamageIncrease",
        10
      ]
    ],
    "glass-cannon": [
      [
        "BaseWeaponDamageIncrease",
        85
      ]
    ],
    "golden-goose-egg": [
      [
        "SprintSpeed",
        1
      ],
      [
        "OOCHealthRegen",
        1
      ]
    ],
    "greater-expansion": [
      [
        "TechResist",
        10
      ],
      [
        "TechRange",
        30
      ]
    ],
    "grit": [
      [
        "OOCHealthRegen",
        1
      ]
    ],
    "guardian-ward": [
      [
        "TechRange",
        8
      ],
      [
        "OOCHealthRegen",
        1.5
      ]
    ],
    "headhunter": [
      [
        "BaseWeaponDamageIncrease",
        5
      ],
      [
        "MaxHealth",
        50
      ]
    ],
    "headshot-booster": [
      [
        "MaxHealth",
        30
      ]
    ],
    "healbane": [
      [
        "TechPower",
        7
      ]
    ],
    "healing-booster": [
      [
        "OOCHealthRegen",
        2
      ]
    ],
    "healing-nova": [
      [
        "TechRange",
        5
      ],
      [
        "TechPower",
        8
      ]
    ],
    "healing-tempo": [
      [
        "TechResist",
        10
      ],
      [
        "BaseHealthRegen",
        6
      ],
      [
        "OOCHealthRegen",
        4
      ]
    ],
    "heroic-aura": [
      [
        "SprintSpeed",
        1.5
      ],
      [
        "BulletResist",
        17
      ]
    ],
    "high-velocity-rounds": [
      [
        "BulletSpeedIncrease",
        45
      ],
      [
        "BaseWeaponDamageIncrease",
        8
      ]
    ],
    "hollow-point": [
      [
        "OOCHealthRegen",
        4.5
      ],
      [
        "MaxHealth",
        125
      ]
    ],
    "hunter-s-aura": [
      [
        "MaxHealth",
        100
      ],
      [
        "SprintSpeed",
        0.75
      ]
    ],
    "improved-spirit": [
      [
        "TechPower",
        18
      ],
      [
        "OOCHealthRegen",
        1.5
      ]
    ],
    "indomitable": [
      [
        "BulletResist",
        10
      ],
      [
        "TechResist",
        10
      ],
      [
        "OOCHealthRegen",
        2
      ]
    ],
    "infinite-rounds": [
      [
        "BulletSpeedIncrease",
        200
      ],
      [
        "FireRate",
        35
      ]
    ],
    "infuser": [
      [
        "TechLifesteal",
        15
      ],
      [
        "TechResist",
        10
      ],
      [
        "MaxHealth",
        100
      ],
      [
        "TechPower",
        8
      ]
    ],
    "inhibitor": [
      [
        "BaseWeaponDamageIncrease",
        10
      ],
      [
        "MaxHealth",
        150
      ]
    ],
    "intensifying-magazine": [
      [
        "ClipSizeIncrease",
        20
      ]
    ],
    "juggernaut": [
      [
        "MaxMoveSpeed",
        2.5
      ],
      [
        "MeleeResist",
        25
      ],
      [
        "BaseHealthRegen",
        15
      ]
    ],
    "kinetic-dash": [
      [
        "Stamina",
        1
      ]
    ],
    "knockdown": [
      [
        "MaxHealth",
        75
      ],
      [
        "TechRange",
        5
      ]
    ],
    "leech": [
      [
        "TechLifesteal",
        30
      ],
      [
        "BulletLifesteal",
        30
      ],
      [
        "MaxHealth",
        180
      ],
      [
        "BaseWeaponDamageIncrease",
        12
      ],
      [
        "TechPower",
        12
      ]
    ],
    "lifestrike": [
      [
        "MeleeDamagePct",
        16
      ],
      [
        "MaxHealth",
        125
      ]
    ],
    "lightning-scroll": [
      [
        "MaxHealth",
        50
      ],
      [
        "SprintSpeed",
        0.75
      ]
    ],
    "long-range": [
      [
        "SprintSpeed",
        0.75
      ]
    ],
    "lucky-shot": [
      [
        "ClipSizeIncrease",
        30
      ]
    ],
    "magic-carpet": [
      [
        "TechDuration",
        15
      ],
      [
        "MaxHealth",
        125
      ],
      [
        "TechPower",
        14
      ]
    ],
    "melee-charge": [
      [
        "MeleeDamagePct",
        10
      ],
      [
        "BulletResist",
        6
      ]
    ],
    "melee-lifesteal": [
      [
        "MeleeDamagePct",
        12
      ]
    ],
    "mercurial-magnum": [
      [
        "ClipSizeIncrease",
        20
      ],
      [
        "TechPower",
        7
      ],
      [
        "FireRate",
        22
      ]
    ],
    "metal-skin": [
      [
        "BulletResist",
        12
      ]
    ],
    "monster-rounds": [
      [
        "OOCHealthRegen",
        1
      ]
    ],
    "mystic-conduit": [
      [
        "TechRange",
        40
      ],
      [
        "TechCooldown",
        40
      ]
    ],
    "mystic-expansion": [],
    "mystic-regeneration": [
      [
        "MaxHealth",
        50
      ]
    ],
    "mystic-reverb": [
      [
        "TechLifesteal",
        8
      ]
    ],
    "mystic-shot": [
      [
        "TechPower",
        7
      ]
    ],
    "mystic-slow": [
      [
        "MaxHealth",
        50
      ],
      [
        "SprintSpeed",
        0.75
      ]
    ],
    "mystic-vulnerability": [
      [
        "TechResist",
        8
      ]
    ],
    "nullification-burst": [
      [
        "DebuffResist",
        40
      ],
      [
        "MaxHealth",
        300
      ]
    ],
    "omnicharge-signet": [],
    "opening-rounds": [
      [
        "BulletSpeedIncrease",
        60
      ],
      [
        "BaseWeaponDamageIncrease",
        8
      ],
      [
        "TechPower",
        7
      ]
    ],
    "phantom-strike": [
      [
        "BaseWeaponDamageIncrease",
        15
      ],
      [
        "TechPower",
        8
      ]
    ],
    "plated-armor": [
      [
        "MaxHealth",
        130
      ]
    ],
    "point-blank": [
      [
        "MaxHealth",
        75
      ],
      [
        "MeleeResist",
        30
      ]
    ],
    "quicksilver-reload": [
      [
        "FireRate",
        10
      ]
    ],
    "radiant-regeneration": [
      [
        "MaxHealth",
        90
      ],
      [
        "MaxMoveSpeed",
        1.75
      ]
    ],
    "rapid-recharge": [],
    "rapid-rounds": [
      [
        "FireRate",
        9
      ]
    ],
    "reactive-barrier": [
      [
        "OOCHealthRegen",
        1
      ]
    ],
    "rebuttal": [
      [
        "MeleeResist",
        18
      ],
      [
        "MaxHealth",
        75
      ]
    ],
    "recharging-rush": [
      [
        "ClipSizeIncrease",
        20
      ],
      [
        "BaseWeaponDamageIncrease",
        10
      ]
    ],
    "rescue-beam": [
      [
        "SprintSpeed",
        0.75
      ],
      [
        "TechRange",
        6
      ]
    ],
    "restorative-locket": [
      [
        "TechResist",
        8
      ]
    ],
    "restorative-shot": [
      [
        "BaseWeaponDamageIncrease",
        6
      ]
    ],
    "return-fire": [
      [
        "BulletResist",
        10
      ]
    ],
    "ricochet": [
      [
        "FireRate",
        18
      ]
    ],
    "runed-gauntlets": [
      [
        "MeleeResist",
        50
      ],
      [
        "MeleeDamagePct",
        30
      ]
    ],
    "rusted-barrel": [
      [
        "MaxHealth",
        60
      ],
      [
        "SprintSpeed",
        0.5
      ]
    ],
    "scourge": [
      [
        "MaxHealth",
        100
      ]
    ],
    "seraphim-wings": [],
    "shadow-strike": [
      [
        "Stamina",
        3
      ],
      [
        "MaxHealth",
        350
      ]
    ],
    "shadow-weave": [
      [
        "OOCHealthRegen",
        5
      ],
      [
        "SprintSpeed",
        2
      ]
    ],
    "sharpshooter": [
      [
        "BulletSpeedIncrease",
        60
      ],
      [
        "BaseWeaponDamageIncrease",
        10
      ],
      [
        "SprintSpeed",
        1
      ],
      [
        "MaxMoveSpeed",
        -0.7
      ]
    ],
    "silence-wave": [
      [
        "MaxHealth",
        90
      ]
    ],
    "silencer": [
      [
        "TechResist",
        12
      ]
    ],
    "siphon-bullets": [
      [
        "BaseWeaponDamageIncrease",
        15
      ],
      [
        "BulletResist",
        10
      ]
    ],
    "slowing-hex": [
      [
        "SprintSpeed",
        0.5
      ]
    ],
    "spellbreaker": [
      [
        "TechResist",
        18
      ],
      [
        "DebuffResist",
        25
      ],
      [
        "MaxHealth",
        90
      ]
    ],
    "spellslinger": [
      [
        "TechCooldown",
        5
      ],
      [
        "FireRate",
        11
      ]
    ],
    "spirit-burn": [
      [
        "TechRange",
        6
      ]
    ],
    "spirit-lifesteal": [
      [
        "TechLifesteal",
        15
      ],
      [
        "MaxHealth",
        90
      ],
      [
        "TechPower",
        8
      ]
    ],
    "spirit-rend": [
      [
        "MaxHealth",
        75
      ]
    ],
    "spirit-resilience": [
      [
        "TechResist",
        30
      ],
      [
        "OOCHealthRegen",
        3
      ]
    ],
    "spirit-sap": [
      [
        "MaxHealth",
        50
      ]
    ],
    "spirit-shielding": [
      [
        "OOCHealthRegen",
        2.5
      ]
    ],
    "spirit-snatch": [
      [
        "MeleeDamagePct",
        7
      ],
      [
        "MaxHealth",
        75
      ]
    ],
    "spiritual-overflow": [
      [
        "TechDuration",
        13
      ],
      [
        "TechLifesteal",
        15
      ],
      [
        "MaxHealth",
        90
      ],
      [
        "TechPower",
        8
      ],
      [
        "FireRate",
        25
      ],
      [
        "TechPower",
        30
      ],
      [
        "TechLifesteal",
        10
      ]
    ],
    "sprint-boots": [
      [
        "SprintSpeed",
        2
      ],
      [
        "OOCHealthRegen",
        2
      ]
    ],
    "stalker": [
      [
        "MaxHealth",
        50
      ]
    ],
    "stamina-mastery": [
      [
        "Stamina",
        2
      ]
    ],
    "superior-cooldown": [
      [
        "OOCHealthRegen",
        4
      ],
      [
        "TechCooldown",
        20
      ]
    ],
    "superior-duration": [
      [
        "BulletResist",
        8
      ],
      [
        "TechDuration",
        28
      ]
    ],
    "suppressor": [
      [
        "TechPower",
        6
      ],
      [
        "BulletResist",
        8
      ]
    ],
    "swift-striker": [
      [
        "FireRate",
        20
      ],
      [
        "SprintSpeed",
        0.75
      ]
    ],
    "tankbuster": [
      [
        "MaxHealth",
        50
      ]
    ],
    "titanic-magazine": [
      [
        "ClipSizeIncrease",
        100
      ],
      [
        "BaseWeaponDamageIncrease",
        14
      ]
    ],
    "torment-pulse": [
      [
        "MaxHealth",
        100
      ],
      [
        "MeleeResist",
        22
      ]
    ],
    "transcendent-cooldown": [
      [
        "OOCHealthRegen",
        4
      ],
      [
        "TechCooldown",
        25
      ]
    ],
    "trophy-collector": [
      [
        "SprintSpeed",
        2
      ],
      [
        "OOCHealthRegen",
        2
      ]
    ],
    "unstoppable": [
      [
        "DebuffResist",
        25
      ],
      [
        "MaxHealth",
        125
      ]
    ],
    "vampiric-burst": [
      [
        "BulletLifesteal",
        15
      ],
      [
        "BulletResist",
        10
      ],
      [
        "MaxHealth",
        100
      ],
      [
        "BaseWeaponDamageIncrease",
        10
      ]
    ],
    "veil-walker": [
      [
        "MaxHealth",
        125
      ],
      [
        "TechPower",
        6
      ]
    ],
    "vortex-web": [
      [
        "TechRange",
        8
      ],
      [
        "SprintSpeed",
        0.75
      ]
    ],
    "weakening-headshot": [
      [
        "MaxHealth",
        60
      ]
    ],
    "weapon-shielding": [
      [
        "OOCHealthRegen",
        2.5
      ]
    ],
    "weighted-shots": [
      [
        "BaseWeaponDamageIncrease",
        30
      ],
      [
        "DebuffResist",
        22
      ],
      [
        "MaxMoveSpeed",
        -0.5
      ]
    ],
    "witchmail": [
      [
        "TechResist",
        22
      ],
      [
        "TechPower",
        14
      ]
    ]
  }
};
