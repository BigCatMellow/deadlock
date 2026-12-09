#!/usr/bin/env python3
"""Stage 44 heroes' original game-art components and discover loading artwork.
No third-party wallpaper scraping, 3D renders, or runtime activation.
"""
import concurrent.futures as cf
import hashlib, io, json, re
import urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"docs/wiki/art/hero-intros"
API="https://api.deadlock-api.com/v1/assets/"
HOSTS={"api.deadlock-api.com","assets-bucket.deadlock-api.com","assets.deadlock-api.com"}
SSA="https://store.steampowered.com/subscriber_agreement/#2"
Image.MAX_IMAGE_PIXELS=40_000_000
def allowed(url):
    u=urllib.parse.urlsplit(url)
    return u.scheme=="https" and u.hostname in HOSTS and not u.username and not u.password
class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        assert allowed(newurl), "Unapproved redirect"
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def get(url,limit=24*1024*1024):
    assert allowed(url), "Unapproved source"
    req=urllib.request.Request(url,headers={"User-Agent":"DeadlockCompanion/1.0 (noncommercial guide)"})
    with urllib.request.build_opener(Redirect()).open(req,timeout=30) as f:
        raw=f.read(limit+1)
    assert len(raw)<=limit
    return raw
def norm(s):
    return re.sub("[^a-z0-9]","",str(s).lower())
def leaves(obj,path=()):
    if isinstance(obj,dict):
        for k,v in obj.items(): yield from leaves(v,path+(str(k),))
    elif isinstance(obj,list):
        for i,v in enumerate(obj): yield from leaves(v,path+(str(i),))
    elif isinstance(obj,str) and allowed(obj):
        yield "/".join(path),obj
def save(h,kind,url):
    raw=get(url)
    with Image.open(io.BytesIO(raw)) as im:
        assert im.format in {"PNG","WEBP","JPEG"}
        im.load()
        dims=list(im.size)
        assert min(dims)>=32
        im=im.convert("RGBA")
        if kind=="background": assert max(dims)>=1920, "Background below HD"
        if kind=="character": assert min(dims)>=600, "Character artwork too small"
        if kind=="character": assert im.getchannel("A").getextrema()==(0,255), "No transparent figure"
        # Preserve source dimensions; lossless conversion for wordmarks only.
        path=OUT/h["id"]/(kind+".webp")
        path.parent.mkdir(parents=True,exist_ok=True)
        im.save(path,"WEBP",quality=90,lossless=kind=="wordmark",method=4)
        raw2=path.read_bytes()
        with Image.open(path) as check:
            check.load()
            assert list(check.size)==dims
        return {"path":path.relative_to(ROOT).as_posix(),"source":url,"source_dimensions":dims,
                "dimensions":dims,"sha256":hashlib.sha256(raw2).hexdigest(),"bytes":len(raw2),
                "alpha_extrema":list(im.getchannel("A").getextrema()),"credit":"Valve Corporation",
                "permission_basis":SSA}
