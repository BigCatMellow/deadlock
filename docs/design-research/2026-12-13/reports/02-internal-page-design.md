<!-- Research report text export, 2026-12-13. Original rich citations/images are not embedded; see ../README.md for provenance and limits. -->

# Deadlock Community UI Audit: Internal Pages, Components, and Interaction States

## Evidence boundary and research method

There is an important limitation to state before any design conclusions: **this research session can open and crawl live HTML pages, follow public links, inspect indexed internal pages, and retrieve published image assets, but it cannot take fresh screenshots of arbitrary HTML webpages.** The available screenshot mechanism works only on PDFs. I therefore did **not** pretend that a current page had been visually inspected when only its HTML/text representation was accessible.

I used four evidence grades throughout the audit:

| Evidence grade | Meaning |
|---|---|
| **Observed visual** | A published screenshot or image asset was actually retrieved and visually inspected. It may be promotional or historical rather than the current live rendering. |
| **Current page / interaction structure** | The public page was crawled on December 13, 2026, so navigation, controls, page structure, labels, states exposed in HTML, and content hierarchy are current evidence; exact pixel styling is not. |
| **Reported** | The interface is described by its developer, store listing, documentation, or another source but could not be independently inspected. |
| **Gap** | The site/page could not be retrieved reliably enough to support a design claim. |

That distinction matters here because the earlier research failed precisely by turning page inventories into implied visual knowledge.

For BigCatMellow/deadlock itself, I inspected the repository documentation **and the actual current `src/index.html` and `src/fx/companion.css` source**, but I could not render the application and capture its current pixels in this browser environment. The repository says the product is a single-page, no-account companion covering heroes, items, Street Brawl drafting, comparison, a playtest tracker, learning, contextual glossary/explanation levels, Weapon Feel filters, original hero-intro art and motion, light/dark/art-off modes, reduced motion, offline builds, and a hosted build. The governing project criterion is unusually useful for evaluating competitors: **“If the player has to stop paying attention to the game to understand the companion, the interface has failed.”** The same project rules call for big, clear, simple UI; preserved focus and contrast; reduced-motion support; compatibility with light/dark/art-off modes; and no trackers, analytics, or unrelated network calls. The documented routes are `#home`, `#heroes`, `#hero/wraith`, `#items`, `#draft`, `#compare`, `#tracker`, and `#learn`. I created a searchable evidence library with the retrieved visual references, provenance, page/state descriptions, and the full coverage ledger. Because the images are publisher-hosted rather than fresh captures, every image card says so explicitly.

**Archive note:** The original report linked a searchable evidence library, `deadlock_page_by_page_ui_audit.html`. That artifact is not included here; its original sandbox link is not a persistent repository URL.

## What the strongest internal pages actually teach us

### Dense dashboards: Deadlock Labs and Statlocker

**Deadlock Labs — player dashboard.** The published desktop dashboard is one of the better examples of handling an intrinsically dense information space. A left rail establishes global location, the profile block establishes identity, and a second-level tab strip—Overview, Heroes, Performance, Laning—changes the analytical lens without changing the overall page context. The information is broken into bounded panels rather than presented as a single spreadsheet. Orange is used primarily for selected/action states rather than everywhere, which preserves its signaling value. What works is not “dark dashboard styling”; it is **layered navigation depth**. Global navigation, subject identity, analytical mode, then individual data modules each have different visual responsibilities. That avoids the common problem where every button and heading competes at the same level.

The weakness is density. Supporting text, small statistics, and secondary labels sit close to the lower limit of quick recognition. This is acceptable for deliberate post-match analysis but wrong for Deadlock Companion's in-match surfaces. The useful pattern to borrow is the hierarchy, not the volume of information.

**Deadlock Labs — live scoreboard.** Its published scoreboard uses strong opposing team colors, repeated hero/avatar anchoring, horizontal stat rows, item icons, and a tabbed Scoreboard / Build / Analysis model. This is much easier to compare across teams than twelve unrelated player cards because columns remain spatially stable. The cost is high visual density. For our app, this argues for **stable alignment when comparison is the task**, especially `#compare` and the Street Brawl draft, but not for importing full scoreboard tables.

