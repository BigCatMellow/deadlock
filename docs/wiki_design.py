"""GitHub-compatible presentation of the gameplay Wiki; no CSS or scripts."""
import hashlib
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Original assets are already published at this reviewed revision.
BASE = 'https://raw.githubusercontent.com/BigCatMellow/deadlock/9ebcb66ef2753215b059f4648301427dd769c5ad/'
PANEL_BASE = 'https://raw.githubusercontent.com/BigCatMellow/deadlock/main/'
FEATURED = ('Wraith', 'Seven', 'Paradox', 'Ivy', 'Kelvin', 'Holliday')
STAGES = (
    ('01', 'Control your hero', 'Shoot, move, and keep an escape.', 'Movement-and-controls', 'items/extra-stamina'),
    ('02', 'Collect and spend', 'Collect souls. Buy useful upgrades.', 'Souls-and-the-economy', 'items/extended-magazine'),
    ('03', 'Recognize danger', 'Check enemies, help, and your exit.', 'Lane-movement-and-map-control#46-recognize-a-safe-opportunity', 'items/reactive-barrier'),
    ('04', 'Choose useful fights', 'Check numbers and arrival time.', 'Lane-movement-and-map-control#45-rotation-procedure', 'items/extra-health'),
    ('05', 'Use an advantage', 'Turn a fight win into useful progress.', 'Game-modes-and-objectives#25-use-a-fight-advantage', 'items/extra-charge'),
    ('06', 'Prepare with allies', 'Signal a task. Confirm help is coming.', 'Practice-and-evaluation#152-learn-from-the-match-you-have', 'items/divine-barrier'),
)


