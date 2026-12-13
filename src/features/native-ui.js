/* Use verified native artwork in a few labeled Companion controls. */
(() => {
  'use strict';
  const sources = {
  "fire": "property-icons/fire_rate.svg",
  "ammo": "property-icons/ammo.svg",
  "antiheal": "property-icons/debuff_healing_reduction.svg",
  "m1": "input-glyphs/mouse1.svg",
  "action": "buttons/btn_background.svg",
  "nav-arrow-east": "nav-icons/arrow-east.svg",
  "nav-arrow-west": "nav-icons/arrow-west.svg",
  "nav-graph": "nav-icons/graph.svg",
  "nav-learn": "nav-icons/learn.svg",
  "tool-search": "nav-icons/search.svg",
  "tool-settings": "nav-icons/gear.svg",
  "tool-glossary": "nav-icons/book.svg"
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
    learn: ['nav-learn']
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
