#!/usr/bin/env python3
"""Collect individually identified official Steam release title cards, without cropping or upscaling."""
import hashlib, io, json, re
import urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"docs/wiki/art/hero-intros"
SOURCES=ROOT/"docs/hero-intro-release-sources.json"
SSA="https://store.steampowered.com/subscriber_agreement/#2"
Image.MAX_IMAGE_PIXELS=40_000_000
def permitted(url):
    return bool(re.fullmatch(r"https://clan\.(?:fastly|akamai)\.steamstatic\.com/images/45164767/[a-f0-9]{40}(?:/english)?\.png",url))
class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        assert permitted(newurl)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def fetch(url):
    assert permitted(url)
    req=urllib.request.Request(url,headers={"User-Agent":"DeadlockCompanion/1.0 (noncommercial guide)"})
    with urllib.request.build_opener(Redirect()).open(req,timeout=25) as f:
        raw=f.read(20*1024*1024+1)
    assert len(raw)<=20*1024*1024
    return raw
def main():
    targets={h["id"]:h["name"] for h in json.loads((ROOT/"docs/hero-render-sources.json").read_text())["heroes"]}
    sources=json.loads(SOURCES.read_text())
    manifest_path=OUT/"release-manifest.json"
    records={x["id"]:x for x in json.loads(manifest_path.read_text())["heroes"]} if manifest_path.exists() else {}
    for h in sources:
        assert targets[h["id"]]==h["name"]
        if records.get(h["id"],{}).get("status")=="acquired": continue
        row={**h,"credit":"Valve Corporation","permission_basis":SSA,"status":"missing"}
        try:
            raw=fetch(h["source"])
            with Image.open(io.BytesIO(raw)) as im:
                assert im.format=="PNG"
                im.load()
                w,height=im.size
                assert w>=1280 and abs(w/height-16/9)<.02, "Not a high-resolution widescreen card"
                p=OUT/h["id"]/"release.webp"
                p.parent.mkdir(parents=True,exist_ok=True)
                im.convert("RGB").save(p,"WEBP",quality=94,method=6)
                data=p.read_bytes()
                with Image.open(p) as check:
                    check.load()
                    assert check.size==(w,height)
                row.update(status="acquired",path=p.relative_to(ROOT).as_posix(),dimensions=[w,height],
                           bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),
                           source_sha256=hashlib.sha256(raw).hexdigest(),visual_review="reference-match" if h["reference_match"] else "source-visually-matched" if h.get("source_visual_match") else "pending")
        except Exception as e:
            row["reason"]=str(e)[:240]
        records[h["id"]]=row
        print(h["name"],row["status"],row.get("dimensions"),row.get("reason",""),flush=True)
    good=[x for x in records.values() if x["status"]=="acquired"]
    assert len({x["sha256"] for x in good})==len(good)
    for x in good:
        p=ROOT/x["path"]
        assert hashlib.sha256(p.read_bytes()).hexdigest()==x["sha256"]
    OUT.mkdir(parents=True,exist_ok=True)
    manifest_path.write_text(json.dumps({"expected":len(targets),"acquired":len(good),"heroes":list(records.values()),
                    "missing_heroes":[name for id,name in targets.items() if records.get(id,{}).get("status")!="acquired"]},indent=2)+"\n")
    if good:
        sheet=Image.new("RGB",(960,((len(good)+2)//3)*210),"#242424")
        draw=ImageDraw.Draw(sheet)
        for i,h in enumerate(good):
            x,y=i%3*320,i//3*210
            with Image.open(ROOT/h["path"]) as im:
                im=ImageOps.contain(im,(310,175))
                sheet.paste(im,(x+5,y))
            draw.text((x+5,y+180),h["name"]+" "+str(h["dimensions"]),fill="white")
        sheet.save(OUT/"release-contact-sheet.jpg",quality=90)
    print("COMPLETE CARDS",len(good),"/",len(targets),flush=True)
    assert good, "No title cards acquired"
if __name__=="__main__": main()
