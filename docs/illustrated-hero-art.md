# Illustrated hero profile artwork — active direction (2026-12-09)

Owner direction: prefer Valve's illustrated character artwork, not 3D game-model renders. Accept a cohesive waist-up, three-quarter or full-body illustration set; do not sacrifice illustration style to enforce head-to-toe framing. Existing roster cards remain unchanged. All 44 guide heroes require correct current character artwork, consistent visual style and sufficient resolution; transparent character layers preferred, but consistent intentional poster framing is acceptable after visual review. Do not fabricate missing character art or silently mix in screenshots/3D substitutes.

## Reconciliation

- PR #7 is the sole active artwork task. Its 23 game-capture candidates and four-hero 3D pilot are historical evidence, not accepted artwork. The 3D workflow is disabled on this branch; no further model collection.
- PR #30 failed with 0/44 because the public hero metadata lacks selection_image fields. Do not repeat that request or require all 44 before recording source discoveries. Preserve #30's useful offline profile-key integration, WebP hash verification and all-roster tests as reference, to adapt against current main after visual approval. No premature integration or runtime changes.
- Deadlock Labs and the Wiki show desired illustrations but are reference-only absent applicable source permission. Do not scrape, mirror or bypass their terms.

## Source priorities

1. Official game-file illustrated selection posters, using the documented public image index at https://api.deadlock-api.com/v1/assets/images (distinct from hero metadata). Audit exact released guide heroes and file families; candidate URLs do not establish illustration style or permission.
2. Official Valve release artwork: https://www.playdeadlock.com/cityneversleeps/ and https://steamcommunity.com/app/1422450/announcements/. Check official art for six-hero updates, older heroes, and the newer Baba, Deadman Danny, Nurse Harrow, Rat King, Solomon and Violet. Review artwork provenance individually.
3. Other fan resources only where reuse terms permit, with attribution. https://hiddenking.gg/wallpapers/ demonstrates game selection posters; https://senseos.gg/wiki/deadlock/heroes/ demonstrates illustrated renders. Neither is an automatic license for reuse. For confirmed official game files not exposed through public sources, inspect a legitimately installed game with Source 2 Viewer (https://s2v.app/ValveResourceFormat/games/deadlock.html); do not obtain restricted playtest content or upload the whole package.

## Acceptance

All 44 individually matched illustrations, source and permission recorded, decoded dimensions, SHA-256, duplicate checks, contact sheet, visually reviewed for style and identity. Record missing heroes explicitly. Stage only until full set passes. Then integrate via existing profile:<normalized name> keys in offline artwork registry, preserving roster keys and art-disabled/fallback behavior. Verify desktop/mobile and offline browser tests and obtain independent review before merge.

No final illustration files approved yet. This is a source-discovery step, not completion.
