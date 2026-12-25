"""v1 helper: dump every hero ability (properties, scaling tags, upgrades) as text.
Usage: python3 -I abilities.py [raw_dir] [out_file]"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'raw')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', '..', 'catalogs', 'abilities.txt')
import json, re, html
items=json.load(open(os.path.join(RAW, 'items.json')))
heroes=json.load(open(os.path.join(RAW, 'heroes.json')))
byc={i['class_name']:i for i in items}
def plain(t):
    t=re.sub(r"<svg.*?</svg>","",t or "",flags=re.S); t=re.sub(r"<br\s*/?>"," ",t); t=re.sub(r"<[^>]+>","",t)
    return re.sub(r"\s+"," ",html.unescape(t)).strip()
SHORT={'ETechPower':'SP','ETechDuration':'DUR','ETechRange':'RNG','ETechRadius':'RAD','ETechCooldown':'CDR','EChannelDuration':'CHAN',
'EMaxChargesIncrease':'CHG+','ETechCooldownBetweenChargeUses':'CHGCD','EHealingOutput':'HEAL','EMeleeRange':'MELEERNG','EBaseWeaponDamageIncrease':'WPN%',
'EWeaponPower':'WPN','ELightMeleeDamage':'LMELEE','EHeavyMeleeDamage':'HMELEE','ELevelUpBoons':'LVL','EBulletDamage':'BULLET','EWeaponDamageScale':'WPNSCALE',
'EAirMoveDistanceScale':'AIRMOVE','EStatsCount':'STATS','EItemCooldown':'ITEMCD','EParryCooldown':'PARRYCD','ETechArmorDamageReduction':'SPRES'}
def sc(p):
    sf=p.get('scale_function') or {}
    out=[]
    if sf.get('specific_stat_scale_type'): out.append(SHORT.get(sf['specific_stat_scale_type'],sf['specific_stat_scale_type']))
    for s in sf.get('scaling_stats') or []: out.append(SHORT.get(s,s))
    if sf.get('class_name')=='scale_function_ability_charges': out.append('CHG+')
    if sf.get('class_name')=='scale_function_ability_recharge_time': out.append('CHGCD')
    if sf.get('stat_scale'): out.append('x%g'%sf['stat_scale'])
    return '/'.join(dict.fromkeys(out))
SKIP={'AbilityUnitTargetLimit','AbilityPostCastDuration','ChannelMoveSpeed','AbilityResourceCost','TechPower','WeaponPower'}
lines=[]
sel=[h for h in heroes if h.get('player_selectable') and not h.get('disabled')]
for h in sel:
    lines.append(f"\n######## {h['name']}")
    for slot in ('signature1','signature2','signature3','signature4'):
        a=byc.get(h['items'].get(slot))
        if not a: lines.append(f"  {slot}: MISSING"); continue
        d=a.get('description') or {}
        lines.append(f"=== [{slot[-1]}] {a['name']} ({a['class_name']}) type={a.get('ability_type')}")
        lines.append("  DESC: "+plain(d.get('desc')))
        for k in d:
            if k not in ('desc','t1_desc','t2_desc','t3_desc') and d[k] and isinstance(d[k],str):
                lines.append(f"  {k}: "+plain(d[k])[:400])
        beh=[b.replace('CITADEL_ABILITY_BEHAVIOR_','') for b in a.get('behaviours') or []]
        lines.append("  BEH: "+",".join(beh))
        props=a.get('properties') or {}
        ps=[]
        for k,p in props.items():
            if k in SKIP: continue
            v=p.get('value')
            if v in (None,'',0,'0','0.0',0.0): continue
            if str(p.get('disable_value'))==str(v): continue
            if k=='AbilityCooldownBetweenCharge' and str(v) in ('-1.0','-1'): continue
            s=sc(p)
            uf=p.get('usage_flags')
            ps.append(f"{k}={v}{(p.get('postfix') or '') if not str(v).endswith('m') else ''}" + (f"[{s}]" if s else "") + (f"{{{','.join(uf)}}}" if uf else ''))
        lines.append("  PROPS: "+"; ".join(ps))
        for n,t in enumerate((a.get('upgrades') or [])[:3],1):
            pu=[]
            for u in t.get('property_upgrades') or []:
                typ=u.get('upgrade_type','')
                pu.append(f"{u.get('name')} {u.get('bonus')}"+(f"({typ.replace('E','',1)})" if typ and typ!='EAddToBase' else '')+(f"<{u.get('scale_stat_filter')}>" if u.get('scale_stat_filter') else ''))
            lines.append(f"  T{n}: {plain(d.get('t%d_desc'%n))} || {'; '.join(pu)}")
open(OUT, 'w').write("\n".join(lines))
print(len(lines))
