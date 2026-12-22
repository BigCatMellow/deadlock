"""Trace the 176 in-game ability icons (137 px white silhouettes) into crisp SVGs.

The game ships these icons at 137 x 137, which looks soft on the hero page's big
ability cards and on 2x screens. Every icon is a single white shape on transparency,
so its alpha channel traces cleanly: upscale 4x, cut into alpha bands, trace each with potrace.

Usage: python tests/vectorize_ability_icons.py   (needs the `potrace` command)
Writes docs/wiki/art/game/abilities-svg/<hero>/<file>.svg + manifest.json (sha256 of
each SVG and of the PNG it came from). tests/embed_game_art.py prefers these SVGs.
"""
import hashlib, json, re, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "docs/wiki/art/game"
OUT = GAME / "abilities-svg"
SCALE = 4


def potrace_layer(mask_img) -> tuple:
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = Path(tmp) / "in.pbm", Path(tmp) / "out.svg"
        mask_img.save(src)
        subprocess.run(["potrace", str(src), "-s", "-o", str(dst), "-t", "4", "-a", "1.0", "-O", "0.4", "--flat"], check=True)
        svg = dst.read_text()
    tr = re.search(r'<g transform="([^"]+)"', svg)
    paths = re.findall(r'<path d="([^"]+)"', svg)
    return (tr[1] if tr else None), " ".join(" ".join(p.split()) for p in paths)


# Every icon is traced in alpha bands, stacked with opacities chosen so each band shows
# its own average alpha. A single 50% cut lost see-through parts (Baba's Threadsap burst,
# Kelvin's snow globe glass, smoke, glows, motion trails and thin inner lines).
BANDS = (0.12, 0.35, 0.6, 0.85)


def trace(png: Path) -> str:
    im = Image.open(png).convert("RGBA")
    w, h = im.size
    alpha = im.getchannel("A")
    big = alpha.resize((w * SCALE, h * SCALE), Image.LANCZOS)
    cuts = BANDS
    vals = list(alpha.get_flattened_data())
    layers, shown = [], 0.0
    for i, t in enumerate(cuts):
        top = cuts[i + 1] if i + 1 < len(cuts) else 1.01
        band = [v / 255 for v in vals if t * 255 <= v < top * 255]
        if i + 1 == len(cuts):
            want = 1.0
        elif len(band) < 12:
            continue
        else:
            want = sum(band) / len(band)
        if want <= shown:
            continue
        opacity = (want - shown) / (1 - shown)
        shown = want
        mask = big.point(lambda v, c=t * 255: 0 if v >= c else 255, "1")
        tr, d = potrace_layer(mask)
        if d:
            layers.append((tr, d, opacity))
    assert layers, png
    body = "".join(f'<path transform="{tr}" fill="#fff"' + (f' fill-opacity="{o:.2f}"' if o < 0.995 else "") + f' d="{d}"/>'
                   for tr, d, o in layers)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w * SCALE} {h * SCALE}" width="{w}" height="{h}">'
            f'{body}</svg>\n')


def main():
    manifest = json.loads((GAME / "manifest.json").read_text(encoding="utf-8"))
    out = []
    for asset in manifest["assets"]:
        if asset["category"] != "ability":
            continue
        png = ROOT / asset["path"]
        rel = png.relative_to(GAME / "abilities").with_suffix(".svg")
        dest = OUT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        svg = trace(png).encode("utf-8")
        dest.write_bytes(svg)
        out.append({"key": asset["key"], "hero": asset["hero"], "name": asset["name"],
                    "path": dest.relative_to(ROOT).as_posix(), "traced_from": asset["path"],
                    "traced_from_sha256": asset["sha256"], "source": asset["source"], "credit": asset["credit"],
                    "permission_basis": asset["permission_basis"], "method": "alpha x4 Lanczos, potrace -t 4 -a 1.0 -O 0.4; stacked alpha bands " + str(BANDS),
                    "bytes": len(svg), "sha256": hashlib.sha256(svg).hexdigest()})
    (OUT / "manifest.json").write_text(json.dumps({"assets": out}, indent=1) + "\n", encoding="utf-8")
    print(len(out), "icons traced,", sum(a["bytes"] for a in out) // 1024, "KB")


if __name__ == "__main__":
    sys.exit(main())
