"""Makes launcher art from assets/glyphs: round badges for the banner (assets/portal)
and flat icons for the menu (assets/ui/nav-*). In-game doors use scripts/make-pictures independently.
python scripts/make-tiles.py      (needs Edge, which turns the icons into pixels)"""
import subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "assets"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
GREEN, ORANGE, PURPLE, YELLOW, BLUE, CREAM = "#5CF2B0", "#FF9A3C", "#B48CFF", "#FFD35C", "#5B9BFF", "#FFEFD7"
# picture: icon, colour of the ring, colour of the icon (None: as it is in the game)
BADGES = {n: (n, c, CREAM) for c, names in {
    GREEN: "warm lane duel doors wave save aim easy orbs backlane missing", ORANGE: "dodge parry trick combo fight escape hard team stay chase hold",
    PURPLE: "move tour farm push urn boss ride", YELLOW: "shop medium items", CREAM: "door back more site match"}.items() for n in names.split()}
BADGES |= {"green": ("orbs", GREEN, GREEN), "orange": ("orbs", ORANGE, ORANGE), "left": ("left", None, None), "middle": ("middle", None, None), "right": ("right", None, None)}
CELL = 400


def icons():
    files = sorted((OUT / "glyphs").iterdir())
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
        page, shot = Path(t) / "p.html", Path(t) / "p.png"
        page.write_text("<body style='margin:0;width:%dpx;line-height:0'>" % (CELL * 6) + "".join(
            f"<img src='{f.as_uri()}' style='width:{CELL}px;height:{CELL}px;object-fit:contain'>" for f in files))
        subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--user-data-dir={t}/e", "--allow-file-access-from-files", "--default-background-color=00000000",
                        f"--window-size={CELL * 6},{CELL * (len(files) // 6 + 2)}", f"--screenshot={shot}", page.as_uri()], check=True, capture_output=True)
        sheet = Image.open(shot).convert("RGBA")
    for i, f in enumerate(files):
        x, y = i % 6 * CELL, i // 6 * CELL
        im = sheet.crop((x, y, x + CELL, y + CELL))
        yield f.stem, im.crop(im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())


def fit(im, w, h):
    k = min(w / im.width, h / im.height)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)


def paste(page, im):
    page.alpha_composite(im, ((page.width - im.width) // 2, (page.height - im.height) // 2))


def tint(im, colour):
    done = ImageChops.multiply(im.convert("RGB"), Image.new("RGB", im.size, colour)).convert("RGBA")
    done.putalpha(im.getchannel("A"))
    return done


def badge(icon, ring, colour):
    page = Image.new("RGBA", (512, 512))
    if ring is None:  # these are round badges in the game already
        paste(page, fit(icon, 440, 440))
        return page
    big = Image.new("RGBA", (1024, 1024))
    d = ImageDraw.Draw(big)
    d.ellipse((20, 20, 1004, 1004), fill="#0B0F0D")
    d.ellipse((40, 40, 984, 984), fill=ring)
    d.ellipse((72, 72, 952, 952), fill="#1B211F")
    d.ellipse((96, 96, 928, 928), outline="#8C7A52", width=5)
    page = big.resize((512, 512), Image.LANCZOS)
    ink = Image.new("RGBA", (512, 512))
    paste(ink, tint(fit(icon, 290, 270), colour))
    shade = Image.new("RGBA", (512, 512), "#000000")
    shade.putalpha(ink.getchannel("A").filter(ImageFilter.GaussianBlur(8)))
    page.alpha_composite(shade)
    page.alpha_composite(ink)
    return page


glyphs = dict(icons())
(OUT / "portal").mkdir(exist_ok=True)
for name, (icon, ring, colour) in BADGES.items():
    if name not in ("site", "match"):  # the links in the menu are no door
        badge(glyphs[icon], ring, colour).save(OUT / "portal" / f"{name}.png")
    # Only its shape: the window fills it with the colour of the words next to it.
    flat = fit(glyphs[icon], 144, 87)
    shape = Image.new("RGBA", flat.size, "white")
    grey = flat.convert("L") if ring and icon != "urn" else Image.new("L", flat.size, 255)  # these have colours of their own
    shape.putalpha(ImageChops.multiply(flat.getchannel("A"), grey))
    shape.save(OUT / "ui" / f"nav-{name}.png")
