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
  const scenery = scene => [el('div', 'hp-ground-scene'), el('div', 'hp-ground-side'), el('div', 'hp-ground-dim')].map((n, i) => { if (!i && scene) n.append(img('hp-scene-mirror', scene), img('', scene)); return n; });
  const ground = el('div', 'hp-ground'); ground.setAttribute('aria-hidden', 'true');
  function setGround(h, scene) {
    if (ground.dataset.key !== h.id + '|' + scene) { ground.dataset.key = h.id + '|' + scene; ground.dataset.hero = h.id; ground.replaceChildren(...scenery(scene)); }
    if (!ground.isConnected) document.body.prepend(ground);
    if (!html.classList.contains('hero-ground')) html.classList.add('hero-ground');
    follow();
  }
  // Only when it is there: sync() runs on every class change of the page, so a needless one here never ends.
  function clearGround() { if (!html.classList.contains('hero-ground')) return; ground.remove(); html.classList.remove('hero-ground'); html.style.removeProperty('--hero-sticky-h'); pc.style.minHeight = ''; }
  // Scrolling folds the splash into a half banner that stays (James, 2026-12-31): the figure stops first, at its
  // head, then the name; the tabs stay right under it. The stopping is CSS (position:sticky); this only sets how
  // far along it is (--gone, 0 to 1), which fades, shrinks the name block and darkens the scene.
  // What is held or worn above the head (wings, lamp, umbrella), as a share of the figure: it may slide off so the face shows.
  const ABOVE = { ivy: .16, rem: .27, mina: .07 };
  const current = () => pc.querySelector(':scope>.hp-poster');
  const half = p => p.querySelector('.hp-bar').offsetHeight;
  let following = 0;
  function follow() {
    cancelAnimationFrame(following);
    following = requestAnimationFrame(() => {
      const p = current(); if (!p || !ground.isConnected) return;
      const gone = Math.min(1, Math.max(0, -p.getBoundingClientRect().top / Math.max(1, p.offsetHeight - half(p)))), v = gone > .995 ? '1' : gone.toFixed(3);
      if (p.style.getPropertyValue('--gone') !== v) { p.style.setProperty('--gone', v); ground.style.setProperty('--gone', v); }
      const on = v === '1'; p.classList.toggle('is-half', on); p.querySelector('.hp-change').inert = !on;
    });
  }
  addEventListener('scroll', () => { if (ground.isConnected) follow(); }, { passive: true, capture: true });
  // Where the page is scrolled to when the banner has just folded: a new tab starts there, so nothing jumps.
  function foldY() {
    const p = current(); if (!p) return 0;
    p.style.position = 'static'; const y = p.getBoundingClientRect().top + scrollY; p.style.position = '';
    return Math.ceil(y + p.offsetHeight - half(p));
  }
  // Share of the picture above the figure's head that is empty.
  function emptyTop(i) {
    if (i.dataset.top) return +i.dataset.top;
    let top = 0;
    try {
      const c = document.createElement('canvas'), w = c.width = 60, h = c.height = 200, x = c.getContext('2d'); x.drawImage(i, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data; let k = 3; while (k < d.length && d[k] < 90) k += 4;
      if (k < d.length) top = Math.floor(k / 4 / w) / h;
    } catch { /* source opened from disk: the picture can't be read, so assume no gap */ }
    i.dataset.top = top; return top;
  }
  const sceneOf = h => layers.id === h.id ? layers.value?.scene : undefined; // not known yet: plain dark until it is
  function build(h) {
    const look = window.CompanionHeroSplash, head = pc.querySelector(':scope>.profile-head');
    const poster = el('section', 'hp-poster');
    poster.dataset.fx = 'hero-poster';
    poster.dataset.hero = h.id;
    poster.setAttribute('aria-label', h.name);
    const art = el('div', 'hp-art'), clip = el('div', 'hp-clip'), stick = el('div', 'hp-stick'), back = el('div', 'hp-back'), backIn = el('div', 'hp-back-in');
    clip.setAttribute('aria-hidden', 'true'); back.setAttribute('aria-hidden', 'true');
    stick.append(art); clip.append(stick); back.append(backIn); backIn.append(...scenery());
    // The half banner's own bit: change hero, as the slim bar's name plate did.
    const bar = el('div', 'hp-bar'), change = el('button', 'hp-change'); change.type = 'button'; change.inert = true;
    change.append(el('span', 'hp-change-mark', '\u21C4'), el('span', 'hp-change-text', 'Change hero')); change.setAttribute('aria-label', h.name + ', change hero'); change.title = 'Change hero';
    change.addEventListener('click', () => window.CompanionUX?.pickHero(h.id, change, id => { if (id && id !== h.id) location.hash = 'hero/' + id + '/' + profileTab; }, 'Choose hero'));
    bar.append(change);
    const copy = el('div', 'hp-copy');
    // Not an <h1>: the scene layer decorates every h1 with a sigil.
    const name = el('div', 'hp-name'); name.setAttribute('role', 'heading'); name.setAttribute('aria-level', '1');
    name.append(el('span', 'hp-name-text', h.name));
    // No line above "Introducing": the game's card starts there (owner, 2026-12-21).
    copy.append(el('span', 'hp-intro', 'Introducing'), name);
    const tags = look?.stickers(h); if (tags) copy.append(tags);
    // Discs press the banner's own ability buttons (they open the Abilities tab at that card).
    // Looked up when pressed: the banner is rebuilt with every tab, the poster is kept.
    const own = () => [...pc.querySelectorAll(':scope>.profile-head .proto-abilities .proto-ability')], pics = own();
    const discs = el('div', 'hp-discs'); discs.setAttribute('role', 'group'); discs.setAttribute('aria-label', 'Abilities');
    h.abilities.forEach((a, i) => {
      const d = el('button', 'hp-disc'); d.type = 'button'; d.title = a.name; d.setAttribute('aria-label', 'Ability ' + (i + 1) + ': ' + a.name);
      const src = pics[i]?.querySelector('img')?.getAttribute('src');
      d.append(src ? img('', src) : el('span', '', a.name[0]));
      d.addEventListener('click', () => own()[i]?.click());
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
    more.addEventListener('click', () => window.scrollTo({ top: foldY(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    const fav = head?.querySelector('.star');
    poster.append(back, el('div', 'hp-room'), clip, copy, more, bar);
    if (fav) { const f = fav.cloneNode(true); f.addEventListener('click', () => { const now = () => pc.querySelector(':scope>.profile-head .star') || fav; now().click(); f.textContent = now().textContent; f.setAttribute('aria-pressed', now().getAttribute('aria-pressed')); }); f.classList.add('hp-star'); poster.append(f); }
    const fill = a => {
      if (!a) return;
      if (hero()?.id === h.id) setGround(h, a.scene);
      if (a.scene) backIn.replaceChildren(...scenery(a.scene));
      // The game's scene art only covers the right side; a dimmed mirror copy fills the left (owner: background fills the space).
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
    poster.classList.remove('hp-placed'); poster.classList.add('hp-measure');
    const box = art.getBoundingClientRect(), cs = getComputedStyle(art), r = art.naturalWidth / art.naturalHeight;
    const w = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = box.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (!(w > 0 && h > 0)) { poster.classList.remove('hp-measure'); return; }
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
    fold(poster, copy, feet - figH * (1 - emptyTop(art) - (ABOVE[poster.dataset.hero] || 0)));
  }
  // Measures for the half banner: how far the figure travels before its head is at the top, and how small the name block gets.
  function fold(poster, copy, head) {
    const p = poster.getBoundingClientRect(), c = copy.getBoundingClientRect(), h = half(poster), g = ground.getBoundingClientRect(), tabs = pc.querySelector(':scope>.tabbar'), set = (k, v) => poster.style.setProperty(k, v);
    poster.classList.remove('hp-measure');
    set('--poster-h', p.height + 'px'); set('--fig-top', Math.max(0, Math.min(p.height - h, head - p.top - 12)) + 'px');
    set('--fit', Math.max(.45, Math.min(1, (h - 18) / c.height)).toFixed(3)); set('--drop', Math.max(0, p.bottom - c.bottom - 10) + 'px');
    set('--back-x', -p.left + 'px'); set('--back-w', g.width + 'px'); set('--back-h', g.height + 'px');
    const bar = tabs ? tabs.offsetHeight : 0; set('--tabs-h', bar + 20 + 'px');
    if (tabs) tabs.style.top = h + 8 + 'px';
    html.style.setProperty('--hero-sticky-h', h + bar + 20 + 'px');
    // Every tab is long enough to keep the banner folded, so a short one doesn't push it open again.
    pc.style.minHeight = p.height - h + innerHeight + 'px';
    follow();
  }
  let placing = 0;
  const replace = () => { cancelAnimationFrame(placing); placing = requestAnimationFrame(() => { const p = pc.querySelector(':scope>.hp-poster'); if (p) place(p); }); };
  window.addEventListener('resize', replace);
  document.fonts?.ready?.then(replace);
  let kept = null;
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
    // Changing tab rebuilds the page: the same poster goes straight back in, before anything is drawn.
    if (!have && kept?.dataset.hero === h.id) { const at = pc.querySelector(':scope>.profile-head'); if (at) { at.before(kept); setGround(h, sceneOf(h)); place(kept); return; } }
    const head = pc.querySelector(':scope>.profile-head.proto-profile');
    if (!head) { if ((sync.tries = (sync.tries || 0) + 1) < 40) setTimeout(sync, 50); return; } // banner still being prepared
    sync.tries = 0;
    if (have && have.dataset.hero === h.id && have.nextElementSibling === head) return;
    have?.remove();
    kept = build(h); head.before(kept); setGround(h, sceneOf(h)); place(kept);
  }
  new MutationObserver(() => sync()).observe(pc, { childList: true });
  new MutationObserver(() => sync()).observe(html, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('hashchange', () => setTimeout(sync));
  sync();
  // off(true) shows the normal banner instead (used by tests/browser_check.py, which checks the banner).
  // land(y): where to scroll after a tab change.
  window.CompanionHeroPoster = { heroes: POSTER, sync, foldY, land: y => current() ? Math.min(y, foldY()) : y, off(v = true) { sync.off = !!v; html.classList.toggle('hero-poster-off', sync.off); sync(); } };
})();
