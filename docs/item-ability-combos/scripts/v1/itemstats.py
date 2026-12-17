"""v1 helper: one line per shop item with its ability-relevant stats and components (stdout).
Usage: python3 -I itemstats.py [raw_dir]"""
import json, os, sys
RAW = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'raw')
d = json.load(open(os.path.join(RAW, 'items.json')))
ups=[x for x in d if x.get('type')=='upgrade' and x.get('shopable')]
byclass={x['class_name']:x for x in d}
keep=('DURATION','RANGE','RADIUS','COOLDOWN','CHARGE','FIRE_RATE','TECH_POWER','WEAPON_DAMAGE','HEAL_AMP','BARRIER','TECH_DAMAGE_PERCENT','SPLIT','MULTISHOT')
for x in sorted(ups,key=lambda x:(x.get('item_slot_type',''),x.get('item_tier',0),x['name'])):
    props=x.get('properties') or {}
    out=[]
    for k,v in props.items():
        if not isinstance(v,dict): continue
        val=v.get('value'); mv=v.get('css_class') or ''
        lab=v.get('label') or ''
        t=str(v.get('provided_property_type') or '')
        if any(s in t for s in keep) or any(s in k.upper() for s in ('FIRERATE','CHARGES','DURATIONPERCENT','RANGEMULT','RADIUSMULT','COOLDOWNREDUCTION','SPIRITPOWER','TECHPOWER')):
            if val not in (None,'0','0.0',0):
                out.append(f"{k}={val}")
    comps=[byclass[c]['name'] for c in (x.get('component_items') or []) if c in byclass]
    sb=' SB' if x.get('item_tier')==5 else ''
    act=' act' if x.get('is_active_item') else ''
    print(f"{x['name']} [{x.get('item_slot_type')} T{x.get('item_tier')}{act}{sb}] from={'/'.join(comps) or '-'} :: {'; '.join(out)[:260]}")
