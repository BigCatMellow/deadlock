"""Makes the hero pictures for the picker from the minimap icons in the deadlock repo (they already have a black outline).
Only trims the empty edge and centres them, so all heroes show at the same size.
Run again after adding a hero to assets/heroes.csv:  python scripts/make-icons.py"""
import csv
import re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT.parent / "deadlock/docs/wiki/art/game/heroes"
SIZE = 256


def save_ico(png, ico):
    data = png.read_bytes()
    head = bytes([0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 32, 0])
    ico.write_bytes(head + len(data).to_bytes(4, "little") + (22).to_bytes(4, "little") + data)


for hero_id, name in csv.reader(open(ROOT / "assets/heroes.csv", encoding="utf-8-sig")):
    slug = re.sub(r"[^a-z]+", "-", name.lower()).strip("-")
    icon = Image.open(ART / slug / "icon.png").convert("RGBA")
    icon = icon.crop(icon.getchannel("A").point(lambda a: 255 if a > 10 else 0).getbbox())
    scale = (SIZE - 4) / max(icon.size)
    icon = icon.resize([round(s * scale) for s in icon.size], Image.LANCZOS)
    page = Image.new("RGBA", (SIZE, SIZE))
    page.paste(icon, ((SIZE - icon.width) // 2, (SIZE - icon.height) // 2))
    page.save(ROOT / f"assets/heroes/{hero_id}.png")

save_ico(ROOT / "assets/heroes/Haze.png", ROOT / "assets/practice.ico")  # the desktop shortcut
