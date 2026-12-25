# Candidate experiments and verification

Status: proposed; no implementation, release or adoption authorized by this research archive. Use project authority and MAPS_L as appropriate, not unnecessary process. Prioritize high-value eligible work only after owner selects scope.

## Candidate backlog (relative priority, not measured rankings)

| Priority | Experiment | Acceptance evidence |
|---|---|---|
| Highest | Quick Buy hierarchy and situational counter | Player locates next purchase and appropriate conditional response correctly without opening a secondary panel; compare against baseline on task time and errors, owned/empty/unknown cases. |
| Highest | Team builder decision density | Add/change allies/enemies/bans and identify actionable threat/gap; compare compact portraits vs cinematic on desktop/phone; no lost state or ambiguous side. |
| Highest | Unified visual language | Audit components and states; use shared roles with meaningful variants; preserve existing features/art/offline and demonstrate actual visual consistency, not just fewer CSS lines. |
| High | Filter visibility and item problem-first entry | Active names visible and removable; no-results recovery; find an item for a stated problem and understand why. |
| High | Mobile nav/search/context | Reach a known hero/build/item quickly; restore scroll/filters and meaningful focus after navigation; no lost destinations. |
| High | Roster and hero overview | Recognize hero, firing/range, playstyle, direct build access; fewer repeated distractions without extra task cost. |
| High | Tooltips/ability cards | Real icons, consistent mechanics order, long names, touch and keyboard access, contrast, no clipping; compare visual craft side by side. |
| High | Animation by intent | Direct build route usable immediately; explore cinematic experience retained as an alternative; skip/reduced-motion/art-off work, no input-blocking or autoplay surprises. |
| Medium | Comparison | Practical differences first, aligned exact values, missing-data handling, no implied winner; phone representation retains comparison meaning. |
| Medium | Learn presentation | Worked examples and practice clear; verify progress/re-entry; readiness optional, no forced gates. |
| Medium | Home and playtests | Resume most useful tasks; test favorite empty state and rating friction; no destructive migration. |
| Lower | Contextual patch indicators, map/synergy ideas | Only when source, freshness, utility and offline implications are resolved. |
| Low | Additional analytics/leaderboards/news | Not aligned with primary job unless separately justified. |

## Evidence gallery protocol

Use browser-capable environment. Unit of research is a specific internal page/template and meaningful interaction state, not a homepage. No arbitrary quota; collect breadth without redundant copies. Start with sites in synthesis and both report ledgers; follow public internal links and sitemaps, representative hero/item variations. Capture actual dated desktop and mobile full views plus detail crops, active/hover/focus/expanded, dialogs, filters/search, loading/empty/error/partial states when accessible. No login/credential/spend/access bypass. For every capture record ID, source URL, timestamp, viewport/browser, page/state, provenance, image credit/rights, observation, critique, candidate application, risks, acceptance check. Distinguish fresh capture from publisher-provided historical image and text-only. Respect third-party rights; reference images rather than redistributing without permission. Keep gaps explicit. Earlier gallery HTML and embedded report images not available; recover original if owner supplies it or library exposes it.

## Companion prototype and comparison

Baseline source revision in README; recheck latest main before designing. Use actual game assets and real records from repo, not generated lookalike art. Capture the incumbent on desktop (e.g. 1920×1080, 2560×1440) and representative phone widths (e.g. 360–430 CSS px); proposed fixtures, not an exhaustive device list. Use browser zoom/text resize, narrow widths, keyboard and touch, light/dark/art-off, reduced motion, offline/file and hosted builds. Test Firefox as well as Chromium. Include full team, empty team, bans, multiple threats, owned counters, long hero/ability/item names, missing images, no favorites, zero results, no storage, malformed imports, interrupted/restarted tasks, and large data. Preserve accessibility and semantic state. Avoid fake placeholder stats that could be mistaken for live data.

Create isolated alternatives with non-overlapping ownership if parallel work genuinely helps. For broad structural changes, compare illustrated/tactical/handbook approaches and incumbent, including first screen and difficult state. Use a component gallery for small details: borders/corners, icon weights, alignment, type, spacing, stars, frames, hover/focus, controls, tooltips, dialogs, animation. Use actual asset references; evaluate before integrating. Don't average incompatible concepts or judge on visual novelty alone.

## Acceptance and review

- Mechanical: routes work, no errors/overflow, correct art fallback, keyboard/focus/labels, reflow, contrast, state persistence, no regression in offline/hosted output, no unrelated network requests or trackers, reduced motion, no stale generated build. Run appropriate repo checks (`python tests/check.py`, `python tests/build.py`, `python tests/web_build_check.py`, `python tests/hero_intro_check.py`, and relevant feature checks) only when implementing/testing.
- Judgment: primary task is immediately understood, correct action discoverable, meaningful density, coherent visual language, clear selection and next steps, identity, cropped art, readable hierarchy, credible reason for each recommendation, continuity after interruption. Capture actual screenshots and task results; independent review for substantive changes; owner chooses subjective design direction.
- Treat timing targets as hypotheses (glance 1–3 s, consult 5–30 s). Compare representative tasks with same data against baseline, report time/correctness and friction; do not invent performance data.
- Keep existing project authority and no redesign or publish without appropriate approval; this is a research-only archive. Record what works, what fails, what is rejected and why. No requirement to implement every finding.

## Completion bar for future review

Evidence-backed alternatives cover relevant pages/states, retain current capabilities and constraints, distinguish verified defects from hypotheses, and demonstrate improvement against baseline on agreed task criteria. Automated checks and independent judgment both matter. Unresolved visual evidence is a gap, not a pass.
