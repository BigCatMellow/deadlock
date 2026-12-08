# Responsibility map — deadlock-companion

The LEAD fills this in at bootstrap and keeps it current. Commitments live on
the board (`maps`); this file records who owns what, and the team's standing
agreements. How it's used: `C:\Users\james\Projects\_control\ACCOUNTABILITY.md`.

## Roles

| Role | Agent | Stand-in when out |
| --- | --- | --- |
| LEAD | <name> | <name, ideally on the other tool> |
| WORKER | <name> | — |
| REVIEWER | <name or "any non-author worker"> | bigboss |

## Ownership areas

One owner per output path. The backup takes over if the owner is out; the
reviewer checks work in this area.

| Area (paths / component) | Owner | Backup | Reviewer |
| --- | --- | --- | --- |
| <e.g. src/api/> | <name> | <name> | <name> |

## Standing duties

| Duty | Who | When |
| --- | --- | --- |
| Keep `.maps/CURRENT.md` current | LEAD | every checkpoint, handoff and stop |
| Integrate results | LEAD | after each review |
| Triage friction (`maps friction list`) | LEAD | every checkpoint |
| Emergence pass (`_control/LEARNING.md`) | LEAD | each phase boundary |
| Accountability check (`_control/ACCOUNTABILITY.md` §4) | LEAD | every checkpoint |

## Working agreements

- Ack every request via hcom; report when done.
- Save points at milestones and at least every 20 minutes.
- Edit only your task's output paths and your areas.
- <project-specific agreements>
