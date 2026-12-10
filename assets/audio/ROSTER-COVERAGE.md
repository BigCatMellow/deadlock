# Roster audio coverage — 2026-12-10

All 44 hero IDs match the companion data at `1e415b20a4ded8f787c05865a99d68d8a9327bdc`. Actual transcript filenames were inspected in four batches of 11 source directories from [Deadlock-Transcriptions](https://github.com/mcallbosco/Deadlock-Transcriptions/tree/520444a753c7e3a5f9a45c29270eabd1042f1297); selection capped at ten verified filename candidates per hero for this pass. Current game-version membership, listening, actual audio downloads and rights are **not** verified. Viewer lookup links use the observed Apollo JSON URL pattern, not a guaranteed direct audio URL.

- 44 heroes, each with 8–10 selection candidates
- 437 selection filename candidates
- 170 ability dialogue filename candidates (numbered power events, not confirmed in-game ability order)
- 29 shopkeeper and patron dialogue candidates
- 67 UI sound-event definitions referring to 128 distinct non-null sound resource paths
- 18 direct wiki audio links (playback pending)
- 0 audio bytes downloaded; 0 clips listened to

| Hero | Game/transcript folder | Selection | Ability dialogue |
|---|---|---:|---:|
| Abrams | atlas | 10 | 3 |
| Apollo | fencer | 10 | 4 |
| Baba | baba | 10 | 4 |
| Bebop | bebop | 10 | 3 |
| Billy | punkgoat | 10 | 3 |
| Calico | nano | 10 | 4 |
| Celeste | unicorn | 10 | 4 |
| Deadman Danny | deadpack | 10 | 4 |
| Drifter | drifter | 10 | 4 |
| Dynamo | dynamo | 10 | 4 |
| Graves | necro | 8 | 4 |
| Grey Talon | orion | 10 | 4 |
| Haze | haze | 10 | 3 |
| Holliday | astro | 10 | 4 |
| Infernus | inferno | 10 | 3 |
| Ivy | tengu | 10 | 4 |
| Kelvin | kelvin | 10 | 4 |
| Lady Geist | ghost | 10 | 4 |
| Lash | lash | 10 | 4 |
| McGinnis | forge | 10 | 4 |
| Mina | vampirebat | 10 | 4 |
| Mirage | mirage | 10 | 4 |
| Mo & Krill | krill | 10 | 4 |
| Nurse Harrow | nurse | 10 | 4 |
| Paige | bookworm | 10 | 4 |
| Paradox | chrono | 10 | 4 |
| Pocket | synth | 10 | 4 |
| Rat King | ratking | 10 | 4 |
| Rem | familiar | 10 | 4 |
| Seven | gigawatt | 10 | 4 |
| Shiv | shiv | 10 | 4 |
| Silver | werewolf | 10 | 4 |
| Sinclair | magician | 10 | 4 |
| Solomon | chessmaster | 10 | 4 |
| The Doorman | doorman | 10 | 4 |
| Venator | priest | 10 | 4 |
| Victor | frank | 10 | 4 |
| Vindicta | hornet | 10 | 4 |
| Violet | artist | 9 | 4 |
| Viscous | viscous | 10 | 4 |
| Vyper | viper | 10 | 3 |
| Warden | warden | 10 | 4 |
| Wraith | wraith | 10 | 4 |
| Yamato | yamato | 10 | 4 |

UI definitions: [SteamTracking source](https://github.com/SteamTracking/GameTracking-Deadlock/blob/741383d8ab9953c63d42ebff59b51ea180805e1f/game/citadel/pak01_dir/soundevents/ui.vsndevts). Search exact event and resource path; entries with inherited base may need resolution. Excluded explicit null paths; source events that contain only null audio can still have inherited base, so check before use. Non-voice weapon and ability effects are search targets, not verified recordings. Use [Sound Forge](https://deadlockforge.net/sound/) or the existing API importer when online. Open roster-catalog.html to browse and export references; direct preview browser remains separate. Review source/rights, current version and clip quality before selecting binaries. No companion UI or build changes.
