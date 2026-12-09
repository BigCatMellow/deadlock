#!/usr/bin/env python3
"""Acquire public game illustrations for the existing fan guide; no asset dumps."""
import concurrent.futures
import hashlib
import io
import json
import re
import time
import urllib.request
import urllib.parse
from pathlib import Path
from collections import Counter
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/wiki/art/game"
ALLOWED = {"shared.fastly.steamstatic.com", "shared.akamai.steamstatic.com",
           "cdn.cloudflare.steamstatic.com", "cdn.akamai.steamstatic.com",
           "assets.deadlock-api.com", "assets-bucket.deadlock-api.com",
           "api.deadlock-api.com", "store.steampowered.com"}
SSA = "https://store.steampowered.com/subscriber_agreement/#2"
STORE = "https://store.steampowered.com/app/1422450/Deadlock/"
API = "https://api.deadlock-api.com/docs/"
MAX_BYTES = 12 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 32_000_000

def permitted(url):
    if not isinstance(url, str):
        return False
    u = urllib.parse.urlsplit(url)
    if u.hostname in {"raw.githubusercontent.com", "media.githubusercontent.com"}:
        prefix = "/"+("media/" if u.hostname=="media.githubusercontent.com" else "")+"0xThiagoAmaral/deadlock-open-assets/"+COMMUNITY_REV+"/images/deadlock/"
        return u.scheme=="https" and u.path.startswith(prefix) and u.path.endswith(".png") and not u.username and not u.password
    return u.scheme == "https" and u.hostname in ALLOWED and not u.username and not u.password

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not permitted(newurl):
            raise ValueError("Unapproved redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def get(url, limit=MAX_BYTES):
    if not permitted(url):
        raise ValueError("Unapproved URL")
    request = urllib.request.Request(url, headers={"User-Agent": "DeadlockCompanion/1.0 (noncommercial guide)"})
    with urllib.request.build_opener(SafeRedirect()).open(request, timeout=16) as response:
        data = response.read(limit + 1)
        if len(data) > limit:
            raise ValueError("Response too large")
        return data

def catalog(paths, key):
    for url in paths:
        try:
            result = json.loads(get(url, 40*1024*1024))
            if isinstance(result, dict):
                result = result.get(key, result.get("data", result))
                if isinstance(result, dict):
                    result = list(result.values())
            if isinstance(result, list) and len(result) > 10 and all(isinstance(x, dict) for x in result):
                print(f"Catalog {key}: {len(result)} records from {url}", flush=True)
                print("Sample keys:", sorted(result[0]), flush=True)
                return result
        except Exception as ex:
            print(f"Catalog unavailable: {url}: {type(ex).__name__}: {ex}", flush=True)
    return []

def norm(x):
    return re.sub("[^a-z0-9]", "", str(x).lower())

def slug(x):
    return re.sub("[^a-z0-9]+", "-", str(x).lower()).strip("-")

def label(x):
    return x.get("display_name") or x.get("name") or ""

def url_values(obj, keys):
    return [obj[k] for k in keys if isinstance(obj.get(k), str) and permitted(obj[k])]

def image_urls(x):
    fields = ["image_webp", "image", "icon", "icon_webp", "icon_image", "icon_image_webp"]
    return url_values(x, fields) + url_values(x.get("images") or {}, fields)

def get_targets():
    guide = (ROOT / "docs/Deadlock_STE_Guide.md").read_text(encoding="utf-8")
    section = guide.split("## 19. Individual hero builds")[1].split("## 20. Item reference")[0]
    chunks = re.split(r"(?m)^### (.+)$", section)
    heroes = {chunks[i]: re.findall(r"(?m)^\| [1-4] — ([^|]+?) \|", chunks[i+1]) for i in range(1,len(chunks),2)}
    items = re.findall(r"(?m)^\| \[([^\]]+)\]\(", guide.split("## 20. Item reference")[1].split("## 21. Definitions")[0])
    assert len(heroes) == 44 and sum(map(len, heroes.values())) == 176 and len(items) == 173
    return heroes, items

def collect():
    heroes, items = get_targets()
    tasks = {}
    def add(key, category, name, urls, context=None):
        if key in tasks:
            raise ValueError("Duplicate key " + key)
        tasks[key] = (category, name, list(dict.fromkeys(u for u in urls if permitted(u))), context)
    # Reuse the promotional artwork already selected by the application.
    html = (ROOT / "src/index.html").read_text(encoding="utf-8")
    steam = re.findall(r"https://shared\.(?:fastly|akamai)\.steamstatic\.com/store_item_assets/steam/apps/1422450/[^\"'\s<>]+", html)
    for url in dict.fromkeys(steam):
        file = Path(urllib.parse.urlsplit(url).path).name
        if re.fullmatch(r"(library_hero|logo|library_capsule|header|hero_capsule|capsule_616x353)\.(jpg|png)", file):
            add("promotional/"+Path(file).stem, "promotional", Path(file).stem, [url])
    city = (ROOT / "src/features/city-art.js").read_text(encoding="utf-8")
    seen = set()
    for scene, hashval in re.findall(r"(\w+):\{hash:'([a-f0-9]{40})'", city):
        url = f"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1422450/{hashval}/ss_{hashval}.1920x1080.jpg"
        add("environment/"+scene, "environment", scene, [url])
        seen.add(hashval)
    try:
        store = json.loads(get("https://store.steampowered.com/api/appdetails?appids=1422450&cc=us&l=en"))["1422450"]["data"]
        for row in store.get("screenshots", [])[:30]:
            url = row.get("path_full")
            if permitted(url) and not any(h in url for h in seen):
                add("environment/steam-"+str(int(row["id"])), "environment", "Official store screenshot "+str(row["id"]), [url])
        for field in ("header_image","capsule_image","background_raw"):
            url = store.get(field)
            if permitted(url) and url not in steam:
                add("promotional/store-"+field, "promotional", field, [url])
    except Exception as ex:
        print("Optional Steam screenshot index unavailable:", ex, flush=True)
    hr = catalog(["https://assets.deadlock-api.com/v2/heroes?language=english",
                  "https://api.deadlock-api.com/v1/assets/heroes",
                  "https://assets.deadlock-api.com/v2/heroes"], "heroes")
    ir = catalog(["https://assets.deadlock-api.com/v2/items?language=english",
                  "https://api.deadlock-api.com/v1/assets/items",
                  "https://assets.deadlock-api.com/v2/items"], "items")
    def matching(rows, name):
        return [x for x in rows if norm(label(x)) == norm(name)]
    def kind(x):
        return str(x.get("type") or x.get("item_type") or "").lower()
    for hero, abilities in heroes.items():
        matches = matching(hr, hero)
        h = matches[0] if len(matches) == 1 else {}
        im = h.get("images") or {}
        add("heroes/"+slug(hero)+"/card", "hero-card", hero,
            url_values(im, ["icon_hero_card_webp","icon_hero_card","hero_card","selection_image","portrait","icon_image_large","icon_image_small"]) + image_urls(h))
        for variant, fields in [
            ("portrait", ["icon_image_large_webp","icon_image_large","portrait"]),
            ("minimap", ["minimap_image_webp","minimap_image"]),
            ("icon", ["icon_image_small_webp","icon_image_small","icon"])]:
            urls = url_values(im, fields)
            if urls:
                add("heroes/"+slug(hero)+"/"+variant, "hero-"+variant, hero, urls)
        for slot, ability in enumerate(abilities, 1):
            matches = [x for x in matching(ir, ability) if "ability" in kind(x)]
            if len(matches) > 1 and h:
                same = [x for x in matches if h.get("id") is not None and (x.get("hero_id")==h["id"] or h["id"] in (x.get("hero_ids") or []))]
                matches = same
            urls = image_urls(matches[0]) if len(matches) == 1 else []
            add("abilities/"+slug(hero)+"/"+str(slot)+"-"+slug(ability), "ability", ability, urls, hero)
    for item in items:
        matches = [x for x in matching(ir,item) if "upgrade" in kind(x) or kind(x) == "item"]
        if not matches:
            matches = [x for x in matching(ir,item) if not kind(x)]
        urls = image_urls(matches[0]) if len(matches)==1 else []
        add("items/"+slug(item), "item", item, urls)
    return tasks

def download(entry):
    key, (category, name, urls, context) = entry
    errors = []
    for url in urls:
        try:
            data = get(url)
            with Image.open(io.BytesIO(data)) as im:
                if im.format not in {"PNG","JPEG","WEBP"}:
                    raise ValueError("Unexpected format")
                im.load()
                if min(im.size) < 8:
                    raise ValueError("Invalid image dimensions")
                original = im.size
                # Keep alpha on game icons. Normalize to modest, GitHub-friendly PNG/JPEG.
                max_side = 1920 if category in {"promotional","environment"} else 768 if category.startswith("hero-") else 256
                im.thumbnail((max_side,max_side), Image.Resampling.LANCZOS)
                transparent = "A" in im.getbands() or "transparency" in im.info
                suffix = ".png" if transparent or category in {"item","ability"} else ".jpg"
                path = OUT / (key+suffix)
                path.parent.mkdir(parents=True, exist_ok=True)
                buf = io.BytesIO()
                if suffix == ".png":
                    im.convert("RGBA" if transparent else "RGB").save(buf, format="PNG", optimize=True)
                else:
                    im.convert("RGB").save(buf,format="JPEG",quality=88,optimize=True)
                output = buf.getvalue()
                path.write_bytes(output)
                return {"key":key,"category":category,"name":name,"hero":context,"path":path.relative_to(ROOT).as_posix(),
                        "source":url,"source_page":STORE if category in {"promotional","environment"} else API,
                        "credit":"Valve Corporation","permission_basis":SSA,"source_dimensions":list(original),
                        "dimensions":list(im.size),"bytes":len(output),"sha256":hashlib.sha256(output).hexdigest()}
        except Exception as ex:
            errors.append(type(ex).__name__+": "+str(ex)[:140])
    return {"key":key,"category":category,"name":name,"hero":context,"missing":True,"reason":"; ".join(errors) if errors else "No unambiguous public image match"}

def verify():
    m = json.loads((OUT/"manifest.json").read_text())
    paths = set()
    counts = Counter()
    for a in m["assets"]:
        p = ROOT/a["path"]
        assert p.is_file() and p.is_relative_to(OUT) and p not in paths
        paths.add(p)
        assert hashlib.sha256(p.read_bytes()).hexdigest() == a["sha256"]
        with Image.open(p) as im:
            assert list(im.size)==a["dimensions"]
            im.verify()
        counts[a["category"]] += 1
    assert paths == {p for p in OUT.rglob("*") if p.suffix in {".png",".jpg",".webp"}}
    assert sum(p.stat().st_size for p in paths) <= 70*1024*1024
    print("VERIFIED IMAGE COUNTS",json.dumps(dict(counts),sort_keys=True),flush=True)
    print("VERIFIED BYTES",sum(p.stat().st_size for p in paths),flush=True)
    return counts

def main():
    if OUT.exists():
        raise SystemExit("Asset directory already exists; avoid overwriting existing images.")
    tasks = collect()
    print("Requested",len(tasks),"bounded guide image slots",flush=True)
    OUT.mkdir(parents=True)
    assets, missing = [], []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        for row in pool.map(download, sorted(tasks.items())):
            (missing if row.get("missing") else assets).append(row)
    manifest = {"purpose":"Illustrations for the free unofficial Deadlock Companion guide, not a standalone asset dump.",
                "credit":"Valve Corporation; public image delivery via Steam or Deadlock API",
                "permission_basis":SSA,"scope":"44 guide heroes, 176 guide abilities, 173 guide items, selected promotional/environment art. No hidden heroes, models, audio, fonts or executable assets.",
                "assets":assets,"missing":missing}
    (OUT/"manifest.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    counts=verify()
    assert counts["promotional"] >= 1, "No official promotional art acquired"
    print("MISSING IMAGE COUNTS",json.dumps(dict(Counter(x["category"] for x in missing)),sort_keys=True),flush=True)
    print("ASSET TOTAL",len(assets),flush=True)
    summary = ["# Game artwork", "", "Local illustrations for the free, unofficial Deadlock Companion guide. Game art belongs to Valve Corporation. See [Valve fan-work terms]("+SSA+") and the [asset manifest](manifest.json) for provenance. These images are not relicensed under the project code licence.", "", "| Category | Images |", "| --- | ---: |"]
    summary += [f"| {key} | {value} |" for key,value in sorted(counts.items())]
    summary += ["", f"Total: {len(assets)} images. Missing requested slots: {len(missing)}. See the manifest for exact missing names and reasons.", "", "Use these images in the Wiki and application. Do not redistribute this folder as a standalone asset pack."]
    (OUT/"README.md").write_text("\n".join(summary)+"\n",encoding="utf-8")


# Recovery is limited to previously missing exact-name guide entries.
COMMUNITY_REV = "26717892fd7e6b78f3e75a41f3ad5eea494b456d"
COMMUNITY_PATHS = {
    "items/blood-tribute": "images/deadlock/items/weapon/blood_tribute.png",
    "items/cloak-of-opportunity": "images/deadlock/items/brawl/cloak_of_opportunity.png",
    "items/counterspell": "images/deadlock/items/vitality/counterspell.png",
    "items/cultist-sacrifice": "images/deadlock/items/weapon/cultist_sacrifice.png",
    "items/electric-slippers": "images/deadlock/items/brawl/electric_slippers.png",
    "items/eternal-gift": "images/deadlock/items/brawl/eternal_gift.png",
    "items/express-shot": "images/deadlock/items/weapon/express_shot.png",
    "items/rebuttal": "images/deadlock/items/vitality/rebuttal.png",
    "items/runed-gauntlets": "images/deadlock/items/brawl/runed_gauntlets.png",
    "items/shadow-strike": "images/deadlock/items/brawl/shadow_strike.png",
    "items/silencer": "images/deadlock/items/weapon/silencer.png",
    "items/spellbreaker": "images/deadlock/items/vitality/spellbreaker.png",
    "items/spellslinger": "images/deadlock/items/weapon/spellslinger_headshots.png",
    "items/transcendent-cooldown": "images/deadlock/items/spirit/transcendent_cooldown.png",
    "items/unstable-concoction": "images/deadlock/items/brawl/unstable_concoction.png",
    "abilities/bebop/2-sticky-bomb": "images/deadlock/abilities/bebop/ability_sticky_bomb.png",
    "abilities/kelvin/4-frozen-shelter": "images/deadlock/abilities/kelvin/ability_frozen_shelter.png",
    "abilities/seven/2-static-charge": "images/deadlock/abilities/seven/ability_static_charge.png"
}

def recover():
    mpath = OUT / "manifest.json"
    m = json.loads(mpath.read_text(encoding="utf-8"))
    verify()
    hero_rows = catalog(["https://api.deadlock-api.com/v1/assets/heroes"], "heroes")
    item_rows = catalog(["https://api.deadlock-api.com/v1/assets/items"], "items")
    recovered = []
    remaining = []
    for a in m["missing"]:
        key, name, cat, hero = (a[k] for k in ("key","name","category","hero"))
        rows = [x for x in item_rows if norm(label(x))==norm(name)]
        print("Recovery candidates",key,[(x.get("class_name"),x.get("type"),x.get("heroes")) for x in rows],flush=True)
        if cat=="ability":
            rows = [x for x in rows if "ability" in str(x.get("type","")).lower()]
            hs = [h for h in hero_rows if norm(label(h)) == norm(hero)]
            ids = {str(v) for h in hs for v in (h.get("id"), h.get("class_name"),h.get("name")) if v is not None}
            def belongs(x):
                values=x.get("heroes") or []
                if not isinstance(values,list):
                    values=[values]
                return bool(ids & {str(v) for v in values})
            relevant = [x for x in rows if belongs(x)]
            if relevant:
                rows = relevant
        else:
            rows = [x for x in rows if str(x.get("type","")).lower() not in {"ability","weapon"}]
        urlsets={tuple(image_urls(x)) for x in rows if image_urls(x)}
        urls=list(next(iter(urlsets))) if len(urlsets)==1 else []
        if key in COMMUNITY_PATHS:
            path=COMMUNITY_PATHS[key]
            urls += [f"https://media.githubusercontent.com/media/0xThiagoAmaral/deadlock-open-assets/{COMMUNITY_REV}/{path}",
                     f"https://raw.githubusercontent.com/0xThiagoAmaral/deadlock-open-assets/{COMMUNITY_REV}/{path}"]
        row=download((key,(cat,name,urls,hero)))
        if row.get("missing"):
            remaining.append(row)
        else:
            if "githubusercontent.com" in row["source"]:
                row["source_page"]="https://github.com/0xThiagoAmaral/deadlock-open-assets/blob/"+COMMUNITY_REV+"/"+COMMUNITY_PATHS[key]
                row["delivery_credit"]="Deadlock Open Assets contributors"
                row["source_terms"]="https://github.com/0xThiagoAmaral/deadlock-open-assets/blob/"+COMMUNITY_REV+"/LICENSE"
            recovered.append(row)
    m["assets"] = sorted(m["assets"]+recovered,key=lambda x:x["key"])
    m["missing"] = remaining
    m["credit"]="Valve Corporation; public image delivery via Steam, Deadlock API or credited Deadlock Open Assets contributors"
    mpath.write_text(json.dumps(m,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    counts=verify()
    summary = ["# Game artwork", "", "Local illustrations for the free, unofficial Deadlock Companion guide. Game art belongs to Valve Corporation. See [Valve fan-work terms]("+SSA+") and the [asset manifest](manifest.json) for provenance. Community-delivered files also identify the source contributors and terms. These images are not relicensed under the project code licence.", "", "| Category | Images |", "| --- | ---: |"]
    summary += [f"| {key} | {value} |" for key,value in sorted(counts.items())]
    summary += ["", f"Total: {len(m['assets'])} images. Missing requested slots: {len(remaining)}. See the manifest for exact missing names and reasons.", "", "Use these images in the Wiki and application. Do not redistribute this folder as a standalone asset pack."]
    (OUT/"README.md").write_text("\n".join(summary)+"\n",encoding="utf-8")
    print("RECOVERED",len(recovered),"TOTAL",len(m["assets"]),"MISSING",len(remaining),flush=True)
    print("MISSING KEYS", [x["key"] for x in remaining],flush=True)


if __name__ == "__main__":
    import sys
    if "--verify" in sys.argv:
        verify()
    elif "--recover" in sys.argv:
        recover()
    else:
        main()
