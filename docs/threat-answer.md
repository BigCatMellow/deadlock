# Builds: what to buy against the enemy team

The top of the Builds tab answers one question at a glance: *what should I buy against this
enemy team?* It follows the project's acceptance criterion: if the player has to stop
paying attention to the game to understand the companion, the interface has failed.

- **Enemy team:** tap **+** to add a hero (the usual hero picker). Tap a face for how
  to fight that hero ([versus](versus.md)); **Edit** changes the team. **Clear** empties the row. The team is saved on this device
  (`deadlock-enemy-team-v1`) and **Reset match** clears it with the owned marks.
- **The answer:** the biggest threat the team brings (most enemies, ties in the order
  below), the enemies who bring it, and the item that answers it with a short reason.
  It takes the place of Buy next. Tap the card for the item's details; tap its circle to
  mark it owned, and the next item for that threat is suggested instead.
- **Other threats:** one line each (threat → item). Tap one to make it the main answer.
  The choice is remembered.
- **Your build:** shrinks to one line (owned / total, and the next item) while an answer
  shows. With no team, or no clear threat, the usual Buy next stays.

## Rules (rule of thumb, not verified matchup advice)

Threats and answers come from this guide's own data: the lists that used to be the
Counters tab ("Adapt to opponents"), and each hero's tags and build mix
(`ratio` = weapon / vitality / spirit %).

| Threat | A hero brings it when | Answers, in order |
| --- | --- | --- |
| Healing | tagged Healing, or their [playing-against card](versus.md) says Healbane | Healbane, Toxic Bullets, Decay |
| Gunfire | weapon ≥ 35 %, or tagged Gunplay with weapon ≥ 25 % | Bullet Resilience, Metal Skin |
| Spirit | spirit ≥ 45 % | Spirit Resilience, Spellbreaker |
| Stuns | tagged Control | Dispel Magic, Unstoppable |
| Divers | tagged Assassin | Warp Stone, Extra Stamina |

A threat whose answers are all owned counts as covered and drops out. Tanks have no answer
in the guide's data yet, so they bring no threat here.

The Counters tab is gone: its item lists live here, and its hero tip and common mistake
moved to the end of Overview (now "When <hero> struggles"). Old `#hero/<id>/counters` links open
Builds. Tab order: Abilities, Builds, Overview.

Code: `src/features/threat-answer.js` (model, saved team, markup), drawn by
`match-build.js`. Tests: `tests/threat-answer.test.js`, `tests/threat_answer_check.py`.
