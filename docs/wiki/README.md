# Gameplay Wiki staging

[Open the gameplay guide](Gameplay-Guide.md).

These 67 Markdown pages derive from the [complete source guide](../Deadlock_STE_Guide.md). They contain the 22 chapters and 44 individual hero build pages. Learning guidance was revised December 11, 2026. The game-data snapshot remains December 8, 2026. The source is STE-inspired, not formally certified.

The files in this folder are staged content, not proof of live Wiki publication. The existing GitHub Wiki uses a separate Git repository. Use the publisher from a local clone with existing GitHub write access.

Preview (from the main repository root):

```
python docs/publish-wiki.py
```

Publish after reviewing the preview:

```
python docs/publish-wiki.py --push
```

The publisher projects the numbered source files to concise public Wiki names (for example, `Lane-movement-and-map-control` and `Wraith`). It preserves unrelated pages, refuses unmanaged filename collisions, checks legacy pages for live edits before migration, and never force-pushes. It checks that the source blob is unchanged and verifies the remote commit after publishing. If the Wiki has not been initialized, create its first Home page through GitHub before running the script.

No application code is included here. The game artwork is stored in [art/game](art/game/README.md). Exact game data can change; check current tooltips.

The custom navigation sidebar groups chapters and keeps all 44 hero links in four collapsed alphabetical sections. To update navigation alone, run `python docs/publish-wiki.py --sidebar-only --push`. GitHub's built-in Pages panel remains separate.

The Wiki publisher illustrates the staged guide using `docs/wiki_art.py`. Image URLs point to the verified repository revision, not the original external asset servers. Use `python docs/publish-wiki.py --art-only --push` to publish illustrations without changing the sidebar or unrelated pages.

The supplemental [MOBA Fundamentals](MOBA-Fundamentals.md) guide is separate from the 67 original source-derived pages. To publish only this guide and its two navigation links, use `python docs/publish-wiki.py --fundamentals-only --push`. The publisher preserves all other live Wiki pages.

The learning path begins in Start here and links to readiness-based practice.
The full source guide and staged chapter/hero pages contain matching teaching content.
The supplemental MOBA Fundamentals guide links to this path and remains a reference.
Revise the full source and corresponding staged pages together. Review the projected
Wiki diff before publishing; confirm that only intended pages change.

## Field-guide presentation

`docs/wiki_design.py` supplies GitHub-compatible visual navigation, hero headers,
compact covers and optional reference sections. `docs/wiki_art.py` applies this
presentation during normal publication. Teaching source files stay readable Markdown.

`art/field-guide/manifest.json` records derived nameplate and ability panels;
original lettering and ability PNG bytes remain unchanged. Publish these assets to
`main` before publishing the Wiki because the new image URLs use `main`.
The normal publisher also manages `_Footer.md` and refuses unmanaged footer content.

Check structure, retained content, image provenance and navigation with:

```sh
python tests/wiki_design_check.py
```

The Wiki design CI check also renders light/dark desktop/phone previews. Those
previews approximate GitHub layout; verify live GitHub rendering after publication.

## Rung practice pilot

[Rotation practice](Rotation-practice.md) is a supplemental, between-match lesson.
It follows the Rung attempt/help/reattempt/transfer approach. Closed disclosures
keep the worked answer out of the first attempt. Written success is not a claim
of match execution or mastery. Its learning-path links are separate from the
existing rotation reference, which stays available for immediate lookup.

`SUPPLEMENTAL` in the publisher lists the two supplemental pages. The normal
publisher adds a missing managed supplement while preserving the original
67-page source-derived set and rejecting unmanaged page collisions.
