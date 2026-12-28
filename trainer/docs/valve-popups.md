# How Deadlock places its texts

Read from the game's own layout and style files (pak01, `panorama/styles` and `layout`, 2026-12-28) and checked against the user's screenshots. Corrected after soma's check, which has the exact selectors (`popup-plan.md`, last part). Sizes are for a 1920 x 1080 screen.

## Where

| Text | Place | Tilt | Movement |
|---|---|---|---|
| Your health number | left of your hero | -10° | grows when you get hurt |
| Damage and healing on you | left of your hero (damage: 250 left of the middle, 300 up; healing: 350 and 290) | swings to 20° and back | 0.6 s |
| Kill streak | by your portrait at the top | tilted | drops in, 1 s |
| Item used, stunned, asleep | on the hero it happens to | -3° at its peak, then straight | grows to 1.5x, shrinks and fades, 1 s |
| Effects on you (`Anim_Stamp`) | low in the middle | starts at -5°, passes 2°, ends straight | stamped: 1.5x to 0.9x to 1x in 0.2 s, with a flash (brightest, 5x, near the end) |
| "Can't use that" | low in the middle | -20° to 5° to straight | 0.3 s |
| Announcements | top middle, 250 down | -4°, stays tilted | fades in 0.4 s, almost gone during a fight |
| Place name | edge of the minimap | -30° | none |
| Souls you gain | where the orb was | none | pops, then fades within a second |
| Under the crosshair | bullets, and icons of what holds you | none | none |

## The rules behind it

1. **Under the crosshair stays nearly empty.** Only bullets and the things that stop you from acting.
2. **Texts belong to something:** your hero, an enemy, an orb, the minimap.
3. **Fast in, short stay, soft out.** In within 0.2 to 0.3 s, then still. Only a thing you must act on keeps beating (8% larger, every 0.8 s).
4. **Tilted, not straight:** 3° to 10°, always rising to the right.
5. **One style:** VALVEOracle, bold italic capitals, thick near-black edge (`#10130D`). VALVEPulp for big announcements.
6. **Colour has a meaning:** souls `#70F8C1`, denied or lost `#FF7555`, normal words `#FFEFD7`, enemy `#FF410D`.
7. **Icons are one colour, with the same thick black edge as the words** (`img-shadow: 0px 0px 0px 4.0`, like the soul icon). No disc: it looked wrong in the real game.

## What we do with it

- **Card**: the game's own tutorial (`hud_sandbox_tutorial`) puts its task in one small straight card at the top right, 28 down and 50 in: name, dim line, a box that gets a tick. Ours looks the same, with the numbers in it, but sits at the left: the user tried the top right and wanted it back (2026-12-28). It replaces the box at the left and the bar about your spot (user, 2026-12-28: far too big, not like Valve).
- **Cue** (act now): under the end of the health bar, -5° (the user's choice). Stamped in, beats if it matters.
- **Pop** (what went wrong): left of your hero above the health, -10°. Stamped in, gone after a second. Only what the game does not say itself.
- **Sharp:** the game tilts the panel around its health number, not the number. It mostly scales with `pre-transform-scale2d`, and sets `background-texture-size` on some icons. We copy both, and in the user's next screenshot the edges were clean.
- **Result of a turn:** not built. Would follow the announcements: top middle, 250 down, -4°, VALVEPulp.
- Our server can't start the game's own animations by name as far as we know, so `PlayHud.Stamp` plays the same steps itself.
- Two differences: our pops keep their tilt, and lost orbs use the game's deny colour as "bad", because green already means "yours" here.
