#!/usr/bin/env python3
"""One line per shop item with its tooltip text: name|<slot letter><tier>|[section] text ...

Usage: python3 -I item_text.py [raw_dir] [out_file]   (defaults: ../raw, ../catalogs/itemtext.txt)
Used to tag item triggers (heals, spirit damage, casts, melee...) in engine.py.
"""
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'raw')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'catalogs', 'itemtext.txt')
SEC = {'passive': 'pas', 'active': 'act'}


def plain(t):
    t = re.sub(r"<svg.*?</svg>", "", t or "", flags=re.S)
    t = re.sub(r"<br\s*/?>", " ", t)
    t = re.sub(r"<[^>]+>", "", t)
    return re.sub(r"\s+", " ", html.unescape(t)).strip()


items = json.load(open(os.path.join(RAW, 'items.json')))
shop = [i for i in items if i.get('type') == 'upgrade' and i.get('shopable')]
shop.sort(key=lambda i: ((i.get('item_slot_type') or '?')[0], i.get('item_tier') or 0, i['name']))
lines = []
for it in shop:
    parts = []
    for s in it.get('tooltip_sections') or []:
        for a in s.get('section_attributes') or []:
            t = plain(a.get('loc_string'))
            if t:
                parts.append(f"[{SEC.get(s.get('section_type'), '?')}] {t}")
    lines.append(f"{it['name']}|{(it.get('item_slot_type') or '?')[0]}{it.get('item_tier')}|{' '.join(parts)}")
with open(OUT, 'w') as fh:
    fh.write('\n'.join(lines) + '\n')
print(len(lines), 'items ->', OUT)
