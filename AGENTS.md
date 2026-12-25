# deadlock-companion — agent contract

## Testing lab history

The experimental work from `BigCatMellow-Archive/deadlock_testing` (the "lab") was merged into this repository on 2026-12-17. Its records are kept here: [lab guide](docs/testing-lab/README.md), [experiment logs](docs/testing-lab/experiments/README.md), [owner decisions](docs/testing-lab/owner-decisions.md) and [December 13 design research](docs/design-research/2026-12-13/README.md). Existing push and publish approval rules below still apply.

Created 2026-12-07 by duma, at bigboss's request. Separate from Breakpoint.

This file governs work in this project. Team-wide conventions:
`C:\Users\james\Projects\_control\TEAM.md`. Method: MAPSL
(`C:\Users\james\Projects\MAPSL\AGENTS.md`).

## Purpose
A free, noncommercial, unofficial fan project and companion web app for the game Deadlock (heroes, items, draft
helper, compare, playtest tracker, learn guide). The starting point is bigboss's
`Desktop\Deadlock_Companion_Art.html`, copied unchanged to `src\index.html`. The goal is
to make it look and feel like a real companion app: more art, animation and polish,
without breaking any existing feature.

## Reuse established components (owner rule, 2026-12-14)

Consistency has been a recurring problem. Before building any UI control, find the one the app already uses for that job and reuse it: the hero picker (`CompanionUX.pickHero` with a `.ux-selection` button, as on Compare and Draft), the team picker (`CompanionUX.pickTeam`), item shop tiles (`CompanionUX.shopTile`), dialogs (`dcConfirm`), segmented controls (`.ux-segments`) and toasts. Only invent a new component when nothing existing fits, and say why in the change notes.

## Don't undo owner decisions (owner rule, 2026-12-14)

Read [docs/testing-lab/owner-decisions.md](docs/testing-lab/owner-decisions.md) before changing any UI. A "consistency pass" or cleanup must keep every listed decision. Where two places differ, bring the older one up to the newer approved look, not the reverse. Add a row whenever James asks for a change.

## Overarching UI acceptance criterion (owner-approved)

**If the player has to stop paying attention to the game to understand the companion, the interface has failed.**

Apply this criterion to all UI design and review, especially in-match workflows.

## Permission envelope
- Agents may, without asking: edit files in this folder, run local builds
  and tests, create branches and worktrees, commit locally.
- Needs bigboss: pushing or publishing, spending money, new credentials or
  accounts, deleting outside `src\`/`tests\`/`docs\`, changing this envelope,
  overwriting the original file on the Desktop.
- Allowed: use official Deadlock artwork, screenshots, hero portraits, icons and other
  suitable game images in the noncommercial fan guide, application and Wiki.
  Agents may download, optimize, store and reference selected images in the
  repository when their intended use is permitted by the applicable terms.
  The owner authorizes this category of work; do not request repeated approval
  for ordinary in-scope image use. Existing push/publish approval rules still apply.
- Keep the project free and noncommercial. Credit Valve and relevant third-party
  creators. Clearly identify the project as unofficial. Respect asset-specific
  terms, third-party rights and access restrictions; do not claim ownership or
  an open-source licence over Valve images. Do not distribute standalone asset
  dumps, restricted playtest materials or fonts without applicable permission.
- Prefer suitable official artwork or repository-local copies for game illustrations.
  Use original diagrams and art when they explain the game more clearly.
  Preserve offline fallbacks and artwork controls. Do not add trackers,
  analytics or unrelated network calls.

## Artwork policy (owner-approved 2026-12-08)

Valve's [Steam Subscriber Agreement, Section 2.D](https://store.steampowered.com/subscriber_agreement/#2)
permits noncommercial fan works incorporating Valve game content, subject to
applicable subscription terms and third-party rights. This is the basis for
permitted fan-project use, not a blanket licence to redistribute every asset.
Use official sources or authorized fan resources. Record the source URL,
credit, local path and applicable permission for imported images in
`docs/art-resource-inventory.md` or a linked asset manifest.
Prefer repository-local images for Wiki pages when suitable and permitted.
No need to seek separate owner approval for each image within this policy.
Escalate only a material unresolved rights or access issue, or a change to
the noncommercial scope. This policy supersedes the former original-art-only
rule. Do not change existing file ownership or unrelated authorization boundaries.

## How the work is split (one owner per file)
- `src\index.html`: owned by **duma**. Others ask duma for changes. The only planned
  edit is the include block before `</body>`, plus small hook classes when needed.
- `src\fx\motion.css`, `src\fx\motion.js`: **duma**. These cover interaction and
  motion: route/page transitions, staggered tile entrances, hover tilt and glow,
  animated stat count-ups and ratio bars, star/favorite burst, toasts and image
  shimmer while loading.
- `src\fx\scene.css`, `src\fx\scene.js`: **lugo**. These cover original ambient art:
  an animated masthead/banner scene, background atmosphere (fog, drifting soul-orb
  particles), section header illustrations, a sidebar/brand emblem, and procedural
  hero sigils that replace the plain letter fallback, plus item fallbacks.
- Both layers are additive. They must not change the app's state, storage or routing,
  and they must keep working when the other layer is missing.

## Rules for the art and motion layers
- Respect `prefers-reduced-motion: reduce`: no movement, only fades or nothing.
- Accessible: decorative elements use `aria-hidden="true"`, and focus outlines and
  contrast are kept.
- Performance: one requestAnimationFrame loop per layer at most. Pause it when
  `document.hidden`. Canvas is DPR-aware and capped at 2x. No layout thrash on scroll.
- Works in both the dark and light themes (`html.light` / theme toggle) and with
  `html.art-disabled`.
- Playskool: big, clear and simple. When in doubt, remove.

## Commands
- Run: open `src\index.html` in a browser (file:// works).
- Test (the proof): `python tests\check.py` checks that the fx files exist, are
  included, have valid JS syntax (via node if present), and that the reduced-motion
  guards are present. In-browser check: load each route (#home, #heroes,
  #hero/wraith, #items, #draft, #compare, #tracker, #learn) and confirm there are no
  console errors.
- Build: `python tests\build.py` inlines the fx files into `dist\Deadlock_Companion.html`
  as a single shareable file, and writes the hosted web build to `dist\web\` (same page;
  images and sounds as separate files).

## Start here
For balance changes, renames, or other game data updates, follow the
[game data update procedure](docs/update-game-data.md). It identifies the source files, commands,
and evidence to include in the PR.

Run `maps resume` first. It shows `.maps\CURRENT.md`, your work and the latest save
points. Then read `.maps\MISSION.md` and `.maps\roadmap.md`.

Save points: run `maps save "did" --next "next"` at every milestone and at least every 20 min.