**Deadlock Labs — community builds.** The build-library screenshot shows a productive combination of hero shortcuts, compact filter controls, category tags, and a list/grid switch. The most important design lesson is that filtering is placed adjacent to the objects being filtered rather than hidden in a separate advanced-search page. The weakness appears when titles and descriptions grow: text begins to dominate what should fundamentally be an icon-and-sequence decision surface. For our purposes, item imagery and purchase phase should remain primary; explanatory prose belongs behind expansion or help.

**Deadlock Labs — mobile hero tier list, builds, profile, leaderboard and patches.** The published mobile screens use a persistent bottom navigation, highly visible selected tabs, rounded segmented controls, full-width cards, and a consistent orange active state. Those patterns make the location and current mode hard to lose. The repeated weakness is vertical economy. Large introductory/title cards look polished but consume a substantial portion of the first viewport before the user reaches the functional content. That is a defensible tradeoff for a stats app opened between games; it would violate the Companion's in-match standard if copied into `#draft`, item reference, or a future quick-reference state.

The patch screen contains one particularly good micro-pattern: changes are summarized as **buffed / nerfed / adjusted counts with distinct semantic presentation before the detailed notes**. The idea is useful because it creates an overview without making users parse patch prose first. **Statlocker — companion home/match list.** Its published screenshot compresses hero identity, rank insignia, result, KDA, net worth, and item purchases into predictable rows. The recognizability comes heavily from icons and column stability rather than text labels. This is a good reference for “a lot of information that remains skimmable,” although supporting labels are small enough that the screen becomes study-oriented rather than true glance UI. The useful detail for our tracker is **visual redundancy**: result is not communicated solely through a number; rank is not only text; the hero is not only a name. Color, icon, position, and text reinforce one another.

**Statlocker — match grades.** The E→S grade rails turn abstract performance numbers into a quickly interpreted relative position. That is an excellent post-match information-design pattern because it answers “how did this aspect go?” before demanding interpretation of a raw number. It should *not* be copied into an in-match view. Grades are interpretive abstractions, and the player would have to learn what they mean. In `#tracker`, however, a compact qualitative band paired with the raw value could reduce cognitive cost.

**Statlocker — highlights editor.** The published editor uses a conventional workstation structure: clip list, dominant viewer, then a dedicated timeline/control area. It works because each region has one job and the dominant content gets the most space. This is not a layout to transplant, but it reinforces a broader rule: **size should follow task importance**. Some current companion screens may benefit more from changing visual allocation than from adding features.

Statlocker's current site structure is much broader than the screenshot set: Items hub, item win rates, item model/library/patch movers; hero win rates, tier lists, rank breakdowns, matchups, mastery and difficulty; builds, build lab and analysis; recent/live matches; rank tools; several leaderboards; interactive map; draft room; guides and onboarding. ### Builds, item rows, and counter presentation: LockBlaze

**LockBlaze — build details.** This was one of the strongest small-component references found. Items are presented as a horizontal visual sequence grouped by game phase. A small “Optional” badge separates situational items from the main path, and hovering an item opens a compact contextual panel instead of permanently expanding every description. Several details are worth stealing conceptually:

The icon itself remains the primary recognition object. Phase labels establish temporal meaning. Optionality is represented directly rather than buried in notes. Explanations appear on demand near the thing they explain.

That maps almost perfectly to the Companion's philosophy. A player looking at a purchase sequence should be able to see **core / next / situational** before reading anything.

The potential failure mode is tooltip dependence. Hover-only information does not translate to touch. Our version would need the same information available by tap/focus, and an important item should never require a tooltip merely to identify it.

**LockBlaze — hero counter-item page.** The published hero page divides item recommendations into “Highly Recommended” and “Generally Useful,” then preserves icon, name, item family/category, tier/cost information within each row. This is more useful than a flat “best counters” list because **confidence is part of the hierarchy**. It also provides a good answer to the problem of recommendation overload: the interface does not need a complicated score chart if it can separate “do this” from “consider this.”

For the Companion, I would simplify it one step further in an in-match surface: item icon + item name + one short reason + affected enemy portrait(s). Full item classification and detailed evidence can live behind expansion.

