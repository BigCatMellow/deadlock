"""Pictures of the starter window, from the art in the `deadlock` repo (Valve's, see README).
python scripts/make-launcher-art.py <docs/wiki/art folder of that repo> <wordmark as png>"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

art, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "assets" / "ui"
SCENES = {"plaza": "startup-splash/city-plaza.png", "gothic": "startup-splash/gothic-city.png", "skyline": "startup-splash/hideout-skyline.png",
          "slums": "startup-splash/haunted-slums.jpg", "square": "startup-splash/times-square.jpg", "amber": "game/environment/amber.jpg",
          "blue": "game/environment/blue.jpg", "hideout": "game/environment/hideout.jpg", "street": "game/environment/street.jpg", "heroes": "game/promotional/library_hero.jpg"}
for name, file in SCENES.items():
    im = Image.open(art / file).convert("RGB")
    h = im.width * 230 // 1060
    top = max(0, min(im.height - h, int(im.height * .45 - h / 2)))
    im = im.crop((0, top, im.width, top + h)).resize((1590, 345), Image.LANCZOS)
    ImageEnhance.Color(im).enhance(.8).save(out / f"scene-{name}.jpg", quality=88)
for name, file in SCENES.items():  # the whole picture, behind the app
    im = Image.open(art / file).convert("RGB")
    w = min(im.width, im.height * 16 // 9); h = w * 9 // 16
    left, top = (im.width - w) // 2, (im.height - h) // 2
    im.crop((left, top, left + w, top + h)).resize((1920, 1080), Image.LANCZOS).save(out / f"full-{name}.jpg", quality=84)
back = Image.open(art / "startup-splash/city-monochrome.png").convert("RGB").resize((1400, 786), Image.LANCZOS)
ImageEnhance.Brightness(back).enhance(.35).save(out / "back.jpg", quality=80)
em = Image.open(art / "startup-splash/deadlock-emblem.png").convert("RGBA"); em.thumbnail((128, 128), Image.LANCZOS); em.save(out / "emblem.png")
word = Image.open(sys.argv[2]).convert("RGBA"); word.crop(word.getbbox()).save(out / "wordmark.png")
