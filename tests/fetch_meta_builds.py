"""Refresh src/data/meta-builds.json: the most-played in-game published builds per hero.

Source: the in-game build browser and match data, read through api.deadlock-api.com
(credited in Settings > Sources). For each hero this ranks published builds by how many
matches used them in the last 30 days, keeps the top ones (English names first), maps their
items to our item IDs and records the build name, last update and match count.
The app reads the snapshot offline; nothing is fetched at run time.

Usage (needs network access to api.deadlock-api.com):
    python tests/fetch_meta_builds.py            # top 5 per hero
    python tests/fetch_meta_builds.py --per-hero 2
Then run python tests/build.py and python tests/check.py (see docs/update-game-data.md).
"""

import argparse
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import date, datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
OUT = DATA / "meta-builds.json"
API = "https://api.deadlock-api.com/v1"
MIN_ITEMS = 8


def get(path, **params):
    url = API + path + ("?" + urllib.parse.urlencode(params) if params else "")
    request = urllib.request.Request(url, headers={"User-Agent": "deadlock-companion-fan-app/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except Exception:  # network hiccup: back off and retry
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def norm(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())


SITE = r"[\w.-]*(?:\.com|\.gg|\.tv)(?:/[\w.-]+)?"
TAG_PATTERNS = [
    (re.compile(r"\[\s*\d+\s*%\s*WR\s*\]", re.I), None),                       # [56% WR]: we show our own win rate
    (re.compile(r"\[\s*(?:by\s+)?(" + SITE + r"|lockbuilds)\s*\]", re.I), 1),       # [Lockbuilds.com], [by Lockbuilds]
    (re.compile(r"\(\s*(?:twitch\s*[:.]?\s*(?:tv/)?)\s*([\w-]+)\s*\)", re.I), "twitch"),  # (TWITCH: name), (twitch name)
    (re.compile(r"\(\s*(twitch\.tv/[\w-]+)\s*\)", re.I), 1),                     # (twitch.tv/name)
    (re.compile(r"(?:^|\s)-\s*(" + SITE + r")\s*$", re.I), 1),                      # " - deadlocked.gg"
    (re.compile(r"^\s*(twitch\.tv/[\w-]+)\b", re.I), 1),                            # leading twitch.tv/name
]


def clean_name(raw, hero_name):
    """Split site / channel tags out of a published build's title: (name, tag)."""
    name, tags = re.sub(r"\s+", " ", raw).strip(), []
    for pattern, keep in TAG_PATTERNS:
        def take(match):
            if keep == "twitch":
                tags.append("twitch.tv/" + match.group(1))
            elif keep:
                value = match.group(keep)
                tags.append("Lockbuilds.com" if value.lower() == "lockbuilds" else value)
            return " "
        name = pattern.sub(take, name)
    name = re.sub(r"\s+", " ", name).strip(" -|:·")
    return (name or hero_name + " build")[:60], " · ".join(dict.fromkeys(tags))


COST = {1: 800, 2: 1600, 3: 3200, 4: 6400}
LEAN = {"Orange": "Gun", "Green": "Tank", "Purple": "Spirit"}


def sensible_names(builds, items):
    """Player titles are often jokes or handles, so name each build by what it is: its lean
    (souls per colour in the first 12 items, before situational picks) and a signature item
    (its first tier 3-4 item not already naming another build of the same hero)."""
    by_id = {i["id"]: i for i in items}
    used = {}
    for build in builds:
        souls = {}
        for key in build["items"][:12]:
            item = by_id[key]
            souls[item["color"]] = souls.get(item["color"], 0) + COST.get(item["tier"], 0)
        total = sum(souls.values()) or 1
        top = sorted(souls.items(), key=lambda kv: -kv[1])
        if top[0][1] / total >= .5:
            lean = LEAN.get(top[0][0], "Hybrid")
        else:
            pair = sorted({LEAN.get(c, "") for c, _ in top[:2]}, key=["Gun", "Spirit", "Tank"].index)
            lean = pair[0] + "-" + pair[1].lower()
        taken = used.setdefault(build["hero"], set())
        big = [by_id[k]["name"] for k in build["items"] if by_id[k]["tier"] >= 3]
        signature = next((n for n in big if n not in taken), big[0] if big else None)
        if signature:
            taken.add(signature)
        build["name"] = lean + " build" + (" · " + signature if signature else "")
    return builds


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--per-hero", type=int, default=5)
    args = parser.parse_args()

    heroes = json.loads((DATA / "heroes.json").read_text(encoding="utf-8"))
    items = json.loads((DATA / "items.json").read_text(encoding="utf-8"))
    ours_by_name = {norm(i["name"]): i["id"] for i in items}
    for i in items:
        for alias in i.get("aliases", []):
            ours_by_name.setdefault(norm(alias), i["id"])

    api_items = {i["id"]: i["name"] for i in get("/assets/items") if i.get("type") == "upgrade"}
    api_heroes = {norm(h["name"]): h["id"] for h in get("/assets/heroes")}

    stats = get("/analytics/hero-build-stats", min_matches=200)
    by_hero = {}
    for row in stats:
        by_hero.setdefault(row["hero_id"], []).append(row)

    builds, missing = [], []
    for hero in heroes:
        hero_id = api_heroes.get(norm(hero["name"]))
        if hero_id is None:
            missing.append(hero["name"])
            continue
        ranked = sorted(by_hero.get(hero_id, []), key=lambda r: -r["matches"])[:15]
        picks = []
        for row in ranked:
            found = get("/builds", build_id=row["hero_build_id"], only_latest="true", limit=1)
            if not found:
                continue
            hb = found[0]["hero_build"]
            order, seen = [], set()
            for category in hb.get("details", {}).get("mod_categories", []):
                for mod in category.get("mods") or []:
                    key = ours_by_name.get(norm(api_items.get(mod["ability_id"], "")))
                    if key and key not in seen:
                        seen.add(key)
                        order.append(key)
            if len(order) < MIN_ITEMS:
                continue
            picks.append((hb.get("language", 0) != 0, len(picks), {
                "hero": hero["id"],
                "buildId": hb["hero_build_id"],
                "version": hb["version"],
                **dict(zip(("name", "tag"), clean_name(hb["name"], hero["name"]))),
                "updated": datetime.fromtimestamp(hb["last_updated_timestamp"], timezone.utc).date().isoformat(),
                "matches30d": row["matches"],
                "winRate": round(100 * row["wins"] / max(1, row["wins"] + row["losses"])),
                "items": order,
            }))
        # English names first, then by matches played; keep the top few.
        kept = [p[2] for p in sorted(picks)[:args.per_hero]]
        kept.sort(key=lambda b: -b["matches30d"])
        builds.extend(kept)
        print(f"{hero['name']}: {len(kept)} build(s)")

    sensible_names(builds, items)
    snapshot = {
        "source": "Deadlock in-game published builds, via api.deadlock-api.com",
        "fetchedOn": date.today().isoformat(),
        "sort": "matches played in the last 30 days (English names first), latest version",
        "builds": builds,
    }
    OUT.write_text(json.dumps(snapshot, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {len(builds)} builds to {OUT.relative_to(ROOT)}")
    if missing:
        print("no API hero for: " + ", ".join(missing), file=sys.stderr)


if __name__ == "__main__":
    main()
