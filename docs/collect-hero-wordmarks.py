#!/usr/bin/env python3
"""Collect original hero lettering and transparent, tightly cropped derivatives."""
import argparse
import hashlib
import importlib.util
import io
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/wiki/art/hero-wordmarks"
POLICY = "https://store.steampowered.com/subscriber_agreement/#2"


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def verify():
    manifest = json.loads((OUT / "manifest.json").read_text())
    roster = json.loads((ROOT / "docs/hero-render-sources.json").read_text())["heroes"]
    assert len(manifest["heroes"]) == len(roster) == 44
    assert {h["id"] for h in manifest["heroes"]} == {h["id"] for h in roster}
    hashes = set()
    for hero in manifest["heroes"]:
        assert hero["source"] and hero["credit"] and hero["permission_basis"]
        for kind, asset in hero["files"].items():
            path = ROOT / asset["path"]
            raw = path.read_bytes()
            assert digest(raw) == asset["sha256"] and len(raw) == asset["bytes"], path
            if kind == "svg":
                assert digest(raw) == hero["source_sha256"]
                continue
            with Image.open(path) as im:
                im.load()
                assert list(im.size) == asset["dimensions"], path
                assert im.mode == "RGBA" and im.getchannel("A").getextrema() == (0, 255), path
                assert im.getchannel("A").getbbox() == (0, 0, *im.size), path
                if kind == "png":
                    assert asset["sha256"] not in hashes, path
                    hashes.add(asset["sha256"])
                elif kind == "webp":
                    with Image.open(ROOT / hero["files"]["png"]["path"]) as png:
                        # WebP can discard RGB in fully transparent pixels.
                        assert im.getchannel("A").tobytes() == png.getchannel("A").tobytes()
                        for bg in ("black", "white"):
                            a = Image.new("RGBA", im.size, bg)
                            b = a.copy()
                            a.alpha_composite(im); b.alpha_composite(png)
                            assert a.tobytes() == b.tobytes(), path
    print("PASS: 44 unique names, source attribution, hashes, transparent cropped PNGs and lossless WebPs")


def main():
    spec = importlib.util.spec_from_file_location("base", Path(__file__).with_name("collect-hero-intros.py"))
    base = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(base)
    import cairosvg
    from defusedxml import ElementTree

    targets = json.loads((ROOT / "docs/hero-render-sources.json").read_text())["heroes"]
    metadata_url = base.API + "heroes?language=english&only_active=true"
    rows = json.loads(base.get(metadata_url, 80 * 1024 * 1024))
    records = []
    OUT.mkdir(parents=True, exist_ok=True)
    for hero in targets:
        matches = [r for r in rows if base.norm(r.get("display_name") or r.get("name")) == base.norm(hero["name"])]
        assert len(matches) == 1, (hero["name"], "No unique source hero")
        images = matches[0].get("images") or {}
        url = images.get("name_image") or images.get("name_image_webp")
        assert url and base.allowed(url), hero["name"]
        raw = base.get(url, 2 * 1024 * 1024)
        folder = OUT / hero["id"]
        folder.mkdir(exist_ok=True)
        files = {}

        def record(kind, path, dimensions=None):
            data = path.read_bytes()
            files[kind] = {"path": path.relative_to(ROOT).as_posix(), "bytes": len(data), "sha256": digest(data)}
            if dimensions:
                files[kind]["dimensions"] = list(dimensions)

        is_svg = url.lower().endswith(".svg") or b"<svg" in raw[:4096]
        if is_svg:
            root = ElementTree.fromstring(raw)
            assert root.tag.rsplit("}", 1)[-1] == "svg"
            for node in root.iter():
                assert node.tag.rsplit("}", 1)[-1] not in {"script", "foreignObject", "image", "style", "text"}
                for key, value in node.attrib.items():
                    assert not key.lower().startswith("on")
                    if key.rsplit("}", 1)[-1] == "href":
                        assert value.startswith("#")
                    assert not re.search(r"@import|url\s*\(\s*['\"]?(?!#)[^)]", value, re.I)
            svg = folder / "name.svg"
            svg.write_bytes(raw)
            record("svg", svg)
            raster = cairosvg.svg2png(bytestring=raw, output_width=2400, unsafe=False)
        else:
            raster = raw
        with Image.open(io.BytesIO(raster)) as image:
            image.load()
            image = image.convert("RGBA")
            original_size = list(image.size)
            alpha = image.getchannel("A")
            assert alpha.getextrema() == (0, 255), hero["name"]
            box = alpha.getbbox()
            assert box
            image = image.crop(box)
            png = folder / "name.png"
            webp = folder / "name.webp"
            image.save(png, optimize=True)
            image.save(webp, "WEBP", lossless=True, method=6)
            record("png", png, image.size)
            record("webp", webp, image.size)
        records.append({**hero, "source": url, "source_sha256": digest(raw), "metadata_source": metadata_url,
                        "source_field": "name_image" if images.get("name_image") else "name_image_webp",
                        "credit": "Valve Corporation", "permission_basis": POLICY, "files": files,
                        "raster_canvas": original_size, "crop_box": list(box), "visual_review": "deferred"})
        print(hero["name"], sorted(files), files["png"]["dimensions"], flush=True)
    (OUT / "manifest.json").write_text(json.dumps({"expected": 44, "acquired": len(records), "heroes": records,
        "activation": False, "note": "Original lettering; transparent derivatives. SVGs preserve original canvas; raster files trim transparent margins."}, indent=2) + "\n")
    verify()
    sheet = Image.new("RGB", (1600, 11 * 135), "#25282b")
    draw = ImageDraw.Draw(sheet)
    for i, hero in enumerate(records):
        x, y = i % 4 * 400, i // 4 * 135
        with Image.open(ROOT / hero["files"]["png"]["path"]) as im:
            thumb = ImageOps.contain(im, (370, 95))
            sheet.paste(thumb, (x + (400 - thumb.width) // 2, y + 5), thumb)
        draw.text((x + 12, y + 110), hero["name"], fill="white")
    sheet.save(OUT / "contact-sheet.jpg", quality=92)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify", action="store_true", help="Verify saved files without network or SVG dependencies")
    args = parser.parse_args()
    verify() if args.verify else main()
