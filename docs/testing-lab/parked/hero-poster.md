# Full-page hero poster (was parked, now on for every hero)

**Status:** on for every hero since later on 2026-12-21 (James picked "All heroes"; switch: `ALL` in `hero-poster.js`). Earlier: parked on 2026-12-21 at James's request ("save the idea, maybe we have use for it down the road, but for now on the site get rid of it"). Checked on all 44 heroes, desktop and phone: every scene, cutout and name logo loads, no tuning needed.

![Desktop: Graves opening as the poster](hero-poster-desktop.jpg)
![Phone: poster, then the themed tabs](hero-poster-phone.jpg)

## What it was

The hero page opened like the game's "Introducing <hero>" card and took up the whole first screen:

- **Left:** a dark ground with faint rings, the hero's role line as a black sticker, "Introducing", the official name logo, the three role tags as stickers in the hero's colour, the four abilities as cream discs (tap = Abilities tab at that card), and two buttons: cream **Plan a build** and grey **Quick Buy** (each scrolls to that tab).
- **Right:** the hero's game background art with the character cutout in front. Weapon stamps (Beam, Close range) sat bottom right, and "Abilities and builds ⌄" sat at the bottom edge.
- **Below:** every tab was themed in the hero's colour: the active tab, the panel top edges, the section titles as black stickers, the ability card frames and bands, the level-up numbers, the planner's phase marks, the Buy next card and its "I bought it" button, and the sticky bar.

Tried on Graves only, on every tab including Build and Quick Buy, so the scroll cost could be felt (lab 0effe29, sticky bar fix 10ecba9).

## Why it was parked

It looks great and very much like the game. But it pushes everything down a full screen, and Quick Buy too: on phone, the Buy next card sat about a screen and a half down. That breaks the main rule (the player must not have to stop playing to use the companion). Ideas for a home later: the hero intro animation, the first visit to a hero, Abilities and Overview only, or the Learn hero guides.

## How it works (to bring it back)

- `src/features/hero-poster.js`: list hero ids in `POSTER` (for example `new Set(['graves'])`). For those heroes, a `section.hp-poster` is inserted at the top of `#profileContent`, before the normal banner. The normal banner (`.profile-head`) stays in the page but hidden, so its ability buttons, the Overview quick reference and the sticky bar keep working. The poster's discs and stamps are copied from that banner. It is rebuilt whenever the app re-renders the tab (a MutationObserver on `#profileContent`).
- **Art layers:** `CompanionHeroIntro.layers(id)` from `hero-intro.js` (scene, cutout, name logo, the same as the intro animation). Stickers and colour come from `CompanionHeroSplash` (`hero-splash.js`), using `src/data/hero-tags.json`.
- **Classes:** `html.hero-poster-on` and `#profile.has-poster` turn on the poster layout in `src/features/hero-poster.css`. The hero-colour theme is separate: `hero-themed` (on `html` and `#profile`) is set for every hero with an accent and stays on while the poster is parked, because James liked it. The theme uses `--hero-accent` and `--hero-accent-ink`.
- **Sticky bar:** `usability.js` watches `.hp-poster` instead of the banner when it exists, and only shows the bar once the poster's bottom edge is within 120px of the top of the screen.
- **Gotchas:** don't use `<h1>` for the poster name, because the scene layer adds a sigil canvas to every h1. With art turned off, no poster is shown. The web build must stay under 2 MB (`tests/check.py`); the poster adds about 12 KB.
- **First mockup:** an injected CSS/JS version, before the real feature, is kept in the project files at `game-splash-look/poster-mock/`.
