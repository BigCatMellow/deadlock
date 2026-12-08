# deadlock-companion — agent contract

Created 2026-12-07 by duma, at bigboss's request. Separate from Breakpoint.

This file governs work in this project. Team-wide conventions:
`C:\Users\james\Projects\_control\TEAM.md`. Method: MAPSL
(`C:\Users\james\Projects\MAPSL\AGENTS.md`).

## Purpose
A personal, unofficial companion web app for the game Deadlock (heroes, items, draft
helper, compare, playtest tracker, learn guide). The starting point is bigboss's
`Desktop\Deadlock_Companion_Art.html`, copied unchanged to `src\index.html`. The goal is
to make it look and feel like a real companion app: more art, animation and polish,
without breaking any existing feature.

## Permission envelope
- Agents may, without asking: edit files in this folder, run local builds
  and tests, create branches and worktrees, commit locally.
- Needs bigboss: pushing or publishing, spending money, new credentials or
  accounts, deleting outside `src\`/`tests\`/`docs\`, changing this envelope,
  overwriting the original file on the Desktop.
- Never: copy or redistribute Valve artwork, logos or fonts into this repo. All
  new art is original (CSS, SVG, canvas) and drawn by us. The existing runtime art
  loader, which fetches public asset hosts, stays as it is. Don't add trackers,
  analytics or new network calls.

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
  as a single shareable file.

## Start here
Run `maps resume` first. It shows `.maps\CURRENT.md`, your work and the latest save
points. Then read `.maps\MISSION.md` and `.maps\roadmap.md`.

Save points: run `maps save "did" --next "next"` at every milestone and at least every 20 min.
