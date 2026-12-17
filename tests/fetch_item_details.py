"""Refresh src/data/item-details.json: each shop item's exact in-game numbers and effect text.

Source: the game's own item data (the in-game shop tooltip), read through
api.deadlock-api.com/v1/assets/items (credited in Settings > Sources). For every item in
src/data/items.json this records the tooltip sections in game order (base stats, passive,
active) with their effect text and numbers, plus Spirit scaling where the game has it.
The app reads the snapshot offline; nothing is fetched at run time.

Usage (needs network access to api.deadlock-api.com):
    python tests/fetch_item_details.py
    python tests/fetch_item_details.py --from saved-items.json   # reuse a downloaded response
Then run python tests/build.py and python tests/check.py (see docs/update-game-data.md).
"""

import argparse
import html
import json
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
OUT = DATA / "item-details.json"
URL = "https://api.deadlock-api.com/v1/assets/items?language=english"
KINDS = {"innate": "Stats", "passive": "Passive", "active": "Active"}
SCALES = {"ETechPower": "Spirit"}


def fetch():
    request = urllib.request.Request(URL, headers={"User-Agent": "deadlock-companion-fan-app/1.0"})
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


def plain(text):
    """Tooltip markup to plain text: drop inline icons, keep the words."""
    text = re.sub(r"<svg.*?</svg>", "", text or "", flags=re.S)
    text = re.sub(r"<br\s*/?>", " ", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"\{[^}]*\}", "", text)
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def number(raw):
    try:
        value = float(re.sub(r"[^0-9.+-]", "", str(raw)) or "x")
    except ValueError:
        return None
    return value


def stat(prop):
    """One property as [value, label] (or [value, label, scaling]); None when it shows nothing."""
    label = (prop.get("label") or prop.get("postvalue_label") or "").strip()
    raw = str(prop.get("value", "")).strip()
    value = number(raw)
    if not label or value is None or value == 0:
        return None
    if str(prop.get("disable_value", "")) == raw:
        return None
    shown = ("%g" % value) if abs(value) < 1e6 else raw
    unit = (prop.get("postfix") or "").strip()
    if not unit and re.search(r"m$", raw):
        unit = "m"
    if unit == "m" and prop.get("css_class") == "move_speed":
        unit = "m/s"
    if "{s:sign}" in (prop.get("prefix") or "") and value > 0:
        shown = "+" + shown
    shown += unit
    conditional = (prop.get("conditional") or "").strip()
    words = [w for w in re.findall(r"[\w.]+", conditional.lower()) if w not in ("against", "within", "beyond", "vs.", "vs")]
    if conditional and not all(w in label.lower() for w in words):
        label += " " + conditional
    scale = prop.get("scale_function") or {}
    out = [shown, label]
    who = SCALES.get(scale.get("specific_stat_scale_type"))
    if who and scale.get("stat_scale"):
        out.append("%g× %s" % (scale["stat_scale"], who))
    return out


def details(record):
    props = record.get("properties") or {}
    sections = []
    for section in record.get("tooltip_sections") or []:
        kind = section.get("section_type") or "passive"
        if kind not in KINDS:
            continue
        text, stats, seen = [], [], set()
        for attr in section.get("section_attributes") or []:
            words = plain(attr.get("loc_string"))
            if words:
                text.append(words)
            for key in [*(attr.get("elevated_properties") or []), *(attr.get("important_properties") or []),
                        *(attr.get("properties") or [])]:
                if key in seen or key not in props:
                    continue
                seen.add(key)
                if key.startswith("Ability") and (number(props[key].get("value")) or 0) < 0:
                    continue  # engine placeholder (-1 = unused), not a game number
                row = stat(props[key])
                if row:
                    stats.append(row)
        if text or stats:
            entry = {"kind": kind}
            if text:
                entry["text"] = " ".join(text)
            if stats:
                entry["stats"] = stats
            sections.append(entry)
    return {"cost": record.get("cost"), "sections": sections}


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--from", dest="source", help="read a saved API response instead of fetching")
    args = parser.parse_args()
    api = json.loads(Path(args.source).read_text(encoding="utf-8")) if args.source else fetch()
    shop = {norm(r["name"]): r for r in api if r.get("type") == "upgrade" and r.get("shopable")}
    ours = json.loads((DATA / "items.json").read_text(encoding="utf-8"))
    out, missing = {}, []
    for item in ours:
        names = [item["name"], *item.get("aliases", [])]
        record = next((shop[norm(n)] for n in names if norm(n) in shop), None)
        if record is None:
            missing.append(item["name"])
            continue
        out[item["id"]] = details(record)
    OUT.write_text(json.dumps({
        "source": "Deadlock in-game item data via api.deadlock-api.com",
        "fetchedOn": date.today().isoformat(),
        "items": out,
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {len(out)} items to {OUT.relative_to(ROOT)}")
    if missing:
        print("No game record for: " + ", ".join(missing), file=sys.stderr)


if __name__ == "__main__":
    main()
