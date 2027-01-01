"""Pack manifest-verified artwork into the existing offline art registry."""
import base64
import csv
import hashlib
import json
import re
from pathlib import Path

PROMOTIONAL = {
    "promotional/library_hero": "banner",
    "promotional/logo": "logo",
    "promotional/library_capsule": "capsule",
    "promotional/header": "header",
    "promotional/hero_capsule": "hero-capsule",
    "promotional/capsule_616x353": "main-capsule",
}
SCENES = {"amber", "blue", "hideout", "street", "battlefield"}
MISSING = {"item:frostbitecharm", "item:mysticconduit", "item:stalker"}

def canonical_bytes(path, asset):
    """Normalize Git autoCRLF only for SVGs. Callers still verify size and SHA-256."""
    raw = path.read_bytes()
    if path.suffix == ".svg" and len(raw) != asset["bytes"]:
        raw = raw.replace(b"\r\n", b"\n")
    return raw


def norm(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())

def pack(root, html):
    directory = root / "docs/wiki/art/game"
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    data = json.loads(re.search(r'<script[^>]*id="data"[^>]*>(.*?)</script>', html, re.S)[1])
    expected = (
        {"hero:" + norm(h["name"]) for h in data["heroes"]}
        | {"ability:" + norm(h["name"]) + ":" + norm(a["id"]) for h in data["heroes"] for a in h["abilities"]}
        | {"item:" + norm(i["id"]) for i in data["items"]}
    )
    vfile = directory / "abilities-svg/manifest.json"
    vectors = {a["key"]: a for a in json.loads(vfile.read_text(encoding="utf-8"))["assets"]} if vfile.is_file() else {}
    packed = {}
    for asset in manifest["assets"]:
        cat, name = asset["category"], asset["name"]
        if cat == "hero-card":
            key = "hero:" + norm(name)
        elif cat == "hero-icon":
            key = "hero-icon:" + norm(name)
        elif cat == "hero-minimap":
            key = "hero-minimap:" + norm(name)
        elif cat == "ability":
            key = "ability:" + norm(asset["hero"]) + ":" + norm(name)
        elif cat == "item":
            key = "item:" + norm(name)
        elif asset["key"] in PROMOTIONAL:
            key = PROMOTIONAL[asset["key"]]
        elif cat == "environment" and name in SCENES:
            key = "city:" + name
        else:
            continue
        path = (root / asset["path"]).resolve()
        assert path.is_relative_to(directory.resolve()) and path.is_file()
        raw = canonical_bytes(path, asset)
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], asset["path"]
        mime = {".png": "png", ".jpg": "jpeg", ".webp": "webp"}[path.suffix]
        traced = vectors.get(asset["key"]) if cat == "ability" else None
        if traced:
            # Crisp traced SVG of this exact PNG (tests/vectorize_ability_icons.py).
            assert traced["traced_from_sha256"] == asset["sha256"], traced["path"]
            vpath = (root / traced["path"]).resolve()
            assert vpath.is_relative_to(directory.resolve()) and vpath.suffix == ".svg"
            raw = canonical_bytes(vpath, traced)
            assert len(raw) == traced["bytes"] and hashlib.sha256(raw).hexdigest() == traced["sha256"], traced["path"]
            assert not re.search(rb"<script|<foreignObject|\son\w+\s*=|javascript:|href\s*=|@import|url\(", raw, re.I), traced["path"]
            mime = "svg+xml"
        assert key not in packed, key
        packed[key] = "data:image/" + mime + ";base64," + base64.b64encode(raw).decode("ascii")
    assert expected - packed.keys() == MISSING, sorted(expected - packed.keys())
    icons = {"hero-icon:" + norm(h["name"]) for h in data["heroes"]}
    minimaps = {"hero-minimap:" + norm(h["name"]) for h in data["heroes"]}
    assert packed.keys() - expected == set(PROMOTIONAL.values()) | {"city:" + k for k in SCENES} | icons | minimaps
    shop = directory / "shop-items"
    manifest = json.loads((shop / "manifest.json").read_text(encoding="utf-8"))
    seen = set()
    for asset in manifest["assets"]:
        key = "item:" + norm(asset["name"])
        assert key in expected and key not in seen, key
        seen.add(key)
        path = (root / asset["path"]).resolve()
        assert path.parent == shop.resolve() and path.suffix == ".png", path
        raw = path.read_bytes()
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], path
        packed[key] = "data:image/png;base64," + base64.b64encode(raw).decode("ascii")
    assert expected <= packed.keys(), sorted(expected - packed.keys())
    return packed

