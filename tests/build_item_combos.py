"""Write src/data/item-combos.json: the combo notes shown in item Details, the Build tab and Abilities.

Source: the item x ability combo research in docs/item-ability-combos/output/combos.json
(re-run that pipeline after a patch, see its README). This keeps only what Details shows:

* chains: other items this one works with (stat boosts, triggers) and the few that clash.
* heroes: for each hero, the abilities this item helps most, one plain line each.
* links (top level): every item pair that works together, with its score, for "Pairs with your build".
* abilities (top level): for each hero ability, the few items it scales with best ("Scales with").
* bundles (top level): per hero, the research's best 3-item set for the whole kit, the gun and each
  ability, with its three biggest gains and its goal in one line ("Buy together" on the Build tab; goals.json).

Usage:
    python tests/build_item_combos.py
Then run python tests/build.py and python tests/check.py.
"""

import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "item-ability-combos" / "output" / "combos.json"
DATA = ROOT / "src" / "data"
OUT = DATA / "item-combos.json"
# One line per "Buy together" set: what the combo is for. Written by hand, for exactly the items listed with it.
GOALS = ROOT / "docs" / "item-ability-combos" / "goals.json"

CHAINS_PER_ITEM = 4      # best "works with" items, clashes are always kept
ABILITIES_PER_HERO = 2   # best abilities per hero for one item
MIN_PAIR_SCORE = 0.1     # below this the change is too small to mention
SCALES_PER_ABILITY = 3   # items in an ability's "Scales with" row
BUNDLE_SIZE = 3          # items in a "Buy together" set
BUNDLE_LINES = 3         # gains shown per set
# Items that help almost every ability (Ballistic Enchantment, Frostbite Charm...) would fill every
# row. Their score is cut by how many abilities they top, so each row says something about that ability.
COMMON_PENALTY = 0.6
# One plain word per kind of gain, from the research's own families.
GAIN = {"Item chain": "", "Clash": "", "Gun": "Gun buff"}


def short(text, ability):
    """Drop the ability name the dialog already shows: 'Siphon Life Radius: 10m → 12m' → 'Radius: 10m → 12m'."""
    text = re.sub(r"\s+", " ", text.strip())
    if text.startswith(ability + ":"):
        text = text[len(ability) + 1:].strip()
    elif text.startswith(ability + " ") and not text.startswith(ability + " heals"):
        text = text[len(ability) + 1:]
    text = re.sub(r" \((?:longer|shorter|same)[^)]*\)", "", text)  # tooltips name the thing, no explaining
    text = re.sub(r"^: ", "", text)
    return text[:1].upper() + text[1:]


def chain_text(text, other, own):
    """'Greater Expansion also boosts Heroic Aura's radius: 35m → 45.5m' → 'boosts radius: 35m → 45.5m'.

    The dialog shows the other item's tile beside the line, so its name and this item's name are dropped."""
    for name, its in ((other, own), (own, other)):
        if text.startswith(name + " "):
            text = re.sub(r"^also ", "", text[len(name) + 1:])
            text = text.replace(its + "'s ", "its " if name == own else "")
            break
    text = re.sub(r", so " + re.escape(own) + r" procs more$", ": more procs", text)
    return text[:1].upper() + text[1:]


