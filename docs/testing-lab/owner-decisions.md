# Owner decisions (do not undo)

James has approved each item below. Before changing any UI, check this list. Don't revert an entry unless James asks. Add a line whenever he asks for a change. Newest first.

Approved looks are locked by `tests/approved_ui_check.js` (run by `tests/check.py`). It reads computed styles in the web build and fails if a look drifts back or appears in only one place. When James approves a new look, add a row here and a check there.

| Date | Area | Decision | Commit |
|---|---|---|---|
| 2026-12-28 | Menu | The page you are on lies on a strip of worn paper that slides to the next one, in the sidebar and in the phone bar, as in the practice app. It replaces the plain cream block. With reduced motion it does not slide | `src/features/paper-strip.js` |
| 2026-12-24 | In-match testing | Owner: keep testing "until we have turned marble into David". Results: Home has **New match** (you, enemies, first buy); the counter card reads "If you struggle with"; Buy next names the enemy it answers; Reset match puts the build back in its own order; phone Quick Buy shows enemies above "Then"; Team builder's "Watch out for" and Quick Buy buttons sit above the teams | docs/versus.md |
| 2026-12-24 | Phone team picker | Two hero plates across when entering a team (enemy, own, bans). Choosing a single hero keeps one full-width plate per row. Owner picked it from a side-by-side; supersedes the 2026-12-14 "phone one per row" for the team picker only | docs/versus.md |
| 2026-12-24 | Playing against a hero | Tapping an enemy (Quick Buy, Team builder) opens how to fight them; Edit changes the team. "Watch out for" lists one ability per enemy, from Home, Team builder and Quick Buy. Owner asked for "a quick reference for who you are fighting against and how to play against them"; layout from fresh-tester rounds, pending his review | docs/versus.md |
| 2026-12-21 | Hero page poster | Every hero page opens as the full-page "Introducing" poster (scene, cutout, name logo, role stickers, ability discs, Plan a build / Quick Buy, gun stamps), then the themed tabs. Owner picked "All heroes" after a short park | see git log 2026-12-21 |
| 2026-12-21 | Hero page theme | Every hero page is themed in that hero's in-game colour (`hero-themed`: accent ring and ground, tab bar, panel edges, ability cards, Buy next, sticky bar). Owner: "I love the theming." The full-page poster it came from is parked (docs/testing-lab/parked/hero-poster.md) | see git log 2026-12-21 |
| 2026-12-21 | Hero Abilities tab | No "Level-up order" row. Owner: "its really not needed" | see git log 2026-12-21 |
| 2026-12-21 | Hero page tabs | Abilities/Build/Quick Buy/Overview labels bigger and scale with screen width (about 13.5px on small phone up to 24px on wide desktop). Owner asked | see git log 2026-12-21 |
| 2026-12-21 | Hero intro splash | Uses the full-body figure (whole character, feet on the floor, no bottom fade), same as the hero page poster. Waist-up cutout is only a fallback and for close-ups. Owner: "its weird seeing Ivys wing cut off" | see git log 2026-12-21 |
| 2026-12-21 | Hero page title block | Name logo, role tags, ability discs and stamps sit with the name 1/4 of the way up the full-body figure, over its legs, with a soft dark fade on stacked layouts. Owner picked 1/4 over 1/3 from mockups | see git log 2026-12-21 |
| 2026-12-21 | Hero gallery size | Portrait cards grow with the screen (min width clamp(220px,12.5vw,420px)): 6 across on a 2560 screen instead of a 9-wide wall; 1440 and below unchanged. Owner asked | see git log 2026-12-21 |
| 2026-12-21 | Hero gallery cards | Cards in the hero's colour (ring behind the portrait, coloured edge). No Quick view / Quick Buy buttons and no game role tags on cards: small space, less is more; the card opens the hero. Owner | see git log 2026-12-21 |
| 2026-12-21 | Ability cards | T1-T3 upgrades and "Scales with" items fold under an "Upgrades and items" toggle, closed by default; opening one opens all four, remembered. Owner asked | see git log 2026-12-21 |
| 2026-12-17 | Abilities tab | Each ability card lists T1 / T2 / T3 under the cream band: cream tier tag + short upgrade line (only the relevant info: numbers, no scaling filler; hand-shortened lines in tests/ability_upgrades_short.json, owner 2026-12-17). Cards stay lined up across a row (subgrid). Data from tests/fetch_ability_upgrades.py | 4e089be |
| 2026-12-17 | Build tab shop | Every shop card has the + in the top-right corner (same button as Suggested items): front only, hidden when the card is turned over, picked or already in the build | a58109e |
| 2026-12-17 | Hero page sticky bar | Bar appears as soon as the portrait card starts scrolling off the top (was: only once fully gone, which short tabs on big monitors never reached) | a58109e |
| 2026-12-16 | Item Details | Details (from any item card, Quick Buy or tooltip) shows the item's own in-game numbers: Stats / Passive / Active sections with effect text, value tiles (cooldown, duration, range, Spirit scaling), Upgrades from / into. No hero shortlist section (owner 2026-12-17). Data from tests/fetch_item_details.py | a1e58d7 |
| 2026-12-16 | Heroes top | No search box (44 heroes, same reasoning as the hero choosers), no Build mix legend and no Gallery/Index row. Filters is a button on the title row beside the count (a full-width bar felt too big); Gallery/Index moved into the Filters dialog as a Layout group. Explore / Compare stays | e0b1fa6 |
| 2026-12-16 | Filter by need on phones | Compact 4 x 2 block (all 8 visible, icon above caps label, no "Filter by need" kicker on Items) on Items, Quick Buy and Quick build. Replaces "2 per row on phones". No sideways-scrolling rows: owner dislikes hidden side scroll | e0b1fa6 |
| 2026-12-16 | Learn contents | Lesson list never scrolls inside its own box; it uses the page scroll. On phones the contents start closed, the summary names the lesson being read ("01 · Understanding the game" … All lessons), and picking a lesson closes it | e0b1fa6 |
| 2026-12-16 | Minimap hero heads | Every inline hero head (Quick Buy enemies and counter, Build planner threats, Team builder, Learn) is 15% bigger, by one rule matched on the minimap art key; empty + slots grow with them. Nav glyphs unchanged | a9f7e5a |
| 2026-12-16 | Hero page sticky bar | On every hero tab, once the portrait card scrolls away a slim bar sticks to the top: the hero's name plate (tap to change hero, stays on the same tab) and the four hero tabs in one row. Hidden while the card shows. Phone Quick Buy's jump to Buy next allows for the bar | 1dddb36 |
| 2026-12-16 | Hero Build tab banner | Build tab uses the same big portrait card as Abilities, Quick Buy and Overview (owner's final pick; the medium name-plate banner tried in af65e4a was reverted). Medium banner stays for hero pickers | e0ae253 |
| 2026-12-16 | Build planner location | The Build planner is each hero's **Build** tab (hero tabs: Abilities, Build, Quick Buy, Overview; route #hero/<id>/planner). It sits under the same full hero header as the other tabs, with no title or hero picker of its own. Items is browsing only: no Explore / Build / Quick Buy switch, and no Build planner entry in the sidebar. Old #builder links open the hero's Build tab. Supersedes the 2026-12-14 "Build planner is its own page" and the Items/Build/Quick Buy switch rows. Banner: see the Build tab banner row | f53a26f |
| 2026-12-15 | Compare stage | Left side mirrored (scene art and hero flipped, hero faces the VS) so it fills its half like the right; name plates bigger; each name has a brass down arrow beside it to show it opens the hero list | 587e59e |
| 2026-12-15 | Quick build: Popular builds | Top of the Quick build sheet lists each hero's 5 most-played (was 3; owner asked for 5) in-game published builds (last 30 days, English names first) with games and win rate. Names are generated (lean + signature item, e.g. "Gun-spirit build · Tesla Bullets") instead of player titles; site/channel tags like Lockbuilds.com stay on the small line under the name; "Use" swaps Quick Buy with Undo. Same builds in Build planner "Start from…" under Popular builds. Offline snapshot, source + date shown; refresh with tests/fetch_meta_builds.py | a86a843 |
| 2026-12-15 | Compare row icons | Hovering (or tapping on phone) a row icon opens the shared tooltip with just the row name (e.g. "Burst size", "Fire rate (RPM)"); no explanation text (owner correction) | c9c8491 |
| 2026-12-15 | Hero Quick Buy tab | No Explore / Build / Quick Buy row inside the hero page (hero tabs already hold Quick Buy); "Edit order" opens the Build planner | 25c637b |
| 2026-12-15 | Items need filter | Picking a need keeps the same icon cards: no wide rows with descriptions and no extra "n matching items…" heading (chip + count already say it) | 25c637b |
| 2026-12-15 | Compare row labels | Role, Style, Fires, Range, Gun, Class, Magazine, Burst, RPM, Rhythm, Build mix, Abilities and Build starters show an in-game icon instead of the word (word kept as tooltip and for screen readers; shown again when art is off). Hero and Profile rows have no label | 25c637b |
| 2026-12-15 | Compare abilities | One table row per ability pair, so both heroes' abilities start at the same height all the way down | 2ae51e3 |
| 2026-12-15 | Quick Buy: Quick build | "Quick build" button by Enemies opens the shared dialog: Play for (Balanced/Damage/Abilities/Survival segments), Counter (Filter by need buttons, multi-pick) with outlined enemy heads, Your builds list. Every quick build is saved as a named build (also in Build planner "Start from…"); Save and use replaces Quick Buy with Undo. Meta presets wait on the deadlock-api host | 96237b5 |
| 2026-12-15 | Filter by need (Items + Quick Buy) | Eight needs: adds More damage (gun + spirit damage, fire rate) and Kill tanks (resistance shred). One row on desktop, 4 per row on tablets, 2 on phones (phones changed to compact 4 x 2 on 2026-12-16) | bf106b0 |
| 2026-12-15 | Build planner selection | No selection bar (name / Details / Show / ✕ / Remove), same as Items. The picked card's back shows "Details ›" only (no +, owner correction 2026-12-15); ✕ in the corner unselects. Bar stays for screen readers only | 96e7e55 |
| 2026-12-15 | Build planner suggested items | The + shows only on the front of the card, not on the flipped back | ac6dad2 |
| 2026-12-15 | Card backs (all shop cards) | Effect text starts at the top of the back (the + / ✕ corner may overlap it a little); soul cost larger and bold | c731372 |
| 2026-12-15 | Build planner suggested items | Same cards as the tier grid (art, tier tag, colour name bar). Tap turns the card to show its effect; + in the top-right corner adds it. No "Pairs with…" text (reason stays in the tooltip) | d35ea0f |
| 2026-12-15 | Build planner shop | "Shop for" row (All items, Damage, Abilities, Healing, Survival, Counters) uses the Filter by need look (caps boxes, game icon above label) but keeps its own categories and behaviour. Different job from Filter by need, so the content stays different | ebbbf5f |
| 2026-12-15 | Team builder | Cinematic is the default view (Compact still one tap away) | d5c31dd |
| 2026-12-15 | Hero page header | Quick Buy tab shows the same full hero header as Abilities/Overview and the hero browser (phone portrait was shrunk by a leftover rule) | a4029d6 |
| 2026-12-15 | Whole app | Second hint trim: no Esc/Back chip in dialogs (✕ and Cancel already there), no search hint line, no item-filter explanation, no "Tap a label…" in Quick view, no backup/“Saved locally”/motion notes in Settings, no second "+ Log playtest" in the empty Playtests box, Team builder hides empty "Your team needs"/"Against them" cards | a4029d6 |
| 2026-12-15 | Page titles | Every page title has the same game font, weight, size and emblem (Build planner, Team builder, Playtests brought up to Heroes/Items) | a4029d6 |
| 2026-12-15 | Dialogs | Search closes with the same ✕ as every other dialog | a4029d6 |
| 2026-12-15 | Explore / Build / Quick Buy switch | Same width on Items and the Build planner (hero tab switch removed 2026-12-15, see below) | a4029d6 |
| 2026-12-15 | Hero intro | Vertical (portrait) monitors: stacked layout, big character on top, name logo below | b0f2954 |
| 2026-12-15 | Hero intro / hero banner | Hero page banner stays its normal size (matches production; big-monitor banner scaling removed). On desktops 1200px+ the hero intro splash cutout and name logo are larger instead; phones unchanged | 3d805ff |
| 2026-12-14 | Items / Build / Quick Buy | One switch, Explore / Build / Quick Buy, at the top of all three (Quick Buy opens the hero in view or your last hero). Replaces "Open Quick Buy" and "Plan in Build planner" links | 8714129 |
| 2026-12-14 | Quick Buy | No nav entry of its own (sidebar or More). Reached from the Build planner ("Open Quick Buy"), the hero page tab and Home's "Back to … Quick Buy" | d2066fc |
| 2026-12-14 | Build planner | A plain click only looks at an item, never adds. Right-click (also when Firefox hides the context menu) or Ctrl/Cmd+click adds, or removes if already in the build. Clicking off a card unselects it. The browser right-click menu never opens on the planner. No Build mode switch with a mouse; touch keeps it, off by default | 1d15676, d08e711, fdae31c |
| 2026-12-14 | Build planner | Right-click an item adds it to the build (like buying in the game's shop) | aa6cdbd |
| 2026-12-14 | Name plates | Face positions tuned per hero (HEADS in hero-intro.js) so every face sits centred on small and large banners. Retune with the contact-sheet method, never by reverting | 5ad4218 |
| 2026-12-14 | Items selection | No floating Details / Show / ✕ bar. The picked card shows its effect, "Details ›" and a corner ✕ | dba69c5 |
| 2026-12-14 | Phone scrolling | Page scrolls inside body so the address bar stays and the bottom bar is locked (no jumping) | dba69c5 |
| 2026-12-14 | Compare | No "How they play" heading or "Choose by playstyle" line; the table follows the VS banner directly | 35838fd |
| 2026-12-14 | Compare | No Swap heroes button (pointless, took up space) | c5316a5 |
| 2026-12-14 | Heroes + Compare | Same pattern as Items: Explore / Compare switch at the top of both. Compare left More; Heroes stays lit on Compare. Team has no pair (nothing fits) | 594a191 |
| 2026-12-14 | Items + Build planner | One place: an Explore / Build switch (.ux-segments) at the top of both pages. Phone bar back to Home, Heroes, Items, Team, More; Items stays lit on the planner | e69085a |
| 2026-12-14 | Phone bottom bar | Six tabs with Build (superseded below: Build moved under Items) | bf508f8 |
| 2026-12-14 | Removed hints | No leftover space where a hint was (empty rows collapse) | bf508f8 |
| 2026-12-14 | Whole app | No filler instruction lines ("Tap heroes to select them", "Choose allies above…", etc.). The screen explains itself | 4f2e915 |
| 2026-12-14 | Home | No Play music button (ambience stays in Settings) | 4f2e915 |
| 2026-12-14 | Phone bottom bar | Five tabs fill the full width; icons about 1.4x larger, each keeping its proportions | 4f2e915 |
| 2026-12-14 | Hero choosers | Bigger name plates (desktop 3 per row, phone one full-width plate per row). No search box: 44 heroes don't need one | 2d40f61 |
| 2026-12-14 | Phone bottom bar | Exactly Home, Heroes, Items, Team, More (later: Build added, see newer row). Search, Quick Buy and the other tools live in More | 2d40f61 |
| 2026-12-14 | Hero pickers (all) | Choosing a hero shows name-plate banners on Compare, Build planner, Team builder and Log playtest. A hero mentioned inline (team suggestions, enemy faces) is an outlined minimap icon | b6ae418 |
| 2026-12-14 | Items + counters | Planner and Quick Buy use all 156 shop items; one counter ranking drives Quick Buy and Team builder | b6ae418 |
| 2026-12-14 | Quick Buy enemy icons | Minimap cutout with black outline, no ring | earlier round |
| 2026-12-14 | Wording | Hero "Builds" buttons and tab say "Quick Buy" | b6ae418 |
| 2026-12-14 | Desktop Quick Buy | No auto-scroll to Buy next | (decision) |
| 2026-12-14 | Filter by need (Items + Quick Buy) | One shared look on both pages: a caps grid that fills the row, with the icon centred above the label | 2ed9cfb, eab83c1 |
| 2026-12-14 | Hero page › Builds | Full hero banner, the same as the other tabs | 58381d6 |
| 2026-12-14 | Build planner | Hero name plate: game background, outlined cutout head, larger name logo, splash close-up on the right | e464305, b09ea46, da660f0 |
| 2026-12-14 | Search results | Icon spans name and description, with a gap before the text | be59a21 |
| 2026-12-14 | Quick Buy | Filter by need row feeds the amber card (You need → item, Buy next / Not now) | be4a94e |
| 2026-12-14 | Build planner | Uses the Compare hero picker (`CompanionUX.pickHero`) | 26717ec |
| 2026-12-14 | Structure | Build planner is its own page (#builder). The hero page keeps Quick Buy and counters | 7efe536 |
| 2026-12-14 | Quick Buy | One Buy next with a solid Bought button, one amber counter, Then row, Bought shelf with undo | 739ed3e |
| 2026-12-13 | Hero roster | Illustrated gallery is the default; Index is optional | see overhaul log |
| 2026-12-13 | Home | No "Your companion" shortcut block | see overhaul log |
