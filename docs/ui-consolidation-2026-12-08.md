# UI consolidation

Exact rollback: `backup/pre-consolidation-2026-12-08` at `e5c67d71d834f101254ff4dfb28ad95df9934c10` (source and standalone intact).

Scope: static stylesheet extraction, authoritative palette, first-paint guard, remove obsolete teal/button effects and unattached Weapon Feel button, address item-tooltip scrolling. Preserve existing reduced-motion safeguards, gameplay JSON byte-for-byte, route and storage contracts, offline export, art controls and approved design. No rewrite of the underlying gameplay renderers; retained hidden original controls continue to serve as state/compatibility hooks. Verify build, smoke/model tests, browser regression, first-frame palette and tooltip behavior. Visual equivalence requires human/independent review before merge. PR #6 and #7 remain separate and need reconciliation before merging.