LockBlaze's current site exposes far more page templates—heroes, counters, builds, synergies, items, DPS lab, hero banning, map, analytics, active matches, meta analysis, rank distribution, esports, guides and more. Its current feature page also describes match history filters, timelines and shortcut filters such as longest/shortest/high-kill/best-farming. Those are verified interaction structures, but I did not infer their current appearance unless a screenshot was actually present.

### Spatial interfaces: Deadlock Moves

**Deadlock Moves — map.** This is arguably the clearest specialized UI found in the audit. The current page exposes filters for movement type, difficulty and stamina, plus search; the visual reference shows the map beside a permanently visible “How to read the map” legend. Difficulty is encoded by color, movement class by shape, and cluster quantity by number. The important design success is not the map itself. It is that **the legend is treated as part of the interaction, not documentation**. A user does not have to remember what a red diamond means. The decoding key is on the same page, next to the encoded content.

That principle should apply much more broadly in the Companion. If Weapon Feel, build mix, draft score, or another mechanic uses a symbol, color, or compact label that is not self-evident, its explanation should be one gesture away and anchored to the content—not placed in a distant help page.

The map also gives immediate feedback about active filters through the move count and Clear control. The current page explicitly says users can click a numbered cluster to fan out moves and click a movement to watch it. That is a strong interaction loop: filter → spatial result → specific example.

### Live and glance-oriented tools: Deadclock, Deadlock Assist, LensLock, Lookout

These are especially relevant because their constraint resembles ours: information must remain understandable while the player is mentally occupied.

**Deadclock** describes an overlay with draggable/opacity-adjustable timers, limited visible timer widgets, screen-flash and spoken alerts, plus desktop Timers, Players and Settings pages and mobile timer/hero/ability/item/patch screens. Those interaction concepts are current publisher evidence, but I did not retrieve the pixels themselves, so I am deliberately not claiming card colors, spacing, typography, or exact widget dimensions. The key design lesson is **modality choice**. A timer whose value is “objective appears now” may be better communicated through sound or a brief peripheral signal than persistent text. Our project should not become an overlay, but the same principle applies to visual priority: high-urgency information should require less reading.

**Deadlock Assist** publicly exposes a counter library and hero-specific counter pages and describes an in-game counter interface, customizable overlay layout, post-match suggestions, farming graph, history and hero/item references. Again, those are verified page/interaction concepts, not inspected pixels. Its useful conceptual pattern is contextual narrowing: the user does not browse the whole item catalog when the actual question is “what deals with this enemy?” That is directly applicable to `#draft` and perhaps the item page without adding a new product area.

**LensLock's** current Overwolf listing describes a narrow in-game strip, popups, a fuller panel shown while dead/respawning, favorites, and multiple text sizes and colorblind color options. The interaction idea is stronger than the product implementation details: **information density can change with the player's attention state**. The player who is alive needs almost nothing; the player who is dead has a short window for richer information. We should treat that as a useful design hypothesis, not automatically copy an overlay model into a browser companion.

**Lookout / Obeloworks** exposes hero pages and guides for ability upgrades, jungle timers, Street Brawl and maps, and its current material describes adjustable text size and background opacity. The accessibility direction is relevant even without visual evidence: visibility controls designed for game-over-background use reinforce our existing light/dark/art-off/reduced-motion approach rather than arguing for a fixed “beautiful” composition.

## Internal-page inventory across the ecosystem

The table below is intentionally broader than the visual screenshot subset. **Rows marked text-only are page-structure research, not visual critique.** This prevents us from losing potentially useful internal-page patterns merely because current pixels were inaccessible.

