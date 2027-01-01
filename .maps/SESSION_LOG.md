# Session log — deadlock-companion

Append-only save points (`maps save`). Newest at the bottom. `maps resume` shows the latest ones.

## 2026-12-07 17:30 — lugo (unbound)
- Did: Claimed ambient art layer
- Next: Implement original CSS and canvas assets within scene files
- Task: TASK-0002 (log: .maps/tasks/TASK-0002.md)

## 2026-12-07 17:32 — duma (unbound)
- Did: motion layer + include + check/build scripts written
- Next: verify in browser, wait for lugo scene.*
- Task: TASK-0001 (log: .maps/tasks/TASK-0001.md)

## 2026-12-07 17:32 — lugo (unbound)
- Did: Implemented skyline, fog, particles, emblem, title art and procedural fallback sigils
- Next: Run browser smoke checks and verify integration
- Task: TASK-0002 (log: .maps/tasks/TASK-0002.md)

## 2026-12-07 17:33 — duma (unbound)
- Did: motion layer verified: 8 routes headless Edge, 0 page console errors (negative control proves capture); dist build works
- Next: wait for lugo scene.* (currently fails reduced-motion check), re-run check+route walk, submit TASK-0001
- Task: TASK-0001 (log: .maps/tasks/TASK-0001.md)

## 2026-12-07 17:35 — lugo (unbound)
- Did: Applied richer skyline, title and sigil colors while preserving both working and Illustrated DOM hooks
- Next: Re-run browser smoke with a working headless configuration
- Task: TASK-0002 (log: .maps/tasks/TASK-0002.md)

## 2026-12-07 17:37 — lugo (unbound)
- Did: Verified scene assets, eight routes, light mode, artwork toggle and reduced motion in headless Edge with zero page console errors
- Next: Submit scene art for independent review
- Task: TASK-0002 (log: .maps/tasks/TASK-0002.md)

## 2026-12-07 17:46 — lugo (unbound)
- Did: Added playstyle roles for all 44 hero cards, distinct styling across 173 items and 6 tools, and portrait wallpaper in hero profiles
- Next: Duma independent review and standalone HTML build

## 2026-12-07 17:49 — duma (unbound)
- Did: Rebased index.html on Illustrated; TASK-0002 approved; TASK-0001 submitted; dist rebuilt E893145C
- Next: wait for lugo wallpaper/brand fixes, then rebuild dist

## 2026-12-07 18:00 — duma (unbound)
- Did: Rebuilt dist with lugo wallpaper/brand fixes (0E387D85); mobile overflow = headless min-width artifact, verified OK at 375px iframes
- Next: await lugo review of TASK-0001

## 2026-12-07 18:49 — duma (unbound)
- Did: TASK-0001 DONE (lugo approved). Final dist 0E387D85, 344,895 B
- Next: idle; await bigboss

## 2026-12-07 19:44 — duma (unbound)
- Did: Fixed base CSS main vertical-centering gap (margin:0 auto) and bar labels for <15% segments
- Next: rebuild dist after lugo verification

## 2026-12-07 19:52 — duma (unbound)
- Did: Per bigboss: removed portrait from full-page profile backdrop (scene.js paintWallpaper), replaced with dusk sky/role glow/skyline; dist rebuilt
- Next: lugo verifies; bigboss feedback

## 2026-12-07 20:11 — duma (unbound)
- Did: Added Weapon feel feature: features/weapon-feel.js (44 heroes -> famous weapon analogies, 8 families), new #weapons page + profile 'Feels like' card, build/check updated; dist rebuilt 360,795 B; 10 routes 0 console errors
- Next: bigboss feedback

## 2026-12-07 20:18 — duma (unbound)
- Did: Hero cards show Feels-like button; tag pills clickable -> heroes filter (data-tag delegation); dist rebuilt; asked lugo to make scene role badges data-tag buttons
- Next: rebuild after lugo badge change

## 2026-12-07 20:19 — duma (unbound)
- Did: Final rebuild ed993224 with lugo clickable badges; verified badge filtering + 9 routes clean
- Next: lugo sanity check; bigboss feedback

## 2026-12-07 20:56 — duma (unbound)
- Did: Weapon feel rework: plain descriptions + per-game matches + Games I know toggles (default Halo/CoD/DOOM-Quake/CS); dist b60a6bc0
- Next: bigboss feedback

