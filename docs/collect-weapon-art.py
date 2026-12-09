"""Collect only weapon illustrations used by the companion, with integrity and source records."""
import concurrent.futures
import hashlib
import io
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/wiki/art/weapons'
OUT.mkdir(parents=True, exist_ok=True)
data = json.loads(re.search(r'<script[^>]*id="data"[^>]*>(.*?)</script>', (ROOT/'src/index.html').read_text(), re.S)[1])
heroes = data['heroes']

class RestrictedRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, url):
        if urllib.parse.urlsplit(url).hostname != 'cdn.deadlock.wiki':
            raise ValueError('Unexpected asset redirect')
        return super().redirect_request(req, fp, code, msg, headers, url)

def collect(h):
    name, ident = h['name'], h['id']
    filename = name.replace(' ', '_') + '_Weapon.png'
    url = 'https://cdn.deadlock.wiki/' + urllib.parse.quote(filename, safe='_')
    try:
        req = urllib.request.Request(url, headers={'User-Agent':'DeadlockCompanion/1.0 (noncommercial fan guide)'})
        with urllib.request.build_opener(RestrictedRedirect()).open(req, timeout=15) as res:
            raw = res.read(6*1024*1024+1)
        if len(raw)>6*1024*1024: raise ValueError('Oversized asset')
        with Image.open(io.BytesIO(raw)) as image:
            image.load()
            if image.width<120 or image.width*image.height>16_000_000: raise ValueError('Unexpected dimensions')
            image = image.convert('RGBA'); image.thumbnail((800,400))
            stream = io.BytesIO(); image.save(stream,format='WEBP',quality=90,method=6); encoded = stream.getvalue()
            path = OUT/(ident+'.webp'); path.write_bytes(encoded)
        return {'hero':name,'id':ident,'key':'weapon:'+re.sub('[^a-z0-9]','',name.lower()),'path':str(path.relative_to(ROOT)),
                'source':url,'source_page':'https://deadlock.wiki/'+urllib.parse.quote(name.replace(' ','_')),
                'credit':'Valve; weapon capture provided by Deadlock Wiki contributors',
                'permission':'Noncommercial fan-guide use under Valve Steam Subscriber Agreement section 2.D; no ownership claimed.',
                'bytes':len(encoded),'sha256':hashlib.sha256(encoded).hexdigest()}
    except Exception as error:
        return {'hero':name,'id':ident,'source':url,'reason':str(error)[:180]}

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results=list(pool.map(collect,heroes))
assets=[r for r in results if 'key' in r]
missing=[r for r in results if 'key' not in r]
manifest={'assets':assets,'unavailable':missing,'fallback':'Original firing schematic; never substitute another hero weapon.'}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
if assets:
    sheet=Image.new('RGB',(960,160*((len(assets)+3)//4)), '#22211f')
    draw=ImageDraw.Draw(sheet)
    for i,a in enumerate(assets):
        im=Image.open(ROOT/a['path']).convert('RGBA');im.thumbnail((220,115))
        x=(i%4)*240; y=(i//4)*160
        sheet.paste(im,(x+(240-im.width)//2,y+8),im)
        draw.text((x+10,y+135),a['hero'],fill='#e9dfcb')
    sheet.save(OUT/'review-sheet.jpg',quality=90)
p=ROOT/'src/features/zip7-ui.js';s=p.read_text()
local={r['key']:'../'+r['path'] for r in assets}
s,n=re.subn(r'const weaponLocal=\{[^\n]*\};',lambda _: 'const weaponLocal='+json.dumps(local,separators=(',',':'))+';',s)
assert n==1
p.write_text(s)
print(f'Weapon illustrations: {len(assets)}/{len(heroes)}; {len(missing)} use the original schematic.')
