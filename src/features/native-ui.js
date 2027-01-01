/* Use verified native artwork in a few labeled Companion controls. */
(() => {
  'use strict';
  const sources = {
  "learn-health": "property-icons/health.svg",
  "learn-heal": "property-icons/heal.svg",
  "learn-bullet": "property-icons/damage_bullet.svg",
  "learn-spirit": "property-icons/damage_magic_color.svg",
  "learn-melee": "property-icons/melee.svg",
  "learn-bullet-resist": "property-icons/armor_bullet_color.svg",
  "learn-spirit-resist": "property-icons/armor_spirit.svg",
  "stat-range": "property-icons/range_aoe.svg",
  "learn-lifesteal": "property-icons/health_steal.svg",
  "learn-stamina": "property-icons/move_stamina.svg",
  "learn-movement": "property-icons/move_speed.svg",
  "learn-cooldown": "property-icons/cooldown.svg",
  "learn-duration": "property-icons/duration.svg",
  "learn-stun": "property-icons/condition_stun.svg",
  "learn-slow": "property-icons/condition_slow.svg",
  "learn-silence": "property-icons/condition_silence.svg",
  "learn-disarm": "property-icons/condition_disarm.svg",
  "learn-cleanse": "property-icons/debuff_remove.svg",
  "fire": "property-icons/fire_rate.svg",
  "ammo": "property-icons/ammo.svg",
  "antiheal": "property-icons/debuff_healing_reduction.svg",
  "shred": "property-icons/armor_debuff_bullet_reduction.svg",
  "m1": "input-glyphs/mouse1.svg",
  "action": "buttons/btn_background.svg",
  "nav-arrow-east": "nav-icons/arrow-east.svg",
  "nav-arrow-west": "nav-icons/arrow-west.svg",
  "nav-graph": "nav-icons/graph.svg",
  "nav-learn": "nav-icons/learn.svg",
  "nav-aim": "nav-icons/aim.svg",
  "nav-build": "property-icons/ammo_clip_size.svg",
  "tool-search": "nav-icons/search.svg",
  "tool-settings": "nav-icons/gear.svg",
  "tool-glossary": "nav-icons/book.svg",
  "cmp-style": "nav-icons/hero-grid.svg",
  "cmp-fires": "property-icons/ammo_reload_auto.svg",
  "cmp-range": "property-icons/range.svg",
  "cmp-gun": "property-icons/gun.svg",
  "cmp-burst": "property-icons/bullet_velocity.svg",
  "cmp-rhythm": "property-icons/duration.svg",
  "cmp-spirit": "property-icons/spirit.svg",
  "cmp-class": "property-icons/damage_weapon.svg",
  "shop-damage-time": "property-icons/damage_over_time.svg",
  "shop-regen": "property-icons/health_regen.svg",
  "shop-barrier": "property-icons/armor_alt.svg",
  "shop-melee-resist": "property-icons/armor_melee.svg",
  "shop-anti-cc": "property-icons/debuff.svg",
  "shop-shield": "property-icons/armor.svg",
  "shop-sprint": "property-icons/move_sprint.svg",
  "shop-slide": "property-icons/move_slide.svg",
  "shop-stealth": "property-icons/visibility.svg",
  "shop-spirit-shred": "property-icons/armor_debuff_spirit_reduction.svg",
  "shop-less-gun": "property-icons/debuff_gun_damage.svg",
  "shop-less-fire": "property-icons/debuff_fire_rate_reduction.svg",
  "shop-less-spirit": "property-icons/debuff_spirit.svg",
  "shop-less-move": "property-icons/debuff_move_speed.svg",
  "shop-curse": "property-icons/condition_curse.svg",
  "shop-immobilize": "property-icons/condition_immobilize.svg"
};

  function asset(name) {
    if (!Object.hasOwn(sources,name)) return '';
    const value = artEmbedded['native-ui:'+name];
    if (embeddedSvg(value) || embeddedArt(value)) return value;
    return '../docs/wiki/art/game/companion-ui/' + sources[name];
  }
  function icon(name, cls) {
    const src = asset(name);
    if (!src) return null;
    const glyph = document.createElement('span');
    glyph.className = 'native-ui-glyph ' + cls;
    glyph.dataset.nativeGlyph = name;
    glyph.setAttribute('aria-hidden','true');
    glyph.style.setProperty('--native-ui-image','url("' + src + '")');
    return glyph;
  }
  function button(node, name) {
    const src = asset(name);
    if (!src) return;
    node.dataset.nativeButton = name;
    node.style.setProperty('--native-ui-image','url("' + src + '")');
  }
  const navigationGlyphs = {
    compare: ['nav-arrow-east','nav-arrow-west'],
    tracker: ['nav-graph'],
    learn: ['nav-learn'],
    aim: ['nav-aim'],
    builder: ['nav-build'],
    search: ['tool-search'],
    glossary: ['tool-glossary'],
    settings: ['tool-settings']
  };
  function navigationIcon(key) {
    if (!Object.hasOwn(navigationGlyphs,key)) return null;
    const box = document.createElement('span');
    box.className = 'ux-nav-glyph';
    box.setAttribute('aria-hidden','true');
    for (const name of navigationGlyphs[key]) box.append(icon(name,'ux-nav-glyph-part'));
    return box;
  }
  window.CompanionNativeUI = {icon,button,navigationIcon};
})();
