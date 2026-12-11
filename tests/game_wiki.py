"""Render factual Wiki tables while leaving the surrounding guide prose intact."""

from pathlib import Path
import re

WIKI = Path(__file__).resolve().parents[1] / "docs" / "wiki"
MARKER = "game-data-reference"
START = f"<!-- {MARKER}:start -->"
END = f"<!-- {MARKER}:end -->"
BLOCK = re.compile(re.escape(START) + r"\n.*?\n" + re.escape(END), re.S)


def cell(value):
    return str(value).replace("|", r"\|").replace("\n", " ")


def sentence(value):
    """One consistent style: every generated description ends with a full stop."""
    text = cell(value).strip()
    return text if text.endswith((".", "!", "?")) else text + "."


def ability_table(hero):
    yield "| Ability | Function |"
    yield "|---|---|"
    for slot, ability in enumerate(hero["abilities"], 1):
        yield f"| {slot} — {cell(ability['name'])} | {sentence(ability['effect'])} |"


def item_table(items):
    yield "| Item | Color | Tier | General effect |"
    yield "|---|---|---|---|"
    for item in sorted(items, key=lambda item: (item["color"], item["tier"], item["name"].casefold())):
        label = f"[{cell(item['name'])}]({item['url']})"
        effect = sentence(item["effect"])
        if "stats" in item:
            stats = "; ".join(f"{cell(label)} {cell(value)}" for value, label in item["stats"])
            effect += f" Default stats ({item['statsVerifiedOn']}): {stats}."
        yield f"| {label} | {item['color']} | {item['tier']} | {effect} |"


def render_pages(snapshot):
    hero_pages = {path.stem.removeprefix("Gameplay-Hero-").lower(): path for path in WIKI.glob("Gameplay-Hero-*.md")}
    for hero in snapshot["heroes"]:
        key = {"mo-krill": "mo-and-krill"}.get(hero["id"], hero["id"])
        # New heroes may precede the authored Wiki page.
        if key in hero_pages:
            yield from render_page(hero_pages[key], ability_table(hero))
    yield from render_page(WIKI / "Gameplay-20-Item-reference.md", item_table(snapshot["items"]))


def render_page(path, rows):
    source = path.read_text(encoding="utf-8")
    block = "\n".join([START, *rows, END])
    rendered, count = BLOCK.subn(lambda _: block, source)
    if count != 1:
        raise ValueError(f"{path.name}: expected one generated reference block, found {count}")
    if rendered != source:
        yield path, rendered
