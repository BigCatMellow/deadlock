"""Read the game snapshot and generate the data block used by all app builds."""

import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src" / "data"
DATA_BLOCK = re.compile(r'(<script id="data" type="application/json">).*?(</script>)', re.S)
COMBOS_BLOCK = re.compile(r'(<script id="item-combos" type="application/json">).*?(</script>)', re.S)
ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def read_records(name, key):
    path = SOURCE / f"{name}.json"
    try:
        records = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise ValueError(f"{path.name}: {error}") from error
    if not isinstance(records, list) or not records:
        raise ValueError(f"{path.name}: expected a nonempty list of records")
    seen = set()
    for number, record in enumerate(records, 1):
        value = record.get(key) if isinstance(record, dict) else None
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{path.name}: record {number} needs a {key}")
        if value in seen:
            raise ValueError(f"{path.name}: duplicate {key} {value!r}")
        seen.add(value)
    return records, seen


def text_fields(record, fields):
    return isinstance(record, dict) and all(
        isinstance(record.get(field), str) and record[field].strip() for field in fields
    )


def validate_item_stats(item, context):
    if "stats" not in item and "statsVerifiedOn" not in item:
        return
    stats = item.get("stats")
    if not isinstance(stats, list) or not stats or not all(
        isinstance(pair, list) and len(pair) == 2
        and all(isinstance(text, str) and text.strip() for text in pair)
        for pair in stats
    ):
        raise ValueError(f"{context}: stats must contain value and label pairs")
    verified = item.get("statsVerifiedOn", "")
    try:
        parsed = date.fromisoformat(verified)
    except (TypeError, ValueError):
        parsed = None
    if parsed is None or parsed.isoformat() != verified:
        raise ValueError(f"{context}: statsVerifiedOn must be a date in YYYY-MM-DD format")


