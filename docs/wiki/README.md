# Gameplay Wiki staging

[Open the gameplay guide](Gameplay-Guide.md).

These 67 Markdown pages derive from the [complete source guide](../Deadlock_STE_Guide.md). They contain the 22 chapters and 44 individual hero build pages. The source revision is December 8, 2026. The source is STE-inspired, not formally certified.

The files in this folder are staged content, not proof of live Wiki publication. The existing GitHub Wiki uses a separate Git repository. Use the publisher from a local clone with existing GitHub write access.

Preview (from the main repository root):

```
python docs/publish-wiki.py
```

Publish after reviewing the preview:

```
python docs/publish-wiki.py --push
```

The publisher preserves existing pages, refuses unmanaged filename collisions, appends an index link to Home only if it is missing, and never force-pushes. It checks that the source blob is unchanged and verifies the remote commit after publishing. If the Wiki has not been initialized, create its first Home page through GitHub before running the script.

No app code or game artwork is included here. Exact game data can change; check current tooltips.
