"""Make the small web pictures of the in-game shop for the Build tab, with their manifest.

The sources are PNG copies of Deadlock's own shop art (game/citadel/pak01_dir.vpk,
panorama/images/shop/catalog/), read out with ValveResourceFormat and never changed in the game.
Run after a game patch: python tests/make_shop_art.py <folder with the PNG files>
File names are the game path with "/" as "_", plus ".png".
"""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image, ImageFilter, ImageStat

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/wiki/art/game/shop-catalog"
GAME = "panorama/images/shop/catalog/"
CREDIT = {
    "credit": "Valve Corporation",
    "permission": "Steam Subscriber Agreement §2.D; noncommercial fan-work use subject to applicable terms; not relicensed",
}


def even(im, level):
    """Take out the big light-to-dark shading, so the paper can be any height and ink stays readable on it."""
    rgb = im.convert("RGB")
    soft = rgb.filter(ImageFilter.GaussianBlur(90))
    want = [level * c for c in (1.0, .925, .775)]
    a, b = rgb.load(), soft.load()
    out = Image.new("RGB", rgb.size)
    o = out.load()
    for y in range(rgb.height):
        for x in range(rgb.width):
            o[x, y] = tuple(max(0, min(255, round(want[i] * (1 + 1.3 * (a[x, y][i] / max(1, b[x, y][i]) - 1))))) for i in range(3))
    return out


def main(source):
    def load(name):
        return Image.open(source / ((GAME + name + ".vtex_c").replace("/", "_") + ".png")).convert("RGBA")

    jobs = []  # (key, source, crop, longest side, quality, step)
    jobs.append(("paper", "catalog_shop_generic_bg2_psd", (120, 60, 1500, 1400), 900, 62, lambda im: even(im, 196)))
    page = {"weapon": "catalog_shop_bg_weapon_psd", "spirit": "catalog_shop_bg_spirit_psd", "vitality": "catalog_shop_bg_vitality_psd"}
    sign = {"weapon": (58, 32, 836, 224), "spirit": (190, 0, 680, 246), "vitality": (50, 42, 812, 186)}
    for i, (tree, name) in enumerate(page.items()):
        jobs.append(("sign-" + tree, name, sign[tree], 760, 84, None))
        jobs.append(("box2-" + tree, name, (880, 104, 1640, 768), 720, 60, None))
        jobs.append(("box3-" + tree, name, (92, 930, 1090 if tree == "weapon" else 814, 1560), 720, 55, None))
        jobs.append(("banner-" + tree, "filters/shop_filtered_tree_header_full_psd", (i * 720 + 4, 6, (i + 1) * 720 - 4, 177), 640, 82, None))
        for tier in (1, 2, 3, 4):
            jobs.append((f"card-{tree}-{tier}", f"cards/card_backer_{tree}_t{tier}_psd", None, 200, 60, None))
        jobs.append(("tab-" + tree, f"catalog_shop_tab_icon_{tree}_psd", None, 91, 90, None))
    jobs += [("banner-popular", "catalog_shop_top_recommendations_header_psd", None, 1200, 80, None),
             ("tab-all", "catalog_shop_tab_icon_all_psd", None, 91, 90, None),
             ("tab-popular", "catalog_shop_tab_icon_recommendations_psd", None, 91, 90, None),
             ("tab-edge", "catalog_shop_tab_edge_overlay_psd", None, 271, 80, None),
             ("bar", "filters/filter_nav_backer_psd", None, 1200, 75, None)]
    jobs += [("sigil-" + menu, f"filters/sigil_{name}_psd", None, 75, 90, None) for menu, name in
             (("physical", "physical"), ("spirit", "magic"), ("defense", "defense"), ("mobility", "mobility"), ("disruption", "disruption"), ("misc", "misc"))]

    OUT.mkdir(parents=True, exist_ok=True)
    assets = []
    for key, name, crop, side, quality, step in jobs:
        im = load(name)
        if crop:
            im = im.crop(crop)
        im.thumbnail((side, side), Image.LANCZOS)
        if step:
            im = step(im)
        if im.mode == "RGBA" and ImageStat.Stat(im.getchannel("A")).extrema[0][0] == 255:
            im = im.convert("RGB")
        path = OUT / (key + ".webp")
        im.save(path, "WEBP", quality=quality, method=6)
        raw = path.read_bytes()
        assets.append({"key": "shop:" + key, "path": path.relative_to(ROOT).as_posix(), "width": im.width, "height": im.height,
                       "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(), "game_path": GAME + name + ".vtex_c",
                       "change": ("cropped, " if crop else "") + ("shading evened out, " if step else "") + "resized, WebP", **CREDIT})
    (OUT / "manifest.json").write_text(json.dumps({"assets": assets}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(len(assets), "pictures,", f"{sum(a['bytes'] for a in assets):,} bytes")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
