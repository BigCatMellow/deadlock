"""Regenerate the Companion shop filters from an installed game. See docs/shop-filters.md."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "src/features/shop-filters-data.js"
PREFIX = "EShopFilter"
CATEGORY = "CitadelShopFilterCategory_"

# Build 6965. Filter suffixes on the left, game enum names on the right.
# Slash separates positive and negative outcomes. Plus means set both bits.
PROVIDED = {
    "Barrier": (
        "BARRIER_HEALTH",
    ),
    "BulletVuln": (
        "BULLET_AND_MELEE_RESIST_REDUCTION",
    ),
    "DebuffResist": (
        "STATUS_RESISTANCE",
    ),
    "FireRateReduction": (
        "FIRE_RATE_SLOW",
    ),
    "HP": (
        "HEALTH_MAX",
        "HEALTH_MAX_PERCENT",
        "BASE_HEALTH_PERCENT",
    ),
    "Healing/AntiHeal": (
        "HEAL_AMP_CAST_PERCENT",
        "HEAL_AMP_RECEIVE_PERCENT",
        "HEAL_AMP_REGEN_PERCENT",
    ),
    "JumpAndDash": (
        "MOVEMENT_GROUND_DASH_INCREASE_PERCENT",
        "AIR_MOVE_DISTANCE_INCREASE_PERCENT",
        "MOVEMENT_SLIDE_DISTANCE_SCALE",
        "BONUS_JUMP_VERTICAL_SPEED_PERCENT",
        "FREE_AIR_JUMPS",
        "AIR_CONTROL_PERCENT",
        "AIR_CONTROL_ACCEL_PERCENT",
        "AIR_DASH_DISTANCE_INCREASE_PERCENT",
    ),
    "Lifesteal": (
        "TECH_DAMAGE_TAKEN_HEALS_ATTACKER",
        "TECH_LIFESTEAL",
        "BULLET_LIFESTEAL",
        "HERO_BULLET_LIFESTEAL_EFFECTIVENESS",
        "HERO_SPIRIT_LIFESTEAL_EFFECTIVENESS",
    ),
    "Melee": (
        "MELEE_DAMAGE_INCREASE",
        "MELEE_TRAVEL_DISTANCE_PERCENTAGE",
    ),
    "MeleeResist": (
        "MELEE_RESIST",
        "PARRY_COOLDOWN_REDUCTION_FIXED",
        "PARRY_STUN_TIME_BONUS",
        "PARRY_COOLDOWN_REDUCTION_PERCENT",
    ),
    "MobilityReduction": (
        "MOVE_SPEED_LIMIT",
        "MOVEMENT_SPEED_SLOW_PERCENT",
    ),
    "MoveSpeed": (
        "MOVEMENT_SPEED_MAX",
    ),
    "OutOfCombatRegen": (
        "OUT_OF_COMBAT_HEALTH_REGEN",
    ),
    "PhysicalResist": (
        "BULLET_ARMOR_DAMAGE_RESIST",
        "BULLET_RESIST_NON_HERO",
    ),
    "Regen": (
        "HEALTH_REGEN_PER_SECOND",
        "REGEN_MAX_HEALTH_PERCENT_PER_SECOND",
    ),
    "SlowResist": (
        "MOVEMENT_SLOW_RESISTANCE",
    ),
    "SpiritAdditionalDamage/SpiritDamageReduction": (
        "TECH_DAMAGE_MULTIPLIER",
    ),
    "SpiritCooldownAndCharges": (
        "COOLDOWN_REDUCTION_PERCENTAGE",
        "COOLDOWN_BETWEEN_CHARGE_REDUCTION_PERCENTAGE",
        "ITEM_COOLDOWN_REDUCTION_PERCENTAGE",
        "ULTIMATE_COOLDOWN_REDUCTION_PERCENTAGE",
        "BONUS_ABILITY_CHARGES",
        "ENABLE_CHARGES",
    ),
    "SpiritDamage/SpiritDamageReduction": (
        "TECH_POWER",
        "TECH_POWER_PERCENT",
    ),
    "SpiritDuration": (
        "BONUS_ABILITY_DURATION_PERCENTAGE",
    ),
    "SpiritRange": (
        "TECH_RANGE_PERCENT",
        "TECH_RADIUS_PERCENT",
    ),
    "SpiritResist": (
        "TECH_RESIST",
    ),
    "SpiritVuln": (
        "TECH_RESIST_REDUCTION",
        "TECH_RESIST_PIERCING",
    ),
    "Sprint": (
        "SPRINT_SPEED_BONUS",
    ),
    "Stamina": (
        "STAMINA",
        "STAMINA_REGEN_PER_SECOND_PERCENTAGE",
    ),
    "WeaponAmmo": (
        "AMMO_CLIP_SIZE",
        "AMMO_CLIP_SIZE_PERCENT",
        "RELOAD_SPEED",
    ),
    "WeaponBulletVelocity": (
        "BONUS_BULLET_SPEED_PERCENT",
    ),
    "WeaponDamage+SpiritDamage/BulletDamageReduction+SpiritDamageReduction": (
        "ALL_DAMAGE_MULTIPLIER",
    ),
    "WeaponDamage/BulletDamageReduction": (
        "WEAPON_DAMAGE_INCREASE",
        "BULLET_DAMAGE_INCREASE",
        "CLOSE_RANGE_WEAPON_DAMAGE_INCREASE",
        "LONG_RANGE_BULLET_DAMAGE_INCREASE",
        "BONUS_CRIT_DAMAGE_PERCENT",
        "WEAPON_POWER",
        "WEAPON_DAMAGE_TO_NPC_INCREASE",
    ),
    "WeaponFireRate/FireRateReduction": (
        "FIRE_RATE",
    ),
    "WeaponRange": (
        "BONUS_ATTACK_RANGE_PERCENT",
        "BONUS_WEAPON_DAMAGE_CLOSE_RANGE_MAX_RANGE",
        "BONUS_BULLET_DAMAGE_LONG_RANGE_MIN_RANGE",
    ),
}

DISPLAY = {
    "Barrier": (
        "EBulletShieldHealth",
    ),
    "DebuffResist": (
        "EDebuffResist",
    ),
    "HP": (
        "EMaxHealth",
    ),
    "Healing": (
        "EHealingOutput",
        "EHealingAmp",
    ),
    "JumpAndDash": (
        "EAirJumpCount",
        "EAirMoveDistanceScale",
        "EGroundDashDistanceInMeters",
        "EAirDashDistanceInMeters",
        "EDashSpeedInMeters",
    ),
    "Lifesteal": (
        "ETechLifesteal",
        "EBulletLifesteal",
    ),
    "Melee": (
        "ELightMeleeDamage",
        "EHeavyMeleeDamage",
        "EBaseMeleeDamageIncrease",
        "EMeleeRange",
        "EMeleeTravelDistanceScale",
    ),
    "MeleeResist": (
        "EMeleeResist",
        "EParryCooldown",
    ),
    "MoveSpeed": (
        "EMaxMoveSpeed",
    ),
    "OutOfCombatRegen": (
        "EOOCHealthRegen",
    ),
    "PhysicalResist": (
        "EBulletArmorDamageReduction",
    ),
    "Regen": (
        "EBaseHealthRegen",
        "EExternalHealthRegen",
        "EHealthRegen",
    ),
    "SlowResist": (
        "ESlowResistance",
    ),
    "SpiritCooldownAndCharges": (
        "ETechCooldown",
        "ETechCooldownBetweenChargeUses",
        "EMaxChargesIncrease",
        "EItemCooldown",
        "EEnableAbilityCharges",
    ),
    "SpiritDamage": (
        "ETechPower",
    ),
    "SpiritDuration": (
        "ETechDuration",
        "EChannelDuration",
    ),
    "SpiritRange": (
        "ETechRange",
        "ETechRadius",
    ),
    "SpiritResist": (
        "ETechArmorDamageReduction",
    ),
    "Sprint": (
        "ESprintSpeed",
    ),
    "Stamina": (
        "EStamina",
        "EStaminaRegenPerSecond",
        "EStaminaRegenIncrease",
        "EStaminaCooldown",
        "EStaminaRegenPercent",
    ),
    "WeaponAmmo": (
        "EClipSize",
        "EReloadSpeed",
        "EReloadTime",
    ),
    "WeaponBulletVelocity": (
        "EBulletSpeed",
        "EBulletSpeedIncrease",
    ),
    "WeaponDamage": (
        "EWeaponPower",
        "EBulletDamage",
        "EBaseWeaponDamageIncrease",
    ),
    "WeaponFireRate": (
        "EFireRate",
        "ERoundsPerSecond",
    ),
    "WeaponRange": (
        "EWeaponRange",
        "EWeaponFalloffMinRange",
        "EWeaponFalloffMaxRange",
    ),
}


BY_PROPERTY = {v: f for f, values in PROVIDED.items() for v in values}
BY_DISPLAY = {v: f for f, values in DISPLAY.items() for v in values}
STATUS = {
    "StatusEffectEMP": "Status_Silence",
    "StatusEffectSilence": "Status_Silence",
    "StatusEffectStun": "Status_Stun",
    "StatusEffectImmobilize": "Status_Immobilize",
    "StatusEffectDisarmed": "Status_Disarm",
    "StatusEffectTethered": "Status_Grounded",
}


def menus(layout, english):
    labels = dict(re.findall(r'"((?:EShopFilter|CitadelShopFilterCategory_)\w+)"\s+"([^"]+)"',
                             english.read_text(encoding="utf-8-sig")))
    panels = ET.parse(layout).find(".//Panel[@id='FilterMenus']")

    def children(panel):
        for button in panel.findall("ToggleButton"):
            if 'Hidden' in button.get('class', '').split():
                continue
            if "filter" in button.attrib:
                key = button.attrib["filter"]
                yield dict(id=key, name=labels[key])
            else:
                key = button.attrib["text"].lstrip("#")
                group = button.attrib["filterGroup"]
                sub = panel.find(f"Panel[@id='{group}']")
                yield dict(id=key.removeprefix(CATEGORY), name=labels[key], children=list(children(sub)))

    result = []
    for panel in panels.findall("Panel"):
        key = panel.attrib["id"].removeprefix("FilterGroup")
        result.append(dict(id=key, name=labels[CATEGORY + key], groups=list(children(panel))))
    return result


def leaves(nodes):
    for node in nodes:
        if node["id"].startswith(PREFIX):
            yield node["id"]
        else:
            yield from leaves(node.get("groups") or node["children"])


def tooltip_names(item, generated):
    for section in item["m_vecTooltipSectionInfo"]:
        for row in section.get("m_vecSectionAttributes", []):
            yield from row.get("m_vecAbilityProperties", [])
            for important in row.get("m_vecImportantAbilityProperties", []):
                key = important["m_strImportantProperty"]
                if key in STATUS:
                    generated.add(STATUS[key])
                yield key
            yield from row.get("m_vecElevatedAbilityProperties", [])


def apply_property(result, name, prop):
    value = re.match(r"-?[\d.]+", prop.get("m_strValue", ""))
    if not value or not float(value[0]) or int(prop.get("m_bIsNegativeAttribute", 0)):
        return
    if int(prop.get("m_nRequiredUpgradeBits", "0"), 0) & 0x82:
        return
    kind = prop.get("m_eProvidedPropertyType", "MODIFIER_VALUE_INVALID").removeprefix("MODIFIER_VALUE_")
    scale = prop.get("m_subclassScaleFunction", {})
    function = scale.get("_class")
    tech = function == "scale_function_tech_damage"
    css = prop.get("m_strCSSClass")
    if kind == "INVALID":
        tag = BY_DISPLAY.get(prop.get("m_eDisplayType"))
        if tag and not (tech and tag == "SpiritDamage"):
            result.add(tag)
    elif kind in BY_PROPERTY:
        choices = BY_PROPERTY[kind].split("/")
        result.update(choices[-1 if float(value[0]) < 0 else 0].split("+"))

    heals = function in ("scale_function_healing_boon_scale", "scale_function_healing_spirit_scale")
    if function == "scale_function_single_stat" and scale.get("m_eSpecificStatScaleType") == "EHealingOutput":
        heals = True
    if heals and "Lifesteal" not in result:
        result.add("Healing")
    if function == "scale_function_base_weapon_damage" or (kind == "INVALID" and css == "bullet_damage"):
        result.add("PhysicalAdditionalDamage")
    if tech or (kind == "INVALID" and css == "tech_damage"):
        pct = re.search("pct|percent", name, re.I)
        result.add("SpiritAdditionalDamagePct" if pct else "SpiritAdditionalDamage")


def filters(item):
    generated = set()
    if item["m_eAbilityActivation"].split("_ACTIVATION_")[1] not in ("NONE", "PASSIVE"):
        generated.add("Active")
    if item.get("m_TargetAbilityEffectsToApply", "").startswith("CITADEL_TARGET_ABILITY_BEHAVIOR_IMBUE"):
        generated.add("Imbue")
    properties = {name.casefold(): prop for name, prop in item["m_mapAbilityProperties"].items()}
    for name in tooltip_names(item, generated):
        prop = properties.get(name.casefold())
        if prop is not None:
            apply_property(generated, name, prop)
        elif not name.startswith("StatusEffect"):
            raise ValueError(f"Unknown tooltip property {name}")

    def bits(field):
        return set(re.findall(r"EShopFilter\w+", item.get(field, "")))

    added = bits("m_eAdditionalShopFilters")
    disabled = bits("m_eDisableShopFilters")
    auto = {PREFIX + key for key in generated}
    return (auto - disabled) | added, added, auto, disabled


def generate(folder, game):
    tree = menus(folder / "menus.xml", game / "resource/localization/citadel_main/citadel_main_english.txt")
    order = list(leaves(tree))
    if not order or len(set(order)) != len(order):
        raise ValueError("Missing or duplicate menu filters")
    html = (ROOT / "src/index.html").read_text(encoding="utf-8")
    data = json.loads(html.split('id="data" type="application/json">')[1].split("</script>")[0])
    raw = json.loads((ROOT / "docs/item-ability-combos/raw/items.json").read_text(encoding="utf-8"))
    names = {}
    for row in raw:
        if row.get("shopable"):
            names.setdefault(row["name"], []).append(row["class_name"])
    game_items = json.loads((folder / "items.json").read_text(encoding="utf-8"))
    result = {}
    counts = Counter()
    for item in data["items"]:
        if item["tier"] not in (1, 2, 3, 4):
            continue
        key = item["id"]
        if key in result:
            raise ValueError(f"Duplicate item {key}")
        if len(names.get(item["name"], [])) != 1:
            raise ValueError(f"Refresh the API name-to-class index for {key}")
        game_id = names[item["name"]][0]
        source = game_items[game_id]
        if source["m_iItemTier"] != f"EModTier_{item['tier']}":
            raise ValueError(f"Check tier for {key}")
        tags, added, auto, disabled = filters(source)
        unknown = tags.difference(order, {"EShopFilterStatus_Grounded"})
        if unknown:
            raise ValueError(f"{key}: unexpected filters {unknown}")
        result[key] = [tag for tag in order if tag in tags]
        if not result[key]:
            raise ValueError(f"No visible filter for {key}")
        counts.update(dict(added_items=bool(added), disabled_items=bool(disabled),
                           explicit=len(added.intersection(order)), overlap=len(added.intersection(auto, order)),
                           removed=len(disabled.intersection(auto, order)), total=len(result[key])))
    used = {tag for tags in result.values() for tag in tags}
    if not result or set(order) - used:
        raise ValueError(f"Empty filters: {set(order) - used}")
    print(len(result), "items,", len(order), "filters,", dict(counts))
    return "window.ShopFilters = " + json.dumps(dict(menus=tree, items=result), indent=2, ensure_ascii=False) + ";\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("citadel", type=Path)
    parser.add_argument("--dotnet", default="dotnet")
    parser.add_argument("--offline", action="store_true", help="Use only the local NuGet cache")
    parser.add_argument("--check", action="store_true", help="Compare without writing")
    args = parser.parse_args()
    version = (args.citadel / "steam.inf").read_text().splitlines()[0]
    if version != "ClientVersion=6965":
        print(f"WARNING: {version}. Confirm the filter rules still match build 6965.")
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        project, = (ROOT / "trainer/scripts/make-pictures").glob("*.csproj")
        shutil.copy(project, folder / "read.csproj")
        shutil.copy(Path(__file__).with_name("Program.cs"), folder)
        source = ["--source", str(Path.home() / ".nuget/packages")] if args.offline else []
        subprocess.run([args.dotnet, "restore", tmp, *source], check=True)
        subprocess.run([args.dotnet, "run", "--no-restore", "--project", tmp, "--",
                        args.citadel / "pak01_dir.vpk", tmp], check=True)
        text = generate(folder, args.citadel)
    if args.check:
        if text != OUTPUT.read_text(encoding="utf-8"):
            raise SystemExit("Shop filter data differs. Review the game change and regenerate.")
    else:
        OUTPUT.write_text(text, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
