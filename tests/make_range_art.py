"""Paper-target pictures for aim-coach: small copies of the reviewed full-body figures.

Run from the repository root: python tests/make_range_art.py
"""
from pathlib import Path
from PIL import Image

SRC, OUT = Path("docs/wiki/art/hero-fullbody"), Path("aim-coach/assets/range")
# aim-coach (API) id -> full-body file. Upright poses only (no Drifter or Lash): the head has to sit above the body,
# because the trainer's hit areas are a head circle straight above a body capsule.
HEROES = {
    "atlas": "abrams", "bebop": "bebop", "nano": "calico", "unicorn": "celeste",
    "dynamo": "dynamo", "necro": "graves", "orion": "grey-talon", "haze": "haze", "astro": "holliday",
    "kelvin": "kelvin", "ghost": "lady-geist", "vampirebat": "mina", "mirage": "mirage",
    "nurse": "nurse-harrow", "bookworm": "paige", "chrono": "paradox", "synth": "pocket", "gigawatt": "seven",
    "magician": "sinclair", "chessmaster": "solomon", "priest": "venator", "frank": "victor",
    "viscous": "viscous", "warden": "warden", "wraith": "wraith", "yamato": "yamato",
}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for hero, name in HEROES.items():
        im = Image.open(SRC / f"{name}.webp").convert("RGBA")
        im = im.resize((round(im.width * 640 / im.height), 640), Image.LANCZOS)
        im.save(OUT / f"{hero}.webp", quality=82, method=6)
    print(len(HEROES), "pictures,", sum(f.stat().st_size for f in OUT.glob("*.webp")) // 1000, "KB")
