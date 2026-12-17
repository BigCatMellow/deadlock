#!/usr/bin/env python3
"""Download the raw game data this research reads (Deadlock API asset dumps).

Usage: python3 -I fetch_assets.py [raw_dir]
Writes heroes.json and items.json into raw_dir (default ../raw). Network: api.deadlock-api.com only.
"""
import json
import os
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'raw')
URLS = {
    'heroes.json': 'https://api.deadlock-api.com/v1/assets/heroes?language=english',
    'items.json': 'https://api.deadlock-api.com/v1/assets/items?language=english',
}


def main():
    os.makedirs(RAW, exist_ok=True)
    for name, url in URLS.items():
        req = urllib.request.Request(url, headers={'User-Agent': 'deadlock-companion-research'})
        with urllib.request.urlopen(req, timeout=60) as r:
            body = r.read()
        data = json.loads(body)          # fail loudly on a bad response
        if not isinstance(data, list) or not data:
            raise SystemExit(f'{url}: expected a non-empty JSON list')
        with open(os.path.join(RAW, name), 'wb') as fh:
            fh.write(body)
        print(f'{name}: {len(data)} records, {len(body):,} bytes')


if __name__ == '__main__':
    main()
