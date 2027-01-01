# Roadmap — deadlock-companion

This file tracks only this target repository's MAPS-guided work. Keep detailed
task contracts under `.maps/tasks/` and review evidence under `.maps/reviews/`.

| ID | Item | Status | Owner / Owning Task | Evidence | Blocker / Next Action |
| --- | --- | --- | --- | --- | --- |
| T1 | <first task> | `NEEDS_SHAPING` | <owner or `.maps/tasks/<task>.md`> | `.maps/tasks/<task>.md` | <next action> |
| T3 | Hero introduction: splash from game layers, all 44 heroes | `READY_FOR_REVIEW` | `.maps/tasks/TASK-0003.md` | `docs/hero-intro.md`, `docs/hero-intro/` | Owner evaluates feel; swap wiki renders for clean cutouts when available |
| T4 | Companion startup and shop search | `READY_FOR_REVIEW` | [Companion reliability](tasks/companion-performance.md) | [Measurements](../docs/companion-performance.md) | Independent review of shop sizing and benchmark |
| T5 | Shared catalog and artwork recovery | `READY_FOR_REVIEW` | [Companion reliability](tasks/companion-catalog.md) | [Stress test](../docs/companion-performance.md) | Independent review and retest with deferred shop |

## Status Values

- `NEEDS_SHAPING`
- `READY`
- `ACTIVE`
- `READY_FOR_REVIEW`
- `CHANGES_REQUESTED`
- `DONE`
- `BLOCKED`
