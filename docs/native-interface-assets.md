# Native interface assets — first pass

Scope: Builds enemy-team answer only, plus Paige's missing profile/card background. No change to counter logic, item advice, routing, selection behavior, or hero introductions. The five glyphs replace generic symbols, with labels and original fallback retained. The sprint icon is a visual cue for divers, not a claim that diving is an in-game status effect. All 44 minimap heads reuse the existing game-art manifest.

Valve Corporation owns the artwork. This is selected artwork for the free unofficial companion, not a standalone asset dump. Permission basis: [Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/#2), subject to applicable terms. The public community mirror provides the converted SVG geometry; original property names correspond to the [Steam source inventory](../assets/steam/manifest.csv). These are not a byte-for-byte comparison to the local VPK. The only conversion is sizing and currentColor fills for interface contrast. SVGs are embedded in src/features/threat-answer.js; no new runtime network calls.

| Threat | Game source basename | Pinned converted source | Source Git blob |
|---|---|---|---|
| heal | `heal.vsvg_c` | [SVG](https://github.com/ZoTaD/vestigo/blob/132d2a63db0e6015a9d2b29d4bf900f7cb4d315f/site/public/deadlock/game/icons/icons/properties/heal.svg) | `83f7d75eaa49ddfe16900a209622b61ad17a5009` |
| gun | `damage_bullet.vsvg_c` | [SVG](https://github.com/ZoTaD/vestigo/blob/132d2a63db0e6015a9d2b29d4bf900f7cb4d315f/site/public/deadlock/game/icons/icons/properties/damage_bullet.svg) | `12260c80e39783b0e88b441a6dd257a3f8f9531c` |
| spirit | `spirit.vsvg_c` | [SVG](https://github.com/ZoTaD/vestigo/blob/132d2a63db0e6015a9d2b29d4bf900f7cb4d315f/site/public/deadlock/game/icons/icons/properties/spirit.svg) | `a01227ed6e0d2d14c9e3dd9e47a34f86df57b288` |
| stun | `condition_stun.vsvg_c` | [SVG](https://github.com/ZoTaD/vestigo/blob/132d2a63db0e6015a9d2b29d4bf900f7cb4d315f/site/public/deadlock/game/icons/icons/properties/condition_stun.svg) | `5847245351fc7bbb3612af504678f99fca3f9e58` |
| dive | `move_sprint.vsvg_c` | [SVG](https://github.com/ZoTaD/vestigo/blob/132d2a63db0e6015a9d2b29d4bf900f7cb4d315f/site/public/deadlock/game/icons/icons/properties/move_sprint.svg) | `1c2f3679a2cc7d9f623c205e8fe9b8e01d8fcc1b` |

Paige uses the existing manifest-verified intro scene from docs/wiki/art/hero-intros/paige/intro-background.webp. Keep remaining 21 composite cutouts unchanged until clean layers can be verified visually. Future control/badge work requires review of the local Steam resources, not guesses based on filenames.

Acceptance: build both outputs, pass Python and Node checks, test the threat section at desktop and mobile sizes with network disabled, preserve labels, touch targets and artwork-off fallback. No merge until checks and review pass.
