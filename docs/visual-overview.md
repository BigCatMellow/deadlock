# Visual hero overview

The overview uses the ability section's hierarchy and visual clarity without copying its card frame.

- Playstyle: larger role glyphs and open badges.
- Combat loop: a contrasting cream tactical note, with the existing hero-specific instruction.
- Weapon: a repository-local weapon illustration where available, an original firing schematic, and the existing aiming tip. Additional labels and notes stay in an expandable Weapon details section.
- Build mix: one segmented dial and one set of percentages. These express the retained suggested item emphasis, not a prediction of damage.
- Ability quick reference: a lighter strip retaining the existing four controls.

Schematics are qualitative, not simulated trajectories or timing. They use the existing companion weapon classification and visibly say they are not to scale. No gameplay values are changed.

Weapon sources, availability, credit and SHA-256 integrity are recorded in `wiki/art/weapons/manifest.json`. Public wiki weapon captures are collected only for use in this noncommercial companion. Missing assets use the same firing schematic; another hero's weapon is never substituted. Artwork settings and offline exports continue through the existing art registry.

Verification covers all 44 hero overviews at desktop/mobile widths, matching existing ability summaries, weapon classifications and tips; a single set of build percentages; disclosure interaction; no horizontal overflow; existing route and offline regressions. Review captures for Grey Talon, Abrams and Bebop are saved under `reviews/visual-overview/` by the branch workflow.