def main():
    combos = json.loads(SOURCE.read_text(encoding="utf-8"))
    heroes = json.loads((DATA / "heroes.json").read_text(encoding="utf-8"))
    items = json.loads((DATA / "items.json").read_text(encoding="utf-8"))
    hero_id = {h["name"]: h["id"] for h in heroes}
    ability_id = {(h["name"], a["name"]): a["id"] for h in heroes for a in h["abilities"]}
    item_id = {i["name"]: i["id"] for i in items}
    names_by_id = {i["id"]: i["name"] for i in items}
    names = [entry["n"] for entry in combos["items"]]
    abilities = combos["abilities"]

    chains = defaultdict(list)
    for a, b, score, kind, _confidence, text in combos["chains"]:
        for own, other in ((a, b), (b, a)):
            chains[item_id[names[own]]].append((kind == "anti", score, item_id[names[other]], kind, text))

    shop = {i["id"] for i in items if i["tier"] < 5}  # tier 5 is Street Brawl only
    family = combos["meta"]["family"]

    # "Scales with": best items per ability, common all-rounders discounted.
    per_ability = defaultdict(list)
    for ab, it, score, _imbued, lines in combos["pairs"]:
        if score >= MIN_PAIR_SCORE and item_id.get(names[it]) in shop:
            per_ability[ab].append((score, it, lines))
    tops = defaultdict(int)
    for rows in per_ability.values():
        for _, it, _ in sorted(rows, key=lambda r: -r[0])[:SCALES_PER_ABILITY]:
            tops[it] += 1
    share = {it: n / max(1, len(per_ability)) for it, n in tops.items()}
    scales = defaultdict(dict)
    forced = set()  # (item, hero, ability) that Details must also list under "With <hero>"
    for ab, rows in per_ability.items():
        ability = abilities[ab]
        rows.sort(key=lambda r: -r[0] * (1 - COMMON_PENALTY * share.get(r[1], 0)))
        picked = []
        for score, it, lines in rows[:SCALES_PER_ABILITY]:
            line = max(lines, key=lambda l: (l[4], l[3]))
            word = family.get(line[0], "")
            picked.append([item_id[names[it]], GAIN.get(word, word)])
            forced.add((item_id[names[it]], hero_id[ability["h"]], ability_id[(ability["h"], ability["n"])]))
        scales[hero_id[ability["h"]]][ability_id[(ability["h"], ability["n"])]] = picked

    # "Buy together": the research's best BUNDLE_SIZE set per target, its biggest gains in distinct kinds.
    bundles = defaultdict(list)
    goals, stale = json.loads(GOALS.read_text(encoding="utf-8")), []
    order = {"k": 0, "a": 1, "g": 2}
    for build in sorted(combos["builds"], key=lambda b: (order[b["e"][0]], b["e"])):
        if build["k"] != BUNDLE_SIZE or any(item_id.get(names[i]) not in shop for i in build["items"]):
            continue
        kind = build["e"][0]
        if kind == "a":
            ability = abilities[int(build["e"][1:])]
            hero, target, strip = hero_id[ability["h"]], ability_id[(ability["h"], ability["n"])], ability["n"]
        else:
            hero, target, strip = hero_id[build["e"][2:]], "kit" if kind == "k" else "gun", ""
        seen, gains = set(), []
        for line in sorted(build["lines"], key=lambda l: (-l[3], -l[4])):
            if line[0] in seen:
                continue
            seen.add(line[0])
            text = short(line[2], strip) if strip else re.sub(r"\s+\(longer[^)]*\)", "", line[2])
            text = re.sub(r", so .+ procs more$", ": more procs", text)
            text = re.sub(r"^Each hero hit by .+? gives you (.+)$", r"Each hero hit: \1", text)
            text = re.sub(r"^(Fire rate \+\d+%) \(.*?\)(?:, burst gun keeps about \d+%)?", r"\1", text)
            gains.append(text)
            if len(gains) == BUNDLE_LINES:
                break
        kit = [item_id[names[i]] for i in build["items"]]
        if any(sorted(kit) == sorted(other[1]) for other in bundles[hero]):
            continue  # same three items as the whole-kit set: show it once
        written = goals.get(hero, {}).get(target)
        if not written or written["items"] != sorted(kit):
            stale.append(f"{hero} / {target}: {sorted(kit)} ({'; '.join(gains)})")
            continue
        bundles[hero].append([target, kit, gains, written["goal"]])
    if stale:
        raise SystemExit("Write or update these goals in docs/item-ability-combos/goals.json:\n  " + "\n  ".join(stale))

    # "Pairs with your build": every working pair, both ways, with its score.
    links = sorted({(min(item_id[names[a]], item_id[names[b]]), max(item_id[names[a]], item_id[names[b]])): round(score, 2)
                    for a, b, score, kind, _c, _t in combos["chains"] if kind != "anti" and score > 0}.items())

    by_hero = defaultdict(lambda: defaultdict(list))
    for ab, it, score, _imbued, lines in combos["pairs"]:
        if score < MIN_PAIR_SCORE:
            continue
        ability = abilities[ab]
        # One line per pair: a behaviour change first, then the biggest number.
        line = max(lines, key=lambda l: (l[4], l[3]))
        by_hero[item_id[names[it]]][hero_id[ability["h"]]].append(
            (score, ability_id[(ability["h"], ability["n"])], re.sub(r", so .+ procs more$", ": more procs", short(line[2], ability["n"])), line[4]))

    out = {}
    for key in sorted(set(chains) | set(by_hero)):
        record = {}
        ranked = sorted(chains.get(key, []), key=lambda c: (-c[0], -c[1]))
        clashes = [c for c in ranked if c[0]]
        works = [c for c in ranked if not c[0]][:CHAINS_PER_ITEM]
        seen, rows = set(), []
        for _, _, other, kind, text in clashes + works:
            if (other, text) in seen:
                continue
            seen.add((other, text))
            rows.append([other, "clash" if kind == "anti" else "trigger" if kind == "item_trigger" else "boost",
                         chain_text(text, names_by_id[other], names_by_id[key])])
        if rows:
            record["chains"] = rows
        hero_rows = {}
        for hero, entries in sorted(by_hero.get(key, {}).items()):
            entries.sort(key=lambda e: -e[0])
            keep = [e for i, e in enumerate(entries) if i < ABILITIES_PER_HERO or (key, hero, e[1]) in forced]
            hero_rows[hero] = [[ability, text, behaviour] for _, ability, text, behaviour in keep]
        if hero_rows:
            record["heroes"] = hero_rows
        if record:
            out[key] = record

    snapshot = {
        "source": "docs/item-ability-combos (Deadlock game data via api.deadlock-api.com; stacking rules from deadlock.wiki)",
        "generated": combos["meta"].get("generated", ""),
        "items": out,
        "links": [[a, b, score] for (a, b), score in links if a in shop and b in shop],
        "abilities": {hero: dict(sorted(rows.items())) for hero, rows in sorted(scales.items())},
        "bundles": dict(sorted(bundles.items())),
    }
    OUT.write_text(json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}: {len(out)} items, {OUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
