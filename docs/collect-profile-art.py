#!/usr/bin/env python3
"""Collect only the 44 guide heroes' distinct, public API selection images.
Technical acceptance is not visual approval; review the labeled contact sheet.
"""
import hashlib
import importlib.util
import io
import json
from pathlib import Path
from collections import Counter
from PIL import Image, ImageDraw, ImageChops

spec = importlib.util.spec_from_file_location("collector", Path(__file__).with_name("collect-game-art.py"))
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
ROOT, OUT = base.ROOT, base.OUT
manifest_path = OUT / "manifest.json"

def same_image(a, b):
    if abs(a.width/a.height - b.width/b.height) > 0.02:
        return False
    return ImageChops.difference(a.convert("RGB").resize((64,64)), b.convert("RGB").resize((64,64))).getbbox() is None

def main():
    base.verify()
    m = json.loads(manifest_path.read_text(encoding="utf-8"))
    cards = [a for a in m["assets"] if a["category"] == "hero-card"]
    assert len(cards) == 44 and len({base.norm(a["name"]) for a in cards}) == 44
    assert not any(a["category"] == "hero-render" for a in m["assets"])
    rows = base.catalog(["https://assets.deadlock-api.com/v2/heroes?language=english",
                         "https://api.deadlock-api.com/v1/assets/heroes"], "heroes")
    assert rows, "Public hero catalog unavailable"
    report = []
    pending = []
    sheet = Image.new("RGB", (6*220, 8*250), (40,40,40))
    draw = ImageDraw.Draw(sheet)
    hashes = set()
    for i, card in enumerate(sorted(cards, key=lambda a:a["name"])):
        name = card["name"]
        result = {"name":name, "status":"missing"}
        x,y = (i%6)*220,(i//6)*250
        draw.text((x+8,y+230), name, fill="white")
        try:
            matches = [h for h in rows if base.norm(base.label(h)) == base.norm(name)]
            assert len(matches)==1, "Missing or ambiguous hero mapping"
            images = matches[0].get("images") or {}
            urls = base.url_values(images, ["selection_image_webp","selection_image"])
            assert urls, "No selection image field"
            with Image.open(ROOT / card["path"]) as orig:
                orig.load()
                errors = []
                for url in urls:
                    try:
                        data = base.get(url)
                        with Image.open(io.BytesIO(data)) as im:
                            im.load()
                            assert im.format in {"WEBP","PNG","JPEG"}
                            assert min(im.size)>=480 and max(im.size)>=700, "Selection image too small"
                            assert not same_image(im,orig), "Same image as existing card"
                            source_dimensions = list(im.size)
                            rgba=im.convert("RGBA")
                            alpha=rgba.getchannel("A").getextrema()
                            rgba.thumbnail((1200,1200),Image.Resampling.LANCZOS)
                            buf=io.BytesIO()
                            rgba.save(buf,format="WEBP",quality=88,method=6)
                            raw=buf.getvalue()
                            sha=hashlib.sha256(raw).hexdigest()
                            assert sha not in hashes, "Duplicate hero illustration"
                            with Image.open(io.BytesIO(raw)) as verify:
                                verify.load()
                                assert verify.size == rgba.size
                            path=(ROOT/card["path"]).parent/"render.webp"
                            assert not path.exists()
                            entry={"key":card["key"].rsplit("/",1)[0]+"/render",
                                   "category":"hero-render","name":name,"hero":None,
                                   "path":path.relative_to(ROOT).as_posix(),"source":url,
                                   "source_page":base.API,"credit":"Valve Corporation; Deadlock API public asset delivery",
                                   "permission_basis":base.SSA,"source_dimensions":source_dimensions,
                                   "dimensions":list(rgba.size),"bytes":len(raw),"sha256":sha,
                                   "source_field":"selection_image","alpha_extrema":list(alpha),
                                   "visual_review":"pending"}
                            thumb=rgba.copy()
                            thumb.thumbnail((204,220),Image.Resampling.LANCZOS)
                            sheet.paste(thumb,(x+(220-thumb.width)//2,y+(224-thumb.height)//2),thumb)
                            pending.append((path,raw,entry))
                            hashes.add(sha)
                            result={**entry,"status":"technical-pass"}
                            break
                    except Exception as e:
                        errors.append(str(e))
                else:
                    raise ValueError("; ".join(errors))
        except Exception as e:
            result["reason"]=str(e)
            draw.text((x+8,y+95),"NO DISTINCT ART",fill="orange")
        report.append(result)
        print(name,result["status"],result.get("reason",""),flush=True)
    review=ROOT/"profile-art-review"
    review.mkdir(exist_ok=True)
    sheet.save(review/"contact-sheet.jpg",quality=90)
    (review/"report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print("Technical coverage",len(pending),"/",len(cards),flush=True)
    assert len(pending)==len(cards), "Incomplete set; inspect report; no assets written"
    for path,raw,entry in pending:
        path.write_bytes(raw)
        m["assets"].append(entry)
    manifest_path.write_text(json.dumps(m,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    base.verify()
    assert len([a for a in m["assets"] if a["category"]=="hero-render"])==44
    readme=OUT/"README.md"
    old=readme.read_text(encoding="utf-8")
    assert "| hero-card | 44 |" in old and "Total: 491 images." in old
    readme.write_text(old.replace("| hero-card | 44 |","| hero-card | 44 |\n| hero-render | 44 |").replace("Total: 491 images.","Total: 535 images.")+"\nHero renders are technically verified selection illustrations; visual composition review is pending.\n",encoding="utf-8")

if __name__=="__main__":
    main()
