# Companion startup and shop search

- Owner: hcom Codex, Companion reliability. Baseline: be9ee81. Risk: medium. AGI READY.
- Authority: owner request to organize the research under MAPSL and begin applying it. Status lives in the [roadmap](../roadmap.md).
- Goal: leave a reusable, measured engineering reference and remove the synchronous layout read after shop grid replacement.
- Scope: README, docs, MAPSL records, shop sizing in src/features/build-shop.js, focused browser checks, generated Companion pages. Keep the filters, offline option, saved data and Match App behavior intact. Save handling and asset caching belong to separate changes.
- Inputs: current catalog and approved UI checks, prior experiments on e70235a. Follow AGENTS.md and the [owner decisions](../../docs/testing-lab/owner-decisions.md).
- Acceptance: reproduce desktop and web startup measurements, compare identical search sequences before and after, preserve matching card widths on desktop and phone after resize, and keep the Items page independent of suggestion sizing. No publishing.
- Verification: see the [research and evidence](../../docs/companion-performance.md). Require independent review before integration. If sizing regresses or the measured tradeoff is unfavorable, retain the harness and notes and drop the sizing change. Roll back with the prior source and its matching build outputs.

## Verification record

- Both Node test files passed. The full tests/check.py run including approved UI checks finished with zero failures.
- Two runs of the updated browser benchmark passed the result comparison. The second also checked the empty search and resize recovery.
- The offline file showed matching card widths after resizing across 1000 and 1001 pixels. Items had 173 cards with no suggestion sizing. The Build catalog retained 156.
- Local documentation links and git diff checks passed. Independent review remains open.
