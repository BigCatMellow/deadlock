# Navigation control polish

The profile return button used the base system font and boxed background. Its visual weight competed with the hero dossier. Other controls outside the existing action groups also missed the printed button style.

| Control | Treatment |
| --- | --- |
| Profile → Hero browser | Unboxed arrow and label, printed uppercase type |
| Dialog close | Local cross glyph, 44 × 44 target, explicit accessible name |
| Compare → Swap heroes | Local swap glyph and label, quiet outline |
| Compare → Full profile / Builds | Underlined text navigation with a directional cue |
| Home → Continue reading | Matching text navigation |
| Quick-view actions | Existing printed secondary-button treatment |

All glyph paths are original inline SVG. Controls retain their existing handlers and labels. The palette follows theme variables; keyboard focus remains visible. There are no added fonts, packages or network calls. Motion preferences disable the brief color transitions.

Design reference: [minimal back button by Jedi-hongbin on Uiverse](https://uiverse.io/Jedi-hongbin/modern-sloth-8). Used as a visual reference for the arrow-and-label structure; no third-party code or glyph path was copied.

Verification: standalone build, static/model checks, desktop/mobile browser navigation, return-key activation, swap behavior, dialog close/focus restoration, offline regression. Browser checks also cover both theme classes for the return control.
