"""v1 helper: dump every shop item (tooltip text, stats, scaling) as text.
Usage: python3 -I catalog.py [raw_dir] [out_file]"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'raw')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '..', 'catalogs', 'items.txt')
import json, re, html, sys
items=json.load(open(os.path.join(RAW, 'items.json')))
def plain(t):
    t=re.sub(r"<svg.*?</svg>","",t or "",flags=re.S); t=re.sub(r"<br\s*/?>"," ",t); t=re.sub(r"<[^>]+>","",t)
    return re.sub(r"\s+"," ",html.unescape(t)).strip()
up=[i for i in items if i.get('type')=='upgrade' and i.get('shopable')]
up.sort(key=lambda u:(u.get('item_slot_type'),u.get('cost') or 0,u['name']))
out=[]
for u in up:
    out.append(f"## {u['name']} [{u.get('item_slot_type')} T{u.get('item_tier')} ${u.get('cost')}] active={u.get('is_active_item')} class={u['class_name']}")
    for s in u.get('tooltip_sections') or []:
        for a in s.get('section_attributes') or []:
            t=plain(a.get('loc_string'))
            if t: out.append(f"  [{s.get('section_type')}] {t}")
    for k,p in (u.get('properties') or {}).items():
        v=p.get('value')
        if v in (None,'0',0,'0.0',0.0,'-1','') : continue
        if str(p.get('disable_value'))==str(v): continue
        lab=p.get('label') or p.get('postvalue_label') or ''
        ppt=p.get('provided_property_type','')
        sf=p.get('scale_function') or {}
        sc=sf.get('specific_stat_scale_type') or ','.join(sf.get('scaling_stats') or [])
        if sf.get('stat_scale'): sc+=f"x{sf['stat_scale']}"
        out.append(f"    {k}={v}{p.get('postfix','') or ''} {('('+lab+')') if lab else ''} {ppt.replace('MODIFIER_VALUE_','MV_') if ppt else ''} {('scale:'+sc) if sc else ''} {('cond:'+p['conditional']) if p.get('conditional') else ''}".rstrip())
open(OUT, 'w').write("\n".join(out))
print(len(up))