def main():
    targets=json.loads((ROOT/"docs/hero-render-sources.json").read_text())["heroes"]
    assert len(targets)==44
    rows=json.loads(get(API+"heroes?language=english&only_active=true",80*1024*1024))
    index=list(leaves(json.loads(get(API+"images",80*1024*1024))))
    assert index
    # Keep only relevant public image-family filenames, not unrelated assets.
    families=[(k,v) for k,v in index if re.search(r"loading|poster|select|render|portrait|hero_release_vote|_bg_psd",k,re.I)]
    print("Illustration-related image index entries",len(families),flush=True)
    def collect(h):
        out={"name":h["name"],"id":h["id"],"status":"unreviewed","assets":{},"errors":{}}
        match=[x for x in rows if norm(x.get("display_name") or x.get("name"))==norm(h["name"]) and x.get("development_state")=="release"]
        if len(match)!=1:
            out["errors"]["hero"]="No unique released hero"
            return out
        row=match[0]; im=row.get("images") or {}
        codes={h["id"].replace("-","_"),norm(h["name"])}
        for key in ("class_name","name","hero_name"):
            if isinstance(row.get(key),str): codes.add(row[key].lower().removeprefix("hero_"))
        for key in ("background_image","name_image","icon_hero_card"):
            if isinstance(im.get(key),str):
                stem=Path(urllib.parse.urlsplit(im[key]).path).stem
                code=re.sub(r"_(?:bg|background|name|card)(?:_psd)?$","",stem)
                if len(code)>2: codes.add(code.lower())
        def matches(k):
            return any(re.search(r"(?<![a-z0-9])"+re.escape(c)+r"(?![a-z0-9])",k.lower()) for c in codes if len(c)>2)
        leads=[{"index_path":k,"url":v} for k,v in families if matches(k)]
        out["candidate_links"]=leads
        out["metadata_image_fields"]=sorted(im)
        for kind,fields in (("background",("background_image","background_image_webp")),("wordmark",("name_image",))):
            urls=[im[k] for k in fields if isinstance(im.get(k),str) and allowed(im[k])]
            errors=[]
            for url in urls:
                try:
                    out["assets"][kind]=save(h,kind,url)
                    break
                except Exception as e: errors.append(str(e)[:160])
            else: out["errors"][kind]="; ".join(errors) or "No metadata URL"
        # Prefer a unique illustrated loading/poster family; never use hero card or model images.
        cand={}
        for lead in leads:
            p=lead["index_path"].lower()
            if not re.search(r"loading|poster|render",p) or re.search(r"background|_bg|_name|wordmark|icon|card|model",p): continue
            k=re.sub(r"\.(png|webp|jpg|jpeg)$","",p)
            if k not in cand or p.endswith(".png"): cand[k]=lead["url"]
        if len(cand)==1:
            try: out["assets"]["character"]=save(h,"character",next(iter(cand.values())))
            except Exception as e: out["errors"]["character"]=str(e)[:160]
        else: out["errors"]["character"]=f"{len(cand)} unique potential loading/poster families; needs source review"
        if {"background","wordmark","character"}<=out["assets"].keys():
            # Produce a review-only widescreen composition; not an official release title card.
            a=out["assets"]
            with Image.open(ROOT/a["background"]["path"]) as bg, Image.open(ROOT/a["character"]["path"]) as char, Image.open(ROOT/a["wordmark"]["path"]) as name:
                canvas=ImageOps.fit(bg.convert("RGBA"),(3840,2160),Image.Resampling.LANCZOS)
                char=char.convert("RGBA"); char=char.crop(char.getchannel("A").getbbox())
                char.thumbnail((2200,2120),Image.Resampling.LANCZOS)
                canvas.alpha_composite(char,(3840-char.width-100,2160-char.height))
                name=name.convert("RGBA"); name=name.crop(name.getchannel("A").getbbox())
                name.thumbnail((1400,600),Image.Resampling.LANCZOS)
                canvas.alpha_composite(name,(max(80,(1600-name.width)//2),(2160-name.height)//2))
                path=OUT/h["id"]/"intro.webp";canvas.convert("RGB").save(path,"WEBP",quality=90,method=4)
                data=path.read_bytes()
                out["assets"]["intro"]={"path":path.relative_to(ROOT).as_posix(),"dimensions":[3840,2160],"bytes":len(data),
                                         "sha256":hashlib.sha256(data).hexdigest(),"derived_from":["background","wordmark","character"],
                                         "visual_review":"pending","native_4k_detail":False}
        print(h["name"],sorted(out["assets"]),out["errors"],flush=True)
        return out
    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        result=list(pool.map(collect,targets))
    OUT.mkdir(parents=True,exist_ok=True)
    # Report coverage even when the source lacks a usable character; never call components complete title cards.
    counts={kind:sum(kind in x["assets"] for x in result) for kind in ("background","wordmark","character","intro")}
    manifest={"purpose":"Review candidates for hero introduction animation; not standalone asset distribution",
              "source":API,"permission_basis":SSA,"credit":"Valve Corporation; Deadlock API public asset delivery",
              "expected":44,"coverage":counts,"approved":0,"heroes":result}
    (OUT/"manifest.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    # Retain a compact file-family inventory for the next source review.
    (OUT/"source-families.json").write_text(json.dumps(sorted({k.rsplit("/",1)[0] for k,v in families}),indent=2)+"\n")
    sheet=Image.new("RGB",(6*320,8*210),"#202321");draw=ImageDraw.Draw(sheet)
    for i,h in enumerate(result):
        x,y=i%6*320,i//6*210
        key="intro" if "intro" in h["assets"] else "background"
        if key in h["assets"]:
            with Image.open(ROOT/h["assets"][key]["path"]) as im:
                im=ImageOps.contain(im.convert("RGB"),(310,175));sheet.paste(im,(x+(320-im.width)//2,y))
        draw.text((x+5,y+179),h["name"]+" / "+("intro candidate" if key=="intro" else "background only"),fill="white")
    sheet.save(OUT/"review-contact-sheet.jpg",quality=90)
    print("COVERAGE",json.dumps(counts),flush=True)
    assert counts["background"] or counts["wordmark"] or counts["intro"], "No artwork obtained"
if __name__=="__main__": main()