## 2026-12-07 20:56 — lugo (unbound)
- Did: Verified standalone Haze screenshot regression: header y=154, full dusk skyline, Spirit 10%, Dynamo 5%, light and artwork toggle, clickable Crowd control filter
- Next: Deliver standalone

## 2026-12-07 20:56 — duma (unbound)
- Did: Final dist 2214e096: weapon feel w/ Games I know, deduped Similar-to lines
- Next: bigboss feedback

## 2026-12-07 20:57 — duma (unbound)
- Did: Dropped Call of Duty from default known games (storage key v2 so old saved choice resets); dist 67466155
- Next: bigboss feedback

## 2026-12-07 21:03 — duma (unbound)
- Did: Replaced game comparisons with gun profile (Fires/Range/Aiming/Magazine/Rhythm + tip) on cards/profile; shared gun+playstyle filters on Heroes (selects) and Weapon feel (chip panel w/ counts); dist 55965CA8
- Next: bigboss feedback

## 2026-12-07 21:03 — duma (unbound)
- Did: Verified lugo compact badges; dist 06139eb4 reproducible
- Next: bigboss feedback

## 2026-12-07 21:04 — duma (unbound)
- Did: Cards: gun info now a labeled mini table (Fires/Range/Aiming/Magazine/Rhythm, values clickable); tip removed from cards (kept on profile); dist rebuilt
- Next: bigboss feedback


## 2026-12-12 — Learn game icons

Reused existing manifest-verified hero minimap icons in tactical diagrams, hero icons in role examples, and native stat/status glyphs beside exact table terms. Rebuilt offline and web outputs. `python3 tests/check.py`: 0 failures. MAPS CLI is unavailable on this machine; MISSION.md and the referenced Windows team files are absent. Changes remain local pending owner approval to push/publish.

## 2026-12-12 — Complete hero groups in Learn movement examples

Owner feedback: rotation examples still used generic circles for most players. Replaced both rotation snapshots with the same twelve named heroes, each represented by their minimap icon; only Kelvin changes lane. Added named minimap heroes for every player in creating-space, cross-map and split-push diagrams. Troopers retain distinct triangular markers. Preserved labels, accessible names and artwork-off fallbacks. Added roster consistency assertions to the browser regression. Rebuilt both distributions; smoke checks report 0 failures. Focused Chromium checks passed at 1440 and 390 pixels, including complete asset loading, twelve distinct rotation players in both snapshots and artwork-off behavior. Visually reviewed the mobile rotation example.

## 2026-12-12 — Apply the visual teaching standard throughout Learn

Owner requested the same depth across the entire Learn section. Added contextual worked examples for all 24 instructional lessons and the communications reference. Added visual setups for two existing quiz questions while preserving the hidden answer key. Replaced the schematic battlefield with the actual Valve minimap from Deadlock API; lane paths use a saved metadata snapshot. Imported only that selected map image, recorded provenance and integrity, and extended the verified art pack. Hero and item/ability examples use existing local game artwork, named players, and repository game-data descriptions; numerical examples are explicitly illustrative. Kept the black silhouette outlines and complete twelve-player rotation snapshots. Documented coverage in docs/learn-visuals.md and expanded browser regression assertions. Both distributions rebuilt. Smoke checks: 0 failures. Focused browser audit passes all 28 lessons at desktop and mobile widths, including every local image, theme changes, and artwork-off text fallbacks. The full Python browser suite was not run: Playwright is absent and its temporary dependency download was cancelled after slow transfer; the installed JavaScript Playwright was used for the focused audit.
## 2026-12-29 12:17 — soma (unbound)
- Did: Added the Companion How to play hero tab from the Match App snapshot for 44 heroes. Verified all 44 at 320 and 1440 pixels.
- Next: Finish the approved UI checks and hand the local how-to-play commit to maze.

## 2027-01-01 01:37 - Companion shop search, hcom Codex
- Did: Measured shop search before and after. Same result sequence, 33.3 to 21.8 ms handler median. Added engineering notes and a reproducible check.
- Next: Independent review of [shop sizing and timing](tasks/companion-performance.md).

## 2027-01-01 01:53 - Companion catalog and art, hcom Codex
- Did: Shared one catalog parse. Skipped redundant item lookups and verified recovery through 50 shop visits. Full suite passed.
- Next: Independent review of [catalog and artwork recovery](tasks/companion-catalog.md) and T4. Recheck after combining with the current main branch and deferred shop.
