# Team builder

Tools > Team builder (`#team`). Code: `src/features/team-builder.js`, styles in `src/fx/companion.css` (`#team .tb-*`).

- **Board.** Your team on the left, the enemy on the right, VS between them (stacked on phones). Six tall cards per side: the hero's intro background, their full-body figure, name plate, a role and a few words on what they do. Tap any card or + to pick that whole team at once (the team picker). Heroes already on the other team are locked and marked "Other team".
- **Jump-in.** Everyone jumps in together, slightly staggered and from different heights (yours from the left, theirs from the right). After a change only new heroes jump. No movement with reduced motion.
- **Head framing.** `HEADS` holds where each hero's head sits in their intro picture (x, y as fractions). The figure is zoomed 1.2× and placed so the head sits near the top centre of the card. Add an entry when a hero is added (the model test fails until you do).
- **Your team needs** (after two picks): no healing, mostly gun or mostly spirit damage, little control, no front line. Each gap suggests up to three heroes not already picked.
- **Against them**: the top three threats from the enemy team, using the same rules as the Builds tab (`threat-answer.js`), the heroes who bring each, and the first item that answers it.
- **Storage.** Your team: `localStorage['deadlock-your-team-v1']`. The enemy team is the Builds tab's (`deadlock-enemy-team-v1`), so it is picked once for both.

Roles, gaps and threats are rules of thumb from hero tags and build mix, not matchup data.

Tests: `node tests/team-builder.test.js`, `python tests/team_builder_check.py`.
