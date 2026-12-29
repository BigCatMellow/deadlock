/* Hero splash look, borrowed from the game's "Introducing <hero>" card: the hero's own accent
   colour and their official role tags as stickers (src/data/hero-tags.json, attached to each hero
   as accent and gameTags by tests/build.py). Shared by the hero introduction and the hero page
   banner. Additive: no state, storage or routing. */
(function (root) {
  'use strict';
  // Dark ink on light accents, cream on dark ones, so every sticker stays readable.
  function accentInk(hex) {
    const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return null;
    const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
    const [r, g, b] = [0, 2, 4].map(i => lin(parseInt(m[1].slice(i, i + 2), 16)));
    return .2126 * r + .7152 * g + .0722 * b > .22 ? '#15130f' : '#f4ead6';
  }
  if (typeof module === 'object' && module.exports) { module.exports = { accentInk }; return; }
  const doc = root.document;
  // Sets --hero-accent / --hero-accent-ink on a node; clears them for a hero without one.
  function paintAccent(node, h) {
    if (!node) return false;
    const ink = accentInk(h && h.accent);
    if (!ink) { node.style.removeProperty('--hero-accent'); node.style.removeProperty('--hero-accent-ink'); node.style.removeProperty('--hero-accent-icon'); return false; }
    node.style.setProperty('--hero-accent', h.accent);
    node.style.setProperty('--hero-accent-ink', ink);
    node.style.setProperty('--hero-accent-icon', ink === '#15130f' ? 'brightness(0)' : 'none'); // white game icons on the accent
    return true;
  }
  // A list of sticker labels, or null when the game data has no tags for this hero.
  function stickers(h) {
    const tags = Array.isArray(h && h.gameTags) ? h.gameTags.filter(Boolean) : [];
    if (!tags.length) return null;
    const row = doc.createElement('div');
    row.className = 'dc-stickers';
    row.setAttribute('role', 'list');
    row.setAttribute('aria-label', (h.name ? h.name + ' ' : '') + 'role tags');
    for (const t of tags) {
      const s = doc.createElement('span');
      s.className = 'dc-sticker';
      s.setAttribute('role', 'listitem');
      s.textContent = t;
      row.append(s);
    }
    return row;
  }
  root.CompanionHeroSplash = { accentInk, paintAccent, stickers };
})(typeof window !== 'undefined' ? window : globalThis);
