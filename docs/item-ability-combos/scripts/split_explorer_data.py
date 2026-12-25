#!/usr/bin/env python3
"""Split output/combos.json into the explorer's data files and refresh the explorer's header numbers.

Usage: python3 -I split_explorer_data.py [combos_json] [explorer_dir]
  defaults: ../output/combos.json and ../explorer
Writes explorer/data/{ref,pairs,builds,chains}.json (arrays: one record per line) and updates the
four header figures and the TOTAL byte count in explorer/index.html.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'output', 'combos.json')
EXP = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'explorer')
D = json.load(open(SRC))
out = os.path.join(EXP, 'data')
os.makedirs(out, exist_ok=True)


def dump_arr(name, arr):
    with open(os.path.join(out, name), 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, separators=(',', ':'), ensure_ascii=False) for r in arr) + '\n]\n')


json.dump(dict(meta=D['meta'], heroes=D['heroes'], abilities=D['abilities'], items=D['items']),
          open(os.path.join(out, 'ref.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
dump_arr('pairs.json', D['pairs'])
dump_arr('builds.json', D['builds'])
dump_arr('chains.json', D['chains'])
total = sum(os.path.getsize(os.path.join(out, n)) for n in ('ref.json', 'pairs.json', 'builds.json', 'chains.json'))

page = os.path.join(EXP, 'index.html')
s = open(page).read()
m = D['meta']
figs = {'item × ability pairs scored': m['pairs_scored'], 'pairs that change something': m['pairs_nonzero'],
        'change how it behaves, not just a number': m['pairs_behaviour'], 'sets of 2 to 9 items searched': m['sets_scored']}
for label, n in figs.items():
    s, k = re.subn(r'<b>[\d,]+</b><span>' + re.escape(label), f'<b>{n:,}</b><span>{label}', s)
    if k != 1:
        raise SystemExit(f'figure not found in index.html: {label}')
s, k = re.subn(r'const TOTAL=\d+;', f'const TOTAL={total};', s)
if k != 1:
    raise SystemExit('TOTAL not found in index.html')
open(page, 'w').write(s)
print('explorer data', f'{total:,} bytes;', ', '.join(f'{v:,} {l}' for l, v in figs.items()))
