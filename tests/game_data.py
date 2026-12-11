"""Read the game snapshot and generate the data block used by all app builds."""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src" / "data"
DATA_BLOCK = re.compile(r'(<script id="data" type="application/json">).*?(</script>)', re.S)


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


def load():
    heroes, _ = read_records("heroes", "id")
    items, names = read_records("items", "name")
    for item in items:
        context = f"items.json: {item['name']}"
        if not text_fields(item, ("effect", "url", "tags")):
            raise ValueError(f"{context}: expected effect, url, and tags text")
        if item.get("color") not in ("Orange", "Green", "Purple"):
            raise ValueError(f"{context}: invalid item color")
        if type(item.get("tier")) is not int or item["tier"] not in range(1, 6):
            raise ValueError(f"{context}: tier must be an integer from 1 to 5")
    for hero in heroes:
        context = f"heroes.json: {hero['id']}"
        if not text_fields(hero, ("name", "weapon", "weaponClass")):
            raise ValueError(f"{context}: expected name, weapon, and weaponClass text")
        abilities = hero.get("abilities")
        if not isinstance(abilities, list) or not abilities or not all(
            text_fields(ability, ("name", "effect")) for ability in abilities
        ):
            raise ValueError(f"{context}: expected abilities with a name and effect")
        stages = hero.get("stages")
        if not isinstance(stages, list) or not stages:
            raise ValueError(f"{context}: expected a list of build stages")
        for stage in stages:
            if not text_fields(stage, ("label",)) or not isinstance(stage.get("items"), list):
                raise ValueError(f"{context}: expected a label and item list in each build stage")
            for item in stage["items"]:
                if not isinstance(item, str) or item not in names:
                    raise ValueError(f"{context}: {stage['label']} references unknown item {item!r}")
    return {"heroes": heroes, "items": items}


def render(html):
    data = json.dumps(load(), ensure_ascii=False).replace("</", r"<\/")
    result, count = DATA_BLOCK.subn(lambda match: match[1] + data + match[2], html)
    if count != 1:
        raise ValueError(f"Expected one game data block in src/index.html, found {count}")
    return result