| Site | Internal templates inspected/discovered | Evidence status | Design-research result |
|---|---|---|---|
| **Deadlock Item Builder** | Builds index, meta report, counter helper, ranks, timers, guides/how-to, cheat sheet, custom item/ability/hero creation | Current page structure | Builds expose search, role/category narrowing and multiple recommendation groupings; meta pages expose patch/rank/mode/time controls. Useful filter architecture; exact appearance unverified. |
| **Statlocker** | Items, hero stats, matchup matrix, builds/lab, match history/live matches, rank tools, leaderboards, map, draft, guides, companion | Current + visual | One of the strongest references for dense analytical rows, matrix comparison and progressive analytical depth. |
| **Deadlock Handbook** | FAQ, abilities/mechanics, drills, movement, controls, healing, modes, glossary, mistakes, melee/parry, sandbox | Current/indexed text | Article pages expose author/update/patch context and strong topic decomposition. Good `#learn` IA reference; no basis for styling claims. |
| **Mobalytics** | Tier lists, builds, build stats, hero-specific stats, Street Brawl tier list, guide hub | Current page structure | Strong roster→build→stat drill-down and repeated filterable templates. Styling not independently viewed. |
| **Deadlock Labs** | Dashboard, heroes, items, builds, live scoreboard, matches, leaderboard, patches, overlay, mobile views | Current + visual | Best mobile control evidence in the set; strongest weakness is excessive first-screen decoration for quick-use contexts. |
| **DataLock** | Profiles, builds, item catalog, hover cards, build sandbox, overlay | Current page structure | Explicitly emphasizes inline hover information and reasoning behind recommendations. Useful progressive disclosure concept; pixels unavailable. |
| **Deadlock Moves** | Map, all moves, fundamentals, submit, individual movements | Current + visual | Best explicit legend/filter coupling; spatial information remains interpretable without memorizing its visual language. |
| **Tracklock** | Tier list, pro-build feed, top picks, hero/build details, live-match view | Current text + published live visual | Team-side separation is useful. Older homepage screenshots should be treated as historical rather than current design evidence. |
| **BuildLock** | Stats, sortable item tables, hero filters, item details | Current text | Useful table/filter interaction reference; visual treatment unavailable. |
| **Lockdex** | Tier list, methodology, hero/item indexes, matchups, item detail, patch detail | Current text | Particularly good information-design idea: methodology, sample/freshness context and the recommendation itself live in the same product. Current pixels unavailable. |
| **DLDB** | Patch pages, numerical patch analyses | Current text | Useful model for entity-level before/after information rather than making users mentally compare patch-note prose. |
| **Deadlock Guru** | Street Brawl/wiki content surfaced | Partial | Too little current internal-page evidence for serious visual conclusions. |
| **Deadlock Wiki** | Hero index, mechanics/gameplay, reference material | Current text | Useful deep-reference hierarchy for out-of-match study. |
| **Deadlocker** | Hero tier list, builds, about | Current text | Relevant browse templates found; no screenshot evidence. |
| **Deadlock Calculator** | Item builder, live calculator, damage calculator, randomizer, heroes/builds, hero-specific builder | Current text | Worth studying for calculator progressive disclosure and repeated item selection; exact presentation remains unknown. |
| **Lockbuilds** | Build browser, pagination, item-stat sorting | Current text | Strong focused browse/sort surface; pixels unavailable. |
| **Deadlock Characters** | Roster, builds, map, win rates, tier list | Current text | Useful reference-page coverage, but no visual evidence retrieved. |
| **Deadlocked** | Tier list, rank-filter variant, player profiles | Current text | Rank-specific narrowing is relevant; styling unknown. |
| **DeadChaps** | Profiles, match stats, leaderboards, hero stats, live matches, match grades, shop, 3D map, desktop companion reported by creator | Reported/partial | Direct current site coverage was insufficient; do not use it as pixel-level design evidence. |
| **SoulScope** | Tier list, heroes/builds, counter items, patch tracker, lane duos, map, ranks exposed in navigation | Partial current text | Good breadth, insufficient internal retrieval for visual critique. |
| **Deadclock** | Timers, players, settings, overlay, mobile heroes/abilities/items/patches | Current publisher descriptions | High relevance for glanceability, notification modality and configurable visibility; pixels unavailable. |
| **Deadlock Assist** | Counter index, hero-specific counters, described overlay and post-match pages | Current text | Context-first recommendations are highly relevant to `#draft`; visuals unavailable. |
| **Matchlock** | Live-overlay product page; limited secondary public pages | Current/limited | Too few accessible internal templates for a deep visual judgment. |
| **HiddenKing** | Hero pages, duo tool, build index | Current text | Useful team-pairing template inventory; no pixels. |
| **DeadlockMeta.dev** | Build/damage lab, comparison workflow, mechanics hub, methodology, hero damage/falloff pages | Current text | One of the more interesting study-mode interaction models because the user can alter a build and see consequences. Exact visual implementation unknown. |
| **KPM** | Deadlock hub, tiers/builds/counters/duos/items described, companion panels | Current/limited | Internal Deadlock pages were poorly surfaced, so visual claims would be speculative. |
| **DLTracker** | Heroes, leaderboard, hero details, data/about | Current text | Straightforward roster→detail→leaderboard hierarchy. No pixel evidence. |
| **LOK.GG** | Objectives, live matches, patch detail, about | Current text | Objective timetable is potentially valuable reference for time-sensitive data; exact visual execution unverified. |
| **Lookout / Obeloworks** | Hero pages, help, ability/jungle/Brawl/map guides | Current text | Useful accessibility/customization concepts and task-focused guide decomposition. |
| **LaneQuick** | Target domain searched | **Gap** | I could not reliably retrieve or verify the current site in this session; no UI claims are justified. |
| **DeadlockDB Wiki** | Tools hub, draft order, items, team composition, counters, win-condition checker, map-window planner, ranks, build planner | Current text | One of the best examples of decomposing complicated game knowledge into explicit tasks rather than one giant dashboard. |
| **LensLock** | In-game strip/popups/respawn state plus profile, match, tier, hero, build, patch/live views described | Current listing | Attention-aware density and text/color accessibility options are the useful concepts. No pixels retrieved. |
| **LockBlaze** | Heroes, counters, builds, synergies, items, DPS, banning, map, analytics, active matches, meta, guides | Current + visual | Excellent micro-patterns around phase grouping, optionality and contextual explanation. |
| **LockMeta** | Tools directory, tier variants, meta, learn, live-match guide, build submission | Current text | Useful chiefly as an ecosystem index and as evidence of multiple list/view/sort variants. |
| **GG Atlas** | Deadlock tool directory | Current directory | Discovery source rather than a major interface reference; used to expand coverage. |

