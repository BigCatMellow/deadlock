"""Read the game snapshot and generate the data block used by all app builds."""

import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src" / "data"
DATA_BLOCK = re.compile(r'(<script id="data" type="application/json">).*?(</script>)', re.S)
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
    return {"heroes": heroes, "items": items}


def render(html, snapshot=None):
    snapshot = load() if snapshot is None else snapshot
    names = {item["id"]: item["name"] for item in snapshot["items"]}
    # Existing display and scoring code consume names. Resolve stage IDs at build time.
    heroes = [
        {**hero, "stages": [{**stage, "items": [names[key] for key in stage["items"]]} for stage in hero["stages"]]}
        for hero in snapshot["heroes"]
    ]
    data = json.dumps({**snapshot, "heroes": heroes}, ensure_ascii=False).replace("</", r"<\/")
    result, count = DATA_BLOCK.subn(lambda match: match[1] + data + match[2], html)
    if count != 1:
        raise ValueError(f"Expected one game data block in src/index.html, found {count}")
    return result
