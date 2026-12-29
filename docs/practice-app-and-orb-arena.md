# Practice app and Orb Arena: where we are

Written 2026-12-28, last updated that evening, to pick up later. These are two separate projects next to this one. The practice app is now also public, in the `deadlock` repo on GitHub. This page says what exists, what was decided and what is still open. The details are in each project's `AGENTS.md`.

## Start here

| What | Open it with | Folder |
| --- | --- | --- |
| Practice app | Desktop icon "Deadlock Practice NEW" | `Projects\_worktrees\deadlock-orb-trainer-next` (branch `next`) |
| Orb Arena | Desktop icon "Orb Arena" | `Projects\deadlock-orb-arena` |

**Next step:**
1. Play one practice from version 1.0.1. Check that the PLAY screen looks right while the real game opens, and that the cards and popups show up. As far as these notes know, nobody has seen that version in the real game yet. Close Deadlock and "Deadlock Practice NEW" first. It is unzipped here: `Projects\_worktrees\deadlock-orb-trainer-modes\release\Deadlock Practice\Deadlock Practice.exe`
2. Let one friend try it on another PC.
3. Click through the heroes and write down every name that comes in too fast, too slow or wrong for the hero.
4. Play the Orb Arena once and send a screenshot. As far as these notes know, nobody has seen it in the real game yet.

## What is on GitHub

| What | Where |
| --- | --- |
| Download of the practice app, always the newest | https://github.com/BigCatMellow/deadlock/releases/latest |
| Practice app and Companion | https://github.com/BigCatMellow/deadlock (the practice app is in `trainer/`) |
| Match App | https://github.com/BigCatMellow/deadlock_app |
| Everything as it was before, 162 branches | https://github.com/BigCatMellow/deadlock_backup |

- **All four are public.**
- **Version 1.0 came out on 2026-12-28.** It works from a fresh unzip up to a running practice server. It has only run on this PC.
- **Version 1.0.1 came out on 2026-12-28.** It adds the PLAY screen (pull request 164). It was tested like 1.0, without the game.
- **When GitHub's check fails:** read which test failed before you run it again. On 164 the test that opens all 44 hero pages in a row ran out of time once. That pull request doesn't touch the Companion, and the test passed twice on this PC.
- **The Companion's files must stay where they are** in the `deadlock` repo. Its web address and the practice app depend on them.
- **Moved out of `deadlock`:** the coaching and MOBA research notes. They are in the backup. Old branches, pull requests and the wiki are still in `deadlock`; the pull requests and the wiki are not in the backup.
- **Only on this PC:** two menu commits by Codex from 2026-12-11, on the branch `feat/menu-refinements`.
- **Valve's art, music and voices** are in the download, so Valve could ask to take it down.

**The front page (`README.md` in the `deadlock` repo)**
- New on 2026-12-28: pictures, install steps, and every practice with what you do and what you learn. Soma checked the facts against the code.
- It follows `docs/clear-writing.md`: Simplified Technical English (ASD-STE100), the standard for aircraft manuals. The rules are in the `deadlock` repo; a search of MAPSL did not find them there.
- The developer part, from "Use it" down, is still the old text.
- The pictures are in `docs/readme/`. You said no in-game pictures are needed.
- To make a new picture of the app, run this in the `modes` folder: `app\node_modules\electron\dist\electron.exe app --shot=C:\folder\picture.png --view=pop --size=1600,980 --hero=Lash`. The names for `--view` are in `scripts\practices.ps1`.
- When a practice changes, change its row on the front page and in `trainer/README.md` too.

