# Playing against a hero

Owner request (2026-12-24): "a quick reference for who you are fighting against and how to play against them",
tuned by rounds of fresh testers in timed match situations.

- **Tap any enemy** (Quick Buy, Team builder, counter faces): one line on how to play it, the two abilities to
  respect with what to do about each, and two items that answer them. **Buy next** queues the item for your
  hero; the same button then reads **I bought it**.
- **Watch out for** (Home, Team builder, Quick Buy; the **All** tab): one ability per enemy on one screen.
- The hero's Overview has the same card. The old "Against opponents" panel was advice for the person playing
  that hero, and testers read it backwards; it is now "When <hero> struggles".

**Your hero** is the last hero you opened who is not on the enemy team, or the only hero on your own team.
Looking an enemy up no longer changes "Back to ... Quick Buy".

## Data

`src/data/versus.json`, checked by `tests/game_data.py` (every hero, known abilities and items, lines of at most
62 characters). The first `watch` row is the one "Watch out for" shows. Written for this guide from the game's
ability descriptions and numbers (api.deadlock-api.com), checked against published counter guides and
deadlock.wiki on what interrupts a channel. They are rules of thumb. **Recheck the numbers after a balance patch.**

Matchup win rates were checked and left out: over 30 days a matchup moved results by 2 points at most for the
heroes sampled, too little to call one enemy the dangerous one.

## Test rounds (2026-12-24)

| Round | Site | Result |
|---|---|---|
| 1 | before | 4 testers. None could find how to play against a hero |
| 2 | first version | 4 testers. Every question answered; most enemy answers took 1 to 3 taps |
| 3 | after fixes | 3 testers. Every question answered |

Still slow in every round: entering six enemies on a phone takes about a minute.

Code: `src/features/versus.js`. Tests: `tests/versus.test.js`, `tests/threat_answer_check.py`.
