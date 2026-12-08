# Friction log — deadlock-companion

Use `maps friction add` to record anything that broke, stalled or misled. If
an entry recurs, it needs a mechanical safeguard (MAPSL invariant 13).

## 2026-12-07 — Scene smoke checker requires JS to respect reduced motion al
- opened: 2026-12-07
- class: drift
- signal: Scene smoke checker requires JS to respect reduced motion alongside the CSS media query (reported by lugo)
- countermeasure: Use the live media-query state to control scene animation together with the document visibility and route state.
- verified: UNVERIFIED
- follow-up: none

## 2026-12-07 — Managed shell headless Edge GPU process crashed before the s
- opened: 2026-12-07
- class: tool-gap
- signal: Managed shell headless Edge GPU process crashed before the scene browser assertions ran (reported by lugo)
- countermeasure: Use the team route smoke and record which checks the current browser run covers.
- verified: UNVERIFIED
- follow-up: none

## 2026-12-07 — Headless Edge --window-size below ~477px crops screenshots, 
- opened: 2026-12-07
- class: tool-gap
- signal: Headless Edge --window-size below ~477px crops screenshots, faking a mobile overflow (reported by duma)
- countermeasure: Test phone widths in fixed-width 375px iframes; compare scrollWidth to clientWidth
- verified: UNVERIFIED
- follow-up: none
