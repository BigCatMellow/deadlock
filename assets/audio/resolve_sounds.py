#!/usr/bin/env python3
"""Resolve pinned references against real API metadata; never invent audio URLs."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
API = 'https://api.deadlock-api.com/v1/assets/sounds'


def flatten(value, parts=()):
    if isinstance(value, dict):
        for key, child in value.items():
            yield from flatten(child, parts + (str(key),))
    elif isinstance(value, list):
        for key, child in enumerate(value):
            yield from flatten(child, parts + (str(key),))
    elif isinstance(value, str):
        parsed = urlsplit(value)
        if parsed.scheme == 'https' and re.search(r'\.(mp3|wav|ogg|opus|flac|m4a|aac|webm)$', parsed.path, re.I):
            yield '/'.join(parts), value


def resolve(raw, catalog):
    indexed = dict(flatten(raw))
    clips, missing = {}, []

    def add(path, metadata):
        url = indexed.get(path)
        if not url:
            return False
        if url in clips:
            clips[url].setdefault('events', [])
            for event in metadata.get('events', []):
                if event not in clips[url]['events']:
                    clips[url]['events'].append(event)
        else:
            clips[url] = dict(metadata, path=path, url=url,
                              status='API URL matched; listening unreviewed',
                              audio_source=API)
        return True

    for original in catalog['clips']:
        row = dict(original)
        path = 'vo/' + row['filename'].removesuffix('.mp3')
        if path not in indexed and path.startswith('vo/tengu/ivy_'):
            replacement = path.replace('vo/tengu/ivy_', 'vo/tengu/tengu_', 1)
            if replacement in indexed:
                row['resolution'] = 'API uses tengu filename prefix for Ivy; original reference retained'
                path = replacement
        if not add(path, row):
            missing.append(dict(row, expected_api_path=path))
    for event in catalog['ui_events']:
        for resource in event['files']:
            path = resource.removeprefix('sounds/').removesuffix('.vsnd')
            if not add(path, dict(category='interface', hero='', events=[event['event']],
                                  source=event['source'], resource=resource)):
                missing.append(dict(event=event['event'], resource=resource))
    # Small representative effect candidates in addition to the voice references.
    for category, prefix in [('ability', 'abilities/abrams/'), ('weapon', 'weapons/'), ('environment', 'ambience/')]:
        candidates = sorted(k for k in indexed if k.startswith(prefix) and not any(s in k for s in ('_lp', 'loop')))
        if candidates:
            add(candidates[0], dict(category=category, hero='Abrams' if category == 'ability' else '', source=API))
    return dict(version=1, source=API, clips=list(clips.values()), unresolved=missing,
                coverage=[dict(hero=x['hero'], hero_id=x['id'],
                               selection_urls=sum(c.get('hero_id') == x['id'] and c['category'] == 'selection' for c in clips.values()))
                          for x in catalog['coverage']],
                counts=dict(indexed_urls=len(set(indexed.values())), resolved_urls=len(clips),
                            categories=dict(Counter(c['category'] for c in clips.values())), unresolved=len(missing)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--index', type=Path, default=ROOT / 'raw-sounds.json')
    args = parser.parse_args()
    result = resolve(json.loads(args.index.read_text(encoding='utf-8')),
                     json.loads((ROOT / 'roster-catalog.json').read_text(encoding='utf-8')))
    result['index_sha256'] = hashlib.sha256(args.index.read_bytes()).hexdigest()
    if not result['clips']:
        raise SystemExit('No catalog references matched; outputs unchanged')
    browser = ROOT / 'sound-browser.html'
    html = browser.read_text(encoding='utf-8')
    seed = json.dumps(result['clips'], ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    html, count = re.subn(r'const seed=.*?;function valid', lambda _: 'const seed=' + seed + ';function valid', html, count=1, flags=re.S)
    if count != 1:
        raise SystemExit('Browser seed marker missing')
    for path, content in [(ROOT / 'playable-catalog.json', json.dumps(result, indent=2, ensure_ascii=False) + '\n'), (browser, html)]:
        temporary = path.with_suffix(path.suffix + '.tmp')
        temporary.write_text(content, encoding='utf-8')
        temporary.replace(path)
    print(json.dumps(result['counts'], indent=2))


if __name__ == '__main__':
    main()
