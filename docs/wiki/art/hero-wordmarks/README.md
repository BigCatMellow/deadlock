# Standalone hero names

Original Valve character lettering for the guide's 44 heroes. Each hero folder contains:

- `name.svg`: original vector artwork, where the source provides SVG. It scales without losing detail and preserves the original canvas.
- `name.png`: transparent raster image with empty margins trimmed. SVG sources are rasterized on a 2400-pixel-wide canvas before trimming.
- `name.webp`: lossless transparent equivalent of the PNG.

Use the PNG or WebP for a tightly fitted name; preserve its aspect ratio. These files contain the original lettering, not text recreated with a substitute font. No splash-screen background is included.

[Contact sheet](contact-sheet.jpg) · [Source and integrity manifest](manifest.json)

Artwork © Valve Corporation. This is an unofficial, free, noncommercial fan guide. The project's [artwork policy](../../../../AGENTS.md) and [Steam Subscriber Agreement, section 2.D](https://store.steampowered.com/subscriber_agreement/#2) apply. Game artwork is not covered by any code licence. The manifest records each source URL, attribution, source hash, output hashes, dimensions and crop coordinates.

Collection does not activate these images in the application. Visual approval remains deferred.

Verify saved files offline with `python docs/collect-hero-wordmarks.py --verify` from the repository root. Recollection requires Pillow, CairoSVG, defusedxml and access to the public Deadlock asset API.
