# Quality plan for the practice app, Companion, Match App and aim trainer

What must not go wrong, how we check it, and what is still to do. Use it when you plan a change or review a release.
Started by dano (Codex), finished by zulu (Claude), January 1, 2027. Update the tables when something changes.

## 1. Protect the player's files

| Tool | What could go wrong | What must happen | Checked by | State |
| --- | --- | --- | --- | --- |
| Practice app | STOP, a crash or a closed window while Deadlock is open | The player's own settings come back when Deadlock closes. A change by another tool is left alone, and a copy is kept. | `trainer/tests/recovery-tests.ps1` | Done, automatic |
| Practice app | The practice server crashes | Settings come back, the app can start again | `trainer/tests/server-watch.ps1` | Done, automatic |
| Practice app | `my-progress.csv` is open in another program | No old score is lost. The new one is saved later, or the player is told. | `trainer/tests/progress-tests.ps1`, `launcher-check.py` | Done, automatic |
| Practice app | The PC restarts or loses power during practice | Settings come back the next time the app opens | The next-start cleanup is in `client-tests.ps1`. A real power cut is not tested. | Partly |
| Practice app | The disk is full | Nothing is damaged, the player is told | Nothing yet | To do |
| Companion | The browser can't store anything | It never says "Saved" when it isn't | `tests/save_message_check.py` | Done, automatic |
| Companion | Two tabs change the same builds | No build is lost without a word. Each save looks again at what is stored and adds only its own change. | `tests/two_tabs_check.py` | Done, automatic |
| Companion | A damaged backup is loaded | It is checked before anything is replaced | `tests/damaged_backup_check.py`. `browser_check.py` loads good ones. | Done, automatic |
| Match App | The connection drops, or an old build arrives late | The last good build stays. The newest edit wins. | Nothing yet | To do |

Rules for code that writes files:

- Write a new file next to the old one, make sure it is on the disk, then swap them in one step.
- A file that can't be read is not an empty file. Never write over it.
- If you don't know whether a write worked, say so. Don't write it a second time.
- Only one program at a time. Use the lock that is there (`gameinfo.lock`, `my-progress.csv.lock`).

Rules for the practice app's windows: only its own window may start or stop a practice. Websites that it opens get no such power. Check what comes in before using it. See the [Electron security checklist](https://www.electronjs.org/docs/latest/tutorial/security).

## 2. Catch mistakes automatically

GitHub runs these on every pull request that touches the tool:

| Run | What it covers |
| --- | --- |
| Companion browser regression | The Companion: pages, hero introduction, sounds, builds, teams |
| Standalone consistency | The built copies match the source |
| Aim trainer and saving tests | Where shots go, hit areas, shotgun patterns, gun sounds, the "Saved" message, two open tabs, damaged backups, kept pictures |
| Practice app tests | Settings, scores, server crash, and the window |

GitHub has no Deadlock, so these stay on a PC. Run them before every release:

- `run-tests.ps1` (lane, movement school, launcher files), then `combo-tests.ps1`.
- `drill-tests.ps1` in groups of about nine with `-Only`. All of them at once is about 40 servers, and most then run out of time.
- Repeat a failure on its own before you trust it or ignore it. Some checks depend on how the bots happen to play.
- PLAY, STOP and closing the game, once, with the real Deadlock.

## 3. Keep it fast

- Measure before and after, on the same PC, at least three times. Write down the middle value and the slowest.
- Build hidden pages only when they are needed, and check that opening them did not get slower.
- Keep file work away from the part that draws the window.
- Stop timers, listeners and hidden windows when they are no longer needed.

## 4. Every release of the practice app

1. Raise the version number in `app/package.json` and `app/package-lock.json`.
2. Run the tests above.
3. Make the zip with `scripts/make-release.ps1`. Compare its contents with the last one: only what you meant to change, nothing private.
4. Extract it, mark the files as downloaded, and start a practice.
5. Put it up as a draft. The owner tries PLAY from the draft and decides about publishing.
6. To go back: make the previous release the latest one again.

## To do next, most important first

1. Match App: lost connection and late builds.
2. Practice app: a full disk.
3. Practice app: two hours of opening, picking and closing, to see if memory keeps growing.
4. Practice app: sign the app, so Windows stops warning about it. This costs money, so the owner decides.
