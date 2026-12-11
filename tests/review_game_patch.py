"""List authored guidance to check after changing the game data."""

import argparse
import json
import re
import subprocess

from game_data import ROOT, load
from game_wiki import BLOCK, WIKI


def old_records(ref, kind):
    output = subprocess.check_output(
        ["git", "show", f"{ref}:src/data/{kind}.json"], cwd=ROOT, text=True, encoding="utf-8"
    )
    return json.loads(output)


def changes(before, after, fields):
    old = {record["id"]: record for record in before}
    new = {record["id"]: record for record in after}
    for key in sorted(old.keys() | new.keys()):
        a, b = old.get(key), new.get(key)
        if a is None or b is None or any(a.get(field) != b.get(field) for field in fields):
            yield key, a, b


def mentions(guides, names):
    if not names:
        return set()
    pattern = re.compile(r"\b(?:" + "|".join(re.escape(name) for name in sorted(names)) + r")\b", re.I)
    return {path for path, prose in guides.items() if pattern.search(prose)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline", help="Git revision containing the previous stable-ID snapshot")
    args = parser.parse_args()
    current = load()
    guides = {p: BLOCK.sub("", p.read_text(encoding="utf-8")) for p in sorted(WIKI.glob("Gameplay-*.md"))}
    for key, before, after in changes(
        old_records(args.baseline, "heroes"), current["heroes"], ("abilities", "weapon", "weaponClass", "mag", "rpm", "burst")
    ):
        print(f"Review {key} playstyle, builds, and ability guidance.")
        old_abilities = before["abilities"] if before is not None else []
        new_abilities = after["abilities"] if after is not None else []
        ability_names = {
            record["name"]
            for _, old, new in changes(old_abilities, new_abilities, ("name", "effect"))
            for record in (old, new) if record is not None
        }
        wiki_key = {"mo-krill": "mo-and-krill"}.get(key, key)
        hero_pages = {path for path in guides if path.stem.lower() == f"gameplay-hero-{wiki_key}"}
        for path in sorted(hero_pages | mentions(guides, ability_names)):
            print(f"  {path.relative_to(ROOT)}")
    for key, before, after in changes(
        old_records(args.baseline, "items"), current["items"], ("name", "effect", "stats", "tier", "color", "components")
    ):
        names = {record["name"] for record in (before, after) if record is not None}
        print(f"Review authored advice for {key}.")
        for hero in current["heroes"]:
            if any(key in stage["items"] for stage in hero["stages"]):
                print(f"  Build: {hero['name']}")
        for path in sorted(mentions(guides, names)):
            print(f"  {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
