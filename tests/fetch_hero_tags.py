"""Refresh src/data/hero-tags.json: each hero's official role tags and accent colour.

Source: the game's own hero data, read through api.deadlock-api.com/v1/assets/heroes
(credited in docs/art-resource-inventory.md). The "tags" field holds the three words shown
under the hero's name on the in-game "Introducing <hero>" splash (Graves: Morbid, Area
Denial, Necromancer). "colors.style" is the hero's own accent colour, saved as a hex string; it is
left out when the game has none. Nothing is made up: a hero without tags in the game data is
named on stderr and left without tags. The app reads the snapshot offline.

Usage (needs network access to api.deadlock-api.com):
    python tests/fetch_hero_tags.py
    python tests/fetch_hero_tags.py --from-dir saved/   # reuse a saved heroes.json
Then run python tests/build.py and python tests/check.py (see docs/update-game-data.md).
"""

import argparse
import json
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
OUT = DATA / "hero-tags.json"
API = "https://api.deadlock-api.com/v1/assets/{}?language=english"
SOURCE = "https://api.deadlock-api.com/v1/assets/heroes"
CHECK = ("graves", ["Morbid", "Area Denial", "Necromancer"])


def fetch(kind):
    request = urllib.request.Request(API.format(kind), headers={"User-Agent": "deadlock-companion-fan-app/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                return json.load(response)
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def norm(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())


def hex_colour(rgb):
    """[r, g, b] as "#rrggbb", or None when the game gives no usable colour."""
    if not isinstance(rgb, list) or len(rgb) < 3 or not all(isinstance(c, int) and 0 <= c <= 255 for c in rgb[:3]):
        return None
    return "#%02x%02x%02x" % tuple(rgb[:3])


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--from-dir", help="read a saved heroes.json instead of fetching")
    args = parser.parse_args()
    if args.from_dir:
        api_heroes = json.loads((Path(args.from_dir) / "heroes.json").read_text(encoding="utf-8"))
    else:
        api_heroes = fetch("heroes")
    by_hero = {}
    for record in api_heroes:
        if record.get("player_selectable") or norm(record.get("name", "")) not in by_hero:
            by_hero[norm(record.get("name", ""))] = record
    ours = json.loads((DATA / "heroes.json").read_text(encoding="utf-8"))
    out, no_record, no_tags, no_colour = {}, [], [], []
    for hero in ours:
        record = by_hero.get(norm(hero["name"]))
        if not record:
            no_record.append(hero["name"])
            continue
        entry = {}
        tags = [t.strip() for t in record.get("tags") or [] if isinstance(t, str) and t.strip()]
        if tags:
            entry["tags"] = tags
        else:
            no_tags.append(hero["name"])
        colour = hex_colour((record.get("colors") or {}).get("style"))
        if colour:
            entry["color"] = colour
        else:
            no_colour.append(hero["name"])
        out[hero["id"]] = entry
    OUT.write_text(json.dumps({
        "source": SOURCE,
        "fetchedOn": date.today().isoformat(),
        "heroes": out,
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote tags for {sum(1 for v in out.values() if 'tags' in v)} of {len(ours)} heroes to {OUT.relative_to(ROOT)}")
    hero_id, expected = CHECK
    if out.get(hero_id, {}).get("tags") != expected:
        print(f"Check failed: {hero_id} tags are {out.get(hero_id, {}).get('tags')}, expected {expected}", file=sys.stderr)
        sys.exit(1)
    if no_record:
        print("No game record for: " + ", ".join(no_record), file=sys.stderr)
    if no_tags:
        print("No tags in game data for: " + ", ".join(no_tags), file=sys.stderr)
    if no_colour:
        print("No style colour in game data for: " + ", ".join(no_colour), file=sys.stderr)
    if no_record or no_tags:
        sys.exit(1)


if __name__ == "__main__":
    main()
