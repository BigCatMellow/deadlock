# Deadlock Practice

To play, [download the app](https://github.com/BigCatMellow/deadlock/releases/latest). This page explains every practice.

One window to start your practice. Pick one, press PLAY.

| Practice | What it is |
| --- | --- |
| **Practice room** | All of the ones below in one place. Switch without closing the game. |
| **Daily warm-up** | Doors, aim, parry and two laps of the timed run, one after the other. About 5 minutes. |
| **Orb lane** | The endless 2v2 lane that counts your orbs |
| **1v1 lane** | The same lane, just you against one bot |
| **Orb doors** | Doors drop open and orbs come up. Shoot them fast. |
| **Endless waves** | A real fight in front of an enemy Guardian. Soldiers keep coming, a rival wants the same orbs, and you learn where to stand. |
| **Save a bullet** | Four short steps: pick which soldiers to shoot, keep bullets for the orbs, protect your green ones, then take the orange. |
| **Back for the wave** | Take a camp or the shop between two waves, and be back when the soldiers meet. Five waves. |
| **Hold your Guardian** | They push with big waves and two heroes. Keep your Guardian standing for two and a half minutes. |
| **Team fight** | Short fights with friends. Shoot the weak one, help the others, and leave when there are too many. |
| **One more building?** | Their Guardian fell. Read the facts: take the Walker too, or go home. |
| **Finish or let go?** | Somebody runs home hurt. Finish them, or stop before their Guardian. |
| **Who is missing?** | One of the two leaves your lane. Get back before they come from the side. |
| **Mid Boss: now?** | Is this the moment? Beat it, hit the crystals with a heavy punch and get out alive. Or leave it. |
| **Use your items** | You get four items. Something happens: press the one that helps. |
| **Zipline** | Ride it and drop off at the green light. |
| **Dodge school** | An enemy uses one big ability at you, at an odd moment. Ten turns. You pick who. |
| **Aim** | One minute on a target that dodges and jumps |
| **Parry** | A big hero swings at you at odd moments. Ten punches. |
| **Fake punches** | The other way round: trick a bot into wasting its parry, then hit it |
| **Fight or run?** | You see who is there and how they are doing. Fight, or get out? Then you hear why. |
| **Escape** | Low health, somebody behind you. Get home. |
| **Map tour** | "Go to the secret shop." Eight places, with help if it takes long. |
| **Farm route** | Three minutes of jungle camps and boxes. How many souls? |
| **Pushing** | Take a Guardian and a Walker with your waves |
| **Urn run** | Pick up the urn and carry it across the map while somebody hunts you |
| **Shopping** | A quiz in the window itself: what is killing you, and which item helps? |
| **Hero combos** | A simple combo for your hero, step by step, with a clock |
| **Movement school** | Every move, one at a time, and a timed run against your own best |
| Your maps | Any custom map from Deadlock Mod Manager |

**My progress** (top right in the window) shows your last round of everything, if it was better than usual, and what to practice next.
It is all kept in `my-progress.csv` on this PC.

## The practice room

You stand in the middle of a half circle of open portal doors, each with a name. Look at one to read what it is. Run through it and it starts. If there is something to choose (which rival, which lane, who attacks), you get new doors for that. Each door has a picture in it: what the practice is, the hero, or the item. Fights have the orange door, the rest the blue one.

- **Back to the room:** hold your reload key for a second, in any practice, or type `/room`. A quick press still just reloads.
- **CHANGE HERO** is one of the doors. So is the shopping quiz.
- Switching never loads the map again, so you stay in the game. You start each lane with a fresh hero: no items or levels from the practice before. If you ever do end up on the home screen, press F7 and type `connect 127.0.0.1:27067`.
- Your own maps from the mod manager are not in the room. Deadlock has to start fresh for those, so pick them in the window.

## The short practices (doors, aim, parry, combos)

Each round starts with 3, 2, 1. After it you see your result, and the next round starts by itself. Nothing there can hurt you for long.

- **Doors, nonstop:** the doors stay shut like a wall, and it has no end. One orb after the other floats up from behind it, anywhere, and faster when you do well. It saves your score every 10 seconds; hold reload to go to the practice room.
- **Doors:** pick all orbs, only green (yours) or only orange (the enemy's). With only one colour, hitting the other counts against you. You can add a rival who wants the same orbs: easy, medium or hard. It has five speeds: two clean doors in a row and it goes faster, two bad ones and it slows down.
- **The screens** are the same everywhere: first the goal in the middle, then one short word under the crosshair and a few numbers at the side, and after the round one thing to fix with the buttons AGAIN, HARDER and ROOM. If your task keeps changing, like the next place to go, it is at the top. HARDER is there when a mode has a next level: a better rival, fakes, or the next step. The lanes, the waves and the movement school never end, so they have no result page: hold reload to leave.
- **Why you missed an orb** (doors, endless waves and both lanes): you didn't shoot, too early, left, right, over, under, reloading, aiming at something else, or right on it but too late. A word under the crosshair says so at once, and after the round you get the one thing to fix.
- **Endless waves:** real soldiers from both sides meet in front of an enemy Guardian, with a new wave every 7 to 12 seconds, faster when you get more of the orbs. They get in each other's way, so where you stand matters: find a place to see both sides from, and watch who is nearly dead. Green orbs are yours, orange ones are the enemy's: shoot those to deny. It never ends. Your result is saved while you play, and `/again` starts a new count in another lane (left, right, middle). When you miss an orb it says why: too far away, blocked by a wall or by soldiers, behind you, or just too slow. A light at the bottom is green in a good spot, orange when you can't see enough, and red in danger. It fades as you get better, but red always shows. The panel keeps two numbers apart: where you stand (orbs you had a clear shot at) and your aim (how many of those you hit). Stand still for 8 seconds and the rival goes after you. The Guardian and the rival really hurt. If you go down, you are back at once.
- **Save a bullet:** rounds of about a minute and a half. One word under the crosshair tells you when to reload or how many bullets are left, and a soft sound means one of your own soldiers is nearly dead, so an orange orb is coming. There is less help with every step, and none in step 4. In steps 1 and 2 the enemy leaves the orbs alone. After a round you get one thing to fix and pick AGAIN, HARDER or ROOM with the mouse (or type `/again`, `/harder`, `/room`). A green orb nobody shoots still pays you, so it counts as kept. The score is the share of orange you denied, minus the share of green you lost.
- **Parry:** it says if you were too early or too late. Pick **Sometimes a fake** (or type `/fakes on`) and some punches stop halfway, like players do with the Fleetfoot item. Sometimes a real one follows. Wait a moment before you parry.
- **Combos:** the next ability stays under your crosshair, and the top of the screen has its number. A wrong ability starts the combo over. These are simple starter combos made from what the abilities do, not pro builds.

- **Dodge school:** the top of the screen says what is coming and how to get away from it. Half the time they aim where you are running, so change direction. Every dodge in the list was tried with bots first. Bebop's hook is too fast to react to: don't be easy to predict.
- **Fake punches:** you get the Fleetfoot item. Start a heavy punch, use the item to stop it, and punch again when the bot has wasted its parry. One time in four the bot waits, so don't always do the same.
- **Fight or run?:** the answers are simple rules of thumb (more people, more health, more souls, whose Guardian is near), not the opinion of a pro. Only clear cases are asked.
- **Shopping:** what the items do comes from [deadlock.wiki](https://deadlock.wiki), and which item helps against which hero mostly from a [counter list](https://thebackdash.com/gaming/deadlock-complete-counter-item-guide/) of April 2026. The game changes, so remember the idea more than the item.

## The practices on the whole map (escape, map tour, farm, pushing, urn)

- **Escape:** run to the green light at your Guardian. Six places. Corners and walls save you, a straight line doesn't.
- **Map tour:** the light comes on by itself if you need longer than the walk should take.
- **Farm route:** the top of the screen points to the nearest camp. All camps start alive, also the big ones, and those can kill you early on. You start with 3,000 souls to spend.
- **Pushing:** right lane, six minutes, 12,000 souls to spend. It says when your soldiers are there and when to back off. There are no enemy heroes.
- **Urn run:** hit the urn with a punch to pick it up. Only the one who hunts you can hurt you, and you can fight back.

In escape and the urn run you choose how good the hunter is: easy, medium or hard.

Type in chat: `/again`, `/drill aim` (or doors, dodge, parry, trick, combo, fight, escape, map, farm, push, urn, waves), `/orbs green`, `/rival hard`, `/enemy bebop`, `/hero lash`. In the warm-up: `/skip`.

Some heroes (Lash, Pocket, Mirage and nine more) can take about 7 seconds longer to appear. That is normal.

## The orb lane

An endless 2v2 bot lane that counts your orbs.

**Your orbs**

- **SHOT**: you shot them (or got the kill with a melee, which gives you the orb at once)
- **POPPED**: nobody shot them. This is fine: they still paid you in full
- **LOST**: the enemy denied them, so you got nothing

**Enemy orbs**

- **DENIED**: you shot them, so the enemy got nothing
- **MISSED**: they got away. The enemy shot them, or they popped and paid the enemy

**You deny** is the share of enemy orbs you stopped, out of the ones you had a chance at.
**Your speed** is how long an orb could be shot before you hit it. Lower is better.

An orb counts as a chance (POPPED and MISSED) when you are alive and within about 50 metres. Walls are not checked.

## The movement school

One move at a time, with nobody shooting at you. Do each move a few times and the next one comes up by itself.

1. Dash  2. Slide  3. Dash slide  4. Slide jump  5. Dash jump  6. Double jump  7. Air dash  8. Wall jump  9. Climb  10. Keep your speed (all of it in one go)

**Pro moves** come after that, or type `/pro`: slide hops, instant air dash, down dash, long dash jump, turn in the air, two wall jumps, fast climb, climb slide.

The lessons name the move, like jump or slide, not a key. So it doesn't matter which keys you use.
If a dash jump doesn't work, it tells you if you pressed jump too early or too late, and by how much.

**The bot that shows you:** in every lesson a bot starts next to you, does the move, goes back and does it again. The words over its head say what it is doing. Type `/showme` to send it away or get it back.

**The timing bar:** moves that need good timing have a bar at the bottom of the screen, like a rhythm game. A white line sweeps over it, again and again, at the real speed. Do each move (dash, jump, slide) when the line is on its block. Your own moves show in the row below it, with how long you hold them: green is on time, orange is off. The words say what was wrong: too early, too late, the wrong move, or one that never came. Moves that depend on a wall or ledge have no bar.

After that comes the **timed run**: a loop through the jungle, follow the green lights. Just running takes about 21 seconds (Haze, no items). It saves your best time. From then on an orange light, **YOUR BEST**, runs along so you can race yourself, and at each green light you see how far ahead or behind you are.
In the lessons stamina comes back fast. In the run it is the same as in a real game. Ziplines are off.

Type in chat: `/next`, `/back`, `/lesson 5`, `/pro` (pro moves), `/run` (timed run), `/stuck` (back to the start of the lesson), `/showme` (the bot that shows the move, on or off), `/hero infernus`.
It starts at the first lesson every time. `/lesson 5` jumps to one, `/run` goes to the timed run. Your best time is kept in `my-school.txt`.

## Play

Open **Deadlock Practice.exe**, pick what to practice, and press **PLAY**. Deadlock opens and takes you there.
Close Deadlock to stop. Your picks are remembered.

If Deadlock is already open, close it when asked. The lane opens by itself after that.

## Custom maps

- Every map you install with the mod manager shows up in the window. It doesn't matter if it is switched on there.
- Press PLAY and wait. Deadlock opens to the hideout, then the map loads by itself. It loads twice, with a pause in between, because these maps need it. If the author says to turn on `sv_cheats`, that is done for you too.
- If Deadlock is already open, close it when asked. The map opens after that.
- If something goes wrong, the app says so and shows what to type (F7 in the game).
- Leave the app open. When you close Deadlock it puts your normal settings back. If you closed it early, open Deadlock Practice once and it is fixed.
- Only the map you picked is loaded. Your other mods are off for that session and come back the next time you start Deadlock normally.

## Type in chat (orb lane)

| Type | What it does |
| --- | --- |
| `/hero infernus` | Change hero. It remembers for next time. |
| `/lane left` | Change lane: left, middle or right |
| `/bots easy` | Bot skill: easy, medium or hard |
| `/stats` | Everything in words, with more detail |
| `/reset` | Counters back to zero |
| `/restart` | Start the whole lane again |

## Good to know

- It runs only on this PC. Nobody else can join, and it is not a ranked or matchmade game.
- Guardians can't be killed, waves keep coming, and you go straight back to the lane when you die.
- You can buy items anywhere.
- The words and numbers on your screen need the add-on that the Deadworks launcher installs. The download has its own copy; only when you run it from the source without the launcher do the counts show in chat.
- After a Deadlock update it may refuse to start. Look for a newer version of the app. Deadworks sometimes needs a day or two to catch up.

## Build it yourself

You need Windows, Deadlock, [Node.js](https://nodejs.org) and git.

1. Put the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0) (the zip with the binaries) in `tools\dotnet`.
2. Run `Update Orb Trainer.bat`. It downloads Deadworks, builds the plugin and makes the practice server.
3. In `app`: `npm install`, `node node_modules/electron/install.js`, then `node pack.mjs`. This makes `program\Deadlock Practice.exe`.
4. The words and cards in the game come from the add-on of the [Deadworks launcher](https://deadworks.net). Install that once.

`scripts\make-release.ps1 -Version v1.0.1` makes the zip for other people in `release`. Tests: `tests\run-tests.ps1`.

Unofficial fan project. Hero portraits, item icons, the logo and the city pictures are Valve's, from the Deadlock companion project.
