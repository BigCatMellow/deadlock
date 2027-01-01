# Deadlock Practice + Companion

Four free tools for **Deadlock**. This is a fan project. Valve did not make or approve it.

> **Made with the help of AI.** AI tools wrote much of the code and text. Some pictures are also AI-assisted, such as the full-body hero figures and the "Cursed Apple" title. They are based on Valve's artwork. The [art list](docs/art-resource-inventory.md) shows where the pictures come from.

**Want all four? [Download Deadlock Practice](https://github.com/BigCatMellow/deadlock/releases/latest).** The Match App, the Companion and the Aim Trainer have buttons in it. Each one opens in its own window. These three come from the web, so they need the internet, and you always get the newest version.

**Want only one?** The Match App, the Companion and the Aim Trainer also work alone in your browser. You do not download anything. Click a picture to open it.

<table>
<tr>
<td width="50%" valign="top"><a href="https://bigcatmellow.github.io/deadlock_app/"><img src="docs/readme/tool-match.jpg" alt="The Match App, with a build and the enemy team"></a>
<h3><a href="https://bigcatmellow.github.io/deadlock_app/">Match App: open</a></h3>
<b>While you play.</b> It shows your build, what to buy next and what helps against the enemies. A web page.</td>
<td width="50%" valign="top"><a href="https://bigcatmellow.github.io/deadlock/"><img src="docs/readme/tool-companion.jpg" alt="The home page of the Companion"></a>
<h3><a href="https://bigcatmellow.github.io/deadlock/">Companion: open</a></h3>
<b>Before a match.</b> Make builds, compare heroes and learn the game. A web page.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="https://bigcatmellow.github.io/deadlock/aim-coach/"><img src="docs/readme/tool-aim.jpg" alt="The first page of the Aim Trainer"></a>
<h3><a href="https://bigcatmellow.github.io/deadlock/aim-coach/">Aim Trainer: open</a></h3>
<b>Train your aim.</b> Short drills find your habits and help you set your sensitivity. A web page.</td>
<td width="50%" valign="top"><a href="https://github.com/BigCatMellow/deadlock/releases/latest"><img src="docs/readme/tool-practice.jpg" alt="The Deadlock Practice window"></a>
<h3><a href="https://github.com/BigCatMellow/deadlock/releases/latest">Deadlock Practice: download</a></h3>
<b>Practice in the real game, and open the other three.</b> One skill at a time, against bots, on your own PC. A Windows app.</td>
</tr>
</table>

**Use one place for your builds:** the app and your browser do not share saved builds. A build that you save in the app's Companion goes to the app's Match App, not to your browser.

**On this page:** [Install the practice app](#install-the-practice-app) · [Start a practice](#start-a-practice) · [All practices](#all-practices) · [Messages in the game](#messages-in-the-game) · [Safety](#safety) · [Match App](#match-app) · [Aim Trainer](#aim-trainer) · [Companion](#companion)

## Install the practice app

**You do not set up a server.** The practice app has its own server in the download. When you click **PLAY**, the app starts the server, opens Deadlock and connects you. When you close Deadlock, the server stops.

**You need:**

- 64-bit Windows 10 or 11.
- Steam, with Deadlock installed.
- 2 GB of free space on the drive that has Deadlock. If you put the app on a different drive, you also need 1 GB there.

**You do not need to download Deadworks.** [Deadworks](https://github.com/Deadworks-net/deadworks) is the free program that runs the practice server. Other people make it. It is already in the download of the practice app, so you do not install anything else.

**Do these steps one time:**

1. [Open the download page](https://github.com/BigCatMellow/deadlock/releases/latest). Below **Assets**, click the file **Deadlock-Practice-v….zip**. Do not use **Source code**.
2. Right-click the zip file and click **Extract All**. Choose a normal folder, for example `C:\Games`. Do not use the Deadlock folder or **Program Files**. Windows makes a folder **Deadlock Practice** in it.
3. Open the folder **Deadlock Practice**. Then open **Deadlock Practice.exe**.
4. If Windows shows a blue warning, click **More info**. Then click **Run anyway**. Windows shows this warning because the app is not signed.

**Then practice:** choose a practice, choose a hero and click **PLAY**. The first start takes longer, because the app prepares its server. Do not touch Deadlock while it opens. It goes to the hideout first, and then to the practice.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| **Could not find Deadlock** | Install Deadlock through Steam. Start it one time. Then open the app again. |
| **Please close Deadlock** | Close the game. The practice then opens on its own. |
| **Deadlock Practice needs … GB free** | Make room on the drive that the message names. If the message says that the drive with Deadlock is not an NTFS drive, the app must copy the full game (about 40 GB). |
| **Windows says that the app or server folder is very large** | Windows also counts the files of Deadlock that the server shares. They do not use extra space. |
| **Deadlock Practice is inside the Deadlock folder** | Move the app folder out of the Deadlock folder. |
| **It didn't go there on its own** | In Deadlock, press **F7**. Then press **Ctrl+V** and **Enter**. |
| **Deadlock did not open within 3 minutes** | Look at Steam. It can be busy with an update. Then click **PLAY** again. |
| **Deadlock was updated and Deadworks doesn't match it yet** | Look for a newer version on the [download page](https://github.com/BigCatMellow/deadlock/releases/latest). If there is none, try again in one or two days. |
| **Another program is using port 27067** | Close that program, or start your PC again. |

**To get a new version and keep your progress:**

1. Close Deadlock and the app.
2. Right-click the new zip file and click **Extract All**.
3. Windows suggests a new folder. Change it to the folder that you chose the first time, for example `C:\Games`. This is the folder that has **Deadlock Practice** in it, not **Deadlock Practice** itself.
4. Click **Replace the files in the destination**.

**Is your progress gone?** Then the new version is in a different folder. Close the app. Copy `my-progress.csv`, `my-school.txt` and `my-pick.txt` from the `resources` folder of the old version to the `resources` folder of the new one. If one of these files is not there, skip it.

**To remove the app:** close Deadlock and the app. Then delete the app folder. If the app is on a different drive than Deadlock, also delete the folder **Deadlock Practice Server**. It is next to the Deadlock folder, in `steamapps\common`.

If your problem is not here, [tell us about it](https://github.com/BigCatMellow/deadlock/issues). Write what the app shows.

## Start a practice

![The Deadlock Practice window. The list of practices is on the left. The heroes are in the middle. The PLAY button is at the bottom.](docs/readme/practice-app.jpg)

1. Close Deadlock.
2. Choose a practice from the list on the left.
3. Choose a hero.
4. If the practice has options, choose them. Many practices have three levels: easy, medium and hard.
5. Click **PLAY**. Deadlock opens and the practice starts. The first start takes longer.
6. To stop, close Deadlock.

Shopping is different: it is a quiz in the app, and Deadlock does not open. Custom maps do not ask for a hero.

**To change the practice during the game:** hold your reload key for about one and a half seconds. You go to the practice room. Walk through a door to choose a practice, its options or a different hero.

## All practices

The app has five groups of practices. **New to Deadlock?** Start with Movement school. Then do Orb doors.

These words are important:

| Word | Meaning |
|---|---|
| **Soldier** | A small fighter that the game controls. Deadlock calls it a trooper. |
| **Orb** | A ball that can float up when a soldier dies. It is worth souls, the money of the game. |
| **Green orb** | Your orb. Shoot it before the enemy does. |
| **Orange orb** | An enemy orb. Shoot it to **deny** it. The enemy then gets nothing from it. |
| **Wave** | A group of soldiers that walks down a lane. |
| **Camp** | A group of neutral monsters. Kill them to get souls. |
| **Guardian, Walker** | Large defenders of a lane. The Guardian is first. The Walker is behind it. |

### Start here

![Movement school in the app](docs/readme/start-here.jpg)

| Practice | What you do | What you learn |
|---|---|---|
| **Practice room** | Run through a door to start a practice. | You can change practices and stay in the game. |
| **Daily warm-up** | Do orb doors, aim, parry and two laps of the timed run. This takes about 5 minutes. | You prepare for a match. |
| **Movement school** | Do one move at a time. A bot shows you the move. Then do a timed run. | Dash, slide, jump, climb, and use them together. |
| **See the popups** | Look at all the messages at the same time. | You know each message before you play. |

### Lane

![Save a bullet in the app](docs/readme/lane.jpg)

| Practice | What you do | What you learn |
|---|---|---|
| **Orb lane** | Play a lane with no end, two against two. The app counts your orbs. | Get your orbs and deny orange orbs in a real lane. |
| **1v1 lane** | Play the same lane against one bot. | Win orbs without help. |
| **Orb doors** | Shoot the orbs that come up behind the doors. | Shoot orbs quickly. |
| **Endless waves** | Fight in front of an enemy Guardian. When you miss an orb, the app tells you why. | Find a good place to stand. |
| **Save a bullet** | Do four steps. You get fewer hints in step 3, and none in step 4. | Keep bullets for the orbs. Protect green orbs, then shoot orange orbs. |
| **Back for the wave** | Go to a camp or the shop between two waves. Return before the soldiers meet. | Use the time between waves. |
| **Hold your Guardian** | Protect your Guardian for two and a half minutes. | Stop a large attack. |

### Fighting

![Dodge school in the app](docs/readme/fighting.jpg)

| Practice | What you do | What you learn |
|---|---|---|
| **Aim** | Shoot a target that dodges and jumps, for one minute. | Keep your aim on a moving enemy. |
| **Hero combos** | Use abilities, shots and punches in the correct order. | A simple combo for your hero. |
| **Parry** | A large hero attacks ten times. You do not know when. You can add fake punches. | Parry at the correct time. |
| **Fake punches** | Make a bot parry too early. Then hit it. | Use a fake punch against a parry. |
| **Dodge school** | Get away from ten large abilities. They are from different enemies, or from one enemy that you choose. | See an ability and move away from it. |
| **Escape** | Run home with low health. An enemy follows you. | Use corners and walls to stay alive. |
| **Team fight** | Fight together with friendly bots. The fights are short. | Shoot the weak enemy, help your team, and leave in time. |

### Good choices

![Mid Boss: now? in the app](docs/readme/good-choices.jpg)

| Practice | What you do | What you learn |
|---|---|---|
| **Fight or run?** | Look at the two teams. Choose to fight or to leave. The app tells you why. | Know which fights you can win. |
| **One more building?** | The enemy Guardian is down. Attack the Walker, or go home. | Know when to stop an attack. |
| **Finish or let go?** | A hurt enemy runs home. Follow the enemy, or stop. | Know when a chase is too dangerous. |
| **Who is missing?** | One enemy leaves your lane. Go back before that enemy attacks you from the side. | Look for enemies that you cannot see. |
| **Mid Boss: now?** | Beat the Mid Boss. Take the crystals with a heavy punch, then get out. Or leave the Mid Boss alone. | Know the correct time for the Mid Boss. |

### Map and items

![Urn run in the app](docs/readme/map-and-items.jpg)

| Practice | What you do | What you learn |
|---|---|---|
| **Map tour** | Find eight places on the map. | Know the map. |
| **Zipline** | Ride the zipline. Let go at the green light. | Leave the zipline at the correct time. |
| **Farm route** | Clear camps and break boxes for three minutes. | Get more souls from the map. |
| **Pushing** | Attack a Guardian and a Walker together with your soldiers. | Attack when your soldiers are there. Move back when they are not. |
| **Urn run** | Carry the urn across the map. An enemy hunts you. | Bring the urn to its place safely. |
| **Shopping** | Answer ten questions in the app. The game does not open. | Choose the item that helps most against an enemy. |
| **Use your items** | You have four items. Use the item that helps. | Use the correct item quickly. |

![A question in Shopping. The correct answer is green.](docs/readme/shopping.jpg)

You can also play the custom maps that you installed with Deadlock Mod Manager. They are in an extra group, **My maps**.

For chat commands and more details, read [the full guide](trainer/README.md).

## Messages in the game

Short messages help you while you play:

- **Orange, below your health bar:** do this now.
- **Red, to the left of your hero:** this went wrong.

![Messages in the game: RELOAD, 3 LEFT, SOON, BACK OFF, and in red STOLEN, BLOCKED, NO BULLETS, TOO EARLY](docs/readme/popup-words.jpg)

A card at the side shows your numbers. In this example, you kept 9 green orbs, lost 1, and denied 4 orange orbs.

![Two cards with the numbers KEPT, LOST and DENIED](docs/readme/popup-cards.jpg)

Both pictures are from **See the popups**. The yellow numbers are only in that practice.

At the end of a round, you can get a tip: one thing to do better. Click **MY PROGRESS** in the app to see your last results.

## Safety

- **The practice runs only on your PC.** Other players cannot join. It is not a normal match.
- **The app changes one settings file of Deadlock** (`gameinfo.gi`) while you practice. It puts your file back when you close Deadlock.
- **Keep the app open until you close Deadlock.** If you closed the app too early, close Deadlock first. Then open the app again from the same folder. It puts your file back.
- **A Deadlock update can stop the app.** If this occurs, look for a new version on the [download page](https://github.com/BigCatMellow/deadlock/releases/latest).

The app uses [Deadworks](https://github.com/Deadworks-net/deadworks). The code is in [`trainer/`](trainer/).

## Match App

Open the [Match App](https://bigcatmellow.github.io/deadlock_app/) on a second screen, a tablet or a phone. Choose your hero and the enemy heroes. The app shows your build, which is a list of items to buy. It also shows the items that help against those enemies. You do not install anything.

<img src="docs/readme/match-app.jpg" alt="Choose a hero in the Match App" width="480">

## Aim Trainer

Open the [Aim Trainer](https://bigcatmellow.github.io/deadlock/aim-coach/) in your browser. You need a mouse. You do not need to start Deadlock.

Choose your hero and click **Start session**. The trainer chooses the drills and tells you why. It also helps you find your sensitivity.

## Companion

Open the [Companion](https://bigcatmellow.github.io/deadlock/) in your browser. You do not install anything. You do not need an account.

- **Heroes:** abilities, weapons and builds (lists of items to buy) for all 44 heroes.
- **Items:** what each item does.
- **Compare:** two heroes next to each other.
- **Team builder:** plan a team.
- **Playtests:** keep notes about your matches.
- **Learn:** guides for the basics of the game.

![The heroes page of the Companion](docs/readme/companion.jpg)

![The page of one hero in the Companion](docs/readme/companion-hero.jpg)

**Your builds go to the Match App.** Save a build in the Companion. Then open the Match App in the same browser, and your build is there.

### Use it

- **Easiest:** download `dist/Deadlock_Companion.html` and open it in a browser. It's one
  self-contained file with manifest-verified game images embedded, plus 132 hero-introduction layers (44 heroes × character, background, name logo). Distinct profile artwork retains the existing fallback behavior.
- **Online:** the hosted site opens `dist/web/`, the same page with each image and sound as its
  own file, fetched only when shown, so it loads quickly on phones. Its "Save offline copy" button
  downloads the complete offline file.
- **From source:** open `src/index.html`. The art and animation layers in `src/fx/` and the gun
  data in `src/features/` load next to it.

### Build and check

```
python tests/check.py   # smoke checks: includes, reduced-motion guards, no external calls, gun data covers every hero
python tests/build.py   # inlines src/fx and src/features into dist/Deadlock_Companion.html, and writes the web build to dist/web/
python tests/web_build_check.py   # serves the repo locally and checks the web build (playwright)
python tests/hero_intro_check.py   # offline browser check of the hero introduction (playwright)
```

### What's where

| Path | What |
|---|---|
| `src/index.html` | The app (pages, logic, generated game snapshot for direct opening) |
| `src/data/heroes.json`, `src/data/items.json` | Editable hero, ability, build, and item reference records |
| `src/fx/companion.css` | Static companion UI styles |
| `src/fx/scene.*` | Original ambient art: banner scene, atmosphere, role cues, hero-page backdrop |
| `src/fx/motion.*` | Animation: page transitions, card entrance, hover tilt, count-ups, toasts |
| `src/features/weapon-feel.js` | Gun profiles for every hero (Fires, Range, Aiming, Magazine, Rhythm) |
| `src/features/contextual-learning.js` | Offline glossary, contextual help, explanation levels and draft score interpretation |
| `src/features/hero-intro.*` | Splash introduction when selecting a different hero (all 44 heroes), built from the game's layers; see [docs/hero-intro.md](docs/hero-intro.md) |
| `docs/clear-writing.md` | STE-inspired writing rules and browser acceptance checklist |
| `dist/` | Built single-file version |
| `trainer/` | The practice app |
| `docs/readme/` | The pictures on this page |
| `.maps/` | Project records (task logs, save points) from the agents that built it |

See [Companion performance and reliability](docs/companion-performance.md) for measurements, experiments and checks.

The [quality plan](docs/engineering-standard.md) says what must not go wrong, which tests run by themselves, and what is next.

Follow the [game data update procedure](docs/update-game-data.md) to edit, build, and verify a patch.
New exports use version 4 and store item IDs. The app can still read version 2 and 3 backups.

## Notes

- Free, noncommercial fan project. Not affiliated with Valve. Game artwork belongs to
  Valve Corporation. The [artwork policy](AGENTS.md#artwork-policy-owner-approved-2026-12-08)
  permits suitable local copies and runtime images subject to applicable terms.
  See the [asset inventory](docs/art-resource-inventory.md) for source credits.
  Project illustrations remain original; game artwork is not relicensed as project code.
- Gameplay info is a December 2026 snapshot. Range, aiming and rhythm labels are editorial
  judgements. Check live tooltips after patches.
- Accessibility: respects the "reduce motion" setting, and has light and dark themes plus an
  artwork-off mode.
