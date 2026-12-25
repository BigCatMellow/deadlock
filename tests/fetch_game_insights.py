"""Refresh src/data/game-insights.json: short coaching facts read from match data.

Source: Deadlock match data, read through api.deadlock-api.com (credited in Settings > Sources).
Nothing here is shown as a percentage. Each fact becomes one plain line or a picture:

- soulCurve: average souls (net worth) by game minute. The Build planner uses it to mark where
  a build reaches the Lane / Mid / Late phase.
- abilityOrder: per hero, the order the most-played ability path maxes the four abilities.
  Shown on the Abilities tab as a numbered icon row ("Max Jar of Dead first").
- itemTiming: per item, when players usually buy it ("Usually bought around 14 min") and, when
  most buyers sell it, when ("Usually sold by 30 min"). Shown in the item Details dialog.
  Win rate by buy minute was tried and dropped: late buys come from long or losing games, so
  the raw numbers say more about the game than about the item (checked 2026-12-21).

Usage (needs network access to api.deadlock-api.com):
    python tests/fetch_game_insights.py
Then run python tests/build.py and python tests/check.py (see docs/update-game-data.md).
"""

import json
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
OUT = DATA / "game-insights.json"
API = "https://api.deadlock-api.com/v1"
# Phases the planner marks, in game minutes (the labels Deadlock players use).
PHASES = [("Lane", 0, 10), ("Mid", 10, 22), ("Late", 22, None)]
SOLD_SHARE = 0.55     # most buyers sell it


def get(path, **params):
    query = urllib.parse.urlencode(params, doseq=True)
    url = API + path + ("?" + query if query else "")
    request = urllib.request.Request(url, headers={"User-Agent": "deadlock-companion-fan-app/1.0"})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                return json.load(response)
        except Exception:
            if attempt == 4:
                raise
            time.sleep(2 ** attempt)


def norm(name):
    return re.sub(r"[^a-z0-9]", "", str(name).lower())


def soul_curve():
    """Average souls by whole minute, interpolated from the API's absolute-time curve."""
    rows = get("/analytics/player-performance-curve", resolution=0)
    points = sorted((r["game_time"] / 60, r["net_worth_avg"]) for r in rows if r.get("net_worth_avg"))
    points = [(0.0, 0.0)] + [p for p in points if p[0] <= 60]
    out = []
    for minute in range(0, 46):
        for (m0, w0), (m1, w1) in zip(points, points[1:]):
            if m0 <= minute <= m1:
                out.append([minute, round(w0 + (w1 - w0) * (minute - m0) / ((m1 - m0) or 1))])
                break
    return out


def ability_order(heroes, api_heroes, ability_ids):
    result = {}
    for hero in heroes:
        record = api_heroes.get(norm(hero["name"]))
        if not record:
            continue
        slots = [record["items"].get("signature%d" % n) for n in range(1, 5)]
        ours = {ability_ids.get(cls): ability["id"] for cls, ability in zip(slots, hero["abilities"]) if ability_ids.get(cls)}
        rows = get("/analytics/ability-order-stats", hero_id=record["id"], min_matches=200)
        rows = [r for r in rows if len(r.get("abilities") or []) >= 12]
        if not rows:
            print(f"{hero['name']}: no ability order data", file=sys.stderr)
            continue
        top = max(rows, key=lambda r: r["matches"])
        path = [ours.get(a) for a in top["abilities"]]
        if None in path:
            print(f"{hero['name']}: unknown ability in order", file=sys.stderr)
            continue
        # Max order: the point at which each ability gets its 4th point (unlock + 3 upgrades).
        counts, maxed = {}, []
        for step in path:
            counts[step] = counts.get(step, 0) + 1
            if counts[step] == 4:
                maxed.append(step)
        maxed += [a["id"] for a in hero["abilities"] if a["id"] not in maxed and a["id"] in counts]
        result[hero["id"]] = {"max": maxed, "path": path, "matches": top["matches"]}
        print(f"{hero['name']}: max {' > '.join(maxed)}")
    return result


def item_timing(items, api_items):
    ours = {}
    for item in items:
        for name in [item["name"], *item.get("aliases", [])]:
            ours.setdefault(norm(name), item["id"])
    rows = get("/analytics/item-stats", bucket="game_time_min", min_matches=50)
    by_item = {}
    for r in rows:
        key = ours.get(norm(api_items.get(r["item_id"], "")))
        if key:
            by_item.setdefault(key, []).append(r)
    result = {}
    for key, buckets in by_item.items():
        total = sum(b["matches"] for b in buckets)
        if total < 20000:
            continue
        buy = sum(b["avg_buy_time_s"] * b["matches"] for b in buckets) / total / 60
        entry = {"buyMin": round(buy)}
        sold = sum(b.get("sold", 0) for b in buckets)
        if sold / total >= SOLD_SHARE:
            sell = sum(b["avg_sell_time_s"] * b.get("sold", 0) for b in buckets if b.get("avg_sell_time_s")) / max(1, sold) / 60
            entry["soldBy"] = int(round(sell / 5.0) * 5)
        result[key] = entry
    return result


def main():
    heroes = json.loads((DATA / "heroes.json").read_text(encoding="utf-8"))
    items = json.loads((DATA / "items.json").read_text(encoding="utf-8"))
    every = get("/assets/items")
    api_items = {i["id"]: i["name"] for i in every if i.get("type") == "upgrade"}
    ability_ids = {i["class_name"]: i["id"] for i in every if i.get("type") == "ability"}
    api_heroes = {norm(h["name"]): h for h in get("/assets/heroes", language="english")}

    snapshot = {
        "source": "Deadlock match data, via api.deadlock-api.com",
        "fetchedOn": date.today().isoformat(),
        "phases": [{"name": n, "from": a, "to": b} for n, a, b in PHASES],
        "soulCurve": soul_curve(),
        "abilityOrder": ability_order(heroes, api_heroes, ability_ids),
        "itemTiming": item_timing(items, api_items),
    }
    OUT.write_text(json.dumps(snapshot, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    said = sum(1 for v in snapshot["itemTiming"].values() if "soldBy" in v)
    print(f"wrote {OUT.relative_to(ROOT)}: {len(snapshot['abilityOrder'])} ability orders, "
          f"{len(snapshot['itemTiming'])} items ({said} usually sold)")


if __name__ == "__main__":
    main()
