# Learning progression revision — December 11, 2026

Outcome: teach foundational skills before increasing complexity, using readiness
rather than rank badges or a fixed number of matches. Publish the reviewed changes
to the gameplay Wiki and preserve them in its repository sources.

## Scope

- Six-stage path in Start here, promoted from Home, Fundamentals, Guide and sidebar.
- Practice goals, examples, common mistakes, readiness checks and decision review.
- Observable safety conditions, objective checks and alternatives when help is absent.
- Diagnose positioning and execution before selecting a counter-item.
- Replace ambiguous color-ratio targets with purchase purposes in all 44 profiles,
  recommendations and the Street Brawl reference.
- Hero-specific staged lessons for Wraith, Seven, Paradox, Ivy, Kelvin and Holliday.
- Match teaching content in the complete source and staged chapters/profiles.

Game-data values, application behavior, artwork and publishing code are outside
this revision. The historical game-data snapshot remains unchanged.

## Verification

- Existing Wiki publisher preview passed: 68 managed content pages, 44 heroes,
  all managed navigation destinations, local artwork hashes and image projection.
- Separate comparison confirmed matching bodies for 21 chapters and 44 profiles
  after expected heading/link conversion; chapter 19 is the generated directory.
- Projected local page links, section anchors and fenced blocks checked.
- All 44 profiles retain their four ability entries.
- `git diff --check` passed.
- Independent read-only review passed. Two low-severity findings were corrected
  and rechecked: optional hero exploration and direct learning-path navigation
  from the practice page.

No full game-data audit was performed. This is a learning-content revision.

## Operational note

`maps resume` was unavailable in this environment. Current state and roadmap were
read directly; the repository restart pointer is still the original project stub.
The current source and live Wiki, rather than that pointer, informed this work.
