# Full-body cutout review

These 44 transparent PNGs are candidates for the unofficial Deadlock Companion. The live app still uses its original artwork.

## Review a hero

1. On a local checkout, open [index.html](index.html) in a browser. Keep the `cutouts` and `reference` folders beside it. No server or internet connection is required.
2. Select a hero to see the reconstruction, the original cutout and two views of the game model. Use the arrow keys to move through the roster.
3. Switch backgrounds to inspect the edges. Use **Open PNG** for the full-resolution file. Check the face, pose and equipment as well as the newly visible areas.

The reconstruction process can change pixels throughout a figure. The model poses and lighting also differ from the illustrations. An intact silhouette does not establish design accuracy. For example, Rat King's model stands, so the base of the chair in the seated illustration is inferred.

## Sources and use

Valve Corporation owns the game artwork and character designs. This review is part of a free, unofficial, noncommercial fan project under the repository's [artwork policy](../../../AGENTS.md) and [Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/#2). No open-source license is asserted over the game art.

- [Original cutouts](../../wiki/art/hero-renders/intro-manifest.json) include game captures masked by Lovely for the [Deadlock Graphical Library](https://forums.playdeadlock.com/resources/deadlock-graphical-library.30/) and renders via the [Deadlock Wiki](https://deadlock.wiki/).
- The [model index](https://api.deadlock-api.com/v1/assets/models) provided the Valve models used for the two Blender views. The comparison strips contain rendered previews. No model binaries are included.
- The [manifest](manifest.json) gives paths relative to this folder, the model URL, image dimensions, review notes and SHA-256 digests. Match each `originalSHA256` to the original manifest's `sha256` for its exact source and credit. The margin measurements use an alpha threshold of 128 out of 255.