def item_key(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def validate_items(items, ids):
    references = {}
    components = {}
    for item in items:
        key = item["id"]
        context = f"items.json: {key}"
        if not ID.fullmatch(key) or not text_fields(item, ("name", "effect", "url", "tags")):
            raise ValueError(f"{context}: expected a stable ID and name, effect, url, and tags text")
        aliases = item.get("aliases", [])
        if not isinstance(aliases, list) or not all(isinstance(name, str) and item_key(name) for name in aliases):
            raise ValueError(f"{context}: aliases must be former item names")
        for name in [key, item["name"], *aliases]:
            ref = item_key(name)
            if not ref or references.setdefault(ref, key) != key:
                raise ValueError(f"{context}: ambiguous item name or alias {name!r}")
        parts = item.get("components", [])
        if not isinstance(parts, list) or not all(isinstance(part, str) and part in ids for part in parts):
            raise ValueError(f"{context}: components must be known item IDs")
        if len(parts) != len(set(parts)):
            raise ValueError(f"{context}: duplicate components")
        components[key] = parts
        if item.get("color") not in ("Orange", "Green", "Purple"):
            raise ValueError(f"{context}: invalid item color")
        if type(item.get("tier")) is not int or item["tier"] not in range(1, 6):
            raise ValueError(f"{context}: tier must be an integer from 1 to 5")
        validate_item_stats(item, context)

    checked = set()

    def visit(key, path):
        if key in path:
            raise ValueError(f"items.json: cyclic upgrade path {' -> '.join([*path, key])}")
        if key not in checked:
            for part in components[key]:
                visit(part, [*path, key])
            checked.add(key)

    for key in components:
        visit(key, [])


def load():
    heroes, _ = read_records("heroes", "id")
    items, ids = read_records("items", "id")
    validate_items(items, ids)
    for hero in heroes:
        context = f"heroes.json: {hero['id']}"
        if not text_fields(hero, ("name", "weapon", "weaponClass")):
            raise ValueError(f"{context}: expected name, weapon, and weaponClass text")
        abilities = hero.get("abilities")
        if not isinstance(abilities, list) or not abilities or not all(
            text_fields(ability, ("id", "name", "effect")) and ID.fullmatch(ability["id"]) for ability in abilities
        ):
            raise ValueError(f"{context}: expected abilities with an ID, name, and effect")
        if len({ability["id"] for ability in abilities}) != len(abilities):
            raise ValueError(f"{context}: duplicate ability ID")
        stages = hero.get("stages")
        if not isinstance(stages, list) or not stages:
            raise ValueError(f"{context}: expected a list of build stages")
        for stage in stages:
            if not text_fields(stage, ("label",)) or not isinstance(stage.get("items"), list):
                raise ValueError(f"{context}: expected a label and item list in each build stage")
            for item in stage["items"]:
                if not isinstance(item, str) or item not in ids:
                    raise ValueError(f"{context}: {stage['label']} references unknown item {item!r}")
    meta = load_meta_builds({hero["id"] for hero in heroes}, ids)
    attach_item_details(items, ids)
    combos = load_item_combos(ids, heroes)
    attach_ability_upgrades(heroes)
    attach_hero_tags(heroes)
    attach_versus(heroes, ids)
    insights = attach_game_insights(heroes, items)
    return {"heroes": heroes, "items": items, **({"metaBuilds": meta} if meta else {}), **({"insights": insights} if insights else {}),
            **({"itemCombos": combos} if combos else {})}


def attach_item_details(items, item_ids):
    """Optional snapshot of in-game item numbers (tests/fetch_item_details.py), shown by Details."""
    path = SOURCE / "item-details.json"
    if not path.exists():
        return
    snapshot = json.loads(path.read_text(encoding="utf-8"))
    found = snapshot.get("items", {})
    unknown = sorted(set(found) - item_ids)
    if unknown:
        raise ValueError(f"item-details.json: unknown items {unknown}")
    for item in items:
        record = found.get(item["id"])
        if not record:
            continue
        for section in record.get("sections", []):
            if section.get("kind") not in ("innate", "passive", "active"):
                raise ValueError(f"item-details.json: {item['id']}: unknown section {section.get('kind')!r}")
            for row in section.get("stats", []):
                if not isinstance(row, list) or len(row) not in (2, 3) or not all(isinstance(t, str) and t for t in row):
                    raise ValueError(f"item-details.json: {item['id']}: stats must be [value, label(, scaling)]")
        item["details"] = {"sections": record["sections"], "fetchedOn": snapshot.get("fetchedOn", "")}


def load_item_combos(item_ids, heroes):
    """Optional combo notes from the item x ability research (tests/build_item_combos.py), shown by Details.

    Kept out of the main data block: the page carries them in their own block (#item-combos), which the
    hosted web build moves into a separate file so the page stays light."""
    path = SOURCE / "item-combos.json"
    if not path.exists():
        return None
    snapshot = json.loads(path.read_text(encoding="utf-8"))
    found = snapshot.get("items", {})
    abilities = {hero["id"]: {a["id"] for a in hero["abilities"]} for hero in heroes}
    unknown = sorted(set(found) - item_ids)
    if unknown:
        raise ValueError(f"item-combos.json: unknown items {unknown}")
    for item_id, record in found.items():
        for other, kind, text in record.get("chains", []):
            if other not in item_ids or kind not in ("boost", "trigger", "clash") or not text:
                raise ValueError(f"item-combos.json: {item_id}: bad chain {other!r}")
        for hero_id, rows in record.get("heroes", {}).items():
            if hero_id not in abilities or any(row[0] not in abilities[hero_id] or not row[1] for row in rows):
                raise ValueError(f"item-combos.json: {item_id}: unknown hero or ability under {hero_id!r}")
    links = snapshot.get("links", [])
    for a, b, score in links:
        if a not in item_ids or b not in item_ids or not isinstance(score, (int, float)):
            raise ValueError(f"item-combos.json: bad link {a!r} {b!r}")
    scales = snapshot.get("abilities", {})
    for hero_id, rows in scales.items():
        for ability_id, picks in rows.items():
            if hero_id not in abilities or ability_id not in abilities[hero_id] or any(p[0] not in item_ids for p in picks):
                raise ValueError(f"item-combos.json: abilities: bad entry {hero_id}/{ability_id}")
    bundles = snapshot.get("bundles", {})
    for hero_id, rows in bundles.items():
        for target, kit, gains, goal in rows:
            if hero_id not in abilities or (target not in ("kit", "gun") and target not in abilities[hero_id]) \
                    or any(i not in item_ids for i in kit) or not gains or not goal:
                raise ValueError(f"item-combos.json: bundles: bad entry {hero_id}/{target}")
    return {"items": found, "links": links, "abilities": scales, "bundles": bundles}


def attach_ability_upgrades(heroes):
    """Optional snapshot of in-game ability upgrade text (tests/fetch_ability_upgrades.py), shown on Abilities."""
    path = SOURCE / "ability-upgrades.json"
    if not path.exists():
        return
    found = json.loads(path.read_text(encoding="utf-8")).get("heroes", {})
    known = {hero["id"]: hero for hero in heroes}
    unknown = sorted(set(found) - set(known))
    if unknown:
        raise ValueError(f"ability-upgrades.json: unknown heroes {unknown}")
    for hero_id, abilities in found.items():
        by_id = {ability["id"]: ability for ability in known[hero_id]["abilities"]}
        for ability_id, tiers in abilities.items():
            if ability_id not in by_id:
                raise ValueError(f"ability-upgrades.json: {hero_id}: unknown ability {ability_id!r}")
            if not isinstance(tiers, list) or len(tiers) != 3 or not all(isinstance(t, str) and t for t in tiers):
                raise ValueError(f"ability-upgrades.json: {hero_id}/{ability_id}: expected three upgrade texts")
            by_id[ability_id]["upgrades"] = tiers


def attach_hero_tags(heroes):
    """Optional snapshot of the in-game splash role tags and hero accent colour (tests/fetch_hero_tags.py).

    Stored as gameTags/accent so the app's own descriptive tags (used by filters) stay as they are."""
    path = SOURCE / "hero-tags.json"
    if not path.exists():
        return
    found = json.loads(path.read_text(encoding="utf-8")).get("heroes", {})
    known = {hero["id"]: hero for hero in heroes}
    unknown = sorted(set(found) - set(known))
    if unknown:
        raise ValueError(f"hero-tags.json: unknown heroes {unknown}")
    for hero_id, record in found.items():
        tags, color = record.get("tags", []), record.get("color")
        if not isinstance(tags, list) or not all(isinstance(t, str) and t.strip() for t in tags):
            raise ValueError(f"hero-tags.json: {hero_id}: tags must be text")
        if color is not None and not re.fullmatch(r"#[0-9a-fA-F]{6}", str(color)):
            raise ValueError(f"hero-tags.json: {hero_id}: color must be #rrggbb")
        if tags:
            known[hero_id]["gameTags"] = tags
        if color:
            known[hero_id]["accent"] = color.lower()


def attach_versus(heroes, item_ids):
    """How to play against each hero (src/data/versus.json, docs/versus.md), stored as hero["versus"]."""
    found = json.loads((SOURCE / "versus.json").read_text(encoding="utf-8")).get("heroes", {})
    known = {hero["id"]: hero for hero in heroes}
    if set(found) != set(known):
        raise ValueError(f"versus.json: heroes differ from heroes.json: {sorted(set(found) ^ set(known))}")
    for hero_id, record in found.items():
        context, abilities = f"versus.json: {hero_id}", {a["id"] for a in known[hero_id]["abilities"]}
        if not text_fields(record, ("plan",)) or len(record["plan"]) > 62:
            raise ValueError(f"{context}: plan must be one short line")
        for field, ids in (("watch", abilities), ("items", item_ids)):
            rows = record.get(field)
            if not isinstance(rows, list) or len(rows) != 2:
                raise ValueError(f"{context}: {field} needs two rows")
            for row in rows:
                if len(row) != 2 or row[0] not in ids or not row[1].strip() or len(row[1]) > 62:
                    raise ValueError(f"{context}: bad {field} row {row!r}")
        known[hero_id]["versus"] = {key: record[key] for key in ("plan", "watch", "items")}


def attach_game_insights(heroes, items):
    """Optional snapshot of match-data coaching facts (tests/fetch_game_insights.py).

    Each hero gets abilityOrder {max, path}, each item timing {buyMin, soldBy?}; the soul curve and
    phase names are returned for the page (Build planner phase marks)."""
    path = SOURCE / "game-insights.json"
    if not path.exists():
        return None
    snap = json.loads(path.read_text(encoding="utf-8"))
    known = {hero["id"]: hero for hero in heroes}
    for hero_id, order in snap.get("abilityOrder", {}).items():
        if hero_id not in known:
            raise ValueError(f"game-insights.json: unknown hero {hero_id!r}")
        ids = {a["id"] for a in known[hero_id]["abilities"]}
        if not set(order.get("max", [])) <= ids or not set(order.get("path", [])) <= ids:
            raise ValueError(f"game-insights.json: {hero_id}: unknown ability in order")
        known[hero_id]["abilityOrder"] = {"max": order["max"], "path": order["path"]}
    by_id = {item["id"]: item for item in items}
    for item_id, timing in snap.get("itemTiming", {}).items():
        if item_id not in by_id:
            raise ValueError(f"game-insights.json: unknown item {item_id!r}")
        if not isinstance(timing.get("buyMin"), int):
            raise ValueError(f"game-insights.json: {item_id}: buyMin must be a whole minute")
        by_id[item_id]["timing"] = {k: v for k, v in timing.items() if k in ("buyMin", "soldBy")}
    curve = snap.get("soulCurve", [])
    if any(not isinstance(p, list) or len(p) != 2 for p in curve):
        raise ValueError("game-insights.json: soulCurve must be [minute, souls] pairs")
    return {"fetchedOn": snap.get("fetchedOn", ""), "source": snap.get("source", ""),
            "phases": snap.get("phases", []), "soulCurve": curve}


def load_meta_builds(hero_ids, item_ids):
    """Optional snapshot of popular in-game published builds (tests/fetch_meta_builds.py)."""
    path = SOURCE / "meta-builds.json"
    if not path.exists():
        return None
    meta = json.loads(path.read_text(encoding="utf-8"))
    for build in meta.get("builds", []):
        context = f"meta-builds.json: {build.get('hero')} {build.get('buildId')}"
        if build.get("hero") not in hero_ids:
            raise ValueError(f"{context}: unknown hero")
        if not text_fields(build, ("name", "updated")) or not isinstance(build.get("items"), list) or not build["items"]:
            raise ValueError(f"{context}: expected a name, updated date and items")
        unknown = [key for key in build["items"] if key not in item_ids]
        if unknown:
            raise ValueError(f"{context}: unknown items {unknown}")
    return meta


def render(html, snapshot=None):
    snapshot = load() if snapshot is None else snapshot
    names = {item["id"]: item["name"] for item in snapshot["items"]}
    # Existing display and scoring code consume names. Resolve stage IDs at build time.
    heroes = [
        {**hero, "stages": [{**stage, "items": [names[key] for key in stage["items"]]} for stage in hero["stages"]]}
        for hero in snapshot["heroes"]
    ]
    extra = {}
    if snapshot.get("metaBuilds"):
        meta = snapshot["metaBuilds"]
        # Section sizes stay in the snapshot file only; the page does not use them yet.
        extra["metaBuilds"] = {**meta, "builds": [{
            **{k: v for k, v in b.items() if k != "sections"}, "items": [names[key] for key in b["items"]],
            **({"notes": {names[k]: v for k, v in b["notes"].items()}} if b.get("notes") else {}),
        } for b in meta["builds"]]}
    main = {k: v for k, v in snapshot.items() if k != "itemCombos"}
    data = json.dumps({**main, "heroes": heroes, **extra}, ensure_ascii=False).replace("</", r"<\/")
    result, count = DATA_BLOCK.subn(lambda match: match[1] + data + match[2], html)
    if count != 1:
        raise ValueError(f"Expected one game data block in src/index.html, found {count}")
    combos = json.dumps(snapshot.get("itemCombos", {}), ensure_ascii=False, separators=(",", ":")).replace("</", r"<\/")
    result, count = COMBOS_BLOCK.subn(lambda match: match[1] + combos + match[2], result)
    if count != 1:
        raise ValueError(f"Expected one item combos block in src/index.html, found {count}")
    return result
