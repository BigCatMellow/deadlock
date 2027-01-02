# Match Coach

Finds one thing to practice from a player's own matches, and links to the drill for it. Fan-made, not by Valve.

- **Data:** [deadlock-api.com](https://deadlock-api.com), straight from the browser. Nothing is asked until a button is pressed. Only the picked player is remembered (`dmc.me` in the browser).
- **Which matches:** the last 20 unranked and ranked ones. Bot, private and Street Brawl matches don't count. At least 5 are needed.
- **Compared with:** everyone on the same heroes in the last 30 days, at every rank. Each hero is compared with itself, and counts are adjusted for match length.
- **How it picks:** the number furthest below average, in spreads of single matches. Within 0.25 of average counts as average. That limit is a guess.
- **Known gap:** comparing with every rank can mislead at the top. Strong players can deny less because their opponents give fewer chances.
- **Drill links:** `../aim-coach/?drill=orbtime` opens the aim trainer with that drill first.
- **Check:** `tests/match_coach_check.py`. It plays the database itself and looks nobody up.
