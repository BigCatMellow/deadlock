# Team builder

Tools > Team builder (`#team`). Code: `src/features/team-builder.js`, styles in `src/fx/companion.css` (`#team .tb-*`).

- **Board.** Your team on the left, the enemy on the right, VS between them (stacked on phones). Six tall cards per side: the hero's intro background, their full-body figure, name plate and role. Tap any card or + to pick that whole team at once (the team picker). Heroes already on the other team are locked and marked "Other team".
- **Bans.** A Banned row above the teams: tap + to mark heroes banned this match (Deadlock's ranked bans). Banned heroes show crossed out, are locked ("Banned") in every team picker, are taken off either team, and are never suggested. Saved in `localStorage['deadlock-banned-v1']`.
- **Filling the team.** While your team has open slots, suggestions never run dry: after gap fillers and threat answers, heroes who bring a role you don't have yet (`BRINGS`) fill the rest. With no gaps, Your team needs shows "Balanced so far · N more to pick" with those heroes. Favorites and heroes you rated well lately win ties.
- **Suggestions in the picker.** When you pick your team, heroes who fit get a brass frame with "Suggested" along the top and come first (ordered once when the picker opens, so tiles never jump while you tap). A hero is suggested for filling a gap in your team (after two picks) or for answering one of the enemy's two biggest threats (`ANSWERS`: Control vs divers, Assassins vs healing, Tanks vs gun or spirit burst). Heroes who do more of these rank first; at most six. The reasons are in the tile's tooltip and label. The enemy picker has no suggestions.
- **Favorites and how they felt.** Favorite heroes carry a star in the picker. If you have logged playtests of a hero, your average over the last three shows along the bottom of the tile (green 7+, red under 5).
- **Tap to add.** The faces under Your team needs, and the "or bring" faces under Against them, add that hero to your team.
- **Jump-in.** Everyone jumps in together, slightly staggered and from different heights (yours from the left, theirs from the right). After a change only new heroes jump. No movement with reduced motion.
- **Head framing.** `HEADS` holds where each hero's head sits in their intro picture (x, y as fractions). The figure is zoomed 1.2× and placed so the head sits near the top centre of the card. Add an entry when a hero is added (the model test fails until you do).
- **Your team needs** (after two picks): no healing, mostly gun or mostly spirit damage, little control, no front line. Each gap suggests up to three heroes not already picked.
- **Against them**: the top three threats from the enemy team, using the same rules as the Builds tab (`threat-answer.js`), the heroes who bring each, and the first item that answers it.
- **Storage.** Your team: `localStorage['deadlock-your-team-v1']`. The enemy team is the Builds tab's (`deadlock-enemy-team-v1`), so it is picked once for both.

Roles, gaps and threats are rules of thumb from hero tags and build mix, not matchup data.

Tests: `node tests/team-builder.test.js`, `python tests/team_builder_check.py`.
