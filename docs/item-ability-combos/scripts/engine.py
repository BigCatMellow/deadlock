#!/usr/bin/env python3
"""Item x ability combo engine (v2).

Reads the raw deadlock-api asset dumps (heroes.json, items.json), tags every shop
item's effects and every hero ability's scaling hooks, scores every item x ability
pair, every item x item chain, then beam-searches 2-9 item sets per engine.

Usage: python3 -I engine.py [raw_dir] [out_dir] run
  raw_dir defaults to ../raw (heroes.json + items.json from scripts/fetch_assets.py)
  out_dir defaults to ../output (combos.json, pairs.csv, builds.csv)
Without "run" it only loads and tags the data (handy for exec() from a test script).
"""
import json, re, html, math, sys, os, csv, collections, itertools

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else os.getcwd()
ARGS = [a for a in sys.argv[1:] if a != 'run']
SRC = ARGS[0] if len(ARGS) > 0 else os.path.join(HERE, '..', 'raw')
OUT = ARGS[1] if len(ARGS) > 1 else os.path.join(HERE, '..', 'output')
os.makedirs(OUT, exist_ok=True)
ITEMS = json.load(open(os.path.join(SRC, 'items.json')))
HEROES = json.load(open(os.path.join(SRC, 'heroes.json')))
BYC = {i['class_name']: i for i in ITEMS}
SP_REF = 60.0          # spirit from other sources when judging spirit-scaled numbers
W_COND, W_ACTIVE = 0.6, 0.5   # uptime weights for conditional / active item stats


def plain(t):
    t = re.sub(r"<svg.*?</svg>", "", t or "", flags=re.S)
    t = re.sub(r"<br\s*/?>", " ", t)
    t = re.sub(r"<[^>]+>", "", t)
    return re.sub(r"\s+", " ", html.unescape(t)).strip()


