# Clear writing and contextual help

Use **ASD-STE100-inspired plain technical English** throughout Deadlock Companion. This is an adapted project standard, not a claim of formal ASD-STE100 compliance. See the [official STE overview](https://www.asd-ste100.org/about_STE.html).

## Writing rules

- Prefer short, active sentences. Aim for 15–20 words or fewer where practical.
- Explain one idea in each sentence. Give instructions in the order the player performs them.
- Use the same term for the same mechanic. Keep official game names so players can find them in the game.
- Do not define a term using the same term or a variation of it. Explain an observable effect with familiar words first. For example, say “purple items improve special abilities” rather than “Spirit items improve Spirit-related effects.” Explain related terms separately.
- Define unfamiliar terms when they first matter. Add their common aliases to the glossary.
- Explain what a feature does, why it matters, and how to use it. Give a concrete example when useful.
- Use direct verbs: choose, shoot, move, heal, buy, wait, check. Avoid unnecessary figurative language.
- Distinguish game mechanics, companion estimates, personal preferences, and unknown or outdated facts.
- Do not guess numerical values, scaling, trigger conditions, or current patch behavior. Check the game tooltip.
- Put optional depth behind on-demand help. Keep instructions clear even when help is hidden.

| Instead of | Prefer |
| --- | --- |
| Prioritize sustain to maintain lane presence. | Buy healing items to stay in your lane longer. |
| Proc on-hit effects through sustained fire. | Keep shooting to activate effects that trigger when bullets hit. |
| Capitalize on early power spikes. | Look for a safe fight after you buy an important upgrade. |
| Shred resistance. | Reduce enemy resistance so attacks of that type do more damage. |

## Contextual help

The shared glossary lives in `src/features/contextual-learning.js`. Each entry has a definition and a practical example. Add aliases rather than duplicate definitions. Match longer phrases before shorter ones.

- Build mix: approximate item priorities, not damage percentages, a spending budget, or a fixed build.
- Weapon labels and playstyle chips: preserve their filter action; preserve existing filter buttons and give them hover descriptions. Select the existing field label for more detail.
- Draft: keep the existing scoring function as the source of truth. Scores are heuristic estimates, not win probabilities.
- Beginner mode adds extra guidance. Standard mode offers compact contextual help. Compact mode keeps the glossary available without extra inline controls.
- The feature adds no network calls and changes no game data, scoring weights, routing, or existing saved records.

## Acceptance checklist

Run `python tests/build.py` and `python tests/check.py`. In a browser, open the source and built HTML with artwork disabled and the network offline.

1. Visit Home, Heroes, a hero's Overview and Builds, Items, Weapon feel, Street Brawl, Compare, Tracker and Learn. Confirm no new console errors.
2. Select the existing ratio bar or category label. Confirm the three categories and percentages are explained without presenting them as mandatory.
3. Hover, focus, click and tap an existing underlined help label. Confirm dense hero cards have no duplicate labels or question-mark buttons. Confirm the glossary dialog opens, Escape closes it, and focus returns to the trigger.
4. Search for “anti heal”, “RPM” and “lifesteal”. Search for an unmatched word. Verify definitions and the empty state.
5. Change explanation level. Reload. Confirm the chosen level persists, and filtering, tabs and navigation still work.
6. Rank several actual offers. Compare the displayed scores and reasons against the unchanged scoring function. Add an owned item and rerank.
7. Confirm light/dark themes, narrow screens, and reduced-motion operation. No help control should cover an essential control.
8. Check an illustrated offline export when assets are available. Injected help nodes are stripped; the inlined feature recreates them on open.

A browser review is required before merging if the automated environment cannot exercise these interactions. This first pass adds contextual explanations; a full rewrite of all legacy hero and guide prose is separate work.
