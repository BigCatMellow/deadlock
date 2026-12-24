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

Round 4 (2026-12-24, three new testers): every question answered, mostly in one or two taps. The phone team picker is now two plates across (owner choice). Fixed after it: the picker opened part-way down the list, "Watch out for" landed under the phone's bottom bar after Done, an enemy's Quick Buy tab looked like your own (their page now has "Back to your hero's Quick Buy" under the tabs), changing tab on desktop jumped up to the poster, and the enemy faces moved between "All" and one hero. The fixes were checked by script, not yet by new testers.

Rounds 5 to 8 (2026-12-24, 15 more testers, new situations each time) stopped when a round turned up nothing misleading:

| Round | Testers | Result | Fixed after it |
|---|---|---|---|
| 5 | 4 | All tasks done | A quick second tap could record a purchase; last match's counters stayed in the build after Reset match; next steps below the fold in Team builder |
| 6 | 4 | All done, one misleading answer | Haze's line now says her dagger puts you to sleep; **New match** on Home asks who you are, then who they are; the hero list no longer shifts after the first pick |
| 7 | 4 | All done, one wrong label | Buy next names the enemy an item was queued for; New match clears old purchases; enemies sit above "Then" on phone |
| 8 | 3 | All done, nothing misleading | Two lines reworded (Yamato, Pocket) |

Also found on the way: the slim hero bar (owner decision 2026-12-16) had stopped sticking to the top. A finished page animation left a transform behind. It is fixed and tested.

Left alone: testers have to add up their souls themselves, and picking your own hero on a phone means scrolling one big plate per row (owner decision).

Vyper is left out of the Stuns counter on purpose: Dispel Magic does not clear ultimates, and her petrify is one.

Setting up a match (your hero and six enemies) still took the round 4 tester an estimated 40 to 45 seconds.

Code: `src/features/versus.js`. Tests: `tests/versus.test.js`, `tests/threat_answer_check.py`.
