"""Pack manifest-verified artwork into the existing offline art registry."""
import base64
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
SCENES = {"amber", "blue", "hideout", "street"}
MISSING = {"item:frostbitecharm", "item:mysticconduit", "item:stalker"}

def norm(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())

def pack(root, html):
    directory = root / "docs/wiki/art/game"
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    data = json.loads(re.search(r'<script[^>]*id="data"[^>]*>(.*?)</script>', html, re.S)[1])
    expected = (
        {"hero:" + norm(h["name"]) for h in data["heroes"]}
        | {"ability:" + norm(h["name"]) + ":" + norm(a["name"]) for h in data["heroes"] for a in h["abilities"]}
        | {"item:" + norm(i["name"]) for i in data["items"]}
    )
    packed = {}
    for asset in manifest["assets"]:
        cat, name = asset["category"], asset["name"]
        if cat == "hero-card":
            key = "hero:" + norm(name)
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
        raw = path.read_bytes()
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], asset["path"]
        mime = {".png": "png", ".jpg": "jpeg", ".webp": "webp"}[path.suffix]
        assert key not in packed, key
        packed[key] = "data:image/" + mime + ";base64," + base64.b64encode(raw).decode("ascii")
    assert expected - packed.keys() == MISSING, sorted(expected - packed.keys())
    assert packed.keys() - expected == set(PROMOTIONAL.values()) | {"city:" + k for k in SCENES}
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
        raw = path.read_bytes()
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], asset["path"]
        mime = {".png": "png", ".jpg": "jpeg", ".webp": "webp"}[path.suffix]
        packed[key] = "data:image/" + mime + ";base64," + base64.b64encode(raw).decode("ascii")
    return packed

def pack_nameplates(root, html):
    """Embed the complete, hash-verified collection of cropped hero names."""
    directory = root / "docs/wiki/art/hero-wordmarks"
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    data = json.loads(re.search(r'<script[^>]*id="data"[^>]*>(.*?)</script>', html, re.S)[1])
    expected = {h["id"]: h["name"] for h in data["heroes"]}
    assert len(manifest["heroes"]) == len(expected) == 44
    assert {h["id"]: h["name"] for h in manifest["heroes"]} == expected
    packed = {}
    for hero in manifest["heroes"]:
        asset = hero["files"]["webp"]
        path = (root / asset["path"]).resolve()
        assert path.is_relative_to(directory.resolve()) and path.suffix == ".webp"
        raw = path.read_bytes()
        assert len(raw) == asset["bytes"] and hashlib.sha256(raw).hexdigest() == asset["sha256"], path
        key = "nameplate:" + norm(hero["name"])
        assert key not in packed
        packed[key] = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
    return packed

def embed(root, html):
    packed = pack(root, html)
    intro = pack_intro(root, html)
    assert not intro.keys() & packed.keys()
    packed.update(intro)
    names = pack_nameplates(root, html)
    assert not names.keys() & packed.keys()
    packed.update(names)
    pattern = r'(<script id="art-embedded" type="application/json">).*?(</script>)'
    result, n = re.subn(pattern, lambda m: m[1] + json.dumps(packed, sort_keys=True, separators=(",", ":")) + m[2], html, flags=re.S)
    assert n == 1
    print(f"Embedded {len(packed) - len(intro) - len(names)} game images, {len(intro)} introduction layers and {len(names)} hero names; three item icons retain existing fallbacks.")
    return result
