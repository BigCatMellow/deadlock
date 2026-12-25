# Decisions under time pressure: what other fields know

Question: how should a helper show "what to buy next" to someone who is mid-fight?
I looked at aviation, military, medicine, air traffic control, business dashboards and nature.

## Principles

| # | Principle | Where it comes from | What it means for Buy next |
|---|---|---|---|
| 1 | **Experts pick the first workable option. They don't compare.** Under time pressure people match the situation to a pattern, then take the first course of action that survives a quick mental check. | Klein's Recognition-Primed Decision model (firefighters, military commanders) [1] | Show **one** recommended item, not a ranked list. Comparing options belongs in planning. |
| 2 | **No light, no warning ("dark cockpit").** In normal flight the panel stays quiet. Only abnormal conditions light up. | Airbus/Boeing flight-deck philosophy [2] | Show the counter card only when a real threat is unanswered. Silence means the plan is fine. |
| 3 | **An alert should state the action, and only one should sound at a time.** FAA guidance: no alert for conditions that need no crew action. Alerts must identify the corrective action ("Pull up"). Aural alerts are prioritized so only one plays at a time. Red = act now, amber = act soon, green is reserved for *normal*. | FAA Human Factors design guidance [3] | Lead the counter with a verb: "**Buy Healbane next**". Show at most one counter. Use **amber, not green**, since green reads as "all good". |
| 4 | **Too many non-actionable alarms teach people to ignore all alarms.** ICU staff silence or ignore monitors when false alarms are frequent. | Clinical alarm-fatigue research [4] | Stop repeating a counter after it's bought or dismissed. If it fires for every hero tag, players will learn to ignore it. |
| 5 | **Bottom line up front.** The decision comes first, the reasoning after. | US military writing standard (BLUF) [5] | Item and price first. The reason is 3 words underneath, and details sit behind a tap. |
| 6 | **One good cue beats many weighed cues.** "Take-the-best" heuristics decide on the single most valid cue and often match complex models. | Gigerenzer, fast-and-frugal heuristics [6] | Give one reason per item (the enemy faces, or "cuts healing"). No stat blocks in match. |
| 7 | **More equal options = slower choice, but a stable, familiar order removes most of the cost.** Hick's law (RT ∝ log₂(n+1)) weakens for familiar, predictable layouts. | Hick-Hyman law [7] | Keep the screen in a fixed layout so it becomes muscle memory. Never reorder the "Then" row under the player. |
| 8 | **Externalize memory into objects you mark.** Without paper flight strips, controllers did as well, but searched their radar longer and were slower to grant requests. | FAA ATC flight-strip study [8] | "Mark bought" and the Bought shelf are the strip. Marking is cheap, it stays visible, and undo is direct. |
| 9 | **Live in the periphery and move to the center only when needed.** | Weiser & Brown, calm technology [9] | The in-match view should be readable with a glance from arm's length. Test it on a phone propped beside the monitor. |
| 10 | **Perceive → understand → project.** These are the three levels of situation awareness. Good displays serve the operator's goal, not the data structure. | Endsley, Designing for SA [10] | Buy next = what. The counter faces = why. "Then" = what's coming. That order, top to bottom. |
| 11 | **Fast skill-based action and slow reasoning need different interfaces.** Ecological interface design supports both, but doesn't mix them. | Rasmussen SRK / Vicente EID [11] | This validates the **In match / Plan build** split. Reasoning, stats and editing go to Plan. |
| 12 | **Warning signals work by being conspicuous and consistent.** Predators learn bright, uniform signals faster. | Aposematism research [12] | Give each color one meaning, everywhere. If amber = "counter", never use amber for anything else. |

## Verdict on the two-mode proposal

The research supports it: one recommendation (1, 6), a separate planning mode (11), visible marked state (8), and a fixed layout (7).

Changes the research asks for:
1. **Counter card in amber, not green.** Aviation reserves green for "normal" (3).
2. **Headline it as an action:** "Buy Healbane next", with the faces as the reason (3, 5).
3. **At most one counter on screen.** Any others wait until the first is bought or dismissed (3).
4. **The counter clears itself** once bought or dismissed, and never nags for the same threat twice (4).
5. **Open In match by default** when a queue exists, so there's no mode choice to make mid-game (1).
6. **Add a glance test** to the usability targets: can you name the next buy from 1 m away in 1 s? (9)

What the companion can't do: it doesn't know the player's souls or the live match, so it can't time alerts the way a cockpit does. The player supplies that, by marking buys and picking enemies. Keep both to one tap.

## Sources
1. [Recognition-primed decision (Klein)](https://en.wikipedia.org/wiki/Recognition-primed_decision), [Klein, "The RPD model: criticisms and confusions"](https://www.psychologytoday.com/ca/blog/seeing-what-others-dont/202102/the-rpd-model-criticisms-and-confusions)
2. [Lean Enterprise Institute, "The dark cockpit"](https://www.lean.org/the-lean-post/articles/the-dark-cockpit-what-aviation-can-teach-lean-leaders/)
3. [FAA Human Factors design guidance, ch. 4 (alerting)](https://hfcc.dot.gov/publications/docs/GeneralGuidance/zz_FAA_GeneralGuidanceDoc_Chapter_04_Section_01.html)
4. [ICU alarm fatigue study (PMC6193710)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6193710), [UCSF: 2.5M alarms in one month](https://www.ucsf.edu/news/2014/10/119601/hospital-logs-staggering-25-million-alarms-just-month)
5. [BLUF (communication)](https://en.wikipedia.org/wiki/BLUF_(communication))
6. [Gigerenzer & Brighton, "Homo Heuristicus" (2009)](https://sites.socsci.uci.edu/~lpearl/courses/readings/GigerenzerBrighton2009_HomoHeuristicus.pdf)
7. [Hick's law](https://en.wikipedia.org/wiki/Hick%27s_law)
8. [FAA CAMI report AM96-05, flight strips](https://www.faa.gov/data_research/research/med_humanfacs/oamtechreports/1990s/1996/9605)
9. [Calm technology](https://en.wikipedia.org/wiki/Calm_technology), [Weiser & Brown](https://www.johnseelybrown.com/calmtech)
10. [Endsley, SA-oriented design (NDIA slides)](https://ndia.dtic.mil/wp-content/uploads/2012/armaments/WednesdayEndsley.pdf)
11. [Ecological interface design / SRK](https://en.wikipedia.org/wiki/Ecological_interface_design)
12. [Warning-signal learning review (PMC3234570)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3234570)
