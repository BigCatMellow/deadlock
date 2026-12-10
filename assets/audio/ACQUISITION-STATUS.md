# Audio acquisition checkpoint — 2026-12-10

The API is reachable from this workspace. The previous home-PC-only assumption was incorrect. The real metadata tree contains **133,881 unique audio URLs**. This is an observed API snapshot, not proof of membership in the current installed game build.

## Result

| Category | Resolved unique URLs |
| --- | ---: |
| Character selection | 437 |
| Ability dialogue | 169 |
| Shop dialogue | 16 |
| Match introduction | 10 |
| Interface resources | 122 |
| Representative ability / weapon / environment effects | 3 |
| Total | 757 |

All **44 companion heroes** have 8–10 matched selection candidates. IDs were compared against the embedded `src/index.html` roster at branch head `9eabfca`. All 14 Ivy references use `ivy_` in the transcript catalog but `tengu_` in the API. The resolver records this explicit prefix mapping and retains the original reference. It does not fabricate URLs or infer dialogue equivalence from listening.

Of 636 pinned voice references, 632 resolve (618 exact paths, 14 explicit Ivy prefix mappings). Of 128 distinct UI resources across 67 events, 122 resolve. Multiple event names sharing a resource are retained on one URL row.

## Media evidence

`audio-verification.json` records actual HTTP responses, codec, duration, byte count, SHA-256 and reproducible local path for **58/58 successfully decoded samples**:

- One selection recording for each of 44 heroes.
- Eight UI effects.
- One recording each for ability dialogue, shop dialogue, match introduction, ability effect, weapon effect and environment.

These were downloaded into ignored `local/` and fully decoded with ffmpeg after ffprobe inspection (5,142,773 bytes total). No audio binaries are committed. **Zero subjective listening reviews completed.** URL matching is not playback verification for the remaining 699 candidates. No individual clip is approved for public redistribution.

## Unresolved references

No guessed replacement URLs were added. Full records are in `playable-catalog.json` under `unresolved`:

- `viscous/viscous_use_power4_01.mp3`.
- Three `announcer/male_patron/patron_male_match_start_0N.mp3` references.
- `Drafting.Notification`, `Menu.Select`, `Menu.Cancel`, `Menu.PopupScroll`, `Menu.SideScroll`, `Menu.Timer` resource paths.

The earlier proposed generic `Menu.Select` and `Menu.Cancel` events therefore remain unavailable in this API snapshot. The matched hero-card, main-menu and purchase event resources can be auditioned separately.

## Verification and review

- Repository `python tests/check.py` passes with zero failures.
- Seven Python regression tests pass against a small real-schema fixture and generated coverage.
- Node DOM-level browser tests pass: JSON tree/array imports, malformed event metadata, event-name search, URL deduplication, persistent selected imported rows, and no automatic playback.
- Independent review found two browser defects (URL-only persistence and unvalidated event metadata); both fixed and regression-tested. Final review PASS.
- Real browser layout, keyboard interaction and streaming playback remain unverified. Playwright was installed without its browser executable; system Chromium is a wrapper missing its binary; browser download returned HTTP 403. DOM tests and ffmpeg decoding do not replace this check.
- `maps` CLI and `.maps/MISSION.md` are absent; `.maps/CURRENT.md` is an old bootstrap pointer. Scope and checkpoint are recorded here without changing shared orchestration state.
- No `src/`, `dist/` or companion runtime changes; no merge.

## Continue from here

Open `sound-browser.html` locally. The 757 candidates are embedded as metadata, so importing the 19 MB raw tree is unnecessary. Play is explicit. Search a hero or event, select preferred clips, and export selections. Marks persist on the same browser origin when storage is available; export before moving devices.

Next: test real browser playback/layout, listen and choose 3–5 selection clips per hero plus a small UI set, check current game-build membership, and record clip-specific permission and credit before any public binary publication. API hosting and Valve fan-work terms are source evidence, not an asset-specific redistribution approval.
