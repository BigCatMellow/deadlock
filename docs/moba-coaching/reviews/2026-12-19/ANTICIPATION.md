# Who gets here next?

[Try six forecasts offline](forecast.html) · [Study rows](anticipation.csv) · [Reproduce](#reproduce) · [Previous push study](PUSH-REVIEW.md)

**Count the defenders already alive before checking respawn timers.** A short timer gives you a reason to check your exit. A long timer says nothing about the opponents who are already moving.

Download the HTML file with **Download raw file** and open it locally. Before seeing the defenders, predict whether anyone will enter the marked area within 15 seconds. Pick a route to a teammate and name one thing that would change your choice. Then reveal the positions and scrub backward. The exercise intentionally hides every opponent until the reveal. Real players may have seen more or less of the situation.

## Start with two of the learner's games

**Game D, 23:20.** At 23:00 three teammates were down. Twenty seconds later the learner was deep in the opposing base with no ally close. Calico had about seven seconds left to respawn. Around 23:30 Calico reached the marked area. Both methods of aligning the tracks give the same arrival second. The learner stayed deep and died at 23:53.

Rewind to 23:10, before the learner advanced the last stretch. At that moment the question was whether an objective could fall before the first defender could close the route out. With no clear finish, I would turn toward teammates then. The death is outside the 15-second forecast. It cannot establish that withdrawing would have prevented it.

**Game E, 29:05.** Haze and Nurse Harrow were due back in about seven and nine seconds. Both reached the area by about 29:17. The learner survived, and the team took objectives at 29:28 and 29:46. At 29:46 four defenders were dead. The two still alive were the immediate problem. By around 30:01 both were close to the learner, with allies far away. The next decision deserved a fresh check even though the first push worked.

These learner examples were selected for teaching and are excluded from the human-match counts.

## What experienced players actually did

- In [155100159](https://api.deadlock-api.com/v1/matches/155100159/metadata) at **25:00**, all six defenders were dead. The first two were due back in four and five seconds. Seven moved at least 1,500 units toward home within four seconds. The first defender reached the old area around 25:05.
- In [151164476](https://api.deadlock-api.com/v1/matches/151164476/metadata) at **24:45**, Apollo had three nearby allies. All defenders were dead. The shortest timers were four and six seconds. Apollo also moved back within four seconds. The first opponent reached the old area around 24:50. The order of events a second apart is uncertain.
- In [New Legacy vs Bag Droppas](https://deadlockpro.gg/matches/funhavergg-deadlock-open-bag-droppas-vs-new-legacy-2026-12-15), [154603240](https://api.deadlock-api.com/v1/matches/154603240/metadata) at **15:45**, Mina was due back in three seconds. Dew was farther from the enemy base than Seven or Apollo. No defender reached the marked area in 15 seconds. Dew's team took two objectives during the window.
- In [150352565](https://api.deadlock-api.com/v1/matches/150352565/metadata) at **21:45**, Drifter had lost the proximity of three allies over ten seconds. The shortest enemy timer was 24 seconds. The two living defenders reached the area within the forecast window. Drifter moved back toward support.

The records show movement and timing. They cannot establish who checked a timer, heard a call or anticipated an attack. The additional matches share tournament players, but their event status and individual players' professional status are unverified.

## Was the warning useful?

We examined 39 human matches. At 102 sampled moments in 36 of them, a team's most advanced living player with a valid position was well into enemy territory and there was no opponent within 3,000 horizontal units. We froze the player's location and checked who reached that area over the next 15 seconds, even when the player left. An arrival is a proximity event, which may happen through a wall or on another level.

| Sample | Defender due back in 10 s | No defender due back in 10 s |
|---|---:|---:|
| Original 18 matches, any arrival | 8/12 | 20/41 |
| Additional 21 matches, any arrival | 7/10 | 21/39 |
| Combined, any arrival | 15/22 (68%) | 41/80 (51%) |
| Combined, at least two opponents there together | 8/22 | 14/80 |
| Featured player moved back at least 1,500 units | 14/22 | 47/80 |
| Featured player died within 15 seconds | 0/22 | 5/80 |

The warning caught **15 of 56 arrivals** and raised seven false alarms. In 13 of the 22 flagged windows, at least one of the opponents due back soon actually entered the area. A timer alone misses 41 arrivals. Some unflagged opponents could still respawn in seconds 11–15.

**The movement evidence is mixed.** With a short timer, 10 of 12 players in the original sample moved back, compared with only 4 of 10 in the additional sample. The examples do not support a general claim that experienced players always retreat before respawns. Of the 56 windows with arrivals, 11 players crossed the retreat threshold before the first arrival. Only five did so with more than two seconds to spare.

**Leaving a spot does not prove safety.** In [150607878](https://api.deadlock-api.com/v1/matches/150607878/metadata), Lash moved back by about 17:34 and died at 17:38. The first opponent reached the original area around 17:39 under the primary clock. A pursuer can catch someone along their route. A fixed circle cannot detect that distinction on its own.

## What to practice next

In the next five games, use the first deep push after minute 15. Before the next objective falls, say who is alive, who returns first, which ally can help and where you would meet them. Predict whether a defender will reach your current spot within 15 seconds. Record the timestamp even if nobody arrives. Review the forecast separately from whether the push succeeded. If a living opponent was missing, note where you last saw them.

## Reproduce

1. Follow the [roster selection](PUSH-REVIEW.md#reproduce-the-analysis) for the 18 original matches. Of the 42 remaining matches with exactly six of the seed accounts, take every other match in descending ID order starting with the first. This adds 21 games without selecting on results. The groups share players. This was exploratory work and the second sample is a comparison, not independent validation.
2. Save each ID from [push_study.py](push_study.py) and [anticipation.py](anticipation.py) as `<match_id>.json` in a local directory using the [Deadlock API metadata endpoint](https://api.deadlock-api.com/v1/matches/155100159/metadata). Run `python anticipation.py PATH_TO_JSON --csv anticipation.csv` from this directory with Python 3.10 or newer. Run `python -m unittest test_anticipation` for the boundary tests. The code reads local files only.
3. Starting at 15:00, sample every 15 seconds with a full forecast window available. Select the greatest signed Y depth per team, breaking ties by higher player slot. Require depth of at least 4,000 and no enemy within 3,000 units of that player's position. Other teammates cannot replace a disqualified leader. Four thousand includes approaches before the previous study's 6,000-unit boundary. It is a different question and sample. Depth measures distance along one axis, not walkable distance.
4. Estimate time to return using recorded death times plus actual death durations. This retrospective approximation can differ from a visible countdown. It does not reconstruct information on screen. The timer flag includes 1–10 seconds. Arrival is any valid opponent sample within the fixed ring at seconds 1–15. The movement label uses the first decrease in signed depth of at least 1,500 units from the marker. It cannot distinguish a voluntary retreat from displacement.
5. CSV rows report game seconds, team and slot. Allies exclude the featured player. Ally counts use the player's position at each indicated time. Alive counts use death records. Return_10 counts opponents due back. Return_arrival_s, first_s and back_s are delays from the marker, blank when absent. Peak counts simultaneous enemies in the fixed ring. Died records a death within the window.

The main result is sensitive to definitions. With a seven-second shift in the sampling grid the arrival counts are 20/29 versus 38/82. With linear clock alignment they are 21/32 versus 59/100. With 2,000 and 4,000 unit radii they are 28/45 versus 63/135 and 10/15 versus 31/55. These variants select different windows. Missing positions may hide nearby opponents. Repeated moments, shared teams, counterattacks, distance to spawn and fight state limit generalization. The counts describe this sample and cannot establish the effect of staying or leaving.

Unofficial Deadlock study. Game by Valve. Records via Deadlock API. Private match codes and account identifiers are omitted.