def pack_intro(root, html):
    """Hero introduction layers (intro:, intro-scene:, intro-name: keys) from their own manifest, hash-verified."""
    directory = root / "docs/wiki/art"
    manifest = json.loads((directory / "hero-renders/intro-manifest.json").read_text(encoding="utf-8"))
    data = json.loads(re.search(r'<script[^>]*id="data"[^>]*>(.*?)</script>', html, re.S)[1])
    names = {norm(h["name"]) for h in data["heroes"]}
    packed = {}
    for asset in manifest["assets"]:
        key = asset["key"]
        layer, name = key.split(":", 1)
        assert layer in ("intro", "intro-scene", "intro-name") and name in names and name == norm(asset["hero"]), key
        path = (root / asset["path"]).resolve()
        assert path.is_relative_to(directory.resolve()) and path.is_file()
        raw = canonical_bytes(path, asset)
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], asset["path"]
        if path.suffix == ".svg":
            # Name logos only: plain vector artwork. Shown through <img>, which never runs
            # scripts, but reject anything active or external anyway.
            text = raw.decode("utf-8")
            assert layer == "intro-name", key
            assert not re.search(r"<script|<foreignObject|\son\w+\s*=|javascript:|(?:xlink:)?href\s*=\s*[\"'](?!#)|@import|url\(\s*['\"]?(?!#)", text, re.I), key
            mime = "svg+xml"
        else:
            mime = {".png": "png", ".jpg": "jpeg", ".webp": "webp"}[path.suffix]
        packed[key] = "data:image/" + mime + ";base64," + base64.b64encode(raw).decode("ascii")
    return packed

def pack_weapons(root):
    directory = root / "docs/wiki/art/weapons"
    manifest = json.loads((directory / "manifest.json").read_text())
    packed = {}
    for asset in manifest["assets"]:
        path = (root / asset["path"]).resolve()
        assert path.is_relative_to(directory.resolve()) and path.suffix == ".webp"
        raw = canonical_bytes(path, asset)
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"]
        assert asset["key"] == "weapon:" + norm(asset["hero"])
        assert asset["key"] not in packed
        packed[asset["key"]] = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
    return packed

SVG_ACTIVE = r"<script|<foreignObject|\son\w+\s*=|javascript:|(?:xlink:)?href\s*=\s*[\"'](?!#)|@import|url\(\s*['\"]?(?!#)"

def pack_fullbody(root):
    """Full-body hero figures for the hero page poster (fullbody: keys), hash-verified."""
    directory = root / "docs/wiki/art/hero-fullbody"
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    packed = {}
    for asset in manifest["assets"]:
        path = (root / asset["path"]).resolve()
        assert path.is_relative_to(directory.resolve()) and path.suffix == ".webp"
        raw = path.read_bytes()
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], asset["path"]
        assert asset["key"] == "fullbody:" + norm(asset["hero"]) and asset["key"] not in packed
        packed[asset["key"]] = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
    return packed

def pack_patrons(root):
    directory = root / "docs/wiki/art/patrons"
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    by_file = {item["file"]: item for item in manifest["illustrations"] + manifest["assets"]}
    packed = {}
    for name in ("archmother", "hidden-king"):
        path = directory / f"{name}-fullbody-v3.png"
        entry = by_file[path.relative_to(root).as_posix()]
        assert entry["version"] == 3 and hashlib.sha256(path.read_bytes()).hexdigest() == entry["sha256"], name
        raw = path.with_suffix(".webp").read_bytes()
        assert hashlib.sha256(raw).hexdigest() == entry["web"]["sha256"], name
        packed["splash-patron:" + name] = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
        plate = by_file[(directory / f"{name}-wordmark.png").relative_to(root).as_posix()]
        raw = (root / plate["file"]).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == plate["sha256"], name
        packed["splash-name:" + name] = "data:image/png;base64," + base64.b64encode(raw).decode("ascii")
    return packed

def pack_home_banner(root):
    """Team frames, sigil and title letters on the Home banner."""
    directory = root / "docs/wiki/art/home-banner"
    packed = {}
    for asset in json.loads((directory / "manifest.json").read_text(encoding="utf-8"))["assets"]:
        path = (root / asset["path"]).resolve()
        assert path.is_relative_to(directory.resolve()) and path.suffix == ".webp", asset["path"]
        raw = path.read_bytes()
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], asset["path"]
        packed[asset["key"]] = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
    return packed

def pack_shop_catalog(root):
    """The in-game shop's paper, signs, tabs and filter marks for the Build tab (tests/make_shop_art.py)."""
    directory = root / "docs/wiki/art/game/shop-catalog"
    packed = {}
    for asset in json.loads((directory / "manifest.json").read_text(encoding="utf-8"))["assets"]:
        path = (root / asset["path"]).resolve()
        assert path.parent == directory.resolve() and path.suffix == ".webp", asset["path"]
        raw = path.read_bytes()
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], asset["path"]
        assert asset["key"].startswith("shop:") and asset["key"] not in packed, asset["key"]
        packed[asset["key"]] = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
    return packed


