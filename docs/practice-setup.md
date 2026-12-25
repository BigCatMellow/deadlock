# Deadlock practice setup: notes

Notes on a private practice setup for Deadlock, built 2026-12-21 and 2026-12-22.
It is a separate local project called `deadlock-orb-trainer`. Its code is **not** in this repository.
This page records what it does, what we learned about the game, and what is left to do.

Unofficial fan project. Not affiliated with Valve.

## Where it stands (2026-12-22)

**The practices on the private server do not start at the moment.**
Deadlock's Christmas update (build 6940, 2026-12-22) broke Deadworks v0.6.8, the tool that runs the server.
Its authors have open work for the new build. We wait for their release.

- Everything that uses the private server is blocked: all practices except custom maps and the shopping quiz in the window.
- Custom maps from Deadlock Mod Manager do not use Deadworks.
- **Next step:** when a new Deadworks is out, run **Update Orb Trainer.bat**, then every test. Start with the practice room.

## How it works

- One window starts everything. Choose a practice, a hero and a lane, then press PLAY.
- A server runs on the same PC. Nobody else can join. It is not listed, and it is not matchmade.
- Our own code is a Deadworks plugin in C#. The window and the start scripts are PowerShell.
- Custom maps need a changed `gameinfo.gi`. The scripts change it for one session and put it back when Deadlock closes.
- Hero icons and item icons come from this repository.

## What we built

| Practice | What you do |
| --- | --- |
| Practice room | Walk into a light to start any practice. Hold the reload key to come back. No need to close the game. |
| Daily warm-up | Doors, aim, parry and two laps of the timed run |
| Orb lane | Endless 2v2 lane with bots. It counts orbs you shot, lost, denied and missed. |
| 1v1 lane | The same lane against one bot |
| Orb doors | Doors open, orbs come up, and you shoot them fast. A rival is optional. |
| Wave race | Kill your wave before the rival does, and steal the rival's orbs |
| Dodge school | An enemy uses one big ability at an odd moment |
| Aim | One minute on a target that dodges and jumps |
| Parry | A bot punches at odd moments. Some punches can be fake. |
| Fake punches | Trick a bot into a wasted parry, then hit it |
| Fight or run? | Look at a situation, choose, then read why |
| Escape | Get home on low health while somebody hunts you |
| Map tour | Find eight places on the map |
| Farm route | Three minutes of camps and boxes |
| Pushing | Take a Guardian and a Walker with your waves |
| Urn run | Carry the urn while somebody hunts you |
| Shopping | A quiz: what is killing you, and which item helps? |
| Hero combos | One simple combo per hero, step by step |
| Movement school | Ten basic moves, eight pro moves and a timed run against your best time |
| Custom maps | Starts a map from the mod manager, and loads it the second time by itself |

There is also a progress page. It shows the last results and suggests what to practice next.

## What we learned about the game

We measured these with bots on Deadlock builds of December 2026, before build 6940 unless noted.
They are test results, not official values. Check them again after a patch.

### Orbs

- Green orbs are yours. Orange orbs are the enemy's.
- An orb that nobody shoots pops by itself. It then pays its owner **in full**.
- So your own orb is only lost when an enemy shoots it. An enemy orb you leave alone pays the enemy.
- In our tests an orb could be shot from 0.65 seconds after launch, for about 0.70 seconds.
- A melee kill gives you the orb at once.

### Parry and heavy melee

- A parry worked when pressed 0.1 to 0.5 seconds after the punch started.
- The old trick to cancel a heavy melee is patched out.
- The active items Fleetfoot and Colossus can still stop a punch, 0.3 to 0.4 seconds after it starts. Let go of melee, or a new punch starts at once.
- Against a possible fake, wait a moment before you parry.

### Dodging

Tested with aim fixed at the start of the ability, and a sideways dash 0.3 seconds later.

| Result | Abilities |
| --- | --- |
| The dash avoided it | Abrams charge, Yamato slash, Viscous ball, Pocket cloak and barrage, Grey Talon owl, Holliday lasso, Paradox grenade |
| Only when already moving within 0.2 seconds | Bebop hook |
| Still hit at the distances we tested | Lady Geist bomb, Dynamo stomp, Lash ultimate |

### Movement and objectives

- Press jump 0.30 to 0.55 seconds after a dash starts to get a dash jump.
- A punch picks up the urn. Being stunned by an enemy, or dying, makes you drop it.
- The urn paid out about 5 seconds after arrival at the drop-off.

## What we learned about building it

- **Private server:** `steam://connect` does not work with an unlisted server. Use `+connect` or type `connect` in the console.
- **Trooper waves:** never turn the match clock back. The waves stop for good.
- **Hero choice:** a player can join as a different hero than the one chosen. Check after joining, and ask again.
- **Twelve heroes** refuse a normal hero change on this server. The way around it is to add a bot with that hero and take it over.
- **Bots:** only about eight fit beside the player.
- **Custom maps:** many need to load twice. The second load must wait until the first has finished.
- **`gameinfo.gi`:** Deadlock locks this file while it runs. Keep the backup until the original is really back.
- **Two tools, one file:** Deadlock Mod Manager and the Deadworks launcher both rewrite `SearchPaths` in that file, and each removes the other's lines.
- **Game updates:** Deadworks finds game functions by their byte patterns. A big update can break it. Do not ship guessed patterns.

The full technical list is in `AGENTS.md` of the `deadlock-orb-trainer` project.

## Decisions

- **Stay with Deadworks.** Our own version would be a very large job, and the same game updates would break it.
- **A map of our own** would not need Deadworks. It would probably lose the counters and the rival. We have not checked how much a map can do by itself.
- **Keep it local and private.** The server accepts only this PC.
- **Keep it simple.** Big buttons, few words, plain language.

## What was tested

**Before build 6940:** the bot tests passed for every practice that existed then. The owner played the first ones and said they worked: the orb lane, the movement school, custom maps, and the first short practices.

**On build 6940, with a temporary workaround that is for tests only:**

- Passed: every light in the practice room can be reached and starts its practice. The quiz works. So do the trips to the lanes and the movement school and back.
- Failed, with the older code too: bots cannot shoot, punch or use abilities, and a hero change crashes the server. This makes the tests for doors, aim, parry, dodge school, the warm-up and movement lessons fail.
- In the map tour, the test bot sometimes gets stuck, with the older code too.

**Nobody has tried these in the real game yet:**

- [ ] The practice room: can you read the names on the lights?
- [ ] Holding the reload key to return to the room
- [ ] Changing hero inside the room
- [ ] Staying connected while the map loads again
- [ ] The nine newest practices: dodge school, fake punches, fight or run, escape, map tour, farm route, pushing, urn run and shopping
- [ ] Difficulty. The levels are guesses from bot runs.

## Ideas for this companion

Not started and not agreed. They only show where the two projects could meet.

- Use the shopping quiz questions in the Learn section.
- Add the orb and dodge results to the gameplay guide, after a check on the current build.

## Sources

- [Deadworks](https://github.com/Deadworks-net/deadworks), the server tool
- [deadlock.wiki](https://deadlock.wiki), what the items do (shopping quiz)
- [Counter item guide](https://thebackdash.com/gaming/deadlock-complete-counter-item-guide/), April 2026, which item helps against which hero (shopping quiz)
- Everything under "What we learned" comes from our own tests
