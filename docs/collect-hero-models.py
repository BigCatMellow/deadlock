#!/usr/bin/env python3
"""Download only released roster hero_select GLBs into a temporary folder for rendering."""
import argparse
import hashlib
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGETS = json.loads((ROOT/"docs/hero-render-sources.json").read_text())["heroes"]
PILOT = {"abrams", "wraith", "mo-krill", "rem"}
API = "https://api.deadlock-api.com/v1/assets/heroes?language=english&only_active=true"

def norm(s):
    return re.sub("[^a-z0-9]", "", str(s).lower())

def allowed(url):
    u = urllib.parse.urlsplit(url)
    return u.scheme=="https" and not u.username and not u.password and (u.hostname or "").endswith(".deadlock-api.com")

class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl):
            raise ValueError("Unapproved redirect")
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def get(url,limit):
    if not allowed(url):
        raise ValueError("Unapproved host")
    request = urllib.request.Request(url,headers={"User-Agent":"DeadlockCompanion/1.0 (noncommercial guide)"})
    with urllib.request.build_opener(Redirect()).open(request,timeout=45) as response:
        data = response.read(limit+1)
    if len(data)>limit:
        raise ValueError("Response too large")
    return data

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("directory",type=Path)
    parser.add_argument("--pilot",action="store_true")
    args=parser.parse_args()
    args.directory.mkdir(parents=True,exist_ok=True)
    rows=json.loads(get(API,40*1024*1024))
    if not isinstance(rows,list):
        raise ValueError("Unexpected catalog")
    result=[]
    for hero in TARGETS:
        if args.pilot and hero["id"] not in PILOT:
            continue
        row={"id":hero["id"],"name":hero["name"]}
        matches=[h for h in rows if norm(h.get("display_name") or h.get("name"))==norm(hero["name"]) and h.get("development_state")=="release"]
        try:
            if len(matches)!=1:
                raise ValueError("No unique released hero")
            h=matches[0]
            url=h.get("models",{}).get("hero_select")
            if not isinstance(url,str) or not urllib.parse.urlsplit(url).path.endswith(".glb"):
                raise ValueError("No hero_select GLB")
            data=get(url,80*1024*1024)
            if data[:4]!=b"glTF":
                raise ValueError("Not GLB")
            (args.directory/(hero["id"]+".glb")).write_bytes(data)
            row.update(source=url,source_sha256=hashlib.sha256(data).hexdigest(),source_bytes=len(data),status="ready")
        except Exception as ex:
            row.update(status="missing",reason=str(ex)[:250])
        result.append(row)
        print(row["name"],row["status"],row.get("reason",""),flush=True)
    (args.directory/"models.json").write_text(json.dumps(result,indent=2)+"\n")
    if not any(x["status"]=="ready" for x in result):
        raise SystemExit("No released pose models available")

if __name__=="__main__":
    main()