def pack_splash(root):
    """Startup splash layers (splash-bg:, splash-emblem, splash-wordmark) from their web manifest, hash-verified."""
    directory = root / "docs/wiki/art/startup-splash/web"
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    packed = {}
    for asset in manifest["assets"]:
        key = asset["key"]
        assert re.fullmatch(r"splash-bg:[a-z-]+|splash-emblem|splash-wordmark", key), key
        path = (root / asset["path"]).resolve()
        assert path.is_relative_to(directory.resolve()) and path.is_file()
        raw = canonical_bytes(path, asset)
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], asset["path"]
        if path.suffix == ".svg":
            assert key == "splash-wordmark" and not re.search(SVG_ACTIVE, raw.decode("utf-8"), re.I), key
            mime = "svg+xml"
        else:
            assert path.suffix == ".webp", key
            mime = "webp"
        assert key not in packed, key
        packed[key] = "data:image/" + mime + ";base64," + base64.b64encode(raw).decode("ascii")
    assert sum(k.startswith("splash-bg:") for k in packed) >= 1 and {"splash-emblem", "splash-wordmark"} <= packed.keys()
    return packed

def pack_quick_buy_icons(root):
    data = (root / "src/features/quick-buy-data.js").read_text(encoding="utf-8")
    spec = json.loads(data.split("window.CompanionQuickBuyData = ", 1)[1].strip().removesuffix(";"))
    paths = {f"docs/wiki/art/game/companion-ui/property-icons/{icon}.svg"
             for _, _, icon, _ in spec["definitions"].values()}
    manifest = root / "docs/wiki/art/game/companion-ui/manifest.csv"
    with manifest.open(encoding="utf-8", newline="") as source:
        entries = {row["Repo path"]: row for row in csv.DictReader(source)}
    packed = {}
    for name in sorted(paths):
        path = root / name
        asset = entries[name]
        raw = canonical_bytes(path, {"bytes": int(asset["Bytes"])})
        assert len(raw) == int(asset["Bytes"]) and hashlib.sha256(raw).hexdigest() == asset["SHA256"], name
        assert not re.search(SVG_ACTIVE, raw.decode("utf-8"), re.I), name
        packed["qb-icon:" + path.stem] = "data:image/svg+xml;base64," + base64.b64encode(raw).decode("ascii")
    return packed


def pack_native_ui(root):
    module = (root / "src/features/native-ui.js").read_text(encoding="utf-8")
    sources = json.loads(re.search(r"const sources = (\{.*?\});", module, re.S)[1])
    directory = root / "docs/wiki/art/game/companion-ui"
    with (directory / "manifest.csv").open(encoding="utf-8", newline="") as source:
        manifest = {row["Repo path"]: row for row in csv.DictReader(source)}
    packed = {}
    for name, path in sources.items():
        file = (directory / path).resolve()
        assert file.is_relative_to(directory.resolve())
        asset = manifest[(directory / path).relative_to(root).as_posix()]
        raw = canonical_bytes(file, {"bytes": int(asset["Bytes"])})
        assert len(raw) == int(asset["Bytes"]) and hashlib.sha256(raw).hexdigest() == asset["SHA256"], path
        if file.suffix == ".svg":
            assert not re.search(SVG_ACTIVE, raw.decode("utf-8"), re.I), path
            mime = "svg+xml"
        else:
            assert file.suffix == ".webp", path
            mime = "webp"
        packed["native-ui:" + name] = "data:image/" + mime + ";base64," + base64.b64encode(raw).decode("ascii")
    return packed


def embed(root, html):
    packed = pack(root, html)
    intro = pack_intro(root, html)
    assert not intro.keys() & packed.keys()
    packed.update(intro)
    weapons = pack_weapons(root)
    assert not weapons.keys() & packed.keys()
    packed.update(weapons)
    fullbody = pack_fullbody(root)
    assert not fullbody.keys() & packed.keys()
    packed.update(fullbody)
    splash = {**pack_splash(root), **pack_patrons(root), **pack_home_banner(root), **pack_shop_catalog(root)}
    assert not splash.keys() & packed.keys()
    packed.update(splash)
    quick_buy = pack_quick_buy_icons(root)
    assert not quick_buy.keys() & packed.keys()
    packed.update(quick_buy)
    native_ui = pack_native_ui(root)
    assert not native_ui.keys() & packed.keys()
    packed.update(native_ui)
    pattern = r'(<script id="art-embedded" type="application/json">).*?(</script>)'
    result, n = re.subn(pattern, lambda m: m[1] + json.dumps(packed, sort_keys=True, separators=(",", ":")) + m[2], html, flags=re.S)
    assert n == 1
    print(f"Embedded {len(packed) - len(intro) - len(weapons) - len(fullbody) - len(splash) - len(quick_buy) - len(native_ui)} verified game images and {len(intro)} introduction layers.")
    print(f"Embedded {len(weapons)} verified weapon illustrations, {len(fullbody)} full-body figures and {len(splash)} splash, banner and shop pictures.")
    return result
