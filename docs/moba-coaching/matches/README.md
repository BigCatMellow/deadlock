# Match review archive

[Current checkpoint](../CHECKPOINT.md) · [Replay review method](../research/Replay_Evidence.md) · [Practice worksheet](../research/skill-acquisition/Practice.md)

Compare decisions over time, not just scores. Add a report for each replay the learner authorizes sharing. This public repository is not a private player diary: omit account/display names and unrelated personal details. Retain match identifiers only with approval. Date the report, identify the evidence source and record corrections rather than overwriting the original.

## Baseline

| Match | Conditions | Duration | K/D/A | Hero damage | Objective damage | Recorded death time | Souls |
|---|---|---:|---:|---:|---:|---:|---:|
| [153456172 — Paradox](153456172-paradox.md) | Solo bots, win; patch/difficulty not established in report | 76:06 | 47/10/25 | 235,207 | 27,430 | 11:29 (689 s; 15.1%) | 143,350 |

Source: learner-supplied agent report. Not independently reconstructed. Bot income is anomalous; final rank is not a reliable farming diagnosis. Six late death timers were 85 seconds. Compare this only cautiously to shorter matches or human opposition. Damage totals and deaths are descriptive, not ability ratings or causal evidence. The first-person view, exact patch, cues, cooldowns, specific wave state and many alternative actions remain unknown.

### Candidate comparisons in the baseline

| Time | Observed in supplied report | Candidate question |
|---|---|---|
| 06:00–06:20 | Purchase at base at 06:16, Guardian falls 06:20. | Was an earlier shop departure or local defense feasible? |
| 09:00–15:00 | Six additional creep kills, 598 direct lane souls including orbs, 2,348 objective damage. | What income was forgone versus pressure gained? |
| 42:24–42:41 | Allies die during rotation, player enters and dies. | When did the expected useful effect change? |
| 50:00–55:00 | 28,003 hero damage dealt, 1,124 taken. | Which observable conditions supported the productive defense? |
| 56:49–58:34 | First enemy return due in 55 seconds; outer base reached ~66 seconds after departure. | Did the opportunity persist after travel? |
| 64:02–65:28 | Successive kills, advance, death of uncertain cause. | What renewed the opportunity and what preserved or lost it? |
| 75:18–76:06 | Survives final clear; moves up blue; Patron falls before player reaches base. | How did defense and lane pressure enable the finish? |

## Add a future match

Use a new file named `<match-id>-<hero>.md` (or an anonymous local ID when the replay cannot be shared). Include:
- Match date if known, analysis date, hero, result, opposition/mode, patch/difficulty if known, duration, source and viewpoint limitations.
- Scoreboard totals and denominators: K/D/A, souls and source breakdown where reliable, hero/objective damage, recorded death timer seconds, death-time share (seconds divided by duration seconds), lane income and denies if available. Unknown is not zero. Separate raw facts from agent interpretation.
- Timestamped opportunities and evidence: decision state, information available to the player, feasible alternatives including staying, deadlines, first useful effect, help supplied, other duties lost and outcome. Record uncertain or unavailable inputs; do not infer awareness from the map.
- Good decisions, misses, costly false alarms and declines; keep the inclusion rule consistent. Preserve report provenance and any corrections.
- A short comparison to earlier matches and a candidate practice focus. Update the index and [checkpoint](../CHECKPOINT.md) at a meaningful boundary.

For a practice comparison, choose one opportunity class before reviewing the outcome, e.g. all rotations toward an active fight where allies die en route, plus similar rotations where continuing is justified. Record count of eligible situations, feasible continuations, justified reversals, missed/late responses, costly false alarms, and unresolved cases. Review the pre-commitment state before judging the outcome. Use matched conditions where possible; keep assisted practice, clip decisions and live play distinct. Multiple defensible choices are acceptable. Include unknown count and meaningful costs (lost wave, structure or participation time).

Do not infer improvement merely from fewer deaths, more damage, higher income or a better K/D/A. Different opponents, match length, hero, team state, experience, and patch can change all these measures. If comparing raw totals across lengths, record per-minute measures alongside the original totals, with context; even normalized values do not remove those confounds. Compare repeatable decision behaviors when evidence permits.
