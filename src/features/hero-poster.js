/* Hero poster and hero-colour theme (lab, owner request 2026-12-21). The poster and the theme are
   on for every hero. Hero poster: for the heroes in POSTER, the hero page opens
   as the game's "Introducing <hero>" poster, and every tab below is themed in the hero's colour.
   Built from the same layers as the hero introduction (hero-intro.js) and the stickers and accent
   from hero-splash.js. Additive: the normal banner stays in the page (hidden), so its ability
   buttons, the Overview quick reference and the sticky bar keep working. No state or storage. */
(function () {
  'use strict';
  // On for every hero (owner pick 2026-12-21, after a short park). To limit it, set ALL to false and
  // list hero ids in POSTER, e.g. new Set(['graves']). Notes: docs/testing-lab/parked/hero-poster.md
  const ALL = true;
  const POSTER = new Set();
  const pc = document.getElementById('profileContent'), prof = document.getElementById('profile');
  if (!pc || !prof) return;
  const html = document.documentElement;
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
  const img = (c, src) => { const i = el('img', c); i.alt = ''; i.decoding = 'async'; i.referrerPolicy = 'no-referrer'; i.src = src; return i; };
  const artOff = () => html.classList.contains('art-disabled') || (typeof artOn !== 'undefined' && artOn === false);
  const hero = () => (typeof currentHero !== 'undefined' ? currentHero : null);
  let layers = { id: '', value: null };
  // The splash's scene is the background of the whole hero page: it stands still while the page moves
  // over it, and gets darker as the splash leaves so everything below stays readable (James, 2026-12-31).
  const ground = el('div', 'hp-ground'), groundScene = el('div', 'hp-ground-scene');
  ground.setAttribute('aria-hidden', 'true'); ground.append(groundScene, el('div', 'hp-ground-side'), el('div', 'hp-ground-dim'));
  function setGround(h, scene) {
    if (!scene) { clearGround(); return; }
    if (ground.dataset.hero !== h.id) { ground.dataset.hero = h.id; groundScene.replaceChildren(img('hp-scene-mirror', scene), img('', scene)); }
    if (!ground.isConnected) document.body.prepend(ground);
    if (!html.classList.contains('hero-ground')) html.classList.add('hero-ground'); dim();
  }
  // Only when it is there: sync() runs on every class change of the page, so a needless one here never ends.
  function clearGround() { if (!html.classList.contains('hero-ground')) return; ground.remove(); html.classList.remove('hero-ground'); }
  let dimming = 0;
  function dim() {
    cancelAnimationFrame(dimming);
    dimming = requestAnimationFrame(() => {
      const p = pc.querySelector(':scope>.hp-poster'); if (!p || !ground.isConnected) return;
      const r = p.getBoundingClientRect(), gone = Math.min(1, Math.max(0, -r.top / (Math.min(r.height, innerHeight) * .7)));
      ground.style.setProperty('--gone', gone.toFixed(3));
    });
  }
  addEventListener('scroll', () => { if (ground.isConnected) dim(); }, { passive: true, capture: true });
  addEventListener('resize', dim);
  function build(h) {
    const look = window.CompanionHeroSplash, head = pc.querySelector(':scope>.profile-head');
    const poster = el('section', 'hp-poster');
    poster.dataset.fx = 'hero-poster';
    poster.dataset.hero = h.id;
    poster.setAttribute('aria-label', h.name);
    const scene = el('div', 'hp-scene'), art = el('div', 'hp-art');
    scene.setAttribute('aria-hidden', 'true'); art.setAttribute('aria-hidden', 'true');
    const copy = el('div', 'hp-copy');
    // Not an <h1>: the scene layer decorates every h1 with a sigil.
    const name = el('div', 'hp-name'); name.setAttribute('role', 'heading'); name.setAttribute('aria-level', '1');
    name.append(el('span', 'hp-name-text', h.name));
    // No line above "Introducing": the game's card starts there (owner, 2026-12-21).
    copy.append(el('span', 'hp-intro', 'Introducing'), name);
    const tags = look?.stickers(h); if (tags) copy.append(tags);
    // Discs press the banner's own ability buttons (they open the Abilities tab at that card).
    const own = [...(head?.querySelectorAll('.proto-abilities .proto-ability') || [])];
    const discs = el('div', 'hp-discs'); discs.setAttribute('role', 'group'); discs.setAttribute('aria-label', 'Abilities');
    h.abilities.forEach((a, i) => {
      const d = el('button', 'hp-disc'); d.type = 'button'; d.title = a.name; d.setAttribute('aria-label', 'Ability ' + (i + 1) + ': ' + a.name);
      const src = own[i]?.querySelector('img')?.getAttribute('src');
      d.append(src ? img('', src) : el('span', '', a.name[0]));
      d.addEventListener('click', () => own[i]?.click());
      discs.append(d);
    });
    copy.append(discs);
    // The ink stamps sit under the ability discs on every screen size (owner, 2026-12-21).
    const inkRow = el('div', 'hp-stamps hp-stamps-copy'); inkRow.setAttribute('aria-hidden', 'true');
    head?.querySelectorAll('.proto-stamp').forEach(s => inkRow.append(s.cloneNode(true)));
    copy.append(inkRow);
    // No Plan a build buttons: the tabs right under the poster do that (owner, 2026-12-21).
    const more = el('span', 'hp-more', 'Abilities and builds'); more.setAttribute('aria-hidden', 'true');
    // It looks like a button, so it works like one (playtest 2026-12-24).
    more.addEventListener('click', () => document.querySelector('#profile .tabbar')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    const fav = head?.querySelector('.star');
    poster.append(scene, el('div', 'hp-left'), art, copy, more, el('div', 'hp-grain'));
    if (fav) { const f = fav.cloneNode(true); f.addEventListener('click', () => { fav.click(); f.textContent = fav.textContent; f.setAttribute('aria-pressed', fav.getAttribute('aria-pressed')); }); f.classList.add('hp-star'); poster.append(f); }
    const fill = a => {
      if (!a) return;
      if (hero()?.id === h.id) setGround(h, a.scene);
      // The game's scene art only covers the right side; a dimmed mirror copy fills the left (owner: background fills the space).
      if (a.scene) scene.replaceChildren(img('hp-scene-mirror', a.scene), img('', a.scene));
      // Full-body figure (owner, 2026-12-21; reviewed set in docs/wiki/art/hero-fullbody), else the intro cutout.
      const key = 'fullbody:' + String(h.name).toLowerCase().replace(/[^a-z0-9]/g, '');
      const full = [...new Set([...(typeof artCandidates === 'function' ? artCandidates(key) : []), '../docs/wiki/art/hero-fullbody/' + h.id + '.webp'])];
      const tryFull = i => {
        if (i >= full.length) { art.classList.remove('is-full'); if (a.figure) art.replaceChildren(img('', a.figure)); return; }
        const f = img('', full[i]); f.addEventListener('error', () => tryFull(i + 1), { once: true });
        // The figure's shape lets the stacked (portrait) card size its art area to fit, with no empty band above.
        f.addEventListener('load', () => { if (f.naturalWidth && f.naturalHeight) poster.style.setProperty('--fig-ar', (f.naturalWidth / f.naturalHeight).toFixed(3)); place(poster); }, { once: true });
        art.classList.add('is-full'); art.replaceChildren(f);
      };
      tryFull(0);
      if (a.mark) { const m = img('hp-mark', a.mark); m.addEventListener('load', () => place(poster), { once: true }); name.prepend(m); poster.classList.add('has-mark'); }
      const cfg = window.CompanionHeroIntro?.HEROES?.[String(h.name).toLowerCase().replace(/[^a-z0-9]/g, '')] || {};
      art.style.setProperty('--hp-focus', (cfg.x || '60%') + ' ' + (cfg.y || '100%'));
    };
    if (layers.id === h.id && layers.value) fill(layers.value);
    else window.CompanionHeroIntro?.layers?.(h.id).then(a => { layers = { id: h.id, value: a }; fill(a); }).catch(() => {});
    return poster;
  }
  // Title block (name, tags, discs, stamps) sits with the name logo 1/4 of the way up the
  // full-body figure, over its legs like the game's splash (owner, 2026-12-21). Measured,
  // because the figure's drawn size depends on its shape and the screen.
  const UP = 0.25;
  function place(poster) {
    const art = poster.querySelector('.hp-art.is-full img'), copy = poster.querySelector('.hp-copy');
    if (!art || !copy || !art.naturalWidth || !poster.isConnected) return;
    const mark = copy.querySelector('.hp-mark') || copy.querySelector('.hp-name');
    copy.style.marginTop = ''; copy.style.top = ''; copy.style.transform = '';
    poster.classList.remove('hp-placed');
    const box = art.getBoundingClientRect(), cs = getComputedStyle(art), r = art.naturalWidth / art.naturalHeight;
    const w = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = box.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (!(w > 0 && h > 0)) return;
    const figH = Math.min(h, w / r), feet = box.bottom - parseFloat(cs.paddingBottom);
    const c = copy.getBoundingClientRect(), m = mark.getBoundingClientRect();
    const want = feet - UP * figH - (m.top + m.height / 2 - c.top); // copy's top edge, page coords
    const stacked = getComputedStyle(poster).display === 'grid';
    poster.classList.add('hp-placed');
    if (stacked) copy.style.marginTop = Math.min(0, want - c.top) + 'px';
    else {
      const p = poster.getBoundingClientRect();
      copy.style.transform = 'none';
      copy.style.top = Math.max(12, Math.min(want - p.top, p.height - c.height - 12)) + 'px';
    }
  }
  let placing = 0;
  const replace = () => { cancelAnimationFrame(placing); placing = requestAnimationFrame(() => { const p = pc.querySelector(':scope>.hp-poster'); if (p) place(p); }); };
  window.addEventListener('resize', replace);
  document.fonts?.ready?.then(replace);
  function sync() {
    const h = hero(), on = !!h && !sync.off && (ALL || POSTER.has(h.id)) && !prof.hidden && !artOff();
    // The hero-colour theme stays on for every hero with a game colour, poster or not.
    const themed = !!h && !prof.hidden && !!window.CompanionHeroSplash?.paintAccent(prof, h);
    if (themed) window.CompanionHeroSplash.paintAccent(html, h); // the page ground uses it too
    html.classList.toggle('hero-themed', themed);
    prof.classList.toggle('hero-themed', themed);
    html.classList.toggle('hero-poster-on', on);
    prof.classList.toggle('has-poster', on);
    const have = pc.querySelector(':scope>.hp-poster');
    if (!on) { have?.remove(); clearGround(); return; }
    window.CompanionHeroSplash?.paintAccent(prof, h);
    const head = pc.querySelector(':scope>.profile-head.proto-profile');
    if (!head) { if ((sync.tries = (sync.tries || 0) + 1) < 40) setTimeout(sync, 50); return; } // banner still being prepared
    sync.tries = 0;
    if (have && have.dataset.hero === h.id && have.nextElementSibling === head) return;
    have?.remove();
    head.before(build(h));
  }
  new MutationObserver(() => sync()).observe(pc, { childList: true });
  new MutationObserver(() => sync()).observe(html, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('hashchange', () => setTimeout(sync));
  sync();
  // off(true) shows the normal banner instead (used by tests/browser_check.py, which checks the banner).
  window.CompanionHeroPoster = { heroes: POSTER, sync, off(v = true) { sync.off = !!v; html.classList.toggle('hero-poster-off', sync.off); sync(); } };
})();
