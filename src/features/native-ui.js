/* Use verified native artwork in a few labeled Companion controls. */
(() => {
  'use strict';
  const sources = {
  "fire": "property-icons/fire_rate.svg",
  "ammo": "property-icons/ammo.svg",
  "antiheal": "property-icons/debuff_healing_reduction.svg",
  "m1": "input-glyphs/mouse1.svg",
  "buy": "buttons/button_border_fill_psd.webp",
  "edit": "buttons/button_border_psd.webp"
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
  window.CompanionNativeUI = {icon,button};
})();
