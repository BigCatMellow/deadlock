# Deadlock art resource inventory

## Patron artwork (2026-12-29)

The [Patron manifest](wiki/art/patrons/manifest.json) records the source, paths and checksums for four transparent PNGs decoded from the installed game with ValveResourceFormat. These are for static Companion reference pages. All artwork belongs to Valve under the [noncommercial fan project terms](https://store.steampowered.com/subscriber_agreement/#2).

| Patron | Portrait (285 x 285) | White wordmark (2735 x 870) |
| --- | --- | --- |
| Archmother | [Portrait](wiki/art/patrons/archmother-portrait.png) | [Wordmark](wiki/art/patrons/archmother-wordmark.png) |
| Hidden King | [Portrait](wiki/art/patrons/hidden-king-portrait.png) | [Wordmark](wiki/art/patrons/hidden-king-wordmark.png) |

### Full-body fan illustrations

[Archmother](wiki/art/patrons/archmother-fullbody.png) and [Hidden King](wiki/art/patrons/hidden-king-fullbody.png) are AI-assisted reconstructions for static reference. Each transparent PNG shows the floating figure without the shrine. Proportions come from views of the installed Valve models. The portraits and [Archmother](https://deadlock.wiki/Archmother) and [Hidden King](https://deadlock.wiki/Hidden_King) screenshots informed the faces, poses and colors. The manifest lists these separately from the original Valve artwork.

The second versions of [Archmother](wiki/art/patrons/archmother-fullbody-v2.png) and [Hidden King](wiki/art/patrons/hidden-king-fullbody-v2.png) also use three textured views of each idle model from the [Deadlock API model index](https://api.deadlock-api.com/v1/assets/models). Both versions remain available as separate static illustrations.

[Hidden King V3](wiki/art/patrons/hidden-king-fullbody-v3.png) keeps the painted finish of V2 and follows the [in-game screenshot](https://cdn.deadlock.wiki/Hidden_King_model.png) for the shadowed torso, collar and hand placement.

[Archmother V3](wiki/art/patrons/archmother-fullbody-v3.png) uses the [in-game projection](https://cdn.deadlock.wiki/Archmother_model.png) for her frontal pose and pale blue lighting. Her robe remains more opaque in the standalone illustration. Both V3 PNGs match the owner uploads used in the startup sequence.


## Local guide artwork — acquisition result, 2026-12-08

The selected game images are now stored in [docs/wiki/art/game](wiki/art/game/README.md), with a [machine-readable manifest](wiki/art/game/manifest.json). This is a guide-specific collection, not a standalone game asset dump. Valve retains ownership of game artwork; the owner-approved noncommercial fan-project policy applies. The manifest records source URL, attribution, dimensions, byte count, SHA-256, and missing entries. Community-delivered files also record the contributor source and terms.

| Category | Verified images |
| --- | ---: |
| ability | 176 |
| environment | 5 |
| hero-card | 44 |
| hero-icon | 44 |
| hero-minimap | 44 |
| item | 170 |
| promotional | 8 |
| Total | 491 |

Total image bytes: 10,339,925. All 44 guide heroes have a card, small icon and minimap icon; all 176 ability entries have an image. Three item entries remain unresolved: Frostbite Charm, Mystic Conduit and Stalker. The upstream community manifest has no exact image mapping for those names. Similar or legacy-named images were not substituted without a reliable mapping.

Acquisition and recovery evidence: [initial collection](https://github.com/BigCatMellow/deadlock/actions/runs/48087167909), [recovery](https://github.com/BigCatMellow/deadlock/actions/runs/48094937099), [verified asset revision](https://github.com/BigCatMellow/deadlock/commit/99e5b0096c0642ca743162c21f57c43649cc851e). The downloader decoded each image and the verifier checked dimensions, file hashes and manifest coverage before publishing. This is file-integrity and name-matching verification, not a visual review of every image. The images are available for future Wiki and application integration; this collection does not change their rendering.

The Companion separately uses [163 shop artwork overrides](wiki/art/game/item-artwork-review.md), including Mystic Conduit and Stalker. The counts above refer to the existing Wiki art set.

Research snapshot: 2026-12-08. Scope: references and provenance only; no image binaries, runtime requests, artwork edits or site changes. This paragraph describes the historical research pass. The owner subsequently replaced the original-art-only rule; see the current [artwork policy](../AGENTS.md#artwork-policy-owner-approved-2026-12-08). Public availability alone is not a redistribution licence.

## Environment artwork — priority shortlist

| ID | Source / asset | Size | Evidence | Suggested use |
| --- | --- | --- | --- | --- |
| ENV-01 | [City concept art](https://deadlock.wiki/File:City_concept_art.png) · [original](https://cdn.deadlock.wiki/City_concept_art.png) | 1390 × 743 PNG | Original opened and visually matched to user's supplied reference. Wiki identifies it as map concept art from game files. | Main city environment; hero profiles, home |
| ENV-02 | [Background gothic](https://deadlock.wiki/File:Background_gothic.png) · [original](https://cdn.deadlock.wiki/Background_gothic.png) | 3244 × 1650 PNG | Original opened; moody street scene with illuminated gothic building. Wiki identifies game asset after Old Gods update. | Occult / gothic hero environments, items |
| ENV-03 | [City buildings BW](https://deadlock.wiki/File:City_buildings_BW.png) · [original](https://cdn.deadlock.wiki/City_buildings_BW.png) | 3833 × 2152 PNG | Original opened; grayscale city facades. Wiki identifies game-file concept art. | Low-distraction compare, builds or tracker backdrop |
| ENV-04 | [Hideout background concept](https://deadlock.wiki/File:Hideout_bg_concept.png) · [original](https://cdn.deadlock.wiki/Hideout_bg_concept.png) | 2633 × 1481 PNG | Original opened; occult skyline and rooftops. | Home, weapon feel, playtests |
| ENV-05 | [Times square 05](https://deadlock.wiki/File:Times_square_05.jpg) | 1920 × 1080 JPG | File page verified; uploaded Sep 30, 2026; game artwork, exact composition not yet reviewed. | Bright city district, hero/draft candidate |
| ENV-06 | [Haunted slums 01](https://deadlock.wiki/File:Haunted_slums_01.jpg) | 1920 × 1080 JPG | File page verified; uploaded Sep 29, 2026; game artwork, exact composition not yet reviewed. | Haunted district, darker heroes |
| ENV-07 | [Building concept art](https://deadlock.wiki/File:Building_concept_art.jpg) | 4846 × 6148 JPG | Category listing and file page located; original not visually reviewed. | Vertical architecture crop, editorial accents |
| ENV-08 | City buildings.jpg, 4Districts.png, Learn to play menu.png | 1920 × 620; 596 × 460; 3000 × 1000 | Listed in [artwork category](https://deadlock.wiki/Category:Artwork_images); individual files not verified. | Header strips, map guide |
| ENV-09 | [City Never Sleeps official update](https://www.playdeadlock.com/cityneversleeps/) | Collection | Official page indexed with map visual update; individual media URLs not enumerated. | Current environment screenshots and district art |
| ENV-10 | [Steam official store](https://store.steampowered.com/app/1422450/Deadlock/) / [SteamDB asset index](https://steamdb.info/app/1422450/screenshots/) | Collection | Store and asset index located. | Existing Steam-hosted hero/library imagery and screenshots; not equivalent to pure environment art |

All wiki game media above are Valve game artwork. See [wiki media policy](https://deadlock.wiki/Deadlock_Wiki:Images_and_media_policy). The wiki's text licence does not grant a licence to its game images.

## Character layers — avoid reinventing cutouts

### Deadlock Graphical Library (Lovely, community resource)

- [Resource overview](https://forums.playdeadlock.com/resources/deadlock-graphical-library.30/) (contains current Google Drive download link and author credit).
- [Recent render updates](https://forums.playdeadlock.com/resources/deadlock-graphical-library.30/updates).
- [Earlier updates and 4K masking workflow](https://forums.playdeadlock.com/resources/deadlock-graphical-library.30/updates?page=2).
- Author describes capturing the game render and a separate mask to make clean cutouts. This is a strong lead for full-body foreground layers rather than cutting out cropped portraits.
- Reported render releases (not independently downloaded or alpha-channel tested):

| Release | Heroes named |
| --- | --- |
| Mar 28, 2026 | Paradox, Kelvin, Drifter, Apollo |
| Apr 11, 2026 | Billy, Calico, Ivy, Dynamo, Mo & Krill, Sinclair, Warden, Rem, Mirage |
| May 4, 2026 | Seven |
| May 30, 2026 | Grey Talon, Doorman, Vyper |
| Jun 29, 2026 | Vindicta, Mina (alternate without bats) |
| Jul 9, 2026 | Viscous |
| Jul 16, 2026 | Lash (with and without effects) |
| Aug 6, 2026 | Haze |
| Oct 26, 2026 | Pocket |

22 distinct names reported in these update pages. Roster coverage and current design accuracy remain to be checked; Wraith is not established by these entries. The library is not a grant of Valve rights, and its Drive is not an approved runtime asset host. Confirm author conditions and applicable game-art permissions.

### Wiki artwork and character references

The [artwork category](https://deadlock.wiki/Category:Artwork_images) lists 66 images at the time of research. The [concept art category](https://deadlock.wiki/Category:Concept_art) is a focused starting point.

| Candidate | Listed size | Status |
| --- | --- | --- |
| Paradox concept art.png | 1072 × 1070 | Category listing |
| Seven concept art.png / Seven concept art 2.png | 984 × 1126 / 512 × 512 | Category listing |
| Haze concept art.png | 2820 × 4395 | Category listing |
| Dynamo concept art.png | 2416 × 2550 | Category listing |
| Lady Geist concept art.png | 571 × 1018 | Category listing |
| Warden concept.jpg | 1128 × 1457 | Category listing |
| Yamato concept 1.jpg / 2.jpg / 4.jpg | 8035 × 3508 / 6997 × 3871 / 5544 × 3508 | Category listing |
| Baba, Deadman Danny, Nurse Harrow, Rat King, Solomon, Violet Render.png | 1400–1779 px wide, 1125–1440 px high | Category listing; inspect alpha and pose individually |
| DeadlockHeroes City Never Sleeps.png | 1748 × 819 | Category listing; possible ensemble header |

Use genuine concept art as references or editorial illustrations; do not label early concepts as current hero designs. PNG does not guarantee transparency.

### Existing asset pipeline

- [Deadlock API documentation](https://api.deadlock-api.com/docs/): hero assets, versioned asset indices and map metadata. The current app already uses API art hosts.
- [Deadlock API hero data](https://api.deadlock-api.com/v1/assets/heroes): each hero's official role tags (the three words on the in-game "Introducing <hero>" splash, field `tags`) and accent colour (field `colors.style`), saved to `src/data/hero-tags.json` by `tests/fetch_hero_tags.py`. Text and colour data only, no images. Credit: Valve Corporation; permission basis [SSA 2.D](https://store.steampowered.com/subscriber_agreement/#2).
- [deadlock-open-assets](https://github.com/0xThiagoAmaral/deadlock-open-assets): existing app source for hero card and item assets; icons and manifests are useful fallbacks, not verified full-body cutouts. Tooling licence does not license game art.
- [Steam store](https://store.steampowered.com/app/1422450/Deadlock/): official shared art used by the existing runtime loader.

## Map and environmental accents

| Resource | What is available / reported | Use |
| --- | --- | --- |
| [Deadlock API map endpoint](https://api.deadlock-api.com/v1/assets/map) and [documentation](https://api.deadlock-api.com/docs/) | Documented minimap layers, marker positions and zipline paths; endpoint payload not retrieved in this research | Later map learning page, real map-based accents |
| [Graphical Library](https://forums.playdeadlock.com/resources/deadlock-graphical-library.30/) | Author describes layered minimap PSD and embedded SVG icons | Map styling references, subject to permission and map version |
| [Cursed Apple wiki](https://deadlock.wiki/Cursed_Apple) | District and location reference | Tie art to places without inventing lore |
| [SteamDB](https://steamdb.info/app/1422450/) | Timeline marker asset list and store art metadata | Icons as research lead; no new asset ingestion |

## Proposed site art direction (not implementation)

- Home: ENV-01 city composition or ENV-04 skyline.
- Heroes: broad city environment behind the roster; keep tiles quiet.
- Hero profiles: independently selected environment behind character cutout on the right, with readable text and dark gradient on left. ENV-02 suits gothic moods; ENV-01 suits general city scenes. Pairings are visual choices, not lore claims.
- Compare: ENV-03 monochrome city, two separated character layers where available.
- Items: restrained ENV-02 or architecture crop.
- Draft / Builds: art mainly in the header; opaque controls and item cards for in-match scanning.
- Weapon feel / Playtests: ENV-04 or restrained skyline.
- Learn: district images and versioned map illustrations related to the topic.
- Fallback: existing procedural scene, then existing portraits; no empty or broken visuals.

## Integration gate

Before any runtime use, record: stable asset ID, source page, direct asset URL, credit, licence/permission status, dimensions, byte size, media type, actual alpha, game version where known, crop/focal point, preferred route/hero, fallback and verification date. Treat missing information as unknown. Check host availability, bandwidth, artwork-off, offline behavior, reduced motion, dark/light readability and mobile crop. The owner now authorizes permitted noncommercial image use and local copies under the current artwork policy; separate per-image owner approval is not required. Record source and applicable rights, respect any third-party restrictions, and escalate material unresolved issues. Keep the existing loader and procedural art as fallback.

This research pass is complete as a reference inventory, not a finished asset pack. Individual cutout binaries, transparency, 44-hero coverage, and licensing for public display have not been verified. No runtime or site code was changed.

## Profile art separation (2026-12-08)

The hero roster retains the existing `hero:<normalized name>` card priority. Overview, Abilities and Counters use a separate `profile:<normalized name>` key: official release-post artwork when pinned below; otherwise the existing Deadlock API's `selection_image_webp`, `selection_image` or `portrait` fields. Fallback is the original card and then procedural art. Builds retains the compact portrait header. Offline exports can include separately registered profile images, and old exports fall back to their embedded roster images. These API images are game illustrations, not necessarily concept drawings. No wiki image binaries or URLs are used in the runtime.

| Hero | Official publication | Direct asset | Credit / permission basis | Verification |
| --- | --- | --- | --- | --- |
| Nurse Harrow | [Shh... This Won't Hurt a Bit., Oct 20 2026](https://steamcommunity.com/app/1422450/announcements/) | https://clan.fastly.steamstatic.com/images/45164767/11ea258a7732d9a48d1f0b679d4aaf7f51292230/english.png | Valve, noncommercial fan guide per AGENTS.md / SSA 2.D | Official post links image; binary, dimensions, alpha and composition not independently inspected; safe fallback |
| Violet | [Paint the Town, Oct 16 2026](https://steamcommunity.com/app/1422450/announcements/) | https://clan.fastly.steamstatic.com/images/45164767/8c5131174ced00e11e346cc1c3cb4d7c69013370/english.png | Valve, same basis | Official post links image; binary, dimensions, alpha and composition not independently inspected; safe fallback |

Both use remote URLs, no local copy. Only these two exact Steam news-image URLs are added to the host policy. The existing API catalog is already fetched by the application; alternate selection images are registered from that response, not an additional endpoint. Actual alternate artwork coverage is not established by a schema field alone. True early concept art remains reference-only until a permitted direct source is verified; the wiki's policy states uploaded media is for use on that site. The previously listed Paradox, Seven, Haze, Dynamo, Lady Geist, Warden and Yamato concepts remain leads, not deployed images.


## Hero introduction artwork (2026-12-09)

The hero introduction ([docs/hero-intro.md](hero-intro.md)) assembles a splash card from three layers per hero, each under its own key, never roster or profile art. It covers all 44 guide heroes. Per-file source URL, dimensions and hashes for all 132 layers: `docs/wiki/art/hero-renders/intro-manifest.json`.

| Layer | Key | Local path | Source |
| --- | --- | --- | --- |
| Character | `intro:<name>` | `hero-renders/<hero>/render.webp` | 23 heroes: Deadlock Graphical Library (Lovely), byte-for-byte copy of the PR #7 candidates. 21 heroes: Deadlock Wiki `<Name>_Render.png`, 1200 px derivative (record: `wiki-cutouts.json`) |
| Background art | `intro-scene:<name>` | `hero-intros/<hero>/intro-background.webp` | Game hero background via the Deadlock asset API; 2048 px derivative of the art-branch original (original hash recorded) |
| Name logo | `intro-name:<name>` | `hero-wordmarks/<hero>/name.svg` | Official hero `name_image` SVG via the Deadlock asset API; byte-for-byte copy |

Credit: Valve Corporation. Cutouts: game render capture and masking by Lovely, [Deadlock Graphical Library](https://forums.playdeadlock.com/resources/deadlock-graphical-library.30/); the creator provides them for public community use and asks for credit or a link. Background art and name logos: the game's own hero assets via the [Deadlock asset API](https://api.deadlock-api.com/docs/). Permission basis for the game content: [SSA 2.D](https://store.steampowered.com/subscriber_agreement/#2). Deadlock Wiki renders (21 heroes: Abrams, Baba, Bebop, Celeste, Deadman Danny, Graves, Holliday, Infernus, Lady Geist, McGinnis, Nurse Harrow, Paige, Rat King, Shiv, Silver, Solomon, Venator, Victor, Violet, Wraith, Yamato): Valve game-pose renders published on the [Deadlock Wiki](https://deadlock.wiki/); used by owner decision on 2026-12-09 "for now", superseding the earlier reference-only note for this use. Replace with Graphical Library cutouts if they become available. The wiki's text licence does not cover these images; the permission basis is the same SSA 2.D noncommercial fan-work use as the other game art.

## Startup splash artwork (2026-12-10)

The startup splash ([docs/startup-splash.md](startup-splash.md)) shows one city scene with the Deadlock emblem and wordmark (an optional hero layer is switched off). The originals were collected in `docs/wiki/art/startup-splash/` (sources, hashes and permission in its `manifest.json`). `make_web.py` derives the web copies in `startup-splash/web/`; `web/manifest.json` records each copy's key, hash, original file, source URL and credit. The switched-off hero layer would reuse the hero introduction's character layer (`intro:<name>`); nothing is duplicated.

| Layer | Key | Local path | Source |
| --- | --- | --- | --- |
| City scene | `splash-bg:<scene>` (gothic, slums, skyline, times-square, plaza, monochrome) | `startup-splash/web/bg-<scene>.webp` | Deadlock Wiki concept art and map scenes; at most 1920 px wide WebP derivative |
| Emblem | `splash-emblem` | `startup-splash/web/emblem.webp` | Deadlock Wiki `Deadlock_logo_icon_new`; 480 px WebP derivative |
| Wordmark | `splash-wordmark` | `startup-splash/web/wordmark.svg` | Official site wordmark via Wikimedia Commons; fill recoloured to the splash's cream ink |

Credit: Valve Corporation. The title-screen, hero-lineup and panorama images in that folder are not used.

## Feedback polish UI credits

The supplied feedback-polish design credits these [Uiverse.io](https://uiverse.io) components (MIT): 0xnihilism_cold-tiger-22 (empty eye), Fujitawa_slimy-vampirebat-16 (milestone), MijailVillegas_swift-fireant-79 (rank badge), NguyenHaiNam24082000_nervous-insect-23 (hazard stripes), ahmedyasserdev_wise-newt-71 (tooltip), Uncannypotato69_ugly-shrimp-58 (check mark), timlmit_stupid-mouse-79 (progress), PriyanshuGupta28_sour-rat-57 (toast), JohnnyCSilva_ugly-stingray-77 (telegram). Adapted to repository-local colors and consolidated styles; no external runtime assets added. The stamp is original to this companion. Credit and licence characterization are from the submitted design guide.

## Utility button icons (2026-12-12)

The sidebar Search, Glossary and Settings buttons use three game icons. Artwork belongs to Valve; use rests on the [Steam Subscriber Agreement §2.D](https://store.steampowered.com/subscriber_agreement/#2) basis above. The files are the converted SVGs served by the Deadlock API asset host, which mirrors the game's `panorama/images` tree; byte counts and SHA-256 are in the [companion UI manifest](wiki/art/game/companion-ui/manifest.csv).

| Button | Local file | Source | Game path |
|---|---|---|---|
| Search | `docs/wiki/art/game/companion-ui/nav-icons/search.svg` | [assets-bucket.deadlock-api.com/…/icons/search.svg](https://assets-bucket.deadlock-api.com/assets-api-res/icons/search.svg) | `panorama/images/icons/search.vsvg_c` |
| Settings | `docs/wiki/art/game/companion-ui/nav-icons/gear.svg` | [assets-bucket.deadlock-api.com/…/icons/icon_gear.svg](https://assets-bucket.deadlock-api.com/assets-api-res/icons/icon_gear.svg) | `panorama/images/icons/icon_gear.vsvg_c` |
| Glossary | `docs/wiki/art/game/companion-ui/nav-icons/book.svg` | [assets-bucket.deadlock-api.com/…/icons/icon_book.svg](https://assets-bucket.deadlock-api.com/assets-api-res/icons/icon_book.svg) | `panorama/images/icons/icon_book.vsvg_c` |

Each icon is a single-colour mask tinted with the button text colour. With artwork off, the buttons show their original ⌕, ? and ⚙ symbols. Alternative for Glossary: the in-game ping question mark (`images/hud/ping/ping_icon_question.svg` in the `deadlock-assets` fork).

## Learn minimap — 2026-12-12

The Learn battlefield and map-decision examples reuse Valve’s in-game minimap, delivered by [Deadlock API map metadata](https://api.deadlock-api.com/v1/assets/map). The [source image](https://assets-bucket.deadlock-api.com/assets-api-res/images/maps/minimap_midtown_mid.png) is stored at `docs/wiki/art/game/learn/battlefield.png`; its dimensions, byte count and SHA-256 are recorded in `docs/wiki/art/game/manifest.json`. Use follows the repository’s owner-approved noncommercial fan-art policy; Valve retains ownership. The three lane overlays are drawn from the same API snapshot’s zipline paths. Hero positions in teaching examples are explicitly illustrative. The Wiki image endpoint was unavailable, so no Wiki image was copied.

## Hero page poster full-body figures — 2026-12-21 (lab)

44 full-body hero figures in `docs/wiki/art/hero-fullbody/` ([manifest](wiki/art/hero-fullbody/manifest.json)), shown on the hero page poster. They come from the AI-assisted review set in BigCatMellow/deadlock PR #150 (`docs/art-review/full-body/cutouts/`), trimmed, scaled to at most 1,100 px tall and saved as WebP. Each was checked against its original intro cutout and the Valve model views (face, hands, weapon) on 2026-12-21. Rat King's chair base is inferred. Valve Corporation owns the artwork and character designs. Original cutouts: Lovely (Deadlock Graphical Library) and Deadlock Wiki. Model views: Deadlock API. Noncommercial fan use under Steam Subscriber Agreement section 2.D; no ownership claimed. If a figure is missing, the poster falls back to the intro cutout.

## Ability icons traced to SVG — 2026-12-21 (lab)

The 176 in-game ability icons (`docs/wiki/art/game/abilities/`, 137 × 137 PNG from the Deadlock API, Valve Corporation, SSA §2.D) are white artwork on transparency (some parts see-through). Shown on the hero page's ability cards (up to about 200 device pixels) they looked soft, so each is traced from its own alpha channel, in stacked alpha bands so see-through parts stay see-through, into `docs/wiki/art/game/abilities-svg/` by `tests/vectorize_ability_icons.py` (potrace). `manifest.json` there records the source PNG and its sha256, method, and each SVG's sha256. The app uses the SVG and falls back to the PNG. Same artwork, same credit; no new source.

## Aim Coach (2026-12-29)

Copies of repository art used by `aim-coach/`. Manifest: [aim-coach/README.md](../aim-coach/README.md#assets).

## Home banner pieces

Two team frames and a sigil, cropped, tinted and compressed from Lovely's Graphical Library. Artwork by Valve. Sources and checksums: [manifest](wiki/art/home-banner/manifest.json). The "Cursed Apple" title is AI-assisted fan lettering modelled on the Deadlock wordmark, not an official logo.

## Practice app drill pictures — 2026-12-30

The pictures of the drills in `trainer/app/app.js`. All game art is Valve's, used under the project's artwork policy (Steam Subscriber Agreement 2.D, noncommercial). Every copy comes from an image already in this repository:

| Path | From |
|---|---|
| `trainer/assets/hero-full/` | `docs/wiki/art/hero-fullbody/`, renamed to the game's hero ids, otherwise the same files. AI-assisted full-body figures; cutouts by Lovely (Deadlock Graphical Library) and the Deadlock Wiki. Credits: [manifest](wiki/art/hero-fullbody/manifest.json) |
| `trainer/assets/abilities/<hero>/1.png` to `4.png` | `docs/wiki/art/game/abilities/`, renamed to hero id and ability slot, otherwise the same files. In-game icons from the [Deadlock API](https://api.deadlock-api.com/docs/) |
| `trainer/assets/abilities/g.svg`, `m.svg` | `gun.svg` and `melee.svg` in `docs/wiki/art/game/companion-ui/property-icons/`, the same files |
| `trainer/assets/drill/` | Pictures put together for this project from the art above, places in `trainer/assets/ui/`, and drawn arrows, signs and words. The commit that added them does not list the sources of each one |