The coverage itself reveals something useful: most community products optimize for **data exploration**. They build routes around stats, tables, rankings, builds, matchups, leaderboards and player history. The Companion's strongest potential differentiation is not to out-dashboard those products but to make a much smaller subset of information exceptionally fast to decode.

## Cross-site design patterns worth borrowing — and the tradeoffs

### Hero and item recognition should remain image-first

Across the visually verified interfaces, hero portraits, item icons and rank insignia frequently carry more recognition work than their labels. Statlocker and Deadlock Labs get considerable density “for free” by relying on familiar imagery instead of repeatedly writing full descriptions. For our app, that supports the existing direction of authentic art and icon-first presentation. It does **not** support shrinking icons to make room for more stats. A familiar Deadlock item silhouette can often be recognized faster than the item name; it should retain enough size to do that job.

### Active state must be unmistakable

Deadlock Labs' mobile screens repeatedly use a strong active underline/segment distinction; Deadlock Moves exposes current filter state and gives the user an explicit Clear action. This is a subtle area where companion apps often lose players: the user cannot remember whether they are viewing “all,” “recommended,” “weapon,” “Street Brawl,” “beginner,” or a filtered hero subset. The selected state should therefore be visually louder than inactive controls, while the inactive controls remain readable.

### Put the decoding key beside the encoded information

Deadlock Moves is the strongest example. Its map legend is not buried in a help article. The same rule applies to any shorthand we introduce:

- draft score colors should explain themselves in-place;
- Weapon Feel categories should expose their definition at the control;
- counter-recommendation symbols should say why;
- build badges such as “core,” “optional,” or “late” should not require prior learning.

This aligns directly with the project's existing contextual-help infrastructure. ### Use progressive disclosure instead of permanently shrinking everything

LockBlaze's icon row + tooltip and DataLock's described hover-card model both solve the same problem: preserve the visual summary, then reveal depth in context. For the Companion, the interaction must be hover **and** tap/focus accessible. The principle is sound: don't put item description, counter explanation, price, synergy rationale and patch note into every resting card merely because they are available.

