"""Derive the startup splash's web copies from the collected originals.

Reads manifest.json (hash-verified originals) and writes web/ plus web/manifest.json:
city backgrounds downsized to at most 1920 px wide WebP, the emblem as a 480 px WebP with
its transparency, and the wordmark SVG recoloured to the splash's cream ink. Run from the
repository root:  python docs/wiki/art/startup-splash/make_web.py
"""
import hashlib
import json
import re
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
OUT = HERE / "web"
# Splash backgrounds: illustrated city scenes without UI text. Key suffix -> original file.
BACKGROUNDS = {
    "gothic": "gothic-city.png",
    "slums": "haunted-slums.jpg",
    "skyline": "hideout-skyline.png",
    "times-square": "times-square.jpg",
    "plaza": "city-plaza.png",
    "monochrome": "city-monochrome.png",
}
INK = "#f2ede2"


def original(name, assets):
    a = assets[name]
    path = ROOT / a["path"]
    raw = path.read_bytes()
    assert len(raw) == a["bytes"] and hashlib.sha256(raw).hexdigest() == a["sha256"], name
    return path, a


def record(key, path, src, label):
    raw = path.read_bytes()
    return {
        "key": key, "label": label, "path": path.relative_to(ROOT).as_posix(),
        "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
        "derived_from": src["path"], "source": src["source"], "credit": src["credit"], "permission": src["permission"],
    }


def main():
    assets = {a["name"]: a for a in json.loads((HERE / "manifest.json").read_text(encoding="utf-8"))["assets"]}
    OUT.mkdir(exist_ok=True)
    out = []
    for suffix, name in BACKGROUNDS.items():
        path, src = original(name, assets)
        im = Image.open(path).convert("RGB")
        if im.width > 1920:
            im = im.resize((1920, round(im.height * 1920 / im.width)), Image.LANCZOS)
        dest = OUT / f"bg-{suffix}.webp"
        im.save(dest, "WEBP", quality=72, method=6)
        out.append(record("splash-bg:" + suffix, dest, src, src["label"] + f" ({im.width}x{im.height} web copy)"))
    path, src = original("deadlock-emblem.png", assets)
    im = Image.open(path).convert("RGBA")
    im = im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS)
    dest = OUT / "emblem.webp"
    im.save(dest, "WEBP", quality=90, method=6)
    out.append(record("splash-emblem", dest, src, "Deadlock emblem (480 px web copy)"))
    path, src = original("deadlock-wordmark.svg", assets)
    text = path.read_text(encoding="utf-8")
    text = re.sub(r"<!--.*?-->\s*", "", text, flags=re.S)
    text = text.replace("#4d4f52", INK)
    assert INK in text and "#4d4f52" not in text
    dest = OUT / "wordmark.svg"
    dest.write_text(text, encoding="utf-8")
    out.append(record("splash-wordmark", dest, src, "Deadlock wordmark, recoloured cream"))
    (OUT / "manifest.json").write_text(json.dumps({"assets": out}, indent=2) + "\n", encoding="utf-8")
    for a in out:
        print(f"{a['key']:24} {a['bytes']:>8}  {a['path']}")


if __name__ == "__main__":
    main()