def num(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    m = re.match(r'^\s*(-?\d+(?:\.\d+)?)', str(v))
    return float(m.group(1)) if m else None


def prod(xs):
    p = 1.0
    for x in xs:
        p *= x
    return p

# ---------------------------------------------------------------- items
SHOP = [i for i in ITEMS if i.get('type') == 'upgrade' and i.get('shopable')]
SHOP_BY_CLASS = {i['class_name']: i for i in SHOP}

PPT = {
    'MODIFIER_VALUE_BONUS_ABILITY_DURATION_PERCENTAGE': 'dur',
    'MODIFIER_VALUE_TECH_RANGE_PERCENT': 'range',
    'MODIFIER_VALUE_TECH_RADIUS_PERCENT': 'radius',
    'MODIFIER_VALUE_COOLDOWN_REDUCTION_PERCENTAGE': 'cdr',
    'MODIFIER_VALUE_BONUS_ABILITY_CHARGES': 'charges',
    'MODIFIER_VALUE_COOLDOWN_BETWEEN_CHARGE_REDUCTION_PERCENTAGE': 'chargecd',
    'MODIFIER_VALUE_TECH_POWER': 'spirit',
    'MODIFIER_VALUE_TECH_POWER_PERCENT': 'spiritpct',
    'MODIFIER_VALUE_FIRE_RATE': 'firerate',
    'MODIFIER_VALUE_WEAPON_DAMAGE_INCREASE': 'weapon',
    'MODIFIER_VALUE_HEAL_AMP_CAST_PERCENT': 'healamp',
    'MODIFIER_VALUE_MELEE_DAMAGE_INCREASE': 'melee',
    'MODIFIER_VALUE_ITEM_COOLDOWN_REDUCTION_PERCENTAGE': 'itemcdr',
    'MODIFIER_VALUE_ULTIMATE_COOLDOWN_REDUCTION_PERCENTAGE': 'cdr_ult',
}
NAME_KIND = {
    'CooldownReductionOnChargedAbilities': 'cdr_charged',
    'BonusSpiritForChargedAbilities': 'spirit_charged',
    'ImbuedTechPower': 'spirit',
    'ImbuedCooldownReduction': 'cdr',
    'BonusAbilityChargesNonCharge': 'charges_noncharged',
    'CooldownBetweenChargeReduction': 'chargecd',
    'UltimateCooldownReduction': 'cdr_ult',
    'ItemCooldownReduction': 'itemcdr',
    'TechPowerPercent': 'spiritpct',
    'StackingTechRangeMultiplier': None, 'StackingTechRadiusMultiplier': None,
    'CooldownReductionPctOnOthers': None, 'CooldownReductionPerHit': None,
    'CooldownReductionOnProc': None, 'CooldownReductionOnHitMin': None,
    'CooldownReductionOnHitPct': None, 'EnableAbilityCharges': None,
    'ParryCooldownReduction': None,
    'ProcBaseAttackDamagePercent': None, 'ProcBaseAttackDamagePercentAltFire': None,
}
FORCE_MODE = {'BaseAttackDamagePercentAtMaxDuration': 'cond', 'AmbushBonusWeaponDamage': 'cond'}
FORCE_ITEM_MODE = {'Unstable Concoction': 'active'}
# Conditional value overrides where the raw value is per-stack (value, note)
PER_STACK = {'FireRatePerKill': 8}
# Stats that a trigger rule models instead (avoid double counting)
SKIP_ITEM_PROPS = {('Spellslinger', 'BonusFireRate'), ('Healing Tempo', 'BonusFireRate')}
TRIG = collections.defaultdict(list)
for n in ['Mystic Regeneration', 'Radiant Regeneration', 'Bullet Resist Shredder', 'Mystic Slow',
          'Mystic Vulnerability', 'Suppressor', 'Escalating Exposure', 'Healbane']:
    TRIG[n].append('spirit_dmg')
for n in ['Spirit Burn', 'Mystic Burst', 'Tankbuster', 'Mystic Conduit']:
    TRIG[n].append('big_hit')
TRIG['Lightning Scroll'].append('ult_dmg')
for n in ['Spellslinger', 'Radiant Regeneration', 'Shadow Weave']:
    TRIG[n].append('cast')
for n in ['Surge of Power', 'Quicksilver Reload', 'Mercurial Magnum']:
    TRIG[n].append('imbue_cast')
TRIG['Echo Shard'].append('echo')
TRIG['Refresher'].append('refresh')
TRIG['Healing Tempo'].append('heal')
for n in ['Slowing Bullets', 'Spirit Shredder', 'Tesla Bullets', 'Toxic Bullets', 'Weighted Shots',
          'Inhibitor', 'Siphon Bullets', 'Silencer', 'Armor Piercer', 'Lucky Shot', 'Capacitor',
          'Spirit Rend', 'Escalating Resilience', 'Burst Fire', 'Spiritual Overflow', 'Hollow Point',
          'Point Blank', 'Ricochet', 'Infinite Rounds', 'Intensifying Magazine', 'Stalker',
          'Restorative Shot', 'Mystic Shot', 'Headshot Booster', 'Headhunter', 'Weakening Headshot',
          'Crippling Headshot', 'Haunting Shot', 'Express Shot', 'Opening Rounds']:
    TRIG[n].append('bullet')
TRIG['Recharging Rush'].append('weapon_dmg_charges')
for n in ['Spirit Strike', 'Spirit Snatch', 'Melee Lifesteal', 'Lifestrike', 'Melee Charge',
          'Crushing Fists', 'Runed Gauntlets', 'Shadow Strike']:
    TRIG[n].append('melee')
for n in ['Frenzy', 'Bullet Resilience', 'Spirit Resilience', 'Berserker']:
    TRIG[n].append('low_hp')
TRIG['Seraphim Wings'].append('airborne')
TRIG['Ballistic Enchantment'].append('imbue_hits')
TRIG['Mystic Reverb'].append('imbue_echo_dmg')

EMITS = {
    'heal': ['Healing Rite', 'Healing Nova', 'Rescue Beam', 'Restorative Locket', 'Lifestrike',
             'Melee Lifesteal', 'Restorative Shot', 'Headhunter', 'Dispel Magic', 'Counterspell',
             'Rebuttal', 'Veil Walker', 'Radiant Regeneration', 'Mystic Conduit', 'Healbane',
             'Celestial Blessing'],
    'spirit_dmg': ['Torment Pulse', 'Cold Front', 'Arctic Blast', 'Alchemical Fire', 'Tesla Bullets',
                   'Capacitor', 'Mystic Shot', 'Spirit Strike', 'Spirit Snatch', 'Mystic Burst',
                   'Tankbuster', 'Spirit Burn', 'Lightning Scroll', 'Stalker', 'Haunting Shot',
                   'Mercurial Magnum', 'Scourge', 'Electric Slippers', 'Prism Blast'],
    'self_damage': ['Blood Tribute'],
    'multishot': ['Split Shot', 'Ricochet', 'Express Shot'],
    'charges': ['Extra Charge', 'Rapid Recharge', 'Cultist Sacrifice', 'Omnicharge Signet'],
    'resets': ['Echo Shard', 'Refresher'],
}
EMITS_NOTE = {'Ricochet': 'Ricochet text: bullets apply any bullet procs to nearby enemies.'}
COND_WORDS = re.compile(r"\b(when|whenever|after|while|upon|on a|on |each|if|next|per|every|charg|applying|"
                        r"stacks?|below|above|toggle|during|until)\b", re.I)


def item_sections(it):
    """property name -> (mode, text)."""
    out = {}
    for s in it.get('tooltip_sections') or []:
        st = s.get('section_type') or 'passive'
        for a in s.get('section_attributes') or []:
            txt = plain(a.get('loc_string'))
            names = list(a.get('properties') or []) + list(a.get('important_properties') or []) + \
                list(a.get('elevated_properties') or [])
            if st == 'innate':
                mode = 'always'
            elif st == 'active':
                mode = 'active'
            else:
                mode = 'cond' if (txt and COND_WORDS.search(txt)) else 'always'
            for n in names:
                if n not in out or out[n][0] == 'hidden':
                    out[n] = (mode, txt)
    return out


def ancestors(it, seen=None):
    seen = set() if seen is None else seen
    for c in it.get('component_items') or []:
        if c in SHOP_BY_CLASS and c not in seen:
            seen.add(c)
            ancestors(SHOP_BY_CLASS[c], seen)
    return seen


ITEMREC = {}
for it in SHOP:
    secs = item_sections(it)
    effects, own = [], []
    for k, p in (it.get('properties') or {}).items():
        if not isinstance(p, dict):
            continue
        v = num(p.get('value'))
        if v is None or v == 0 or (num(p.get('disable_value')) == v and p.get('disable_value') not in (None, '')):
            continue
        sf = p.get('scale_function') or {}
        stag = sf.get('specific_stat_scale_type')
        if stag in ('ETechDuration', 'ETechRange', 'ETechRadius', 'EItemCooldown'):
            own.append(dict(prop=k, value=v, tag=stag, label=p.get('label') or k))
        kind = NAME_KIND.get(k, PPT.get(p.get('provided_property_type')))
        if not kind or v < 0 or (it['name'], k) in SKIP_ITEM_PROPS:
            continue
        mode, txt = secs.get(k, ('hidden', ''))
        if it.get('imbue') and kind in ('dur', 'range', 'radius', 'cdr', 'spirit', 'charges',
                                        'charges_noncharged'):
            if k in ('ImbuedTechPower', 'ImbuedCooldownReduction') or kind in ('dur', 'range', 'radius', 'cdr', 'charges', 'charges_noncharged'):
                scope = 'imbued'
                mode = 'always'
            else:
                scope = 'all'
        else:
            scope = {'cdr_charged': 'charged', 'spirit_charged': 'charged', 'cdr_ult': 'ult',
                     'charges_noncharged': 'imbued'}.get(kind, 'all')
        if mode == 'hidden':
            # Unlisted stat: follow its listed sibling (radius hides behind range), else the item's
            # plain passive section, else active/conditional
            sib = {'TechRadiusMultiplier': 'TechRangeMultiplier',
                   'TechRadiusMultiplierBuff': 'TechRangeMultiplierBuff'}.get(k)
            if sib and sib in secs:
                mode = secs[sib][0]
            elif not it.get('tooltip_sections') or any(m == 'always' for m, _ in secs.values()):
                mode = 'always'
            elif it.get('is_active_item'):
                mode = 'active'
            else:
                mode = 'cond'
        if k in PER_STACK:
            v = v * PER_STACK[k]
        mode = FORCE_MODE.get(k, FORCE_ITEM_MODE.get(it['name'], mode))
        base_kind = {'cdr_charged': 'cdr', 'spirit_charged': 'spirit', 'cdr_ult': 'cdr'}.get(kind, kind)
        effects.append(dict(kind=base_kind, value=v, mode=mode, scope=scope, prop=k,
                            label=p.get('label') or k))
    texts = []
    for s in it.get('tooltip_sections') or []:
        for a in s.get('section_attributes') or []:
            t = plain(a.get('loc_string'))
            if t:
                texts.append(t)
    cd = num(((it.get('properties') or {}).get('AbilityCooldown') or {}).get('value'))
    ITEMREC[it['name']] = dict(
        name=it['name'], cls=it['class_name'], slot=it.get('item_slot_type'), tier=it.get('item_tier'),
        cost=it.get('cost'), active=bool(it.get('is_active_item')), imbue=it.get('imbue'),
        sb=(it.get('item_tier') == 5), effects=effects, own=own, triggers=sorted(set(TRIG.get(it['name'], []))),
        text=' '.join(texts), cooldown=cd or 0.0,
        components=[SHOP_BY_CLASS[c]['name'] for c in (it.get('component_items') or []) if c in SHOP_BY_CLASS],
        ancestors=sorted(SHOP_BY_CLASS[c]['name'] for c in ancestors(it)))
for n, lst in EMITS.items():
    for name in lst:
        if name in ITEMREC:
            ITEMREC[name].setdefault('emits', []).append(n)
for r in ITEMREC.values():
    r.setdefault('emits', [])
    if r['active']:
        r['emits'].append('cast')

# ---------------------------------------------------------------- abilities
SKIP_PROPS = {'AbilityUnitTargetLimit', 'AbilityPostCastDuration', 'TechPower', 'WeaponPower',
              'AbilityCastDelay', 'ChannelMoveSpeed', 'AbilityResourceCost'}
WEAPON_TAGS = {'EBaseWeaponDamageIncrease'}   # the item stat BaseAttackDamagePercent
MELEE_TAGS = {'ELightMeleeDamage', 'EHeavyMeleeDamage'}


def scale_of(p):
    sf = p.get('scale_function') or {}
    tags = []
    if sf.get('specific_stat_scale_type'):
        tags.append(sf['specific_stat_scale_type'])
    tags += list(sf.get('scaling_stats') or [])
    cls = sf.get('class_name') or ''
    if cls == 'scale_function_ability_charges':
        tags.append('EMaxChargesIncrease')
    elif cls == 'scale_function_ability_recharge_time':
        tags.append('ETechCooldownBetweenChargeUses')
    elif cls == 'scale_function_tech_duration' and 'ETechDuration' not in tags:
        tags.append('ETechDuration')
    elif cls in ('scale_function_tech_range', 'scale_function_tech_range_rounded') and 'ETechRange' not in tags:
        tags.append('ETechRange')
    elif cls == 'scale_function_tech_damage' and 'ETechPower' not in tags:
        tags.append('ETechPower')
    elif cls == 'scale_function_kinetic_carbine_damage':
        return set(), 0.0
    s = sf.get('stat_scale')
    return set(tags), (float(s) if s is not None else 0.0)


def human(k):
    k = re.sub(r'^(Ability|Tech)(?=[A-Z])', '', k)
    w = re.sub(r'(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])', ' ', k)
    return w[:1].upper() + w[1:].lower() if w else k


def role_of(name):
    n = name.lower()
    if name == 'AbilityCooldown':
        return 'cooldown'
    if name == 'AbilityCharges':
        return 'charges'
    if name == 'AbilityCooldownBetweenCharge':
        return 'chargecd'
    if name == 'AbilityCastRange':
        return 'castrange'
    if 'penalty' in n or 'reduction' in n and 'cooldown' not in n:
        return 'debuff'
    if n.endswith('persecond') and not re.search(r'damage|heal|dps', n):
        return 'rate'
    if re.search(r'interval|tickrate', n) and not re.search(r'damage|heal', n):
        return 'interval'
    if re.search(r'stun|immobil|silence|sleep|disarm|fear|freeze|petrif|knockup|toss', n) and \
            re.search(r'duration|time', n):
        return 'cc'
    if 'slow' in n:
        return 'slow'
    if 'reveal' in n:
        return 'reveal'
    if 'firerate' in n or 'fire_rate' in n:
        return 'firerate'
    if re.search(r'barrier|shield', n):
        return 'barrier'
    if re.search(r'heal|regen|lifesteal', n):
        return 'heal'
    if 'chance' in n:
        return 'chance'
    if re.search(r'cooldown', n):
        return 'passive_cd'
    if re.search(r'cost', n):
        return 'cost'
    if re.search(r'duration|lifetime|channeltime|window', n):
        return 'duration'
    if re.search(r'radius|width|height|size', n):
        return 'radius'
    if re.search(r'range|distance|length|reach', n):
        return 'distance'
    if re.search(r'damage|dps', n):
        return 'damage'
    if re.search(r'amp|vulnerab|percent|bonus', n):
        return 'amp'
    if re.search(r'count|stacks|max|charges|targets|bats|pieces|shots', n):
        return 'count'
    return 'other'


MAIN_DUR = re.compile(r'^(AbilityDuration|AbilityChannelTime|\w*Lifetime|BuffDuration|DebuffDuration|'
                      r'BurnDuration|BleedDuration)$')
IMP = {'damage': 1.0, 'duration': 1.0, 'cc': 0.8, 'slow': 0.3, 'reveal': 0.3, 'radius': 0.9,
       'distance': 0.7, 'castrange': 0.25, 'cooldown': 1.0, 'charges': 1.0, 'chargecd': 0.4,
       'firerate': 1.0, 'barrier': 0.8, 'heal': 0.8, 'chance': 0.9, 'amp': 0.8, 'count': 0.6,
       'passive_cd': 0.9, 'cost': 0.8, 'other': 0.3}
TEMPO_WIKI = {'Abrams', 'Dynamo', 'Kelvin', 'Lash', 'Mo & Krill', 'Ivy', 'Yamato', 'Warden', 'Victor',
              'Viscous', 'Lady Geist', 'McGinnis', 'Paige'}

HEROREC, ABIL = {}, []


def burst_factor(wi):
    """How much of a +50% fire rate bonus turns into shots for this gun (1 = all of it)."""
    try:
        b = int(wi.get('burst_shot_count') or 1)
        if b <= 1:
            return 1.0
        ti = float(wi.get('intra_burst_cycle_time') or 0)
        T = float(wi.get('cycle_time') or 0)
        if T <= 0:
            return 1.0
        base = (b - 1) * ti + T
        fast = (b - 1) * ti + T / 1.5
        return max(0.2, min(1.0, (base / fast - 1) / 0.5))
    except Exception:
        return 1.0


sel = [h for h in HEROES if h.get('player_selectable') and not h.get('disabled')]
for h in sorted(sel, key=lambda h: h['name']):
    w = BYC.get(h['items'].get('weapon_primary')) or {}
    wi = w.get('weapon_info') or {}
    HEROREC[h['name']] = dict(
        name=h['name'], shots=round(float(wi.get('shots_per_second') or 0), 2),
        burst=int(wi.get('burst_shot_count') or 1), pellets=int(wi.get('bullets') or 1),
        clip=wi.get('clip_size'), semi=bool(wi.get('is_semi_auto')), bf=round(burst_factor(wi), 2))
    for slot in ('signature1', 'signature2', 'signature3', 'signature4'):
        a = BYC.get(h['items'].get(slot))
        if not a:
            continue
        d = a.get('description') or {}
        desc = ' '.join(plain(d.get(k)) for k in ('desc', 'passive', 'active') if d.get(k))
        tdesc = [plain(d.get('t%d_desc' % i)) for i in (1, 2, 3)]
        props = {}
        for k, p in (a.get('properties') or {}).items():
            if k in SKIP_PROPS:
                continue
            v = num(p.get('value'))
            if v is None:
                continue
            tags, s = scale_of(p)
            dv = num(p.get('disable_value'))
            props[k] = dict(val=v, s=s, tags=tags, label=p.get('label') or p.get('postvalue_label') or k,
                            postfix=(p.get('postfix') or ''), cond=bool(p.get('usage_flags')),
                            dv=dv)
        for ti, u in enumerate((a.get('upgrades') or [])[:3], 1):
            for pu in u.get('property_upgrades') or []:
                n = pu.get('name')
                b = num(pu.get('bonus'))
                if b is None or n in SKIP_PROPS:
                    continue
                typ = pu.get('upgrade_type') or 'EAddToBase'
                pr = props.setdefault(n, dict(val=0.0, s=0.0, tags=set(), label=n, postfix='', cond=False,
                                              dv=None))
                if typ == 'EAddToBase':
                    pr['val'] += b
                elif typ == 'EAddToScale':
                    pr['s'] = (pr['s'] or 0.0) + b
                    pr['tags'].add(pu.get('scale_stat_filter') or 'ETechPower')
                elif typ == 'EMultiplyBase':
                    pr['val'] *= (1 + b / 100.0)
                elif typ == 'EMultiplyScale':
                    pr['s'] = (pr['s'] or 0.0) * (1 + b / 100.0)
        live = {}
        for k, pr in props.items():
            if pr['dv'] is not None and pr['val'] == pr['dv'] and k != 'AbilityCharges':
                continue
            if pr['val'] == 0 and not pr['s'] and k != 'AbilityCharges':
                continue
            pr['role'] = role_of(k)
            pr['unit'] = 's' if pr['postfix'] == 's' or pr['role'] in ('duration', 'cc', 'cooldown', 'interval') else \
                ('m' if pr['role'] in ('radius', 'distance', 'castrange') else ('%' if pr['postfix'] == '%' else ''))
            if not pr['unit'] and pr['tags'] & {'ETechRange', 'ETechRadius'}:
                pr['unit'] = 'm'
            if not pr['unit'] and pr['tags'] & {'ETechDuration', 'EChannelDuration'}:
                pr['unit'] = 's'
            if pr['label'] == k or not pr['label'].strip():
                pr['label'] = human(k)
            live[k] = pr
        beh = {b.replace('CITADEL_ABILITY_BEHAVIOR_', '') for b in a.get('behaviours') or []}
        cd = live.get('AbilityCooldown', {}).get('val', 0.0)
        ch = live.get('AbilityCharges', {}).get('val', 0.0)
        ult = a.get('ability_type') == 'ultimate'
        dl = desc.lower()
        dmg_props = [k for k, pr in live.items() if pr['role'] == 'damage']
        big = 0.0
        for k in dmg_props:
            pr = live[k]
            if 'dps' in k.lower() or 'persecond' in k.lower():
                continue
            big = max(big, pr['val'] + (pr['s'] * SP_REF if 'ETechPower' in pr['tags'] else 0))
        heal_props = [k for k, pr in live.items() if pr['role'] == 'heal' and pr['val'] > 0 and
                      not re.search(r'penalty|lifesteal', k.lower())]
        flags = dict(
            ult=ult, cd=cd, charges=ch, active=(cd > 0 or ult),
            spirit=bool([k for k in dmg_props if 'ETechPower' in live[k]['tags']]) or 'spirit damage' in dl,
            weapon=bool([k for k in dmg_props if live[k]['tags'] & WEAPON_TAGS]) or
            bool(re.search(r'weapon damage|bullet damage', dl)),
            heals=bool(heal_props) or 'CAN_HEAL_PLAYERS' in beh or
            bool(re.search(r'\b(heal|heals|healing to|restore health)\b', dl) and not
                 re.search(r'(reduc|prevents?) [a-z ]*heal', dl)),
            heals_allies='CAN_HEAL_PLAYERS' in beh or bool(re.search(r'(ally|allies)[^.]*heal|heal[^.]*(ally|allies)', dl)),
            bullets_spirit=('MagicDamagePerBullet' in live) or 'DamagePerChain' in live or
            bool(re.search(r'(bullets|weapon)[^.]{0,60}spirit damage', dl)),
            gun_buff=any(k in live and live[k]['val'] > 0 for k in
                         ('BonusFireRate', 'MinRoundsPerSecond', 'BulletSplitShot', 'WeaponDamageBonus',
                          'BaseAttackDamagePercent', 'MagicDamagePerBullet')),
            multishot=('BulletSplitShot' in live),
            gun_driven=bool([k for k in live if re.search(r'(PerBullet|PerShot|BulletHit|PerHit|PerBulletHit)', k)
                             and 'Damage' not in k]) or bool(re.search(
                r'(whenever you fire|weapon hits|your shots|shooting a target|shoot enemies|bullets also build|'
                r'deal weapon damage to summon)', dl + ' ' + ' '.join(tdesc).lower())),
            melee=('CountsAsLightMelee' in live or 'CountsAsHeavyMelee' in live or
                   any(live[k]['tags'] & MELEE_TAGS for k in live) or 'melee damage' in dl),
            melee_counts=('CountsAsLightMelee' in live or 'CountsAsHeavyMelee' in live),
            self_damage=bool(re.search(r'(sacrifice[^.]*health|damage to yourself|enemies and yourself|'
                                       r'you and the participant take|self damage|spirit damage to yourself)', dl)),
            damage_listener=bool(re.search(r'taking any damage', dl)),
            airborne='FLYING' in beh or bool(re.search(r'\b(airborne|glide|fly)\b', dl)),
            ticks=any(live[k]['role'] in ('interval', 'rate') for k in live),
            no_procs='does not apply item procs' in dl,
            permanent=bool(re.search(r'permanent', dl)),
            aoe=any(live[k]['role'] == 'radius' for k in live),
            big=big, channel='CHANNELLED' in beh,
        )
        ABIL.append(dict(hero=h['name'], slot=int(slot[-1]), name=a['name'], cls=a['class_name'],
                         type=a.get('ability_type'), desc=desc, tdesc=tdesc, props=live, flags=flags,
                         beh=sorted(beh)))
ABIL_BY_KEY = {(a['hero'], a['slot']): a for a in ABIL}

# ---------------------------------------------------------------- totals + evaluation
def new_totals():
    return dict(dur=[], range=[], radius=[], cdr=[], chargecd=[], charges=0.0, spirit=0.0, spiritpct=0.0,
                weapon=0.0, melee=0.0, healamp=0.0, firerate=0.0, trig=set(), items=[])


def imbue_ok(item, ab):
    t = item['imbue']
    f = ab['flags']
    if not t:
        return False
    if t == 'imbue_active_non_ult':
        return f['active'] and not f['ult']
    if t == 'imbue_active':
        return f['active']
    if t == 'imbue_modifier_value':
        kinds = {e['kind'] for e in item['effects'] if e['scope'] == 'imbued'}
        tags = set().union(*[pr['tags'] for pr in ab['props'].values()]) if ab['props'] else set()
        need = {'dur': {'ETechDuration', 'EChannelDuration'}, 'range': {'ETechRange'},
                'radius': {'ETechRadius'}, 'cdr': {'ETechCooldown'}, 'spirit': {'ETechPower'}}
        return any(tags & need.get(k, set()) for k in kinds)
    return False


def add_item(T, item, ab, imbued):
    f = ab['flags']
    for e in item['effects']:
        sc = e['scope']
        if sc == 'imbued' and not imbued:
            continue
        if sc == 'charged' and f['charges'] < 1:
            continue
        if sc == 'ult' and not f['ult']:
            continue
        if e['kind'] == 'charges_noncharged':
            if not imbued or f['charges'] >= 1:
                continue
            kind = 'charges'
        else:
            kind = e['kind']
        if kind == 'charges' and f['charges'] < 1 and e['kind'] != 'charges_noncharged':
            continue
        w = 1.0 if e['mode'] == 'always' else (W_COND if e['mode'] == 'cond' else W_ACTIVE)
        if item['name'] == "Diviner's Kevlar" and kind == 'spirit':
            w = 0.8 if f['ult'] else 0.35
        v = e['value'] * w
        if kind in ('dur', 'range', 'radius', 'cdr', 'chargecd'):
            T[kind].append(v / 100.0)
        elif kind in ('charges', 'spirit', 'spiritpct', 'weapon', 'melee', 'healamp', 'firerate'):
            T[kind] += v
    for t in item['triggers']:
        T['trig'].add((t, item['name'], imbued))
    T['items'].append(item['name'])


def agg(T):
    return dict(D=1 - prod(1 - x for x in T['dur']), R=1 - prod(1 - x for x in T['range']),
                A=1 - prod(1 - x for x in T['radius']), C=1 - prod(1 - x for x in T['cdr']),
                CC=1 - prod(1 - x for x in T['chargecd']), K=T['charges'],
                dSP=(SP_REF + T['spirit']) * (1 + T['spiritpct'] / 100.0) - SP_REF,
                W=T['weapon'], M=T['melee'], H=T['healamp'], F=T['firerate'])


def is_gen(pr):
    return pr['s'] < 0 and 'ELevelUpBoons' not in pr['tags'] and pr['role'] not in (
        'cooldown', 'passive_cd', 'chargecd', 'cost') and pr['unit'] != 's'


def pval(pr, G, sp, hook=None):
    """Property value under aggregated stats G (None = no items) at spirit sp.
    hook limits which stat is applied (for attribution)."""
    v = pr['val']
    tags = pr['tags']
    use = (lambda h: G is not None and (hook is None or hook == h))
    if 'ETechPower' in tags and pr['s'] > 0:
        v += pr['s'] * (sp if (hook is None or hook == 'spirit') else SP_REF)
    if G is None:
        return v
    if use('weapon') and tags & WEAPON_TAGS and G['W'] > 0 and pr['s'] > 0:
        v += pr['s'] * G['W']      # wiki: scaling value is added to the base
    if use('melee') and tags & MELEE_TAGS and G['M'] > 0:
        v *= 1 + 0.7 * G['M'] / 100.0
    if use('healamp') and 'EHealingOutput' in tags and G['H'] > 0:
        v *= 1 + G['H'] / 100.0
    if use('dur') and tags & {'ETechDuration', 'EChannelDuration'}:
        v *= 1 + G['D']
    if use('range') and 'ETechRange' in tags:
        v *= 1 + G['R']
    if use('radius') and 'ETechRadius' in tags:
        v *= 1 + G['A']
    if use('cdr') and 'ETechCooldown' in tags:
        v = v / max(0.05, 1 - G['C']) if is_gen(pr) else v * (1 - G['C'])
    if use('chargecd') and 'ETechCooldownBetweenChargeUses' in tags:
        v *= 1 - G['CC']
    if use('charges') and 'EMaxChargesIncrease' in tags and pr['val'] >= 1:
        v += G['K']
    return v


NOV = {  # novelty by (hook, role)
    ('spirit', 'damage'): 0.15, ('spirit', 'heal'): 0.4, ('spirit', 'barrier'): 0.4,
    ('dur', 'duration'): 0.6, ('dur', 'cc'): 0.5, ('dur', 'slow'): 0.25, ('dur', 'reveal'): 0.3,
    ('dur', 'heal'): 0.5, ('radius', 'radius'): 0.5, ('range', 'castrange'): 0.15,
    ('range', 'radius'): 0.7, ('range', 'distance'): 0.9, ('cdr', 'cooldown'): 0.2,
    ('cdr', 'passive_cd'): 0.9, ('cdr', 'cost'): 1.0, ('charges', 'charges'): 0.6,
    ('chargecd', 'chargecd'): 0.3, ('healamp', 'heal'): 0.3, ('weapon', 'damage'): 0.35,
    ('melee', 'damage'): 0.6,
}
# Spirit scaling a non-damage number is a less obvious boost, but only a few roles change how you play
SPIRIT_NOV = {'damage': 0.15, 'heal': 0.4, 'barrier': 0.4, 'duration': 0.55, 'cc': 0.6, 'radius': 0.6,
              'distance': 0.6, 'firerate': 0.85, 'count': 0.8, 'chance': 0.7, 'amp': 0.5, 'slow': 0.3}
HOOK_TAGS = [('spirit', {'ETechPower'}), ('dur', {'ETechDuration', 'EChannelDuration'}), ('range', {'ETechRange'}),
             ('radius', {'ETechRadius'}), ('cdr', {'ETechCooldown'}), ('chargecd', {'ETechCooldownBetweenChargeUses'}),
             ('charges', {'EMaxChargesIncrease'}), ('weapon', WEAPON_TAGS), ('melee', MELEE_TAGS),
             ('healamp', {'EHealingOutput'})]
HOOK_ACTIVE = {'spirit': 'dSP', 'dur': 'D', 'range': 'R', 'radius': 'A', 'cdr': 'C', 'chargecd': 'CC',
               'charges': 'K', 'weapon': 'W', 'melee': 'M', 'healamp': 'H'}


def hits_of(ab, G, sp):
    """(prop, interval_prop, before, after) for pulse/tick abilities."""
    P = ab['props']
    ivs = [k for k, pr in P.items() if pr['role'] in ('interval', 'rate') and pr['val'] > 0]
    if not ivs:
        return None
    mains = [k for k in P if MAIN_DUR.match(k) and P[k]['tags'] & {'ETechDuration', 'EChannelDuration'}]
    if not mains:
        return None
    order = ['AbilityDuration', 'AbilityChannelTime']
    mains.sort(key=lambda k: order.index(k) if k in order else 5)
    m = mains[0]
    iv = ivs[0]
    for k in ivs:
        if 'Pulse' in k or 'Explosion' in k or 'Grenades' in k:
            iv = k
    ivp = P[iv]

    def hits(Gx, spx):
        d = pval(P[m], Gx, spx)
        if ivp['role'] == 'rate':
            return d * ivp['val']
        return math.ceil(d / ivp['val'] - 1e-6)
    return m, iv, hits(None, SP_REF), hits(G, sp)


def fmt(v, unit):
    if unit == '%':
        return f"{v:.0f}%"
    if abs(v) >= 100:
        return f"{v:.0f}{unit}"
    if abs(v) >= 10:
        return f"{v:.1f}{unit}".replace('.0' + unit, unit) if unit else f"{v:.1f}".rstrip('0').rstrip('.')
    return (f"{v:.2f}".rstrip('0').rstrip('.')) + unit


def evaluate(ab, T, novelty_mode='pair'):
    """Return (score, lines). Each line: dict(prop,label,hook,kind,before,after,rel,nov,imp,conf,text)."""
    G = agg(T)
    sp = SP_REF + G['dSP']
    P, f = ab['props'], ab['flags']
    hero = HEROREC[ab['hero']]
    lines = []
    for k, pr in P.items():
        role = pr['role']
        if role in ('interval', 'rate', 'debuff', 'other') and not (pr['tags'] & {'ETechPower'} and role == 'other'):
            if role in ('interval', 'rate', 'debuff'):
                continue
        before = pval(pr, None, SP_REF)
        after = pval(pr, G, sp)
        if before <= 0 or abs(after - before) < 1e-9:
            continue
        if before < 0.1:
            continue
        if role in ('cooldown', 'passive_cd', 'cost', 'chargecd') and not is_gen(pr):
            rel = before / after - 1 if after > 0 else 2.0
        elif role == 'radius' and 'ETechRadius' in pr['tags']:
            rel = (after / before) ** 2 - 1
        else:
            rel = after / before - 1
        if rel <= 0:
            continue
        rel = min(rel, 3.0)
        # attribution by hook
        parts = []
        for hk, tg in HOOK_TAGS:
            if not (pr['tags'] & tg) or G[HOOK_ACTIVE[hk]] <= 0:
                continue
            a1 = pval(pr, G, sp, hook=hk)
            r1 = abs(a1 / before - 1) if before else 0
            if r1 > 1e-9:
                parts.append((hk, r1))
        if not parts:
            continue
        tot = sum(r for _, r in parts)
        for hk, r1 in parts:
            share = rel * r1 / tot
            if hk == 'spirit':
                nov = SPIRIT_NOV.get(role, 0.4)
                kind = 'spirit_damage' if role == 'damage' else 'spirit_utility'
            elif hk == 'cdr' and is_gen(pr):
                nov, kind = 1.0, 'cdr_generator'
            elif hk == 'cdr' and role != 'cooldown':
                nov, kind = NOV.get((hk, role), 0.9), 'cdr_passive'
            else:
                nov = NOV.get((hk, role), 0.5)
                kind = {'dur': 'duration', 'range': 'reach' if role == 'castrange' else 'distance',
                        'radius': 'area', 'cdr': 'cooldown', 'chargecd': 'charge_time', 'charges': 'charges',
                        'weapon': 'weapon_scaling', 'melee': 'melee_scaling', 'healamp': 'heal_amp'}[hk]
            imp = IMP.get(role, 0.3)
            if hk == 'dur' and role == 'duration' and not MAIN_DUR.match(k):
                imp *= 0.6
            conf = 'derived' if hk in ('weapon', 'melee') else 'data'
            lines.append(dict(prop=k, label=pr['label'], hook=hk, kind=kind, before=before, after=after,
                              rel=share, nov=nov, imp=imp, conf=conf, unit=pr['unit']))
    # derived: hits from duration
    hb = hits_of(ab, G, sp)
    if hb and hb[3] > hb[2] + 1e-6:
        m, iv, b0, b1 = hb
        rel = min(b1 / b0 - 1, 3.0) if b0 > 0 else 0
        if rel > 0:
            lines.append(dict(prop=iv, label='hits', hook='dur', kind='more_hits',
                              before=b0, after=b1, rel=rel * 0.5, nov=1.0, imp=1.0, conf='derived', unit='',
                              text=f"{ab['name']}: about {b0:.0f} → {b1:.0f} " +
                                   ('shots/ticks' if P[iv]['role'] == 'rate' else 'pulses/ticks') +
                                   " per cast (longer duration, same interval)"))
    # derived: growth per pulse (final size)
    for k, pr in P.items():
        if 'IncreasePer' in k and pr['role'] == 'radius' and hb:
            base_k = 'Radius' if 'Radius' in P else None
            if base_k:
                b0 = pval(P[base_k], None, SP_REF) + (hb[2] - 1) * pval(pr, None, SP_REF)
                b1 = pval(P[base_k], G, sp) + (hb[3] - 1) * pval(pr, G, sp)
                if b1 > b0 * 1.001:
                    lines.append(dict(prop=k, label='final radius', hook='dur', kind='growth', before=b0, after=b1,
                                      rel=min((b1 / b0) ** 2 - 1, 3.0) * 0.5, nov=1.0, imp=0.9, conf='derived', unit='m'))
    # fire rate on gun-driven abilities
    if G['F'] > 0 and (f['gun_driven'] or f['gun_buff']):
        rel = G['F'] / 100.0 * hero['bf']
        txt = (f"+{G['F']:.0f}% fire rate builds {ab['name']} faster (it runs on your shots)" if f['gun_driven'] else
               f"+{G['F']:.0f}% fire rate stacks with {ab['name']}'s gun buff")
        if hero['bf'] < 0.8:
            txt += f" (burst gun: about {hero['bf'] * 100:.0f}% of it counts)"
        lines.append(dict(prop='(your gun)', label='fire rate', hook='firerate', kind='fire_rate', before=0, after=0,
                          rel=rel, nov=0.9 if f['gun_driven'] else 0.5, imp=0.8, conf='derived', unit='', text=txt))
    # triggers
    seen = set()
    for t, iname, imbued in sorted(T['trig']):
        if (t, iname) in seen:
            continue
        seen.add((t, iname))
        L = None
        if t == 'heal' and f['heals']:
            rel = 0.35 * (1.5 if f['heals_allies'] else 1.0)
            L = dict(kind='heal_fire_rate', rel=rel, nov=1.0, imp=1.0,
                     conf='wiki' if ab['hero'] in TEMPO_WIKI else 'test',
                     text=f"{ab['name']} heals {'allies' if f['heals_allies'] else 'you'}: each heal gives +35% fire rate for 7s")
        elif t == 'spirit_dmg' and f['spirit'] and not f['no_procs']:
            if f['bullets_spirit']:
                L = dict(kind='gun_spirit_procs', rel=0.3, nov=1.0, imp=1.0, conf='test',
                         text=f"{ab['name']} puts spirit damage on your bullets, so {iname} should proc from your gun")
            elif f['ticks']:
                L = dict(kind='tick_procs', rel=0.15, nov=0.5, imp=0.8, conf='data',
                         text=f"{ab['name']} hits repeatedly, applying {iname} many times")
            else:
                L = dict(kind='spirit_procs', rel=0.08, nov=0.2, imp=0.6, conf='data',
                         text=f"{ab['name']} deals spirit damage, which triggers {iname}")
        elif t == 'big_hit' and f['big'] >= 80 and f['spirit'] and not f['no_procs']:
            L = dict(kind='big_hit', rel=0.15, nov=0.3, imp=0.8, conf='data',
                     text=f"{ab['name']} hits for about {f['big']:.0f} at {SP_REF:.0f} spirit, enough for {iname}")
        elif t == 'ult_dmg' and f['ult'] and (f['spirit'] or f['weapon']):
            L = dict(kind='ult_stun', rel=0.3, nov=0.5, imp=0.9, conf='data',
                     text=f"{iname} adds a stun and bonus damage to {ab['name']} (once per target)")
        elif t == 'cast' and iname == 'Spellslinger' and f['active']:
            cd_eff = max(1.0, f['cd'] * (1 - G['C'])) if f['cd'] > 0 else 999
            base_casts = max(1.0, f['charges'] + G['K']) if f['charges'] >= 1 else 1.0
            regen = (18.0 / cd_eff - 1 if cd_eff < 18 else 0) if f['cd'] >= 3 else 2.0
            casts = base_casts + max(0.0, regen)
            stacks = min(6.0, casts)
            rel = 0.11 * stacks * hero['bf']
            L = dict(kind='cast_stacks', rel=rel, nov=0.9 if stacks >= 4 else 0.4, imp=0.9, conf='derived',
                     text=f"{ab['name']} can be cast about {casts:.1f} times in 18s: {stacks:.0f} Spellslinger stacks "
                          f"(+{11 * stacks:.0f}% fire rate)")
        elif t == 'cast' and iname in ('Radiant Regeneration', 'Shadow Weave') and f['active']:
            L = dict(kind='cast_bonus', rel=0.05, nov=0.3, imp=0.5, conf='data',
                     text=f"Casting {ab['name']} triggers {iname}")
        elif t == 'imbue_cast' and imbued and f['active']:
            L = dict(kind='imbue_on_use', rel=0.12, nov=0.5, imp=0.7, conf='data',
                     text=f"{iname} on {ab['name']}: its bonus fires every cast")
        elif t == 'echo' and imbued and f['active'] and not f['ult'] and f['cd'] > 0:
            ic = ITEMREC[iname]['cooldown'] or 30
            rel = f['cd'] / (ic + f['cd'])
            L = dict(kind='extra_cast', rel=rel, nov=1.0 if f['permanent'] else 0.5, imp=1.0, conf='data',
                     text=f"Echo Shard resets {ab['name']} ({f['cd']:.0f}s): about +{rel * 100:.0f}% casts"
                          + (", and its stacks are permanent" if f['permanent'] else ''))
        elif t == 'refresh' and f['active'] and f['cd'] > 0:
            ic = ITEMREC[iname]['cooldown'] or 90
            rel = f['cd'] / (ic + f['cd'])
            L = dict(kind='extra_cast', rel=rel, nov=0.4, imp=0.8, conf='data',
                     text=f"Refresher resets {ab['name']}: about +{rel * 100:.0f}% casts")
        elif t == 'bullet' and f['gun_buff'] and not f['no_procs']:
            rel = 0.15 * (2.0 if f['multishot'] else 1.0)
            L = dict(kind='bullet_procs', rel=rel, nov=0.8 if f['multishot'] else 0.5, imp=0.8, conf='test',
                     text=f"{ab['name']} boosts your gun{' with multishot' if f['multishot'] else ''}, so {iname} procs more")
        elif t == 'weapon_dmg_charges' and f['charges'] >= 1:
            rel = 0.5 / max(1.0, f['charges'])
            L = dict(kind='charge_refund', rel=rel, nov=1.0, imp=1.0, conf='data',
                     text=f"Heavy gun damage refunds a {ab['name']} charge")
        elif t == 'melee' and f['melee']:
            L = dict(kind='melee_procs', rel=0.25, nov=0.8, imp=0.9, conf='data' if f['melee_counts'] else 'test',
                     text=f"{ab['name']} {'counts as melee' if f['melee_counts'] else 'deals melee damage'}, so {iname} applies")
        elif t == 'low_hp' and f['self_damage']:
            L = dict(kind='self_damage', rel=0.2, nov=1.0, imp=0.8, conf='test',
                     text=f"{ab['name']} costs your own health, which helps {iname} switch on")
        elif t == 'airborne' and f['airborne']:
            L = dict(kind='airborne', rel=0.25, nov=0.8, imp=0.9, conf='test',
                     text=f"{ab['name']} keeps you airborne for {iname}")
        elif t == 'imbue_hits' and imbued and (f['spirit'] or f['weapon']) and f['active']:
            n = 2 if f['aoe'] else 1
            L = dict(kind='ability_to_gun', rel=0.2 * n, nov=0.9, imp=0.9, conf='data',
                     text=f"Each hero hit by {ab['name']} gives you +20% weapon damage for 20s")
        elif t == 'imbue_echo_dmg' and imbued and (f['spirit'] or f['weapon']):
            L = dict(kind='echo_damage', rel=0.2, nov=0.5, imp=0.8, conf='data',
                     text=f"Mystic Reverb repeats part of {ab['name']}'s damage around the target")
        if L:
            L.update(prop='(trigger)', label=iname, hook='trigger', before=0, after=0, unit='')
            lines.append(L)
    # emitted behaviours that the ability listens for
    for iname in T['items']:
        it = ITEMREC[iname]
        if 'self_damage' in it['emits'] and f['damage_listener']:
            lines.append(dict(prop='(trigger)', label=iname, hook='trigger', kind='self_damage_charge', rel=0.4,
                              nov=1.0, imp=1.0, conf='test', before=0, after=0, unit='',
                              text=f"{iname} hurts you, and {ab['name']} charges from any damage taken"))
    return score_lines(lines, novelty_mode), lines


def score_lines(lines, novelty_mode='pair'):
    score = 0.0
    seen_kind = collections.Counter()
    for L in sorted(lines, key=lambda L: -L['rel'] * L['imp']):
        w = L['nov'] if novelty_mode == 'pair' else (0.35 + 0.65 * L['nov'])
        if L['hook'] == 'trigger':      # the 2nd, 3rd... trigger of the same kind adds less
            seen_kind[L['kind']] += 1
            w /= seen_kind[L['kind']]
        score += L['rel'] * L['imp'] * w
    return score


def line_text(ab, L):
    if L.get('text'):
        return L['text']
    u = L['unit']
    if L['kind'] == 'more_hits':
        return f"{ab['name']}: {L['label']} {L['before']:.0f} \u2192 {L['after']:.0f}"
    pct = (L['after'] / L['before'] - 1) * 100 if L['before'] else 0
    return f"{ab['name']} {L['label']}: {fmt(L['before'], u)} \u2192 {fmt(L['after'], u)} ({pct:+.0f}%)"


def pair_eval(item, ab):
    T = new_totals()
    imbued = imbue_ok(item, ab)
    add_item(T, item, ab, imbued)
    s, lines = evaluate(ab, T, 'pair')
    return s, lines, imbued


# ================================================================ search + export
FAMILY = {
    'area': 'Bigger', 'distance': 'Bigger', 'reach': 'Bigger', 'growth': 'Bigger',
    'duration': 'Longer', 'more_hits': 'Longer',
    'cooldown': 'More often', 'charges': 'More often', 'charge_time': 'More often', 'extra_cast': 'More often',
    'charge_refund': 'More often', 'cdr_generator': 'More often', 'cdr_passive': 'More often',
    'spirit_damage': 'Stronger', 'spirit_utility': 'Stronger', 'weapon_scaling': 'Stronger',
    'melee_scaling': 'Stronger', 'heal_amp': 'Stronger',
    'fire_rate': 'Gun', 'heal_fire_rate': 'Gun', 'cast_stacks': 'Gun', 'ability_to_gun': 'Gun',
    'bullet_procs': 'Gun', 'gun_spirit_procs': 'Gun', 'gun_speed': 'Gun',
    'tick_procs': 'Triggers', 'spirit_procs': 'Triggers', 'big_hit': 'Triggers', 'ult_stun': 'Triggers',
    'cast_bonus': 'Triggers', 'imbue_on_use': 'Triggers', 'melee_procs': 'Triggers', 'self_damage': 'Triggers',
    'airborne': 'Triggers', 'echo_damage': 'Triggers', 'self_damage_charge': 'Triggers',
    'item_scaling': 'Item chain', 'item_trigger': 'Item chain', 'anti': 'Clash',
}
STD = [n for n, r in ITEMREC.items() if not r['sb']]
ANC = {n: set(r['ancestors']) for n, r in ITEMREC.items()}


def conflict(c, st):
    """True if c can't be owned with the items in st (an upgrade consumes its component)."""
    return any(c in ANC[x] or x in ANC[c] for x in st)


def compact(ab_or_none, lines, n=6):
    def _w(x):
        L = x[1] if isinstance(x, tuple) else x
        return -L['rel'] * L['imp'] * (0.35 + 0.65 * L['nov'])
    lines = sorted(lines, key=_w)
    out, seen = [], set()
    for x in lines:
        ab, L = x if isinstance(x, tuple) else (ab_or_none, x)
        key = (ab['name'], L['prop']) if L['prop'] not in ('(trigger)', '(your gun)') else (L['label'], L['kind'])
        if key in seen:
            continue
        seen.add(key)
        out.append([L['kind'], L['conf'], line_text(ab, L), round(L['rel'] * L['imp'], 3), 1 if L['nov'] >= 0.8 else 0])
        if len(out) >= n:
            break
    return out


# ---------------- item x item chains (hero independent)
CHAIN = {}


def add_chain(a, b, score, kind, conf, text):
    key = (a, b)
    if key not in CHAIN or CHAIN[key][0] < score:
        CHAIN[key] = (score, kind, conf, text)


OWN_IMP = {'duration': 0.8, 'cc': 1.0, 'radius': 0.9, 'distance': 0.6, 'castrange': 0.4, 'heal': 0.8}
for an, A in ITEMREC.items():
    stats = collections.defaultdict(float)
    for e in A['effects']:
        if e['scope'] != 'all':
            continue
        w = 1.0 if e['mode'] == 'always' else (W_COND if e['mode'] == 'cond' else W_ACTIVE)
        stats[e['kind']] += e['value'] * w
    for bn, B in ITEMREC.items():
        if an == bn or an in ANC[bn] or bn in ANC[an]:
            continue
        # 1) generic stats that also scale other items
        for o in B['own']:
            hk = {'ETechDuration': 'dur', 'ETechRange': 'range', 'ETechRadius': 'radius', 'EItemCooldown': 'itemcdr'}[o['tag']]
            v = stats.get(hk, 0.0)
            if v <= 0:
                continue
            role = role_of(o['prop'])
            if hk == 'itemcdr':
                if not B['active'] or o['prop'] != 'AbilityCooldown':
                    continue
                rel = 1 / (1 - v / 100.0) - 1
                after = o['value'] * (1 - v / 100.0)
                txt = f"{an} also cuts {bn}'s cooldown: {fmt(o['value'], 's')} \u2192 {fmt(after, 's')}"
                imp = 0.9
            else:
                after = o['value'] * (1 + v / 100.0)
                rel = (after / o['value']) ** 2 - 1 if hk == 'radius' else after / o['value'] - 1
                lab = human(o['prop']).lower()
                unit = 's' if hk == 'dur' else 'm'
                txt = f"{an} also boosts {bn}'s {lab}: {fmt(o['value'], unit)} \u2192 {fmt(after, unit)}"
                imp = OWN_IMP.get(role, 0.4) * (1.0 if o['prop'] in ('AbilityDuration', 'Radius', 'AbilityCastRange') else 0.6)
            add_chain(an, bn, rel * imp, 'item_scaling', 'data', txt)
        # 2) one item's behaviour sets off the other's trigger
        em, tr = set(A['emits']), set(B['triggers'])
        if 'heal' in em and 'heal' in tr:
            add_chain(an, bn, 0.35 if A['active'] else 0.2, 'item_trigger', 'test',
                      f"{an} heals, and every heal gives +35% fire rate for 7s via {bn}")
        if 'spirit_dmg' in em and ('spirit_dmg' in tr):
            add_chain(an, bn, 0.12, 'item_trigger', 'data', f"{an} deals spirit damage on its own, applying {bn}")
        if 'multishot' in em and 'bullet' in tr:
            add_chain(an, bn, 0.25, 'item_trigger', 'test' if an != 'Ricochet' else 'data',
                      f"{an} adds extra bullets/targets, so {bn} procs more")
        if 'cast' in em and bn == 'Spellslinger':
            add_chain(an, bn, 0.1, 'item_trigger', 'data', f"Using {an} counts as a cast: +1 Spellslinger stack")
        if 'self_damage' in em and 'low_hp' in tr:
            add_chain(an, bn, 0.25, 'item_trigger', 'test', f"{an} spends your own health, helping {bn} switch on")
        if an == 'Fury Trance' and (set(B['triggers']) & {'cast', 'imbue_cast', 'echo', 'refresh'}):
            add_chain(an, bn, -0.3, 'anti', 'data',
                      f"Fury Trance silences you, so you can't cast abilities to use {bn} while it runs")
CHAIN_BY_ITEM = collections.defaultdict(list)
for (a, b), v in CHAIN.items():
    CHAIN_BY_ITEM[a].append((b, v))
    CHAIN_BY_ITEM[b].append((a, v))


def chain_bonus(items):
    s, out = 0.0, []
    st = set(items)
    for a in items:
        for b, v in CHAIN_BY_ITEM.get(a, []):
            if b in st and (a, b) in CHAIN:
                s += v[0] * (0.2 if v[1] == 'item_scaling' else 0.5)
                out.append(v)
    return s, out


# ---------------- engines
def ability_eval(ab, items):
    T = new_totals()
    for n in items:
        it = ITEMREC[n]
        add_item(T, it, ab, imbue_ok(it, ab))
    return evaluate(ab, T, 'build')


def kit_abs(hero):
    return [ABIL_BY_KEY[(hero, s)] for s in (1, 2, 3, 4) if (hero, s) in ABIL_BY_KEY]


IMB_TARGET = {}


def imb_target(hero, n):
    key = (hero, n)
    if key not in IMB_TARGET:
        best, bs = None, 0.0
        for ab in kit_abs(hero):
            if imbue_ok(ITEMREC[n], ab):
                s = pair_eval(ITEMREC[n], ab)[0]
                if s > bs:
                    best, bs = ab['slot'], s
        IMB_TARGET[key] = best
    return IMB_TARGET[key]


def casts18(ab, G):
    f = ab['flags']
    if not f['active'] or f['ult']:
        return 0.0
    cd_eff = max(1.0, f['cd'] * (1 - G['C'])) if f['cd'] > 0 else 999
    base = max(1.0, f['charges'] + G['K']) if f['charges'] >= 1 else 1.0
    regen = (18.0 / cd_eff - 1 if cd_eff < 18 else 0) if f['cd'] >= 3 else 2.0
    return base + max(0.0, regen)


def kit_eval(hero, items):
    total, allines = 0.0, []
    hr = HEROREC[hero]
    casts, heals = 0.0, []
    for ab in kit_abs(hero):
        T = new_totals()
        for n in items:
            it = ITEMREC[n]
            imb = bool(it['imbue']) and imb_target(hero, n) == ab['slot']
            add_item(T, it, ab, imb)
        s, lines = evaluate(ab, T, 'build')
        keep = [L for L in lines if L['kind'] not in ('cast_stacks', 'heal_fire_rate')]
        heals += [L for L in lines if L['kind'] == 'heal_fire_rate']
        casts += casts18(ab, agg(T))
        total += score_lines(keep, 'build')
        allines += [(ab, L) for L in keep]
    if 'Spellslinger' in items and casts > 0:
        stacks = min(6.0, casts)
        L = dict(kind='cast_stacks', rel=0.11 * stacks * hr['bf'], nov=0.9, imp=0.9, conf='derived', hook='trigger',
                 prop='(trigger)', label='Spellslinger', before=0, after=0, unit='',
                 text=f"Your kit casts about {casts:.0f} times in 18s: {stacks:.0f} Spellslinger stacks (+{11 * stacks:.0f}% fire rate)")
        total += L['rel'] * L['imp'] * (0.35 + 0.65 * L['nov'])
        allines.append((kit_abs(hero)[0], L))
    if heals:
        L = max(heals, key=lambda L: L['rel'])
        L = dict(L)
        if len(heals) > 1:
            L['rel'] *= 1.3
            L['text'] = f"{len(heals)} of your abilities heal: each heal gives +35% fire rate for 7s (Healing Tempo)"
        total += L['rel'] * L['imp'] * (0.35 + 0.65 * L['nov'])
        allines.append((kit_abs(hero)[0], L))
    cb, cl = chain_bonus(items)
    total += cb
    return total, allines, cl


GUN_ITEMS = [n for n in STD if any(e['kind'] == 'firerate' for e in ITEMREC[n]['effects'])] + ['Spellslinger', 'Healing Tempo']


def gun_eval(hero, items):
    hr = HEROREC[hero]
    T = new_totals()
    dummy = dict(flags=dict(charges=0, ult=False))
    for n in items:
        add_item(T, ITEMREC[n], dummy, False)
    G = agg(T)
    sp = SP_REF + G['dSP']
    parts = []
    if G['F'] > 0:
        parts.append(('items', G['F']))
    f0 = 0.0
    for ab in kit_abs(hero):
        for k, pr in ab['props'].items():
            if pr['role'] == 'firerate' and pr['val'] > 0 and not pr['val'] > 300:
                v0, v1 = pval(pr, None, SP_REF), pval(pr, G, sp)
                f0 += v0 * 0.5
                if v1 > v0:
                    parts.append((ab['name'] + ' (scaled)', (v1 - v0) * 0.5))
    casts = sum(casts18(ab, G) for ab in kit_abs(hero))
    if 'Spellslinger' in items:
        parts.append(('Spellslinger', 11 * min(6.0, casts)))
    if 'Healing Tempo' in items and (any(ab['flags']['heals'] for ab in kit_abs(hero)) or
                                     any('heal' in ITEMREC[n]['emits'] for n in items)):
        parts.append(('Healing Tempo', 35 * W_COND))
    F = sum(v for _, v in parts)
    eff = F * hr['bf']
    after = hr['shots'] * (1 + eff / 100.0)
    txt = (f"Fire rate +{F:.0f}% (" + ', '.join(f"{a} {v:.0f}%" for a, v in parts) + ")" +
           (f", burst gun keeps about {hr['bf'] * 100:.0f}%" if hr['bf'] < 0.95 else '') +
           f": about {hr['shots']:.1f} \u2192 {after:.1f} shots/s")
    L = dict(kind='gun_speed', rel=eff / 100.0, imp=1.0, nov=0.6, conf='derived', hook='firerate', prop='(your gun)',
             label='fire rate', before=0, after=0, unit='', text=txt)
    return eff / 100.0, [L]


def beam(cands, evalf, kmax=9, width=16, exhaustive2=False):
    best = {}
    states = [((), 0.0)]
    evals = 0
    for k in range(1, kmax + 1):
        seen, nxt = set(), []
        if k == 2 and exhaustive2:
            pool = [((), 0.0)]
            for a, b in itertools.combinations(cands, 2):
                if conflict(a, (b,)):
                    continue
                ns = tuple(sorted((a, b)))
                nxt.append((ns, evalf(ns)))
                evals += 1
        else:
            for st, _ in states:
                for c in cands:
                    if c in st or conflict(c, st):
                        continue
                    ns = tuple(sorted(st + (c,)))
                    if ns in seen:
                        continue
                    seen.add(ns)
                    nxt.append((ns, evalf(ns)))
                    evals += 1
        if not nxt:
            break
        nxt.sort(key=lambda x: -x[1])
        states = nxt[:width]
        best[k] = states[0]
    return best, evals


def run():
    import time
    t0 = time.time()
    names = sorted(ITEMREC)
    IDX = {n: i for i, n in enumerate(names)}
    # ---- pairs
    pairs, n_eval, n_any, n_beh = [], 0, 0, 0
    PAIRSC = {}
    for ai, ab in enumerate(ABIL):
        for n in names:
            s, lines, imb = pair_eval(ITEMREC[n], ab)
            n_eval += 1
            if s <= 0.004 or not lines:
                continue
            n_any += 1
            beh = any(L['nov'] >= 0.8 for L in lines)
            n_beh += beh
            PAIRSC[(ai, n)] = s
            pairs.append([ai, IDX[n], round(s, 3), 1 if imb else 0, compact(ab, lines, 5)])
    print('pairs', n_eval, 'non-zero', n_any, 'behaviour', n_beh, f'{time.time() - t0:.0f}s', flush=True)
    # ---- builds
    builds, total_evals = [], 0
    for ai, ab in enumerate(ABIL):
        cands = sorted([n for n in STD if PAIRSC.get((ai, n), 0) > 0.004], key=lambda n: -PAIRSC[(ai, n)])[:36]
        if len(cands) < 2:
            continue
        cache = {}

        def ev(st, ab=ab):
            if st not in cache:
                cache[st] = ability_eval(ab, st)[0]
            return cache[st]
        best, ne = beam(cands, ev, exhaustive2=True)
        total_evals += ne
        for k, (st, sc) in best.items():
            if k < 2:
                continue
            s, lines = ability_eval(ab, st)
            contrib = [round(s - ability_eval(ab, tuple(x for x in st if x != n))[0], 3) for n in st]
            builds.append(dict(e='a%d' % ai, k=k, items=[IDX[n] for n in st], s=round(s, 3), c=contrib,
                               lines=compact(ab, lines, 8), cost=sum(ITEMREC[n]['cost'] or 0 for n in st)))
    print('ability builds', len(builds), 'evals', total_evals, f'{time.time() - t0:.0f}s', flush=True)
    for hero in HEROREC:
        abs_ = kit_abs(hero)
        idxs = [ABIL.index(ab) for ab in abs_]
        score = collections.Counter()
        for ai in idxs:
            for n in STD:
                score[n] += PAIRSC.get((ai, n), 0)
        for (a, b), v in CHAIN.items():
            if v[0] > 0.1 and a in STD and b in STD:
                score[a] += 0.02
                score[b] += 0.02
        cands = [n for n, v in score.most_common(40) if v > 0.004]
        cache = {}

        def ev(st, hero=hero):
            if st not in cache:
                cache[st] = kit_eval(hero, st)[0]
            return cache[st]
        best, ne = beam(cands, ev, width=14)
        total_evals += ne
        for k, (st, sc) in best.items():
            if k < 2:
                continue
            s, al, cl = kit_eval(hero, st)
            contrib = [round(s - kit_eval(hero, tuple(x for x in st if x != n))[0], 3) for n in st]
            lines = compact(None, al, 10)
            for v in sorted(cl, key=lambda v: -abs(v[0]))[:3]:
                if v[1] != 'item_scaling' or v[0] >= 0.2:
                    lines.append([v[1], v[2], v[3], round(v[0], 3), 1 if v[1] != 'item_scaling' else 0])
            builds.append(dict(e='k:' + hero, k=k, items=[IDX[n] for n in st], s=round(s, 3), c=contrib,
                               lines=lines, cost=sum(ITEMREC[n]['cost'] or 0 for n in st)))
        # gun speed
        gc = list(dict.fromkeys(GUN_ITEMS))
        cache = {}

        def gv(st, hero=hero):
            if st not in cache:
                cache[st] = gun_eval(hero, st)[0]
            return cache[st]
        best, ne = beam(gc, gv, width=10)
        total_evals += ne
        for k, (st, sc) in best.items():
            if k < 2:
                continue
            s, L = gun_eval(hero, st)
            contrib = [round(s - gun_eval(hero, tuple(x for x in st if x != n))[0], 3) for n in st]
            builds.append(dict(e='g:' + hero, k=k, items=[IDX[n] for n in st], s=round(s, 3), c=contrib,
                               lines=[[L[0]['kind'], L[0]['conf'], L[0]['text'], round(s, 3), 0]],
                               cost=sum(ITEMREC[n]['cost'] or 0 for n in st)))
        print(hero, f'{time.time() - t0:.0f}s', flush=True)
    print('all builds', len(builds), 'evals', total_evals, f'{time.time() - t0:.0f}s', flush=True)
    chains = [[IDX[a], IDX[b], round(v[0], 3), v[1], v[2], v[3]] for (a, b), v in
              sorted(CHAIN.items(), key=lambda x: -abs(x[1][0])) if abs(v[0]) >= 0.02]
    slot = {'weapon': 'w', 'vitality': 'v', 'spirit': 's'}
    data = dict(
        meta=dict(generated=time.strftime('%Y-%m-%d'), source='api.deadlock-api.com /v1/assets/heroes + /v1/assets/items',
                  sp_ref=SP_REF, w_cond=W_COND, w_active=W_ACTIVE, pairs_scored=n_eval, pairs_nonzero=n_any,
                  pairs_behaviour=n_beh, sets_scored=total_evals, std_items=len(STD), all_items=len(names),
                  abilities=len(ABIL), heroes=len(HEROREC), family=FAMILY),
        heroes=[dict(n=h, shots=r['shots'], bf=r['bf']) for h, r in HEROREC.items()],
        abilities=[dict(h=a['hero'], s=a['slot'], n=a['name'], u=1 if a['flags']['ult'] else 0) for a in ABIL],
        items=[dict(n=n, c=slot.get(ITEMREC[n]['slot'], '?'), t=ITEMREC[n]['tier'], cost=ITEMREC[n]['cost'],
                    imb=ITEMREC[n]['imbue'] or '', sb=1 if ITEMREC[n]['sb'] else 0,
                    act=1 if ITEMREC[n]['active'] else 0, anc=[IDX[x] for x in ITEMREC[n]['ancestors']])
               for n in names],
        pairs=pairs, builds=builds, chains=chains)
    json.dump(data, open(os.path.join(OUT, 'combos.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
    with open(os.path.join(OUT, 'pairs.csv'), 'w', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['hero', 'ability', 'item', 'score', 'imbued', 'kind', 'confidence', 'effect'])
        for ai, ii, s, imb, lines in sorted(pairs, key=lambda p: -p[2]):
            for L in lines:
                w.writerow([ABIL[ai]['hero'], ABIL[ai]['name'], names[ii], s, imb, L[0], L[1], L[2]])
    with open(os.path.join(OUT, 'builds.csv'), 'w', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['engine', 'size', 'score', 'cost', 'items', 'top effects'])
        for b in builds:
            e = b['e']
            en = (ABIL[int(e[1:])]['hero'] + ' / ' + ABIL[int(e[1:])]['name']) if e[0] == 'a' else \
                (e[2:] + (' / whole kit' if e[0] == 'k' else ' / gun speed'))
            w.writerow([en, b['k'], b['s'], b['cost'], ' + '.join(names[i] for i in b['items']),
                        ' | '.join(L[2] for L in b['lines'][:4])])
    print('done', f'{time.time() - t0:.0f}s')


if 'run' in sys.argv[1:]:
    run()
