#!/usr/bin/env python3
"""Build noncommercial companion title cards from published Valve game poses.
Only composed fan-work is committed, not a mirror of source PNGs.
"""
import hashlib, io, json, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"docs/wiki/art/hero-intros"
POLICY="https://store.steampowered.com/subscriber_agreement/#2"
Image.MAX_IMAGE_PIXELS=40_000_000
SIZE=(2000,1125)
def allowed(url):
    u=urllib.parse.urlsplit(url)
    return u.scheme=="https" and u.hostname in {"deadlock.wiki","cdn.deadlock.wiki"} and not u.username and not u.password
class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        assert allowed(newurl)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def get(url,limit=20*1024*1024):
    assert allowed(url)
    req=urllib.request.Request(url,headers={"User-Agent":"DeadlockCompanion/1.0 (noncommercial fan guide; github.com/BigCatMellow/deadlock)"})
    with urllib.request.build_opener(Redirect()).open(req,timeout=25) as f:
        raw=f.read(limit+1)
    assert len(raw)<=limit
    return raw
def hashfile(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def names(h):
    name=h["name"]
    result=[name+" Render.png"]
    if name=="Grey Talon": result+=["Gray Talon Render.png"]
    if name=="McGinnis": result+=["Mcginnis Render.png","Mc Ginnis Render.png"]
    return result
def lookup(targets):
    titles=["File:"+n for h in targets for n in names(h)]
    query=urllib.parse.urlencode({"action":"query","format":"json","formatversion":2,"redirects":1,"prop":"imageinfo","iiprop":"url|size|user|timestamp|mime","titles":"|".join(titles)})
    data=json.loads(get("https://deadlock.wiki/api.php?"+query,4*1024*1024))["query"]
    pages={p["title"]:p["imageinfo"][0] for p in data["pages"] if p.get("imageinfo")}
    aliases={x["from"]:x["to"] for key in ("normalized","redirects") for x in data.get(key,[])}
    out={}
    for h in targets:
        for name in names(h):
            title="File:"+name
            for _ in range(3): title=aliases.get(title,title)
            if title in pages:
                out[h["id"]]=pages[title]
                break
    return out
def compose(pose,bg,word):
    w,h=SIZE
    canvas=Image.new("RGBA",SIZE,(19,22,23,255))
    # Original restrained line-work, underneath the game assets.
    decor=Image.new("RGBA",SIZE)
    draw=ImageDraw.Draw(decor)
    for radius in (215,355,520,710):
        draw.ellipse((345-radius,560-radius,345+radius,560+radius),outline=(104,123,119,38),width=2)
    import math
    for i in range(24):
        a=i*math.pi/12
        draw.line((345+240*math.cos(a),560+240*math.sin(a),345+1100*math.cos(a),560+1100*math.sin(a)),fill=(104,123,119,20),width=2)
    canvas.alpha_composite(decor)
    bg=ImageOps.fit(bg.convert("RGBA"),SIZE,Image.Resampling.LANCZOS)
    canvas.alpha_composite(bg)
    # Game pose already includes the character-specific angular splash behind the figure.
    # Use the original proportions and align right; do not enlarge the source.
    pose=pose.convert("RGBA")
    bbox=pose.getchannel("A").getbbox()
    assert bbox
    pose=pose.crop(bbox)
    pose.thumbnail((1450,1125),Image.Resampling.LANCZOS)
    canvas.alpha_composite(pose,(w-pose.width,h-pose.height))
    # Maintain a readable left title region independent of pose width.
    shade=Image.new("RGBA",SIZE)
    sd=ImageDraw.Draw(shade)
    for x in range(1050):
        alpha=round(165*max(0,1-x/1050)**1.7)
        sd.line((x,0,x,h),fill=(10,12,14,alpha))
    canvas.alpha_composite(shade)
    word=word.convert("RGBA")
    box=word.getchannel("A").getbbox()
    assert box
    word=word.crop(box)
    word.thumbnail((710,350),Image.Resampling.LANCZOS)
    canvas.alpha_composite(word,(max(50,(790-word.width)//2),(h-word.height)//2))
    return canvas.convert("RGB")
def main():
    original=json.loads((OUT/"release-manifest.json").read_text())
    older=json.loads((OUT/"older-hero-candidates.json").read_text())
    targets=older["heroes"]
    assert len(targets)==26 and set(h["name"] for h in targets)==set(original["missing_heroes"])
    old_bg={x["id"]:x["assets"]["background"] for x in json.loads((OUT/"manifest.json").read_text())["heroes"]}
    try:
        wiki=lookup(targets)
    except Exception as e:
        print("Wiki API metadata unavailable:",str(e),flush=True)
        wiki={}
    final=OUT/"intro-collection.json"
    prior={x["id"]:x for x in json.loads(final.read_text())["heroes"]} if final.exists() else {}
    records=[]
    for x in original["heroes"]:
        if x["status"]=="acquired":
            assert hashfile(ROOT/x["path"])==x["sha256"]
            records.append({**x,"kind":"official-release-card"})
    for h in targets:
        id=h["id"]
        rec={"name":h["name"],"id":id,"kind":"companion-composition","status":"missing","visual_review":"deferred"}
        previous=prior.get(id,{})
        if previous.get("status")=="acquired" and (ROOT/previous["path"]).exists() and hashfile(ROOT/previous["path"])==previous["sha256"]:
            records.append(previous);continue
        info=wiki.get(id,{})
        attempts=[]
        options=[(info["url"],info.get("descriptionurl"),info.get("user"))] if info.get("url") else []
        for name in names(h):
            file=urllib.parse.quote(name.replace(" ","_"),safe="_")
            options.append(("https://cdn.deadlock.wiki/"+file,"https://deadlock.wiki/File:"+file,None))
        seen=set()
        for url,page,uploader in options:
            if url in seen: continue
            seen.add(url)
            try:
                raw=get(url)
                with Image.open(io.BytesIO(raw)) as src:
                    assert src.format=="PNG"
                    src.load()
                    dims=list(src.size)
                    assert min(dims)>=900,"Source below desired resolution"
                    pose=src.convert("RGBA")
                    assert pose.getchannel("A").getextrema()==(0,255),"Expected transparent game pose"
                wp=h["assets"]["wordmark"]
                bp=old_bg[id]
                assert hashfile(ROOT/wp["path"])==wp["sha256"]
                assert hashfile(ROOT/bp["path"])==bp["sha256"]
                with Image.open(ROOT/bp["path"]) as bg,Image.open(ROOT/wp["path"]) as word:
                    result=compose(pose,bg,word)
                p=OUT/id/"composed-intro.webp"
                p.parent.mkdir(parents=True,exist_ok=True)
                result.save(p,"WEBP",quality=94,method=5)
                with Image.open(p) as check:
                    check.load()
                    assert check.size==SIZE
                rec.update(status="acquired",path=p.relative_to(ROOT).as_posix(),dimensions=list(SIZE),
                           bytes=p.stat().st_size,sha256=hashfile(p),
                           source=url,source_page=page,source_dimensions=dims,
                           source_sha256=hashlib.sha256(raw).hexdigest(),
                           source_credit="Valve Corporation; published game-pose image via Deadlock Wiki"+("; "+uploader if uploader else ""),
                           background_source=bp["source"],wordmark_source=wp["source"],
                           permission_basis=POLICY,source_note="Game pose cropped by community; composed into companion-specific title card; not an original Valve release card")
                break
            except Exception as e:
                attempts.append({"source":url,"reason":str(e)[:160]})
            finally: time.sleep(.8)
        rec["attempts"]=attempts
        records.append(rec)
        print(h["name"],rec["status"],rec.get("source_dimensions"),attempts,flush=True)
    acquired=[x for x in records if x["status"]=="acquired"]
    assert len({x["id"] for x in records})==44
    assert len({x["sha256"] for x in acquired})==len(acquired)
    for x in acquired: assert hashfile(ROOT/x["path"])==x["sha256"]
    report={"expected":44,"acquired":len(acquired),"official":sum(x["kind"]=="official-release-card" for x in acquired),
            "composed":sum(x["kind"]=="companion-composition" for x in acquired),
            "missing":[x["name"] for x in records if x["status"]!="acquired"],"heroes":records,
            "visual_review":"deferred at owner request","activation":False}
    final.write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    sheet=Image.new("RGB",(6*320,8*205),"#202321");d=ImageDraw.Draw(sheet)
    for i,x in enumerate(sorted(records,key=lambda x:x["name"])):
        px,py=i%6*320,i//6*205
        if x["status"]=="acquired":
            with Image.open(ROOT/x["path"]) as im:
                sheet.paste(ImageOps.contain(im.convert("RGB"),(310,175)),(px+5,py))
        d.text((px+5,py+178),x["name"]+" / "+("official" if x["kind"]=="official-release-card" else x["status"]),fill="white")
    sheet.save(OUT/"intro-collection-contact-sheet.jpg",quality=90)
    print("COLLECTION",report["acquired"],"/44",report["missing"],flush=True)
if __name__=="__main__":main()
