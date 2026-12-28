"""What the app shows when you pick a hero: picture, backdrop, name lettering and voice lines, from the `deadlock` repo (Valve's, for this PC only).
python scripts/make-hero-art.py <docs/wiki/art folder of that repo>"""
import csv, re, shutil, sys
from pathlib import Path
from PIL import Image

wiki, root = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
art, voices = wiki / "hero-renders", wiki.parents[2] / "src" / "audio"
out, scenes, names, lines = (root / "assets" / d for d in ("hero-art", "hero-scene", "hero-names", "hero-voice"))
for d in (out, scenes, names, lines): d.mkdir(exist_ok=True)
missing = []
for hero, name in csv.reader(open(root / "assets" / "heroes.csv", encoding="utf-8-sig")):
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    spots = (slug, "the-" + slug, slug.replace("the-", ""), slug.replace("-and-", "-"))
    for d in spots:
        if (p := wiki / "hero-intros" / d / "intro-background.webp").exists():
            im = Image.open(p).convert("RGBA"); im.thumbnail((1500, 900), Image.LANCZOS); im.save(scenes / f"{hero}.webp", quality=80); break
    else: missing.append(name + " (backdrop)")
    for d in spots:
        if (p := wiki / "hero-wordmarks" / d / "name.svg").exists(): shutil.copy(p, names / f"{hero}.svg"); break
    else: missing.append(name + " (lettering)")
    said = sorted(voices.glob(f"{hero.lower()}_*_select_*.mp3"))[:3]
    if len(said) < 3: missing.append(name + " (voice)")
    for i, p in enumerate(said, 1): shutil.copy(p, lines / f"{hero}-{i}.mp3")
    pics = [p for d in spots for p in sorted((art / d).glob("*")) if p.suffix in (".png", ".webp")]
    if not pics: missing.append(name); continue
    im = Image.open(max(pics, key=lambda p: p.stat().st_size)).convert("RGBA")
    im = im.crop(im.getbbox()); im.thumbnail((1100, 1000), Image.LANCZOS); im.save(out / f"{hero}.webp", quality=82)
print("without a picture:", ", ".join(missing) or "none")
