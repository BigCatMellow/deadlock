"""v1 helper: print ability blocks from catalogs/abilities.txt by name.
Usage: python3 -I blk.py <max_chars> <name> [name...]"""
import os, sys, re
txt=open(os.environ.get('ABILITIES_TXT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'catalogs', 'abilities.txt')).read()
blocks=re.split(r'(?m)^(?==== |######## )',txt)
hero=None
want=[w.lower() for w in sys.argv[2:]]
lim=int(sys.argv[1])
for b in blocks:
    if b.startswith('########'):
        hero=b.split('\n')[0][9:].strip(); continue
    head=b.split('\n')[0].lower()
    if any(w in head for w in want):
        print('##',hero); print(b[:lim])