### Separate certainty from possibility

LockBlaze's “Highly Recommended” versus “Generally Useful” is a better visual hierarchy than six recommendations with slightly different percentages. Deadlock Companion could use a similarly plain-language distinction where its data genuinely supports it: **Best fit / Situational**, **Core / Optional**, or **Good against / Also helps**. This would be more glanceable than numeric scoring and more honest than pretending recommendations are exact.

### Preserve tables only where alignment is the actual task

Deadlock Labs' scoreboard and Statlocker's analytical rows show that tables are powerful when the user needs repeated side-by-side comparisons. That makes tables appropriate for `#compare` and perhaps selected tracker summaries. It makes them a poor default for hero discovery, learning, or in-match item assistance, where the task is identification and action rather than column comparison.

### Mobile headers should earn their vertical space

Deadlock Labs has attractive mobile title cards, but they delay access to the actual tool. Our hero pages can afford cinematic character introductions because those are intentional transitions and part of the project's identity. A utilitarian route such as `#draft`, however, should not inherit the same vertical ceremony. “Beautiful” and “appropriate” are not synonyms.

### Do not borrow the dominant ecosystem aesthetic wholesale

A large fraction of the ecosystem trends toward black/navy analytics dashboards, neon accent colors, tiny labels and rectangular statistic modules. The verified Statlocker, Deadlock Labs and LockBlaze screens demonstrate why that language works for data-heavy desktop tools, but also why copying it would make the Companion less distinctive and less usable during play. The existing cream design elements, official art, hero intro layers and simplified “Playskool” criterion give this project a stronger identity. The competitive research argues for improving **interaction hierarchy inside that identity**, not replacing it with esports-dashboard chrome.

## Small coherent adaptations for BigCatMellow/deadlock

These recommendations are deliberately mapped to the existing routes and capabilities rather than inventing a different product.

| Existing surface | Small adaptation | Evidence behind it | Acceptance check |
|---|---|---|---|
| `#hero/<hero>` | Add a compact first-screen **Job / Do / Avoid** summary beneath or integrated with the existing hero introduction, with deeper detail staying below. | Mobalytics-style guide hierarchy is present across its hero/build routes; Deadlock Labs demonstrates concise header→tabs hierarchy. | A player unfamiliar with the hero can state the hero's basic job and one major mistake to avoid after a few seconds without scrolling through prose. Hero art remains dominant rather than becoming a stat dashboard. |
| `#items` | Preserve large item icons; add an optional contextual reason line when reached through a counter/build context: “Why this helps.” | LockBlaze contextual tooltip; DataLock hover-card/reasoning model. | Default item browse remains no denser than today; additional explanation appears only after tap/focus/explicit context. Keyboard and touch users receive the same information as hover users. |
| `#draft` | Show recommendation confidence as two simple visual groups rather than a long ranked list: e.g. **Strong answer** and **Situational**. Include enemy portrait(s) beside the reason. | LockBlaze's recommended/useful split; Deadlock Assist's contextual enemy-counter model. | The user can identify the recommended response, which enemy it addresses, and why without interpreting a percentage or opening a glossary. |
| `#compare` | Prefer aligned repeated rows for genuinely comparable facts; keep narrative traits outside the table. | Deadlock Labs scoreboard and Statlocker rows demonstrate the value of stable columns. | Eyes can track the same statistic between heroes without re-finding labels. On narrow screens, comparison does not collapse into unreadably small columns. |
| `#tracker` | Add a compact qualitative performance rail only where it clarifies a raw metric; keep the number visible. | Statlocker match-grade rails. | A grade/rail never replaces the source metric and clearly explains what “good” means. This remains an out-of-match study feature, not an attention-demanding live element. |
| `#learn` | Keep a visible local legend or “what this means” affordance beside diagrams, filters and specialized labels. Add patch/freshness context to mechanics where appropriate. | Deadlock Moves' persistent legend; Handbook article freshness structure; Lockdex methodology/freshness pages. | No unfamiliar symbol/color requires navigating away to decode it. A player can tell when patch-sensitive material was checked. |
| Weapon Feel browser | Make the current filter state and filter-clearing action exceptionally obvious; do not solve discoverability by adding permanent explanatory text to every card. | Deadlock Moves' filters/count/Clear pattern and Deadlock Labs' segmented mobile controls. | User always knows which filters are active and can return to “all heroes” with one obvious action. |
| Build/item sequences | Introduce visual phase grouping and a compact **Optional** treatment where a sequence genuinely has situational branches. | LockBlaze build detail. | Core progression remains readable from icons alone; optional choices are visually subordinate but not hidden. |
| Patch-sensitive cards | Add a tiny contextual “changed this patch” marker that opens a before/after explanation rather than putting patch-note prose directly on the card. | DLDB patch pages and Deadlock Labs patch summary model. | The resting card remains glanceable; change history is one action away; no stale badge persists after the documented snapshot changes. |
| Mobile utility routes | Use compact sticky/segmented mode controls, but avoid oversized title panels on time-sensitive screens. | Deadlock Labs mobile states. | `#draft`, quick item lookup and other game-adjacent flows expose useful content in the first viewport at common phone sizes. |
| Settings/accessibility | Preserve current theme/art/reduced-motion options; when relevant, consider text-density or larger-text modes before adding more decorative presentation. | Existing repo requirements plus LensLock/Lookout accessibility controls. | Larger text does not break core routes; reduced motion removes movement rather than merely slowing it; art-off retains hierarchy and recognition. |

