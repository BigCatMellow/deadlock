# Deadlock Testing Lab

This is the experimental companion. Production is [BigCatMellow/deadlock](https://github.com/BigCatMellow/deadlock), and remains unchanged unless separately authorized.

**[Open the testing app](https://bigcatmellow-archive.github.io/deadlock_testing/).**

## Working method

- Make requested design changes directly on `main`. Use existing game assets and the research as guidance, not a mandatory template.
- Run `python tests/build.py` and keep `src/index.html`, `dist/Deadlock_Companion.html`, `dist/web/` and any regenerated Wiki references consistent with source. Commit generated output with the changes. If working through the GitHub connector without local repository access, the lab rebuild action can generate and commit these files on main.
- Use basic smoke and browser checks; visual experimentation does not require a separate review PR. Keep the game data, existing functionality, offline behavior, accessibility, theme and artwork controls intact.
- GitHub Pages serves **Deploy from a branch → main → /(root)**. Do not add competing deployment workflows. GitHub does not trigger branch Pages publishing for a commit made with GITHUB_TOKEN, so a connector/user push after the rebuild or switching Pages to the correct branch source is needed to publish that rebuilt revision.
- Research: [design research](../design-research/2026-12-13/README.md), [experiment notes](experiments/2026-12-13-overhaul.md).
- Preserve the owner's criterion: **If the player has to stop paying attention to the game to understand the companion, the interface has failed.**

## Local test

```sh
python tests/build.py
```

```sh
python tests/check.py
```

Open `dist/Deadlock_Companion.html` or serve the repository root and open `dist/web/`. Optional browser and screenshot checks remain available in tests and the lab preview action. Use a separate browser profile or origin from production. Production promotion, Wiki publication, spending and unrelated changes remain subject to [AGENTS.md](../../AGENTS.md).