class Design:
    def __init__(self):
        manifest = json.loads((ROOT / 'docs/wiki/art/field-guide/manifest.json').read_text())
        self.panels = {a['key']: a for a in manifest['assets']}
        assert len(self.panels) == 226
        for a in self.panels.values():
            for path, checksum in [(a['path'], a['sha256']), (a['source_path'], a['source_sha256'])]:
                p = ROOT / path
                assert p.is_relative_to(ROOT / 'docs/wiki/art') and p.is_file(), path
                assert hashlib.sha256(p.read_bytes()).hexdigest() == checksum, path
        splash = json.loads((ROOT / 'docs/wiki/art/startup-splash/manifest.json').read_text())
        self.panorama = next(a for a in splash['assets'] if a.get('name') == 'city-panorama.jpg')
        assert hashlib.sha256((ROOT / self.panorama['path']).read_bytes()).hexdigest() == self.panorama['sha256']

    def image(self, key, alt, width):
        return f'<img src="{PANEL_BASE}{self.panels[key]["path"]}" alt="{html.escape(alt, quote=True)}" width="{width}">'

    def nameplate(self, name, width=180):
        return self.image('nameplate:' + name, name, width)

    def ability(self, name, ability):
        return self.image('ability:' + name + ':' + ability, ability, 40)

    def hero_panel(self, art, name):
        # Two modest columns fit a phone; all instructions remain ordinary text.
        return '\n'.join([
            '| Hero | Field notes |', '| :---: | :--- |',
            f'| {art.hero(name, 112)} | {self.nameplate(name, 160)}<br>**Learn · Build · Adapt** |',
        ])

    def stages(self, art):
        cells = []
        for number, title, instruction, target, icon in STAGES:
            cells.append(f'[{self.image("navigation:" + icon, title + " navigation icon", 36)}]({target})<br>**[{number} · {title}]({target})**<br>{instruction}')
        return '| Practice | Add next |\n| :--- | :--- |\n' + '\n'.join('| ' + ' | '.join(cells[i:i+2]) + ' |' for i in range(0, 6, 2))

    def home(self, text, art):
        text, n = re.subn(r'<img [^\n]+alt="Official Deadlock character ensemble artwork"[^\n]+>',
            f'<img src="{BASE}{self.panorama["path"]}" alt="Deadlock city panorama" width="960">\n\n# Deadlock field guide', text)
        assert n == 1
        text = re.sub(r'\| 22 chapters \| 44 hero builds \| 173 item references \|\n\| :---: \| :---: \| :---: \|',
                      '**22 chapters · 44 heroes · 173 item references**', text)
        text, n = re.subn(r'\| Step \| Read \| What you learn \|\n.*?(?=\n\n)', lambda _: self.stages(art), text, count=1, flags=re.S)
        assert n == 1
        text = text.replace('## Start here\n', '## Start here\n\n**One skill at a time. Add complexity when you are ready.**\n', 1)
        text, n = re.subn(r'\| Learn and fight \| Choose and build \|\n.*?(?=\n\n## Featured heroes)',
            '| Understand the match | Choose your tools |\n| --- | --- |\n'
            '| [Lanes and movement](Lane-movement-and-map-control) | [Items and counterplay](Items-and-build-colors) |\n'
            '| [Practice and readiness](Practice-and-evaluation) | [Find your hero](Hero-selection) |\n'
            '| [Combat practice](Street-Brawl) | [Weapon types](Weapon-types) |\n'
            '| [MOBA terminology](Definitions) | [All hero builds](Individual-hero-builds) |', text, count=1, flags=re.S)
        assert n == 1
        descriptions = {
            'Wraith': 'Automatic gunfire and cards.', 'Seven': 'Burst fire and electrical attacks.',
            'Paradox': 'Precision and enemy displacement.', 'Ivy': 'Gunfire and ally protection.',
            'Kelvin': 'Control, healing, and protection.', 'Holliday': 'Precision and unusual movement.',
        }
        cells = [f'[{art.hero(name, 96)}]({name})<br>[{self.nameplate(name, 120)}]({name})<br>{descriptions[name]}' for name in FEATURED]
        cards = '| Find your rhythm | Try another approach |\n| :---: | :---: |\n' + '\n'.join('| ' + ' | '.join(cells[i:i+2]) + ' |' for i in range(0, 6, 2))
        text, n = re.subn(r'\| Hero \| Why try this hero\? \|\n.*?(?=\n\n)', lambda _: cards, text, count=1, flags=re.S)
        assert n == 1
        text = text.replace('## About this guide\n\n', '## About this guide\n\n<details>\n<summary>Sources, game-data dates, and credits</summary>\n\n')
        text = text.replace('<!-- deadlock-companion: homepage end -->', '</details>\n\n<!-- deadlock-companion: homepage end -->')
        return text

    @staticmethod
    def fold(text, pattern, summary):
        text, n = re.subn(pattern, lambda m: '<details>\n<summary>' + summary + '</summary>\n\n' + m[0].rstrip() + '\n\n</details>', text, count=1, flags=re.S)
        assert n == 1, summary
        return text

    def project(self, pages, home, art):
        out = dict(pages)
        # Keep detailed explanations available without making them the first screen.
        for part in range(4, 15):
            pattern = rf'(^## Part {part} — [^\n]+\n)(.*?)(?=^## Part |\Z)'
            def wrap(m):
                return m[1] + '\n<details>\n<summary>Open this reference section</summary>\n\n' + m[2].strip() + '\n\n</details>\n\n'
            out['MOBA-Fundamentals'], n = re.subn(pattern, wrap, out['MOBA-Fundamentals'], count=1, flags=re.M|re.S)
            assert n == 1
        out['MOBA-Fundamentals'] = out['MOBA-Fundamentals'].replace('## Contents',
            'Sections 4–14 expand when you need them. The opening foundations and learning curriculum remain visible.\n\n## Contents', 1)
        out['Practice-and-evaluation'] = self.fold(out['Practice-and-evaluation'],
            r'\| Stage \| Example to practice \| Common mistake \|\n.*?(?=\n\nUse bot matches)', 'See examples and common mistakes')
        diagram = ('<details>\n<summary>See a positioning example</summary>\n\n'
            f'<img src="{PANEL_BASE}docs/wiki/art/field-guide/positioning.svg" alt="Nearby allies may help. A distant ally cannot provide immediate help. Keep a route back to cover." width="420">\n\n'
            'This is a conceptual diagram. Nearby help alone does not make a fight safe. Check health, abilities, enemies, and your exit too.\n\n</details>\n\n')
        out['Lane-movement-and-map-control'] = out['Lane-movement-and-map-control'].replace('### 4.7 Conditions for rotation', diagram + '### 4.7 Conditions for rotation', 1)
        # Use the wide, existing city image as a shallow guide cover.
        out['Guide'], n = re.subn(r'<img [^\n]+alt="Official Deadlock promotional illustration"[^\n]+>',
            f'<img src="{BASE}{self.panorama["path"]}" alt="Deadlock city panorama" width="840">', out['Guide'], count=1)
        assert n == 1
        # Existing environment art remains useful, with a smaller footprint above lessons.
        for page in ['Game-modes-and-objectives', 'Lane-movement-and-map-control', 'Movement-and-controls', 'Street-Brawl']:
            out[page] = out[page].replace('width="840"', 'width="420"', 1)
        return out, self.home(home, art)