The important boundary is **in-match versus study mode**. Statlocker grades, detailed matchup matrices, damage calculators, patch histories and sophisticated statistical tables can be excellent interfaces while still being inappropriate for a player actively playing. The Companion should permit richer analysis in `#tracker`, `#learn`, and deliberate hero/item study while applying a much harsher information budget to `#draft`, item lookup and other game-adjacent flows.

Likewise, this audit does **not** support a wholesale visual redesign. It supports targeted changes to hierarchy, context, active-state clarity, optionality, progressive disclosure and mobile vertical economy. The repository already has a deliberate cream/art-forward identity, character intros, original ambient layers, motion controls and an explicit simplicity standard. Those are competitive advantages, not liabilities to erase.

## Coverage result and remaining gaps

The research covered all requested sites plus LockBlaze, LockMeta and GG Atlas at the page-inventory level. The strongest actual visual evidence came from **Deadlock Labs, Statlocker, Deadlock Moves, LockBlaze and Tracklock**. For those, I could make specific observations about hierarchy, panel structure, icon density, segmentation, team color partition, item sequencing, legends, mobile controls and visual overload because published pixels were actually available. For the remaining sites, I inspected internal page templates and interaction structures where the web index made them available, but I have intentionally **not** manufactured typography, padding, hover animation, color, responsive behavior or component-shape criticism from text alone. DeadChaps, Matchlock, KPM and SoulScope have partial coverage; LaneQuick could not be reliably verified. Those are explicit gaps rather than silent omissions. The major unresolved limitation is fresh pixel-level capture of every live internal page and its hover/modal/mobile states. Completing that layer genuinely requires a browser session capable of rendering arbitrary sites and capturing screenshots. This session's browser can crawl those pages but its screenshot operation is PDF-only. Consequently, the downloadable gallery contains the visual evidence actually retrieved and marks the rest as text-only instead of presenting fictional completeness.

The research nevertheless produces a clear design direction: **the best transferable ideas are not more analytics. They are better information compression.** Deadlock Moves shows how to make encoding self-explanatory; LockBlaze shows how to make item progression and optionality visual; Statlocker shows how to make repeated data align and how to convert raw metrics into quick post-match signals; Deadlock Labs shows strong state/navigation hierarchy and also demonstrates the cost of oversized mobile presentation; the overlay-oriented tools show that attention state should determine density. For Deadlock Companion, the synthesis is therefore: **keep the art, cream identity, icons, offline simplicity and contextual teaching; make state clearer, explanations more local, recommendations more causal, optionality more visible, comparison more aligned, and mobile utility pages faster to reach.** Those changes reinforce rather than undermine the repository's owner-approved criterion that the interface should never require a player to disengage from the game just to understand the companion.
