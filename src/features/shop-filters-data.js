window.ShopFilters = {
  "menus": [
    {
      "id": "Physical",
      "name": "Physical",
      "groups": [
        {
          "id": "GunImprovements",
          "name": "Gun Improvements",
          "children": [
            {
              "id": "EShopFilterWeaponDamage",
              "name": "Weapon Damage"
            },
            {
              "id": "EShopFilterWeaponAmmo",
              "name": "Ammo"
            },
            {
              "id": "EShopFilterWeaponFireRate",
              "name": "Fire Rate"
            },
            {
              "id": "EShopFilterWeaponBulletVelocity",
              "name": "Bullet Velocity"
            },
            {
              "id": "EShopFilterWeaponRange",
              "name": "Range"
            }
          ]
        },
        {
          "id": "EShopFilterMelee",
          "name": "Melee"
        },
        {
          "id": "EShopFilterPhysicalAdditionalDamage",
          "name": "Additional Physical Damage"
        }
      ]
    },
    {
      "id": "Spirit",
      "name": "Spirit",
      "groups": [
        {
          "id": "AbilityImprovements",
          "name": "Ability Improvements",
          "children": [
            {
              "id": "EShopFilterSpiritDamage",
              "name": "Spirit Power"
            },
            {
              "id": "EShopFilterSpiritCooldownAndCharges",
              "name": "Cooldown & Charges"
            },
            {
              "id": "EShopFilterSpiritDuration",
              "name": "Duration"
            },
            {
              "id": "EShopFilterSpiritRange",
              "name": "Range"
            }
          ]
        },
        {
          "id": "AdditionalDamage",
          "name": "Additional Damage",
          "children": [
            {
              "id": "EShopFilterSpiritAdditionalDamage",
              "name": "Spirit Damage"
            },
            {
              "id": "EShopFilterSpiritAdditionalDamagePct",
              "name": "Health % Damage"
            }
          ]
        }
      ]
    },
    {
      "id": "Defense",
      "name": "Defense",
      "groups": [
        {
          "id": "Health",
          "name": "Health",
          "children": [
            {
              "id": "EShopFilterHP",
              "name": "HP"
            },
            {
              "id": "EShopFilterRegen",
              "name": "Regen"
            },
            {
              "id": "EShopFilterOutOfCombatRegen",
              "name": "Out of Combat Regen"
            },
            {
              "id": "EShopFilterBarrier",
              "name": "Barrier"
            },
            {
              "id": "EShopFilterHealing",
              "name": "Healing"
            },
            {
              "id": "EShopFilterLifesteal",
              "name": "Lifesteal"
            }
          ]
        },
        {
          "id": "Resistances",
          "name": "Resistances",
          "children": [
            {
              "id": "EShopFilterPhysicalResist",
              "name": "Physical Resistance"
            },
            {
              "id": "EShopFilterSpiritResist",
              "name": "Spirit Resistance"
            },
            {
              "id": "EShopFilterMeleeResist",
              "name": "Melee Resistance"
            },
            {
              "id": "EShopFilterDebuffResist",
              "name": "Debuff Resistance"
            },
            {
              "id": "EShopFilterSlowResist",
              "name": "Slow Resistance"
            }
          ]
        },
        {
          "id": "EShopFilterAntiCC",
          "name": "Anti-CC"
        },
        {
          "id": "EShopFilterInvulnerability",
          "name": "Invulnerability"
        }
      ]
    },
    {
      "id": "Mobility",
      "name": "Mobility",
      "groups": [
        {
          "id": "Movement",
          "name": "Movement",
          "children": [
            {
              "id": "EShopFilterMoveSpeed",
              "name": "Move Speed"
            },
            {
              "id": "EShopFilterSprint",
              "name": "Sprint"
            },
            {
              "id": "EShopFilterStamina",
              "name": "Stamina"
            },
            {
              "id": "EShopFilterJumpAndDash",
              "name": "Jump/Dash/Slide"
            }
          ]
        },
        {
          "id": "EShopFilterTeleport",
          "name": "Teleport"
        },
        {
          "id": "EShopFilterStealth",
          "name": "Stealth"
        }
      ]
    },
    {
      "id": "Disruption",
      "name": "Disruption",
      "groups": [
        {
          "id": "EShopFilterAntiHeal",
          "name": "Anti-Healing"
        },
        {
          "id": "EShopFilterBulletVuln",
          "name": "Physical Vulnerability"
        },
        {
          "id": "EShopFilterSpiritVuln",
          "name": "Spirit Vulnerability"
        },
        {
          "id": "Effectiveness",
          "name": "Reductions",
          "children": [
            {
              "id": "GunReductions",
              "name": "Gun Reductions",
              "children": [
                {
                  "id": "EShopFilterBulletDamageReduction",
                  "name": "Bullet Damage Reduction"
                },
                {
                  "id": "EShopFilterFireRateReduction",
                  "name": "Fire Rate Reduction"
                }
              ]
            },
            {
              "id": "EShopFilterSpiritDamageReduction",
              "name": "Spirit Damage Reduction"
            },
            {
              "id": "EShopFilterMobilityReduction",
              "name": "Slow"
            }
          ]
        },
        {
          "id": "StatusEffects",
          "name": "Status Effects",
          "children": [
            {
              "id": "EShopFilterStatus_Stun",
              "name": "Stun"
            },
            {
              "id": "EShopFilterStatus_Disarm",
              "name": "Disarm"
            },
            {
              "id": "EShopFilterStatus_Silence",
              "name": "Silence"
            },
            {
              "id": "EShopFilterStatus_Curse",
              "name": "Curse"
            },
            {
              "id": "EShopFilterStatus_Immobilize",
              "name": "Immobilize"
            }
          ]
        }
      ]
    },
    {
      "id": "Misc",
      "name": "Misc",
      "groups": [
        {
          "id": "EShopFilterActive",
          "name": "Active Items"
        },
        {
          "id": "EShopFilterImbue",
          "name": "Imbue Items"
        }
      ]
    }
  ],
  "items": {
    "active-reload": [
      "EShopFilterWeaponAmmo",
      "EShopFilterWeaponFireRate",
      "EShopFilterLifesteal",
      "EShopFilterMoveSpeed"
    ],
    "alchemical-fire": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterBulletVuln",
      "EShopFilterActive"
    ],
    "arcane-surge": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritDuration",
      "EShopFilterSpiritRange",
      "EShopFilterStamina",
      "EShopFilterJumpAndDash"
    ],
    "arctic-blast": [
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterSpiritResist",
      "EShopFilterMobilityReduction",
      "EShopFilterStatus_Immobilize",
      "EShopFilterActive"
    ],
    "armor-piercer": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponBulletVelocity"
    ],
    "ballistic-enchantment": [
      "EShopFilterWeaponDamage",
      "EShopFilterSpiritRange",
      "EShopFilterImbue"
    ],
    "battle-vest": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponFireRate",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterPhysicalResist"
    ],
    "berserker": [
      "EShopFilterWeaponDamage",
      "EShopFilterPhysicalResist"
    ],
    "blood-tribute": [
      "EShopFilterWeaponFireRate",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterSpiritResist",
      "EShopFilterDebuffResist",
      "EShopFilterMoveSpeed",
      "EShopFilterActive"
    ],
    "boundless-spirit": [
      "EShopFilterSpiritDamage",
      "EShopFilterHP",
      "EShopFilterOutOfCombatRegen"
    ],
    "bullet-lifesteal": [
      "EShopFilterWeaponDamage",
      "EShopFilterHP",
      "EShopFilterLifesteal"
    ],
    "bullet-resilience": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterPhysicalResist"
    ],
    "bullet-resist-shredder": [
      "EShopFilterWeaponDamage",
      "EShopFilterPhysicalResist",
      "EShopFilterBulletVuln"
    ],
    "burst-fire": [
      "EShopFilterWeaponFireRate",
      "EShopFilterMoveSpeed",
      "EShopFilterJumpAndDash"
    ],
    "capacitor": [
      "EShopFilterWeaponFireRate",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterMobilityReduction",
      "EShopFilterActive"
    ],
    "cheat-death": [
      "EShopFilterHP",
      "EShopFilterPhysicalResist",
      "EShopFilterDebuffResist",
      "EShopFilterInvulnerability"
    ],
    "close-quarters": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponRange",
      "EShopFilterMeleeResist"
    ],
    "cold-front": [
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterSpiritResist",
      "EShopFilterMobilityReduction",
      "EShopFilterActive"
    ],
    "colossus": [
      "EShopFilterWeaponDamage",
      "EShopFilterMelee",
      "EShopFilterHP",
      "EShopFilterPhysicalResist",
      "EShopFilterSpiritResist",
      "EShopFilterMobilityReduction",
      "EShopFilterActive"
    ],
    "compress-cooldown": [
      "EShopFilterSpiritCooldownAndCharges",
      "EShopFilterImbue"
    ],
    "counterspell": [
      "EShopFilterSpiritDamage",
      "EShopFilterHP",
      "EShopFilterHealing",
      "EShopFilterAntiCC",
      "EShopFilterMoveSpeed"
    ],
    "crippling-headshot": [
      "EShopFilterHP",
      "EShopFilterAntiHeal",
      "EShopFilterBulletVuln",
      "EShopFilterSpiritVuln"
    ],
    "crushing-fists": [
      "EShopFilterMelee",
      "EShopFilterPhysicalResist",
      "EShopFilterBulletVuln",
      "EShopFilterStatus_Stun"
    ],
    "cultist-sacrifice": [
      "EShopFilterWeaponDamage",
      "EShopFilterSpiritRange",
      "EShopFilterHP",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterPhysicalResist",
      "EShopFilterActive"
    ],
    "cursed-relic": [
      "EShopFilterStatus_Disarm",
      "EShopFilterStatus_Silence",
      "EShopFilterStatus_Curse",
      "EShopFilterActive"
    ],
    "debuff-reducer": [
      "EShopFilterHP",
      "EShopFilterDebuffResist"
    ],
    "decay": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritAdditionalDamagePct",
      "EShopFilterHP",
      "EShopFilterAntiHeal",
      "EShopFilterActive"
    ],
    "disarming-hex": [
      "EShopFilterHP",
      "EShopFilterSprint",
      "EShopFilterBulletVuln",
      "EShopFilterStatus_Disarm",
      "EShopFilterActive"
    ],
    "dispel-magic": [
      "EShopFilterHealing",
      "EShopFilterSpiritResist",
      "EShopFilterDebuffResist",
      "EShopFilterMoveSpeed",
      "EShopFilterActive"
    ],
    "divine-barrier": [
      "EShopFilterSpiritRange",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterBarrier",
      "EShopFilterDebuffResist",
      "EShopFilterMoveSpeed",
      "EShopFilterActive"
    ],
    "diviner-s-kevlar": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritCooldownAndCharges",
      "EShopFilterSpiritDuration",
      "EShopFilterBarrier"
    ],
    "duration-extender": [
      "EShopFilterSpiritDuration",
      "EShopFilterImbue"
    ],
    "echo-shard": [
      "EShopFilterPhysicalResist",
      "EShopFilterSpiritResist",
      "EShopFilterActive",
      "EShopFilterImbue"
    ],
    "enchanter-s-emblem": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritCooldownAndCharges",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterSpiritResist"
    ],
    "enduring-speed": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterSlowResist",
      "EShopFilterMoveSpeed"
    ],
    "escalating-exposure": [
      "EShopFilterSpiritResist",
      "EShopFilterSpiritVuln"
    ],
    "escalating-resilience": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponAmmo",
      "EShopFilterHP",
      "EShopFilterPhysicalResist"
    ],
    "ethereal-shift": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritResist",
      "EShopFilterAntiCC",
      "EShopFilterInvulnerability",
      "EShopFilterMoveSpeed",
      "EShopFilterActive"
    ],
    "express-shot": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponBulletVelocity"
    ],
    "extended-magazine": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponAmmo"
    ],
    "extra-charge": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritCooldownAndCharges"
    ],
    "extra-health": [
      "EShopFilterHP"
    ],
    "extra-regen": [
      "EShopFilterRegen",
      "EShopFilterOutOfCombatRegen"
    ],
    "extra-spirit": [
      "EShopFilterSpiritDamage"
    ],
    "extra-stamina": [
      "EShopFilterStamina"
    ],
    "fleetfoot": [
      "EShopFilterWeaponDamage",
      "EShopFilterPhysicalResist",
      "EShopFilterSlowResist",
      "EShopFilterMoveSpeed",
      "EShopFilterJumpAndDash",
      "EShopFilterActive"
    ],
    "focus-lens": [
      "EShopFilterWeaponFireRate",
      "EShopFilterSpiritVuln",
      "EShopFilterSpiritDamageReduction",
      "EShopFilterStatus_Silence",
      "EShopFilterActive"
    ],
    "fortitude": [
      "EShopFilterHP",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterMoveSpeed"
    ],
    "frenzy": [
      "EShopFilterWeaponFireRate",
      "EShopFilterHP",
      "EShopFilterLifesteal",
      "EShopFilterDebuffResist",
      "EShopFilterMoveSpeed"
    ],
    "fury-trance": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponFireRate",
      "EShopFilterHP",
      "EShopFilterLifesteal",
      "EShopFilterSpiritResist",
      "EShopFilterMoveSpeed",
      "EShopFilterActive"
    ],
    "glass-cannon": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponFireRate"
    ],
    "golden-goose-egg": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterSprint",
      "EShopFilterActive"
    ],
    "greater-expansion": [
      "EShopFilterSpiritRange",
      "EShopFilterSpiritResist"
    ],
    "grit": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterBarrier",
      "EShopFilterActive"
    ],
    "guardian-ward": [
      "EShopFilterSpiritRange",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterBarrier",
      "EShopFilterMoveSpeed",
      "EShopFilterActive"
    ],
    "headhunter": [
      "EShopFilterWeaponDamage",
      "EShopFilterPhysicalAdditionalDamage",
      "EShopFilterHP",
      "EShopFilterHealing",
      "EShopFilterMoveSpeed"
    ],
    "headshot-booster": [
      "EShopFilterPhysicalAdditionalDamage",
      "EShopFilterHP"
    ],
    "healbane": [
      "EShopFilterSpiritDamage",
      "EShopFilterHealing",
      "EShopFilterAntiHeal"
    ],
    "healing-booster": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterHealing"
    ],
    "healing-nova": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritRange",
      "EShopFilterHealing",
      "EShopFilterActive"
    ],
    "healing-rite": [
      "EShopFilterRegen",
      "EShopFilterHealing",
      "EShopFilterSprint",
      "EShopFilterActive"
    ],
    "healing-tempo": [
      "EShopFilterWeaponFireRate",
      "EShopFilterRegen",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterHealing",
      "EShopFilterSpiritResist",
      "EShopFilterMoveSpeed"
    ],
    "heroic-aura": [
      "EShopFilterWeaponFireRate",
      "EShopFilterPhysicalResist",
      "EShopFilterMoveSpeed",
      "EShopFilterSprint",
      "EShopFilterActive"
    ],
    "high-velocity-rounds": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponBulletVelocity"
    ],
    "hollow-point": [
      "EShopFilterWeaponDamage",
      "EShopFilterHP",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterBulletVuln"
    ],
    "hunter-s-aura": [
      "EShopFilterHP",
      "EShopFilterSprint",
      "EShopFilterBulletVuln",
      "EShopFilterFireRateReduction"
    ],
    "improved-spirit": [
      "EShopFilterSpiritDamage",
      "EShopFilterOutOfCombatRegen"
    ],
    "indomitable": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterBarrier",
      "EShopFilterPhysicalResist",
      "EShopFilterSpiritResist",
      "EShopFilterAntiCC"
    ],
    "infuser": [
      "EShopFilterSpiritDamage",
      "EShopFilterHP",
      "EShopFilterLifesteal",
      "EShopFilterSpiritResist",
      "EShopFilterActive"
    ],
    "inhibitor": [
      "EShopFilterWeaponDamage",
      "EShopFilterHP",
      "EShopFilterAntiHeal",
      "EShopFilterBulletDamageReduction",
      "EShopFilterSpiritDamageReduction"
    ],
    "intensifying-magazine": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponAmmo"
    ],
    "juggernaut": [
      "EShopFilterRegen",
      "EShopFilterMeleeResist",
      "EShopFilterSlowResist",
      "EShopFilterMoveSpeed",
      "EShopFilterFireRateReduction"
    ],
    "kinetic-dash": [
      "EShopFilterWeaponAmmo",
      "EShopFilterWeaponFireRate",
      "EShopFilterStamina",
      "EShopFilterJumpAndDash"
    ],
    "knockdown": [
      "EShopFilterSpiritRange",
      "EShopFilterHP",
      "EShopFilterStatus_Stun",
      "EShopFilterActive"
    ],
    "leech": [
      "EShopFilterWeaponDamage",
      "EShopFilterSpiritDamage",
      "EShopFilterHP",
      "EShopFilterLifesteal"
    ],
    "lifestrike": [
      "EShopFilterMelee",
      "EShopFilterHP",
      "EShopFilterLifesteal",
      "EShopFilterMobilityReduction"
    ],
    "lightning-scroll": [
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterHP",
      "EShopFilterSprint",
      "EShopFilterMobilityReduction",
      "EShopFilterStatus_Stun"
    ],
    "long-range": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponRange",
      "EShopFilterSprint"
    ],
    "lucky-shot": [
      "EShopFilterWeaponAmmo",
      "EShopFilterPhysicalAdditionalDamage"
    ],
    "magic-carpet": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritDuration",
      "EShopFilterHP",
      "EShopFilterMoveSpeed",
      "EShopFilterJumpAndDash",
      "EShopFilterActive"
    ],
    "majestic-leap": [
      "EShopFilterBarrier",
      "EShopFilterJumpAndDash",
      "EShopFilterActive"
    ],
    "melee-charge": [
      "EShopFilterMelee",
      "EShopFilterPhysicalResist"
    ],
    "melee-lifesteal": [
      "EShopFilterMelee",
      "EShopFilterLifesteal"
    ],
    "mercurial-magnum": [
      "EShopFilterWeaponAmmo",
      "EShopFilterWeaponFireRate",
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterImbue"
    ],
    "metal-skin": [
      "EShopFilterPhysicalResist",
      "EShopFilterActive"
    ],
    "monster-rounds": [
      "EShopFilterWeaponDamage",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterPhysicalResist"
    ],
    "mystic-burst": [
      "EShopFilterSpiritAdditionalDamage"
    ],
    "mystic-expansion": [
      "EShopFilterSpiritRange",
      "EShopFilterImbue"
    ],
    "mystic-regeneration": [
      "EShopFilterHP",
      "EShopFilterRegen",
      "EShopFilterHealing"
    ],
    "mystic-reverb": [
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterLifesteal",
      "EShopFilterMobilityReduction",
      "EShopFilterImbue"
    ],
    "mystic-shot": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritAdditionalDamage"
    ],
    "mystic-slow": [
      "EShopFilterHP",
      "EShopFilterSprint",
      "EShopFilterMobilityReduction"
    ],
    "mystic-vulnerability": [
      "EShopFilterSpiritResist",
      "EShopFilterSpiritVuln"
    ],
    "opening-rounds": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponBulletVelocity",
      "EShopFilterSpiritDamage"
    ],
    "phantom-strike": [
      "EShopFilterWeaponDamage",
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterTeleport",
      "EShopFilterMobilityReduction",
      "EShopFilterStatus_Disarm",
      "EShopFilterActive"
    ],
    "plated-armor": [
      "EShopFilterHP",
      "EShopFilterPhysicalResist"
    ],
    "point-blank": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponRange",
      "EShopFilterHP",
      "EShopFilterMeleeResist",
      "EShopFilterMobilityReduction"
    ],
    "quicksilver-reload": [
      "EShopFilterWeaponAmmo",
      "EShopFilterWeaponFireRate",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterImbue"
    ],
    "radiant-regeneration": [
      "EShopFilterHP",
      "EShopFilterRegen",
      "EShopFilterHealing",
      "EShopFilterMoveSpeed"
    ],
    "rapid-recharge": [
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritCooldownAndCharges"
    ],
    "rapid-rounds": [
      "EShopFilterWeaponFireRate"
    ],
    "reactive-barrier": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterBarrier",
      "EShopFilterAntiCC"
    ],
    "rebuttal": [
      "EShopFilterHP",
      "EShopFilterHealing",
      "EShopFilterMeleeResist"
    ],
    "recharging-rush": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponAmmo"
    ],
    "refresher": [
      "EShopFilterActive"
    ],
    "rescue-beam": [
      "EShopFilterSpiritRange",
      "EShopFilterHealing",
      "EShopFilterSprint",
      "EShopFilterActive"
    ],
    "restorative-locket": [
      "EShopFilterHealing",
      "EShopFilterSpiritResist",
      "EShopFilterStamina",
      "EShopFilterActive"
    ],
    "restorative-shot": [
      "EShopFilterWeaponDamage",
      "EShopFilterHealing"
    ],
    "return-fire": [
      "EShopFilterPhysicalResist",
      "EShopFilterActive"
    ],
    "ricochet": [
      "EShopFilterWeaponFireRate"
    ],
    "rusted-barrel": [
      "EShopFilterHP",
      "EShopFilterSprint",
      "EShopFilterBulletVuln",
      "EShopFilterFireRateReduction",
      "EShopFilterActive"
    ],
    "scourge": [
      "EShopFilterSpiritAdditionalDamagePct",
      "EShopFilterHP",
      "EShopFilterSpiritResist",
      "EShopFilterDebuffResist",
      "EShopFilterActive"
    ],
    "shadow-weave": [
      "EShopFilterWeaponDamage",
      "EShopFilterSpiritDamage",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterMoveSpeed",
      "EShopFilterSprint",
      "EShopFilterStealth",
      "EShopFilterActive"
    ],
    "sharpshooter": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponBulletVelocity",
      "EShopFilterWeaponRange",
      "EShopFilterSprint"
    ],
    "silence-wave": [
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterHP",
      "EShopFilterStatus_Silence",
      "EShopFilterActive"
    ],
    "silencer": [
      "EShopFilterSpiritResist",
      "EShopFilterSpiritDamageReduction",
      "EShopFilterStatus_Silence"
    ],
    "siphon-bullets": [
      "EShopFilterWeaponDamage",
      "EShopFilterSpiritAdditionalDamagePct",
      "EShopFilterHP",
      "EShopFilterHealing",
      "EShopFilterPhysicalResist"
    ],
    "slowing-bullets": [
      "EShopFilterMobilityReduction"
    ],
    "slowing-hex": [
      "EShopFilterSprint",
      "EShopFilterMobilityReduction",
      "EShopFilterActive"
    ],
    "spellbreaker": [
      "EShopFilterHP",
      "EShopFilterSpiritResist",
      "EShopFilterDebuffResist"
    ],
    "spellslinger": [
      "EShopFilterWeaponAmmo",
      "EShopFilterWeaponFireRate",
      "EShopFilterSpiritCooldownAndCharges"
    ],
    "spirit-burn": [
      "EShopFilterSpiritRange",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterAntiHeal"
    ],
    "spirit-lifesteal": [
      "EShopFilterSpiritDamage",
      "EShopFilterHP",
      "EShopFilterLifesteal"
    ],
    "spirit-rend": [
      "EShopFilterHP",
      "EShopFilterLifesteal",
      "EShopFilterSpiritVuln"
    ],
    "spirit-resilience": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterSpiritResist"
    ],
    "spirit-sap": [
      "EShopFilterHP",
      "EShopFilterSpiritVuln",
      "EShopFilterSpiritDamageReduction",
      "EShopFilterActive"
    ],
    "spirit-shielding": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterBarrier",
      "EShopFilterPhysicalResist",
      "EShopFilterSpiritResist"
    ],
    "spirit-shredder": [
      "EShopFilterLifesteal",
      "EShopFilterSpiritVuln"
    ],
    "spirit-snatch": [
      "EShopFilterMelee",
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterHP",
      "EShopFilterSpiritResist",
      "EShopFilterSpiritVuln",
      "EShopFilterSpiritDamageReduction"
    ],
    "spirit-strike": [
      "EShopFilterMelee",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterSpiritVuln"
    ],
    "spiritual-overflow": [
      "EShopFilterWeaponFireRate",
      "EShopFilterSpiritDamage",
      "EShopFilterSpiritDuration",
      "EShopFilterHP",
      "EShopFilterLifesteal"
    ],
    "split-shot": [
      "EShopFilterWeaponDamage",
      "EShopFilterPhysicalAdditionalDamage",
      "EShopFilterActive"
    ],
    "sprint-boots": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterSprint"
    ],
    "stalker": [
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterHP",
      "EShopFilterMoveSpeed",
      "EShopFilterBulletVuln"
    ],
    "stamina-mastery": [
      "EShopFilterStamina",
      "EShopFilterJumpAndDash"
    ],
    "superior-cooldown": [
      "EShopFilterSpiritCooldownAndCharges",
      "EShopFilterOutOfCombatRegen"
    ],
    "superior-duration": [
      "EShopFilterSpiritDuration",
      "EShopFilterPhysicalResist"
    ],
    "suppressor": [
      "EShopFilterSpiritDamage",
      "EShopFilterPhysicalResist",
      "EShopFilterFireRateReduction"
    ],
    "surge-of-power": [
      "EShopFilterWeaponFireRate",
      "EShopFilterSpiritDamage",
      "EShopFilterMoveSpeed",
      "EShopFilterImbue"
    ],
    "swift-striker": [
      "EShopFilterWeaponFireRate",
      "EShopFilterSprint"
    ],
    "tankbuster": [
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterSpiritAdditionalDamagePct",
      "EShopFilterHP"
    ],
    "tesla-bullets": [
      "EShopFilterSpiritAdditionalDamage"
    ],
    "titanic-magazine": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponAmmo"
    ],
    "torment-pulse": [
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterHP",
      "EShopFilterMeleeResist"
    ],
    "toxic-bullets": [
      "EShopFilterSpiritAdditionalDamagePct",
      "EShopFilterAntiHeal"
    ],
    "transcendent-cooldown": [
      "EShopFilterSpiritCooldownAndCharges",
      "EShopFilterOutOfCombatRegen"
    ],
    "trophy-collector": [
      "EShopFilterSpiritRange",
      "EShopFilterOutOfCombatRegen",
      "EShopFilterSprint"
    ],
    "unstoppable": [
      "EShopFilterHP",
      "EShopFilterDebuffResist",
      "EShopFilterAntiCC",
      "EShopFilterActive"
    ],
    "vampiric-burst": [
      "EShopFilterWeaponDamage",
      "EShopFilterWeaponFireRate",
      "EShopFilterHP",
      "EShopFilterLifesteal",
      "EShopFilterPhysicalResist",
      "EShopFilterActive"
    ],
    "veil-walker": [
      "EShopFilterSpiritDamage",
      "EShopFilterHP",
      "EShopFilterHealing",
      "EShopFilterMoveSpeed",
      "EShopFilterStealth"
    ],
    "vortex-web": [
      "EShopFilterSpiritRange",
      "EShopFilterSprint",
      "EShopFilterMobilityReduction",
      "EShopFilterStatus_Immobilize",
      "EShopFilterActive"
    ],
    "warp-stone": [
      "EShopFilterPhysicalResist",
      "EShopFilterTeleport",
      "EShopFilterActive"
    ],
    "weakening-headshot": [
      "EShopFilterHP",
      "EShopFilterBulletVuln"
    ],
    "weapon-shielding": [
      "EShopFilterOutOfCombatRegen",
      "EShopFilterBarrier",
      "EShopFilterPhysicalResist"
    ],
    "weighted-shots": [
      "EShopFilterWeaponDamage",
      "EShopFilterDebuffResist",
      "EShopFilterMobilityReduction"
    ],
    "witchmail": [
      "EShopFilterSpiritCooldownAndCharges",
      "EShopFilterSpiritAdditionalDamage",
      "EShopFilterSpiritResist"
    ]
  }
};