**How to make a new version**
1. Set the new number in `app\package.json` and `app\package-lock.json`, and commit in the `modes` folder.
2. Build the plugin: `tools\dotnet\dotnet.exe build src\OrbTrainer -c Release`. Then the app: `node pack.mjs` in the `app` folder.
3. Move the old `release\Deadlock Practice` folder away (1.0 is in `release\old-1.0.0`) and run `scripts\make-release.ps1 -Version v1.0.2`. The zip lands in `release\`.
4. Unzip it somewhere new and start one practice.
5. Copy the changed files to `trainer/` in the `deadlock` repo, with a pull request. Leave out `AGENTS.md`, `mockups` and anything with a real name in it.
6. Make a draft release with the zip, look at it, and publish it. The download link then goes to the new one.

## Decisions to keep

- Keep working on "Deadlock Practice NEW". Leave the old main version alone (`Projects\deadlock-orb-trainer`). It has unsaved changes by soma: don't throw them away without asking.
- The Orb Arena stays separate from the practice app for now.
- Test little: one quick check for each change.
- Ask soma for help on bigger work.
- Everything must be big, simple, in plain words, and feel like Valve made it. Texts name the move, never the key.
- Effects must fit the character. Simple flair in how the name comes in, not a big show: the ink and paper scraps looked great but were not on brand.
- Everything must be crisp: real SVG shapes, no blur.
- What matters most to practise: denying, saving bullets for the orbs, and not losing your own orbs.

## The practice app

**Practices**
- All parts of the game: orbs and lanes, fighting, good choices, map and items, movement.
- **Orb doors has two kinds.** "Doors that open" is the first one. In "Over the wall, nonstop" the doors stay shut and orbs float up behind them, until you stop. You said it works great.
- Enemies can steal the Mid Boss crystals.

**Popups in the game**
- Every practice has the new look: a small card on the left, a cue under the health bar, and what went wrong beside the hero. You approved it.
- "See the popups" shows all of them at once.

**The app**
- A real program with its own window frame and scroll bars.
- Hero intros with voices, the hideout music, and hero plates that keep one size.
- **Hero names:** each of the 44 heroes has their own way for the name to come in, made from their story and moves. Lash slams down, Bebop hooks his letters in, Rem nods off and wakes up. Soma made 21, Claude 23. Vindicta was the first and you approved it. The others wait for your look. The same entrances play on the Companion and the Match App since 2026-12-28.
- **What is picked** is a strip of worn paper with random torn edges, at its own small angle. The option buttons look like the side menu.
- **Titles** are in capitals, in the side menu's font.
- **PLAY DEADLOCK** opens the normal game, without any practice settings.
- **The PLAY screen** (2026-12-28): when you press PLAY, your hero fills the window, the name comes in, and the steps show while the practice loads. Ten heroes shake the screen when they land. It works for all 44. If a step goes wrong, or for PLAY DEADLOCK and your own maps, the old card shows. It is in "Deadlock Practice NEW" and in version 1.0.1, not in 1.0.
- **The Companion** (this project's site) **and the Match App** each open in their own window. The picture fills the window up to the top edge, behind the minimize, maximize and close buttons. The Match App goes to the sideways screen.
- A layout of its own for a sideways screen.

**How to change it**
1. Work in `Projects\_worktrees\deadlock-orb-trainer-modes` (branch `modes`) and commit there.
2. In the `next` folder: `git merge --ff-only modes`.
3. Copy changed files from `app\` to `program\resources\app\`.
4. For C# changes: build, then run `scripts\setup-server.ps1` while no practice is running.
5. Close the app and open it again.

**Where the hero names are**
- `app\names.js`: one small function for each hero, with one line that says what happens. The names in the file are the game's own (Grey Talon is `Orion`, Graves is `Necro`).
- **Copies for the sites:** `src/features/hero-names.js` in the `deadlock` repo and `js/names.js` in `deadlock_app`. Change a move in `app\names.js` first, then in `trainer/app/names.js` and both copies. The Companion's check fails if its copy and `trainer/` differ.
- `mockups\hero-entrance\names.md`: soma's first list of ideas. `heroes-from-the-game.md`, next to it, has the role and story of every hero.
- Look at one frozen moment, from the `modes` folder: `app\node_modules\electron\dist\electron.exe app --shot=x.png --view=pop --size=1600,980 --hero=Lash --at=1100`

**Building the Companion on this PC**
- Use `Projects\_worktrees\deadlock-names`. It is a clone that keeps the original line endings. In the other folders Windows changed them, and then `tests\build.py` stops with an error.
- After a build, turn the line endings of the changed files in `dist` back to LF, or they show up as changed.
- `Projects\_worktrees\deadlock-app-names` is the clone of the Match App.

**What Soma's review made safer**
- Deadlock's settings file is swapped in one step, so a crash can't leave half a file. If another program changed it, the old one is kept as `gameinfo.kept-<time>` in the app's `server` folder.
- The app refuses to run from inside the Deadlock folder, and it never fills the drive.

## Effects on the two sites

**Match App** (live since 2026-12-28)
- A bought item lands at the front of its row, gets its tick and dims.
- The souls you have spent count up next to "Edit build".
- When you add an enemy, the items that help against them light up one after the other.
- The paper strip slides to the page you pick.
- On the Team page, the rows under "How to beat them" use the Heroes page's pictures, so every face is in view. Before, all heads were cut at the same height.
- The code is in `js/fx.js`. "Reduce motion" (More, then Settings) turns the moves off, and the hero splash too.

**Companion** (2026-12-28, pull request 162)
- The page you are on lies on the paper strip, in the side menu and in the phone bar. It replaces the plain cream block.
- The code is in `src/features/paper-strip.js`.
- **Fixed after your screenshot (pull request 169):** the paper sat too high behind Home. It was placed before the logo had loaded, and the logo then pushed the menu down. Now the strip follows every part of the menu, and `tests/approved_ui_check.js` checks it. It is live.
- **The Match App's moves** (live since 2026-12-28, pull request 166). On Quick Buy a bought item flies to Bought, the next one moves up and the souls count up. Undo sends it back. On the Build tab an added item flies into your build. If your build is off the screen, the item gets its number stamped on in the shop. A new enemy lights up what helps against them.
- The code is in `src/features/small-moves.js`. Soma reviewed it, and all six findings are fixed.
- The picked buttons, like the hero tabs and filters, don't have the paper look. You approved how they look now.

**Hero splash on both sites** (live since 2026-12-28, pull request 167)
- The three tags under the hero's name come in one at a time. This was your idea. The first comes with the name, then a short gap, then a longer one, and the third hits much harder at 2.5 seconds, so it feels like a point being made.
- The whole splash takes just over 4 seconds. A click skips it. You tried 6 seconds, with the third tag at 4: way too long.
- The beat is `POINT` and `BEATS` in `src/features/hero-intro.js` (Companion) and `2500` and `[0, 0.4, 1]` in `js/show.js` (Match App). Change both together. The practice app doesn't show these tags.

**Good to know**
- All of this is plain code. ArtCraft only made the ink and dust in the very first Vindicta mockup.
- The paper is drawn by `app\paper.js` of the practice app. Copies: `trainer/app/paper.js` and `src/features/paper-strip.js` in `deadlock`, and `js/paper.js` in `deadlock_app`. Change them all together. The Companion's check compares only the two in `deadlock`.
- Look at the sites with slow pictures too. On this PC everything loads at once, and then a mistake like the one with the strip doesn't show.
- Run `tests/approved_ui_check.js` yourself when the Companion's look changes: GitHub skips it. It needs Playwright for Node.

## The Orb Arena

- Eight walls in a circle, three crate platforms and four brick pillars. Orbs float up behind any wall, nonstop.
- It is not a real map file. A plugin builds it on an open spot of the normal map when it starts. Change the layout in `src\OrbArena\Layout.cs`.
- A bot tested it: walls are solid, platforms can be stood on, and all orbs come up in sight.
- Scores are not saved.

## Still open

- **Orb Arena:** does it look right, is the circle the right size, and are orbs from all sides fun?
- **The public download:** do the cards and popups show in the game? They come from a file in the download there, not from the Deadworks launcher. And does it run on another PC?
- **Hero names:** the speed and feel, in the app and on both sites. They were only checked as frozen pictures, and in a hidden copy of the app where each one ended on the right lettering.
- **PLAY screen:** the speed and the sound, with the real game opening. It was only tested without the game.
- **Moves on both sites:** is the landing of an item too much in a real match? Do you want to keep the Match App's souls counter? Is the beat of the three tags right? The tags were timed while playing for real, the other moves only checked as frozen pictures.
- **PLAY DEADLOCK:** does it really open the game? It was tested up to that point only.
- **Companion and Match App windows:** do they look right on your screens?
- **Match App:** does its window stay in place while Deadlock runs?
- **"Fight or run?":** is there enough time to read the text at the top?

## Ideas for later

- A living city behind the menu, with fog, snow and flickering windows. ArtCraft could make this one.
- A stamp for a new best score, practice icons that move, and small effects in the shopping quiz.
- A "Read about Haze" button in the app that opens that hero's page in the Companion.
- A short pause now and then in nonstop, to reload.
- For the arena: a rival, saved scores, more layouts, or a place in the practice app.
- A real map file. It needs the fan-made mapping tools ([CSDK 12](https://deadlockmodding.pages.dev/modding-tools/csdk-12)) and a second copy of the game files. Not started.
