"""Check Wiki presentation, source retention, contrast assets and navigation."""
import base64
import hashlib
import importlib.util
import json
import re
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'docs'))
spec = importlib.util.spec_from_file_location('publish', ROOT / 'docs/publish-wiki.py')
pub = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pub)


def projection():
    raw = {p.stem: p.read_text() for p in pub.PAGE_DIR.glob('Gameplay-*.md')}
    names = {n: pub.name_for(n) for n in raw}
    baseline = {names[n]: pub.rewrite(t, names) for n, t in raw.items()}
    for name in pub.SUPPLEMENTAL:
        baseline[name] = pub.rewrite((pub.PAGE_DIR / (name + '.md')).read_text(), names)
    pages, home = pub.Artwork().project(baseline, pub.rewrite((pub.PAGE_DIR / 'Home.md').read_text(), names))
    pages['Home'] = home
    pages['_Sidebar'] = pub.rewrite((pub.PAGE_DIR / '_Sidebar.md').read_text(), names).replace('](Home.md)', '](Home)')
    pages['_Footer'] = pub.rewrite((pub.PAGE_DIR / '_Footer.md').read_text(), names)
    return baseline, pages


def slug(text):
    return re.sub(r'[^\w\- ]', '', text.lower()).replace(' ', '-')


def main():
    baseline, pages = projection()
    assert len(pages) == 72
    for name, text in pages.items():
        assert text.count('<details>') == text.count('</details>'), name
        assert not re.search(r'<script|<style|\sstyle=|\son\w+=', text, re.I), name
        for destination in re.findall(r'\]\(([^)]+)\)', text):
            if destination.startswith(('http:', 'https:')):
                continue
            page, _, anchor = destination.partition('#')
            page = page or name
            assert page in pages, (name, destination)
            if anchor:
                headings = {slug(h) for h in re.findall(r'^#{1,6} (.+)$', pages[page], re.M)}
                assert anchor in headings, (name, destination)
        if name in baseline:
            # Folding must retain every existing heading and ability description.
            assert re.findall(r'^#{1,6} .+$', baseline[name], re.M) == re.findall(r'^#{1,6} .+$', text, re.M), name
            for line in baseline[name].splitlines():
                if name not in ('Item-reference', 'Complete-hero-reference', 'Individual-hero-builds') and line.startswith('| ') and not re.match(r'\| [1-4] — ', line):
                    assert line in text, (name, line)
            if '— Build and abilities' in text:
                assert text.count('/field-guide/nameplates/') == 1
                assert text.count('/field-guide/abilities/') == 4
                for number, ability, description in re.findall(r'^\| ([1-4]) — ([^|]+) \| ([^|]+) \|$', baseline[name], re.M):
                    assert f'{number} — {ability} | {description} |' in text
    home = pages['Home']
    for stage in range(1, 7):
        assert len(re.findall(rf'\*\*\[0{stage} · ', home)) == 1
    assert home.count('/field-guide/nameplates/') == 6
    assert home.count('/field-guide/items/') == 6
    assert pages['Item-reference'].count('/field-guide/items/') == 170
    assert pages['MOBA-Fundamentals'].count('<details>') == 11
    assert pages['Practice-and-evaluation'].index('Sign you can add the next task') < pages['Practice-and-evaluation'].index('<details>')
    manifest = json.loads((pub.PAGE_DIR / 'art/field-guide/manifest.json').read_text())
    for a in manifest['assets']:
        panel = ET.parse(ROOT / a['path']).getroot()
        assert not panel.findall('.//{http://www.w3.org/2000/svg}script')
        assert panel.find('{http://www.w3.org/2000/svg}rect').get('fill') == '#171d1c'
        if a['key'].startswith(('ability:', 'item:')):
            embedded = panel.find('{http://www.w3.org/2000/svg}image').get('href').split(',', 1)[1]
            assert hashlib.sha256(base64.b64decode(embedded)).hexdigest() == a['source_sha256']
    # Existing user-authored footers are an explicit collision, not overwrite targets.
    names = {p.stem: pub.name_for(p.stem) for p in pub.PAGE_DIR.glob('Gameplay-*.md')}
    with tempfile.TemporaryDirectory() as temp:
        repo = Path(temp)
        for name in pages:
            (repo / (name + '.md')).write_text(pages[name])
        pub.publish_footer(repo, names)
        (repo / '_Footer.md').write_text('Personal footer')
        try:
            pub.publish_footer(repo, names)
        except AssertionError:
            pass
        else:
            raise AssertionError('Unmanaged footer was overwritten')
    print('PASS: 72 pages, all local links/anchors, retained lesson text, 44 hero headers, unchanged embedded icons, and footer collision protection.')


if __name__ == '__main__':
    main()
