# Shared catalog and artwork recovery

- Owner: hcom Codex, Companion reliability. Baseline f4cabc6. Medium risk. AGI READY.
- Authority: owner follow-up to T4. Track status on the [roadmap](../roadmap.md).
- Goal: parse game data once, avoid unnecessary external lookups, and preserve artwork recovery and offline search.
- Scope: src/index.html, scene.js, build-planner.js, generated pages, performance harness and MAPSL notes. Leave saves, UI design and the separate lazy shop change untouched.
- Acceptance: one catalog parse, no initial item lookup with complete local art, usable shop through a failed icon and API outage, one explicit retry on re-enable. Check 50 repeated hero and shop visits for duplicate dialogs and listener growth.
- Evidence: [reproduction and results](../../docs/companion-performance.md). Verify Node planner and shop tests, both builds, benchmark, stress run and approved UI checks.
- Integration: independent review required. Rebuild from combined sources and repeat both runner modes with 3d3ae1e before integration. No publication. Revert this change and rebuild if shared data or image fallback regresses.

## Verification record

Both packages rebuilt. The Node tests, search fingerprint, resize checks, local documentation links and full tests/check.py suite passed, including approved UI checks. The benchmark ran alongside UI checks, so compare functional results only. The 50-switch check also passed with the planner diff from 3d3ae1e applied in memory to the hosted page. That experiment excluded other changes on the deferred shop branch.
