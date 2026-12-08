# .maps — MAPSL records for deadlock-companion

This is the MAPSL portable convention plus the team's extra records. The layout
is explained in `C:\Users\james\Projects\_control\LAYOUT.md`.

- `MISSION.md`: objective, DONE, envelope and plan. Written by `maps mission set`; the LEAD completes it.
- `roadmap.md`: one row per task or phase, with evidence links.
- `CURRENT.md`: the restart pointer. Read it first.
- `RESPONSIBILITY.md`: who owns which area, stand-ins, standing duties. The LEAD keeps it current.
- `insights\`: captured insights, ideas and experiments (`maps insight`). Candidates, not commitments.
- `SESSION_LOG.md`: save points from every agent (`maps save`), append-only.
- `tasks\TASK-n.md`: each task's working log (claims, save points, reviews). Written automatically.
- `reviews\`, `handoffs\`, `decisions\`, `FRICTION_LOG.md`: records.
- `state\`: the MAPSL board. Local only, git-ignored. Use `maps`, never edit by hand.

Initialization grants no task, review or merge authority.
