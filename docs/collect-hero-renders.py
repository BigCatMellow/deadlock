#!/usr/bin/env python3
"""Stage public community hero renders for the companion, never activate a partial set."""
import concurrent.futures
import hashlib
import io
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/wiki/art/hero-renders"
INDEX = json.loads((ROOT / "docs/hero-render-sources.json").read_text())
MAX = 12 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 32_000_000

def allowed(url):
    u = urllib.parse.urlsplit(url)
    return u.scheme == "https" and not u.username and not u.password and (
        u.hostname in {"drive.google.com", "drive.usercontent.google.com"} or
        (u.hostname or "").endswith(".googleusercontent.com"))

class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            raise ValueError("Unapproved redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def collect(h):
    src = h["source"]
    if not src:
        return {**h, "status": "missing-source"}
    assert re.fullmatch(r"[a-z0-9-]+", h["id"])
    assert re.fullmatch(r"[A-Za-z0-9_-]+", src["id"])
    path = OUT / h["id"] / "render.webp"
    try:
        url = "https://drive.usercontent.google.com/download?" + urllib.parse.urlencode({
            "id": src["id"], "export": "download", "confirm": "t"})
        req = urllib.request.Request(url, headers={"User-Agent": "DeadlockCompanion/1.0 (noncommercial guide)"})
        with urllib.request.build_opener(Redirect()).open(req, timeout=35) as response:
            if not allowed(response.geturl()):
                raise ValueError("Unapproved response URL")
            data = response.read(MAX + 1)
        if len(data) > MAX or len(data) != src["bytes"]:
            raise ValueError("Source byte count does not match Drive metadata")
        with Image.open(io.BytesIO(data)) as original:
            if original.format != "PNG":
                raise ValueError("Expected original PNG")
            original.load()
            size = original.size
            im = original.convert("RGBA")
        alpha = im.getchannel("A")
        if alpha.getextrema() != (0, 255):
            raise ValueError("Expected transparent character render")
        bbox = alpha.getbbox()
        if not bbox or min(bbox[2]-bbox[0], bbox[3]-bbox[1]) < 256:
            raise ValueError("Character bounds too small")
        im = im.crop(bbox)
        im.thumbnail((1200,1200), Image.Resampling.LANCZOS)
        path.parent.mkdir(parents=True, exist_ok=True)
        im.save(path, "WEBP", quality=88, method=6)
        with Image.open(path) as check:
            check.load()
            assert check.getchannel("A").getextrema() == (0,255)
        return {**h, "status": "candidate", "path": path.relative_to(ROOT).as_posix(),
                "source_dimensions": list(size), "dimensions": list(im.size),
                "bytes": path.stat().st_size, "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                "source_sha256": hashlib.sha256(data).hexdigest(), "visual_review": "pending"}
    except Exception as e:
        return {**h, "status": "download-failed", "reason": str(e)[:250]}

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        rows = list(pool.map(collect, INDEX["heroes"]))
    good = [x for x in rows if x["status"] == "candidate"]
    report = {k:v for k,v in INDEX.items() if k != "heroes"}
    report.update({"expected":len(rows), "downloaded":len(good), "approved":0,
                   "profile_activation":False,"heroes":rows})
    (OUT / "manifest.json").write_text(json.dumps(report, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")
    if good:
        sheet = Image.new("RGB", (6*220, ((len(good)+5)//6)*220), "#20272a")
        draw = ImageDraw.Draw(sheet)
        for i,h in enumerate(good):
            with Image.open(ROOT/h["path"]) as im:
                im = ImageOps.contain(im.convert("RGBA"), (204,190))
                x,y=(i%6)*220,(i//6)*220
                sheet.paste(im,(x+(220-im.width)//2,y+4+(190-im.height)//2),im)
                draw.text((x+10,y+200),h["name"],fill="#f1e4c8")
        sheet.save(OUT/"review-contact-sheet.jpg", quality=88)
    print(json.dumps({"downloaded":len(good),"missing":[x["name"] for x in rows if x["status"]!="candidate"],
                      "failures":[(x["name"],x.get("reason")) for x in rows if x["status"]=="download-failed"]}),flush=True)
    if not good:
        raise SystemExit("No verified image files acquired; report retained in workflow artifact.")

if __name__ == "__main__":
    main()
