#!/usr/bin/env python3
"""Inspect public image index for illustrated roster art; no models or binary downloads."""
import json
import re
import urllib.request
import urllib.parse
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
API="https://api.deadlock-api.com/v1/assets/"
OUT=ROOT/"docs/wiki/art/hero-renders/illustrated-source-audit.json"
def read(endpoint):
    req=urllib.request.Request(API+endpoint,headers={"User-Agent":"DeadlockCompanion/1.0 (noncommercial guide)"})
    with urllib.request.urlopen(req,timeout=60) as f:
        data=f.read(80*1024*1024+1)
    assert len(data)<=80*1024*1024
    return json.loads(data)
def leaves(obj,path=()):
    if isinstance(obj,dict):
        for k,v in obj.items():
            yield from leaves(v,path+(str(k),))
    elif isinstance(obj,list):
        for i,v in enumerate(obj):
            yield from leaves(v,path+(str(i),))
    elif isinstance(obj,str):
        u=urllib.parse.urlsplit(obj)
        if u.scheme=="https" and u.hostname in {"assets-bucket.deadlock-api.com","assets.deadlock-api.com"} and not u.username and not u.password:
            yield "/".join(path),obj
def norm(s):
    return re.sub("[^a-z0-9]","",str(s).lower())
def main():
    targets=json.loads((ROOT/"docs/hero-render-sources.json").read_text())["heroes"]
    rows=read("heroes?language=english&only_active=true")
    assert isinstance(rows,list)
    index=list(leaves(read("images")))
    print("Image index URLs",len(index))
    assert index, "No recognized public CDN paths"
    result=[]
    # File families are discovery leads, not accepted images. Never download hidden assets.
    for hero in targets:
        matches=[h for h in rows if norm(h.get("display_name") or h.get("name"))==norm(hero["name"]) and h.get("development_state")=="release"]
        if len(matches)!=1:
            result.append({"hero":hero["name"],"status":"no unique released hero"})
            continue
        h=matches[0]
        images=h.get("images") or {}
        codes={hero["id"].replace("-","_"),norm(hero["name"])}
        for k in ("class_name","name","hero_name"):
            v=h.get(k)
            if isinstance(v,str):
                codes.add(v.removeprefix("hero_").lower())
        for k,v in images.items():
            if isinstance(v,str) and ("card" in k or "icon" in k):
                stem=Path(urllib.parse.urlsplit(v).path).stem
                code=re.split(r"_(?:card|sm|large|small|minimap|icon)(?:_|$)",stem)[0]
                if len(code)>2: codes.add(code.lower())
        candidates=[]
        for path,url in index:
            p=path.lower()+"/"+urllib.parse.urlsplit(url).path.lower()
            if not re.search(r"poster|illustrat|(?:hero|character)[_-]?(?:select|art|render)|concept|key[_-]?art",p):
                continue
            if any(re.search(r"(?<![a-z0-9])"+re.escape(c)+r"(?![a-z0-9])",p) for c in codes if len(c)>2):
                candidates.append({"index_path":path,"url":url})
        result.append({"hero":hero["name"],"status":"unreviewed","codenames":sorted(codes),
                       "metadata_image_fields":sorted(images),"candidates":candidates})
        print(hero["name"],len(candidates),flush=True)
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps({"source":API+"images","scope":"44 named released guide heroes; reference URLs only",
                              "approved":0,"heroes":result},indent=2)+"\n")
    print("Heroes with candidate links",sum(bool(x.get("candidates")) for x in result),"/",len(targets))
if __name__=="__main__":
    main()
