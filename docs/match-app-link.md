# How a build gets to the Match App

The Companion is for building, the Match App (repo `deadlock_app`) is for playing (owner, 2026-12-29).
Both are on the same web address, and share one storage in the practice app too, so the link is one entry in
`localStorage`. The Companion writes it, the Match App only reads it. No accounts, no server.

Key `deadlock-match-ready-v1`:

```json
{ "v": 1, "hero": "haze", "builds": { "haze": { "items": ["close-quarters", "extra-health"], "at": 1798500000000 } },
  "guides": { "haze": [ { "name": "vs spirit", "items": ["extra-health", "spirit-shielding"] } ] } }
```

- `items`: item ids in buying order. The ids are the same in both apps.
- `at`: when this list last changed (ms). `1` means it is from before the link existed.
- `hero`: the hero whose list changed last.
- A hero without a list of their own is not in it. Suggested builds are never sent.
- `guides`: every build with a name (Saved variants, Quick build), up to 12 per hero, to choose from on the Match tab.
  Absent when there are none.

Written by `tellMatchApp` in `src/features/match-build.js`, every time a Quick Buy list is saved.
The two only see each other on the web address or in the practice app, not when a page is opened as a file.
