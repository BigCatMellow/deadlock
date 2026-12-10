# Sources and rights

- Valve Corporation: Deadlock game audio and dialogue; applicable third-party rights remain with owners.
- [Deadlock Wiki voice directory](https://deadlock.wiki/Voice_lines): exact seed links and character context. Wiki text license excludes non-text media and game content.
- [Deadlock Wiki effects](https://deadlock.wiki/Sounds): effects reference.
- [Deadlock API](https://api.deadlock-api.com/docs): public metadata endpoint https://api.deadlock-api.com/v1/assets/sounds.
- [Deadlock Sound Forge](https://deadlockforge.net/sound/): searchable listening reference.
- [Deadlock-Transcriptions](https://github.com/mcallbosco/Deadlock-Transcriptions/tree/520444a753c7e3a5f9a45c29270eabd1042f1297): pinned transcript filename and character mapping references. No dialogue text copied.
- [Deadlock Voice Line Viewer](https://deadlock.vlviewer.com/): candidate listening lookup links, not verified direct media URLs.
- [SteamTracking/GameTracking-Deadlock](https://github.com/SteamTracking/GameTracking-Deadlock/blob/741383d8ab9953c63d42ebff59b51ea180805e1f/game/citadel/pak01_dir/soundevents/ui.vsndevts): pinned game UI sound-event and resource path definitions.
- [Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/#2): conditional noncommercial fan-work permission, not blanket permission for raw sound redistribution.

No audio binaries included. Source links do not confer redistribution rights. Unofficial, not affiliated with Valve.

## API acquisition evidence (2026-12-10)

Actual response retrieved from the documented API endpoint. Returned audio URLs use `https://assets-bucket.deadlock-api.com/assets-api-res/sounds/`. The 757 resolved candidate URLs are metadata references; 58 bounded working copies were fetched and decoded under ignored `local/`. See [ACQUISITION-STATUS.md](ACQUISITION-STATUS.md) for counts, unresolved paths and verification limits. Valve fan-work terms were inspected; asset-specific redistribution review remains open. No audio bytes are published by this PR.

## Clips bundled in the companion (2026-12-10)

140 clips are now bundled under `src/audio/` for the optional in-app Game sounds (off by default):
the 8 shop interface sounds and 3 character-select lines per hero listed in `companion-sounds.json`.
Each file's source URL, byte size and SHA-256 are recorded in `src/audio/sounds.json`. Downloaded from
`https://assets-bucket.deadlock-api.com/assets-api-res/sounds/` with the owner's approval for this
noncommercial, unofficial fan use. Audio belongs to Valve Corporation. Not a standalone asset dump:
only the clips the app plays are included. Listening review still pending.
