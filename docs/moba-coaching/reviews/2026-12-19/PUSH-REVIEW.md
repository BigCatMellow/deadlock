# When should you leave a push?

[Follow-up on anticipation](ANTICIPATION.md) checks what warning a player could have before opponents reached the area.

[Try the two decisions first](practice.html) · [Five-game review](README.md) · [Entry data](entries.csv) · [Contact data](contacts.csv)

Download the exercise with **Download raw file** and open it locally. Before revealing the next 45 seconds, pick a route and name one observation that could change your decision. The diagrams show both teams after the fact. In play, replace any hidden defender with uncertainty.

**A useful question is “Can I get back to help before the next defender reaches me?”** A solo entry sometimes worked. The stronger coaching example is how the same player responded to two different threats in the same game.

## Two decisions in game D

| Game clock | What the records show | What to look for in a replay |
|---|---|---|
| 20:17–21:02 | The learner entered deep with no ally or opponent close under the study rule. The team took two objectives and the learner survived the next 45 seconds. | What made this opening worth taking? Could the learner see the defenders elsewhere? |
| 21:19–21:44 | Three opponents were close, with no nearby ally. By 21:34 the learner was moving back with allies nearby. By 21:44 the learner was near midfield and alive. | Identify the first safe route back. What would have closed it? |
| 23:00–23:53 | Three allies were down at 23:00. The learner entered deep again at about 23:13. Around 23:30 a defender was close. The learner stayed deep and died at 23:53. | Rewind to 23:00. What could the learner finish alone? If the answer is uncertain, move toward support before committing. |

The first and last entries looked similar when the learner crossed the line. Both initially showed no nearby player. The outcomes differed. At both 21:19 and 23:30 the learner lacked nearby help, yet the larger local threat at 21:19 ended in survival. The path back to allies is worth practicing. These observations cannot tell us what the learner noticed.

## A team can keep attacking after one player steps back

Watch Warden, slot 6 in [match 155100159](https://api.deadlock-api.com/v1/matches/155100159/metadata). Around 26:05 Warden was deep with an opponent nearby. By 26:20 Warden had moved back toward teammates. At 26:40 Warden was deep again with several allies as the team took objectives. This sequence also appears with the alternative timing method below. Rejoining the push was possible after withdrawing.

Compare game E at 29:46. Four defenders were dead and an objective had just fallen. That makes continuing plausible. By about 30:01 the two surviving defenders were close to the learner and teammates were far away. The learner killed one defender at 30:08 and died seven seconds later. The missing fact is whether the remaining objective could fall in time. A large soul lead cannot answer that question.

## What the wider sample says

We examined both teams in 18 private human matches. Four are the tournament games used to identify the player pool. The other 14 each include at least ten accounts from those four games. Event status for the additional games is unverified. The pool includes repeat players, both wins and losses and every hero role. It is a selected sample of games with substantial roster overlap.

**First deep entry after 15:00.** Across 216 player appearances, 123 crossed into the chosen area. Of those, 107 belonged to the eventual winner. Some players never crossed, were already inside, or lacked usable adjacent samples. The table counts players, so one objective may appear in multiple rows.

| Allies nearby at entry | Entries | Died within 45 s | Team took an objective within 45 s |
|---|---:|---:|---:|
| None | 7 | 0 | 5 |
| One | 23 | 4 | 19 |
| Two or more | 93 | 6 | 85 |

Five of the seven solo entries had no nearby opponent. Six were by eventual winners. The seven survivors are a counterexample to treating every solo entry as a mistake. They give little evidence about safety when already behind. Removing the four original games leaves only four solo entries.

**First isolated contact after 15:00.** We then asked a different question. When a player was deep with no ally close and at least one enemy close, what happened next? This exploratory check was chosen after seeing the entry results. It independently scans all players, including those already deep. It found 24 cases in 12 matches.

| Nearby opponents | Cases | Died within 45 s | Team took an objective within 45 s |
|---|---:|---:|---:|
| One | 13 | 1 | 11 |
| Two or more | 11 | 5 | 4 |

Four of the six deaths came within five seconds of the marker. Waiting until contact to decide may leave little time. Review the preceding 20–30 seconds. A defender arriving just before a death can also mean the fight was already lost.

**How reliable is that split?** With a smaller proximity radius of 2,000 units the death counts become 3/27 and 6/24. With a simple linear clock they become 3/19 and 2/11, nearly the same proportion. The direction of the objective comparison even reverses under the linear clock. The sample cannot support a fixed retreat threshold or estimate the benefit of retreating. Health, fight state, tower health, communication, player role and available movement abilities are uncontrolled.

## Practice over the next five games

Before the first deep push after minute 15, identify one achievable gain and where to reconnect with a teammate. Check again after an objective falls or a defender returns. Keep a timestamp even if nothing dramatic happens.

| Game | Clock | Gain still available | Way back | What changed? | Decision | Result 45 s later |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |

Review the decision from the information available then. Look for a specific cue that changed the plan. If no push qualified, record that too. The aim is to recognize a closing opportunity independently, including occasions when staying is justified.

## Reproduce the analysis

1. Use the public Deadlock API metadata endpoint linked above for each ID in [push_study.py](push_study.py). Save the response as `<match_id>.json` in one directory. No account credentials or private game files are required. The roster comes from [Cloud9 vs PKP](https://deadlockpro.gg/matches/freakfest-winter-invitational-cloud9-vs-pkp-2026-12-13), [New Legacy vs Bag Droppas](https://deadlockpro.gg/matches/funhavergg-deadlock-open-bag-droppas-vs-new-legacy-2026-12-15) and [both MOIRAI vs Kastalia games](https://deadlockpro.gg/matches/1win-tourney-deadlock-06-moirai-vs-kastalia-2026-12-11).
2. The December 19 discovery query on Deadlock API match_player used IDs 150000000 through 157000000, PrivateLobby, duration at least 1,200 seconds and at least five distinct accounts among the 36 seed accounts. It returned 70 matches. Before calculating outcomes we kept all 18 with ten or more matches to the roster. The script freezes that set, checks game mode, roster overlap and bot settings, and reads only local files.
3. With Python 3.10 or later run `python push_study.py PATH_TO_JSON --csv entries.csv`. This regenerates both CSVs and prints sensitivity checks. Omit the CSV option for read-only use. Learner examples are separate from the human sample. Their private codes are omitted. For game D we also inspected later crossings and repeated contact samples at least 60 seconds apart. Repeated samples can belong to one continuous fight.

**Definitions.** The map uses world coordinates. Depth is Y for team 0 and negative Y for team 1. Entry requires adjacent valid samples crossing from below 6,000 to at least 6,000. Contact requires depth at least 6,000, no ally and at least one enemy within 3,000 horizontal units. These choices are approximate geographic filters. Walls, height and vision can separate nearby players. We align movement to zero-health intervals and death records, interpolating between anchors. The alternative scales each whole track to match duration.

**CSV key.** Each file has at most one row per match and player slot. The clock is in seconds. The at15 column records whether depth decreased at least 1,500 units after 15 seconds (back), or another movement occurred (other). Early deaths, endings and missing positions have separate labels. Death time is relative to the marker, blank if no recorded death in the window. Took and lost count whether any opposing or friendly objective respectively fell anywhere on the map, including the final core, strictly after the marker through 45 seconds or match end. Both can happen. Won records the eventual team result. No individual is credited with a team objective. These outcome windows overlap and player rows are dependent.
