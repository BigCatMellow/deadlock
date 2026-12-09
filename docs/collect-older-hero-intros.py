#!/usr/bin/env python3
"""Collect missing hero intro candidates from public versioned game asset metadata."""
import importlib.util
import hashlib, io, json, re
from pathlib import Path
from PIL import Image, ImageOps
from defusedxml import ElementTree
import cairosvg

spec=importlib.util.spec_from_file_location("base",Path(__file__).with_name("collect-hero-intros.py"))
base=importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
ROOT,OUT=base.ROOT,base.OUT
def store(h,kind,url):
    raw=base.get(url)
    source_hash=hashlib.sha256(raw).hexdigest()
    if kind=="wordmark" and (url.lower().endswith(".svg") or b"<svg" in raw[:4096]):
        assert len(raw)<=2_000_000
        root=ElementTree.fromstring(raw)
        assert root.tag.rsplit("}",1)[-1]=="svg"
        # Do not resolve references outside the supplied graphic.
        for node in root.iter():
            assert node.tag.rsplit("}",1)[-1] not in {"script","foreignObject","image","style"}
            for key,val in node.attrib.items():
                if key.rsplit("}",1)[-1]=="href": assert val.startswith("#")
                assert not re.search(r"@import|url\s*\(\s*['\"]?(?!#)[^)]",val,re.I)
        raw=cairosvg.svg2png(bytestring=raw,output_width=1600,unsafe=False)
    with Image.open(io.BytesIO(raw)) as im:
        im.load()
        assert im.format in {"PNG","WEBP","JPEG"}
        dims=list(im.size)
        assert min(dims)>=32
        im=im.convert("RGBA")
        if kind=="selection":
            assert min(dims)>=600, "Not a high-resolution figure"
        p=OUT/h["id"]/(kind+"-candidate.webp")
        p.parent.mkdir(parents=True,exist_ok=True)
        im.save(p,"WEBP",quality=94,lossless=kind=="wordmark")
    data=p.read_bytes()
    with Image.open(p) as check:
        check.load()
        assert list(check.size)==dims
    return {"path":p.relative_to(ROOT).as_posix(),"source":url,"dimensions":dims,
            "sha256":hashlib.sha256(data).hexdigest(),"source_sha256":source_hash,
            "credit":"Valve Corporation","permission_basis":base.SSA,"visual_review":"deferred"}
def main():
    release=json.loads((OUT/"release-manifest.json").read_text())
    missing=set(release["missing_heroes"])
    targets=[h for h in json.loads((ROOT/"docs/hero-render-sources.json").read_text())["heroes"] if h["name"] in missing]
    assert len(targets)==len(missing)==26
    sources=[]; errors={}
    # 6518 is an example of a supported version in the public API documentation.
    # 6795 is an observed game build cited in public hero documentation.
    for version in (None,6795,6518):
        url=base.API+"heroes?language=english&only_active=true"+("&client_version="+str(version) if version else "")
        try:
            rows=json.loads(base.get(url,80*1024*1024))
            assert isinstance(rows,list)
            sources.append((version,rows))
        except Exception as e: errors[str(version)]=str(e)[:180]
    assert sources,"No source metadata reachable"
    index=list(base.leaves(json.loads(base.get(base.API+"images",80*1024*1024))))
    families={}
    records=[]
    for h in targets:
        rec={**h,"assets":{},"attempts":[],"candidate_links":[]}
        matches=[(v,row) for v,rows in sources for row in rows if base.norm(row.get("display_name") or row.get("name"))==base.norm(h["name"])]
        codes={h["id"].replace("-","_"),base.norm(h["name"])}
        for v,row in matches:
            if isinstance(row.get("class_name"),str): codes.add(row["class_name"].lower().removeprefix("hero_"))
            for k,u in (row.get("images") or {}).items():
                if k in {"background_image","name_image","icon_hero_card"} and isinstance(u,str):
                    stem=Path(u.split("?")[0]).stem
                    code=re.sub(r"_(?:bg|background|name|card)(?:_psd)?$","",stem)
                    if len(code)>2: codes.add(code.lower())
        options={"wordmark":[],"selection":[]}
        for v,row in matches:
            for key,url in (row.get("images") or {}).items():
                if not isinstance(url,str) or not base.allowed(url): continue
                if key in {"name_image","name_image_webp"}: options["wordmark"].append((url,v,key))
                if re.fullmatch(r"(?:selection|hero_select|loading_screen|poster)(?:_image)?(?:_webp)?",key): options["selection"].append((url,v,key))
        for path,url in index:
            low=path.lower()
            if not re.search(r"hero|loading|poster",low): continue
            if not any(re.search(r"(?<![a-z0-9])"+re.escape(code)+r"(?![a-z0-9])",low) for code in codes if len(code)>2): continue
            if re.search(r"icon|card|hud|model|vote|sticker|minimap|_bg|background",low): continue
            if re.search(r"selection|select|loading|poster",low):
                rec["candidate_links"].append({"path":path,"source":url})
                if re.search(r"\.(png|webp|jpg)$",low): options["selection"].append((url,None,path))
        for kind,opts in options.items():
            seen=set()
            for url,v,key in opts:
                if url in seen: continue
                seen.add(url)
                try:
                    rec["assets"][kind]=store(h,kind,url)
                    rec["assets"][kind].update(client_version=v,source_field=key)
                    break
                except Exception as e: rec["attempts"].append({"kind":kind,"source":url,"error":str(e)[:180]})
        if {"wordmark","selection"}<=rec["assets"].keys():
            bg=OUT/h["id"]/"background.webp"
            if bg.exists():
                with Image.open(bg) as b,Image.open(ROOT/rec["assets"]["selection"]["path"]) as c,Image.open(ROOT/rec["assets"]["wordmark"]["path"]) as n:
                    canvas=ImageOps.fit(b.convert("RGBA"),(3840,2160))
                    # Preserve a rectangular selection image if opaque; never distort.
                    c=c.convert("RGBA");c.thumbnail((2240,2160),Image.Resampling.LANCZOS)
                    canvas.alpha_composite(c,(3840-c.width,(2160-c.height)//2))
                    n=n.convert("RGBA");n.thumbnail((1440,700),Image.Resampling.LANCZOS)
                    canvas.alpha_composite(n,((1600-n.width)//2,(2160-n.height)//2))
                    p=OUT/h["id"]/"composed-candidate.webp";canvas.convert("RGB").save(p,"WEBP",quality=92)
                    rec["assets"]["composition"]={"path":p.relative_to(ROOT).as_posix(),"dimensions":[3840,2160],"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"derived_from":["background","selection","wordmark"],"native_4k_detail":False,"visual_review":"deferred"}
        records.append(rec)
        print(h["name"],sorted(rec["assets"]),flush=True)
    counts={k:sum(k in h["assets"] for h in records) for k in ("wordmark","selection","composition")}
    (OUT/"older-hero-candidates.json").write_text(json.dumps({"expected":26,"coverage":counts,"source_versions":[v for v,_ in sources],"source_errors":errors,"heroes":records,"note":"Unreviewed candidates; no UI activation; not official release cards"},indent=2)+"\n")
    print("COVERAGE",counts,flush=True)
if __name__=="__main__": main()
