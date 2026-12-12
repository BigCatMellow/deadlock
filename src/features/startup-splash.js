/* Startup splash: a short title card shown once when the companion loads, in the spirit
   of the game's own title screen: a random city scene with the Deadlock emblem and wordmark.
   An optional hero layer (a random favorite, or any hero) can be enabled in Settings.
   Temporary and additive: it never changes routing, state or the page underneath, and it
   reuses the hero introduction's character layers (no duplicate art).
   Injected nodes carry data-fx so the offline-copy export strips them. */
(function (root) {
  'use strict';

  // Entrance, ms from the start. Each entry is [start, end]. Tune feel here.
  const STEPS = { scene: [0, 700], emblem: [150, 850], word: [500, 1500], tag: [1350, 1750], figure: [350, 1000] };
  // Exit, ms from the end of the hold: everything leaves the way it came, in reverse order.
  // The line under the logo goes first, the wordmark erases left to right, then the emblem
  // turns back and swells until it fills the screen as it fades while the city dims to the
  // dark card. Only once the logo is gone does the card lift and the site fade in (card).
  const EXIT = { tag: [0, 220], word: [100, 750], emblem: [550, 1450], figure: [600, 1100], scene: [850, 1400], card: [1450, 1900] };
  const TIMING = { hold: 3100, exit: 1900, wait: 900, skip: 240, still: 2400 };
  TIMING.total = TIMING.hold + TIMING.exit;
  TIMING.cap = TIMING.wait + TIMING.total + 1500; // absolute backstop
  const STORE = 'deadlock-startup-splash-enabled';
  // The hero layer is switched off for now: about half the character layers carry their
  // backdrop shards, which read as pasted-on boxes over a city scene. With it off the card
  // is the centred title lockup over the scene. Set true to bring the hero back.
  const SHOW_HERO = false;
  const CHARACTER_KEY = 'deadlock-splash-character';
  let character = SHOW_HERO;
  try { character = root.localStorage.getItem(CHARACTER_KEY) === 'true'; } catch {}
  const ART = '../docs/wiki/art/startup-splash/web/';
  // Splash backgrounds (keys embedded in the standalone; repository copies when run from src/).
  const SCENES = ['gothic', 'slums', 'skyline', 'times-square', 'plaza', 'monochrome'];
  const scenePath = s => ART + 'bg-' + s + '.webp';

  const norm = x => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  // Pure: a random favorite that has character art, else any hero that has it.
  function pickHero(favorites, available, rand = Math.random) {
    const has = new Set(available);
    const favs = [...new Set(favorites || [])].filter(id => has.has(id));
    const pool = favs.length ? favs : [...has];
    return pool.length ? pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))] : null;
  }
  const pickScene = (rand = Math.random) => SCENES[Math.min(SCENES.length - 1, Math.floor(rand() * SCENES.length))];
  // Pure decision. Returns 'play', 'still' (fades only) or the reason the splash is skipped.
  function decide(c) {
    if (!c.enabled) return 'setting-off';
    if (!c.artOn) return 'artwork-off';
    if (c.hidden) return 'page-hidden';
    if (c.reducedMotion) return 'still';
    return 'play';
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { STEPS, EXIT, TIMING, SCENES, STORE, SHOW_HERO, norm, pickHero, pickScene, decide };
    return;
  }

  const doc = root.document, html = doc.documentElement;
  if (root.CompanionSplash) return;
  const reduce = root.matchMedia('(prefers-reduced-motion: reduce)');
  // The app's top-level bindings (classic-script globals), read live, never written.
  const app = {
    heroes: () => typeof heroes !== 'undefined' ? heroes : [],
    favorites: () => typeof state !== 'undefined' && Array.isArray(state.favorites) ? state.favorites : [],
    artOn: () => typeof artOn !== 'undefined' ? artOn : true,
    artCandidates: () => typeof artCandidates === 'function' ? artCandidates : () => [],
    artEmbedded: () => typeof artEmbedded !== 'undefined' ? artEmbedded : {}
  };

  function enabled() { try { return root.localStorage.getItem(STORE) !== 'false'; } catch { return true; } }
  function set(on) { try { root.localStorage.setItem(STORE, String(!!on)); } catch {} }
  const artIsOn = () => app.artOn() !== false && !html.classList.contains('art-disabled');
  const reducedMotion = () => reduce.matches || html.classList.contains('companion-reduce-motion') ||
    (typeof state !== 'undefined' && state.reduceMotion === true);

  // ---- artwork: the existing registry first, then the repository copy
  function sources(key, fallback) {
    return [...new Set([...app.artCandidates()(key), fallback].filter(u => typeof u === 'string' && u))];
  }
  function svgData(key) {
    const v = app.artEmbedded()?.[key];
    return typeof v === 'string' && /^(?:data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+|art\/[0-9a-f]{16}\.svg)$/.test(v) ? v : null;
  }
  async function decoded(urls) {
    for (const url of urls.filter(Boolean)) {
      const img = new Image();
      img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      try { img.src = url; await img.decode(); if (img.naturalWidth > 0) return { url, w: img.naturalWidth, h: img.naturalHeight }; } catch {}
    }
    return null;
  }
  const first = async urls => (await decoded(urls))?.url || null;

  function el(tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function img(cls, url) { const i = el('img', cls); i.alt = ''; i.decoding = 'sync'; i.referrerPolicy = 'no-referrer'; i.src = url; return i; }

  let active = null, last = null;
  const ev = (phase, detail) => root.dispatchEvent(new CustomEvent('companion-splash', { detail: { phase, ...detail } }));
  function finish(reason) {
    const a = active;
    if (!a) return;
    active = null;
    for (const t of a.timers) clearTimeout(t);
    for (const an of a.anims) { try { an.cancel(); } catch {} }
    a.root.remove();
    doc.removeEventListener('keydown', a.onKey, true);
    root.removeEventListener('resize', a.onResize);
    if (last) last.end = reason;
    ev('end', { reason, hero: a.hero, scene: a.scene, elapsed: Math.round(performance.now() - a.start) });
  }
  function skip(reason) {
    const a = active;
    if (!a || a.leaving) return;
    a.leaving = true;
    ev('leaving', {});
    a.root.style.pointerEvents = 'none';
    const from = getComputedStyle(a.root).opacity;
    for (const an of a.anims) { try { an.pause(); } catch {} }
    a.anims.push(a.root.animate([{ opacity: from }, { opacity: 0 }], { duration: TIMING.skip, easing: 'ease-in', fill: 'forwards' }));
    a.timers.push(setTimeout(() => finish(reason), TIMING.skip + 20));
  }

  function build(a) {
    const r = el('div', 'dc-splash');
    r.dataset.fx = 'startup-splash';
    r.setAttribute('aria-hidden', 'true');
    const scene = el('div', 'dc-splash-scene'), shade = el('div', 'dc-splash-shade');
    const fig = el('div', 'dc-splash-art'), lock = el('div', 'dc-splash-lockup');
    const emblem = el('div', 'dc-splash-emblem'), word = el('div', 'dc-splash-word'), tag = el('div', 'dc-splash-tag', 'Unofficial companion');
    const grain = el('div', 'dc-splash-grain');
    lock.append(emblem, word, tag);
    r.append(scene, shade, fig, lock, grain);
    return { r, scene, shade, fig, lock, emblem, word, tag, grain };
  }
  // Fill the layers once their images are decoded; anything missing keeps a plain fallback.
  function dress(p, got, cfg) {
    if (got.scene) p.scene.append(img('', got.scene));
    if (got.emblem) p.emblem.append(img('', got.emblem)); else p.emblem.remove();
    if (got.word) p.word.append(img('', got.word)); else { p.word.textContent = 'Deadlock'; p.word.classList.add('is-text'); }
    if (got.figure && cfg) {
      p.r.style.setProperty('--splash-h', String(cfg.h || 1));
      if (cfg.w) p.r.style.setProperty('--splash-w', String(cfg.w));
      const i = img('', got.figure.url);
      p.fig.classList.toggle('is-boxed', !!cfg.boxed);
      p.fig.append(i);
      p.fit = () => fit(p.fig, i, got.figure, cfg);
      p.fit();
    } else { p.fig.remove(); p.r.classList.add('is-solo'); }
  }
  // Size the character to its own picture (contain, anchored like the hero introduction),
  // so its edge fades follow the artwork rather than the box.
  function fit(box, i, size, cfg) {
    const b = box.getBoundingClientRect(), s = Math.min(b.width / size.w, b.height / size.h);
    const w = size.w * s, h = size.h * s, phone = root.matchMedia('(max-width:760px)').matches;
    const fx = phone ? .5 : parseFloat(cfg.x || '62') / 100, fy = phone ? 1 : parseFloat(cfg.y || '100') / 100;
    Object.assign(i.style, { width: w + 'px', height: h + 'px', left: (b.width - w) * fx + 'px', top: (b.height - h) * fy + 'px' });
  }

  function animate(a, p, still) {
    const T = TIMING.total, k = ms => Math.min(1, ms / T), S = STEPS;
    const out = 'cubic-bezier(.16,.84,.3,1)', soft = 'cubic-bezier(.3,.6,.3,1)', inn = 'cubic-bezier(.5,0,.75,.2)';
    const run = (node, frames, opts = {}) => { if (!node.isConnected) return null; const an = node.animate(frames, { duration: T, fill: 'both', ...opts }); a.anims.push(an); return an; };
    let lead;
    if (still) {
      // Reduced motion: no movement. The art fades up on the dark card, holds, and the card fades out.
      const D = TIMING.still, f = ms => ms / D;
      lead = run(p.r, [{ offset: 0, opacity: 1 }, { offset: f(D - 350), opacity: 1 }, { offset: 1, opacity: 0 }], { duration: D });
      for (const n of [p.scene, p.fig, p.lock]) run(n, [{ offset: 0, opacity: 0 }, { offset: f(250), opacity: 1 }, { offset: 1, opacity: 1 }], { duration: D });
    } else {
      const x = ms => k(TIMING.hold + ms), X = EXIT;
      // Last out: the whole card (the city with it) fades to the page underneath.
      // Last out: once the logo is gone, the dark card lifts and the site fades in under it.
      lead = run(p.r, [{ offset: 0, opacity: 1 }, { offset: x(X.card[0]), opacity: 1, easing: 'cubic-bezier(.4,0,.6,1)' }, { offset: 1, opacity: 0 }]);
      // The city fades up and settles slowly the whole time.
      // It dims to the dark card behind the swelling emblem on the way out.
      run(p.scene, [{ offset: 0, opacity: 0, transform: 'scale(1.1)', easing: out }, { offset: k(S.scene[1]), opacity: 1, transform: 'scale(1.06)', easing: 'linear' },
        { offset: x(X.scene[0]), opacity: 1, transform: 'scale(1.01)', easing: 'ease-in' }, { offset: x(X.scene[1]), opacity: 0, transform: 'scale(1)' }, { offset: 1, opacity: 0, transform: 'scale(1)' }]);
      // The emblem turns into place like a lock's wheel. On the way out it turns back and swells
      // until it covers the whole screen, fading as it grows.
      const er = p.emblem.getBoundingClientRect();
      const cx = er.left + er.width / 2, cy = er.top + er.height / 2;
      const reach = Math.max(...[[0, 0], [root.innerWidth, 0], [0, root.innerHeight], [root.innerWidth, root.innerHeight]].map(([px, py]) => Math.hypot(px - cx, py - cy)));
      const fill = er.width > 0 ? 2 * reach / er.width * 1.1 : 12; // wide enough to pass every corner
      const embOff = { opacity: 0, transform: 'scale(1.35) rotate(-75deg)' }, embOn = { opacity: 1, transform: 'scale(1) rotate(0deg)' };
      const embMid = X.emblem[0] + (X.emblem[1] - X.emblem[0]) * .5;
      run(p.emblem, [
        { offset: 0, ...embOff }, { offset: k(S.emblem[0]), ...embOff, easing: out },
        { offset: k(S.emblem[1]), ...embOn }, { offset: x(X.emblem[0]), ...embOn, easing: 'cubic-bezier(.55,0,.8,.45)' },
        { offset: x(embMid), opacity: .85, transform: `scale(${(fill * .3).toFixed(2)}) rotate(-45deg)`, easing: 'cubic-bezier(.3,.2,.6,1)' },
        { offset: x(X.emblem[1]), opacity: 0, transform: `scale(${fill.toFixed(2)}) rotate(-90deg)` }, { offset: 1, opacity: 0, transform: `scale(${fill.toFixed(2)}) rotate(-90deg)` }]);
      // The wordmark wipes in left to right at an even pace (about a second), and later
      // erases left to right: its left edge is cut away first.
      const wordOff = { clipPath: 'inset(-10% 100% -10% 0)', transform: 'translate3d(-18px,0,0)' }, wordOn = { clipPath: 'inset(-10% -2% -10% 0)', transform: 'translate3d(0,0,0)' };
      const wordGone = { clipPath: 'inset(-10% -2% -10% 100%)', transform: 'translate3d(18px,0,0)' };
      const even = 'cubic-bezier(.4,.1,.3,1)';
      run(p.word, [
        { offset: 0, ...wordOff }, { offset: k(S.word[0]), ...wordOff, easing: even }, { offset: k(S.word[1]), ...wordOn },
        { offset: x(X.word[0]), ...wordOn, easing: even }, { offset: x(X.word[1]), ...wordGone }, { offset: 1, ...wordGone }]);
      run(p.tag, [{ offset: 0, opacity: 0 }, { offset: k(S.tag[0]), opacity: 0, easing: soft }, { offset: k(S.tag[1]), opacity: 1 },
        { offset: x(X.tag[0]), opacity: 1, easing: soft }, { offset: x(X.tag[1]), opacity: 0 }, { offset: 1, opacity: 0 }]);
      // The character (when shown) steps in from the right and steps back out to the right.
      run(p.fig, [
        { offset: 0, opacity: 0, transform: 'translate3d(12vw,0,0)' },
        { offset: k(S.figure[0]), opacity: 0, transform: 'translate3d(12vw,0,0)', easing: out },
        { offset: k(S.figure[1]), opacity: 1, transform: 'translate3d(0,0,0)' },
        { offset: x(X.figure[0]), opacity: 1, transform: 'translate3d(0,0,0)', easing: inn },
        { offset: x(X.figure[1]), opacity: 0, transform: 'translate3d(12vw,0,0)' }, { offset: 1, opacity: 0, transform: 'translate3d(12vw,0,0)' }]);
    }
    lead.finished.then(() => { if (active === a) finish('complete'); }, () => {});
    lead.ready.then(() => { if (active === a) a.timers.push(setTimeout(() => { if (active === a) finish('watchdog'); }, (still ? TIMING.still : T) + 300)); }, () => {});
    ev('start', { hero: a.hero, scene: a.scene, still });
  }

  function start() {
    const c = { enabled: enabled(), artOn: artIsOn(), hidden: doc.hidden, reducedMotion: reducedMotion() };
    const verdict = decide(c);
    last = { verdict };
    if (verdict !== 'play' && verdict !== 'still') { ev('skip', { reason: verdict }); return verdict; }
    const heroes = root.CompanionHeroIntro?.HEROES || {};
    const byNorm = new Map(app.heroes().map(h => [norm(h.name), h.id]));
    const available = Object.keys(heroes).map(n => byNorm.get(n)).filter(Boolean);
    const heroId = character ? pickHero(app.favorites(), available) : null, scene = pickScene();
    const h = app.heroes().find(x => x.id === heroId), n = h ? norm(h.name) : null, cfg = n ? heroes[n] : null;
    const a = { root: null, anims: [], timers: [], start: performance.now(), leaving: false, hero: heroId, scene };
    last.hero = heroId; last.scene = scene;
    const p = build(a);
    a.root = p.r;
    p.r.classList.toggle('is-solo', !cfg);
    active = a;
    ev('begin', { still: verdict === 'still' });
    doc.body.append(p.r);
    a.onResize = () => p.fit?.();
    root.addEventListener('resize', a.onResize);
    p.r.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); skip('click'); });
    a.onKey = e => { if (active === a && !(e.target?.closest?.('.dc-sound-retry') && ['Enter',' '].includes(e.key)) && !(e.key === 'Tab' && doc.querySelector('.dc-sound-retry')) && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) skip('key'); };
    doc.addEventListener('keydown', a.onKey, true);
    a.timers.push(setTimeout(() => { if (active === a) finish('watchdog'); }, TIMING.cap));
    // Decode the layers, but never hold the page for long: whatever is ready plays.
    const want = {
      scene: first(sources('splash-bg:' + scene, scenePath(scene))),
      emblem: first(sources('splash-emblem', ART + 'emblem.webp')),
      word: first([svgData('splash-wordmark'), ART + 'wordmark.svg']),
      figure: cfg ? decoded(sources('intro:' + n, cfg.src)).then(f => f && { ...f, n }) : Promise.resolve(null)
    };
    const got = {};
    const all = Promise.all(Object.entries(want).map(([key, pr]) => pr.then(url => { got[key] = url; })));
    const wait = new Promise(r => setTimeout(r, TIMING.wait));
    Promise.race([all, wait]).then(() => {
      if (active !== a || a.leaving) return;
      try { dress(p, { ...got }, cfg); animate(a, p, verdict === 'still'); } catch { finish('error'); }
    });
    return verdict;
  }

  doc.addEventListener('visibilitychange', () => { if (doc.hidden) finish('hidden'); });
  root.addEventListener('pagehide', () => finish('pagehide'));
  root.addEventListener('beforeprint', () => finish('print'));
  new MutationObserver(() => { if (!artIsOn()) finish('artwork-off'); }).observe(html, { attributes: true, attributeFilter: ['class'] });

  // Settings row hook, called by the existing settings dialog.
  function settingsRow(row, button) {
    const s = button('', () => { set(!enabled()); s.setAttribute('aria-checked', String(enabled())); }, 'ux-switch');
    s.setAttribute('role', 'switch');
    s.setAttribute('aria-label', 'Startup splash');
    s.setAttribute('aria-checked', String(enabled()));
    row('Startup splash', s);
    const figure = button('', () => {
      character = !character;
      try { root.localStorage.setItem(CHARACTER_KEY, String(character)); } catch {}
      figure.setAttribute('aria-checked', String(character));
    }, 'ux-switch');
    figure.setAttribute('role', 'switch');
    figure.setAttribute('aria-label', 'Show character on intro');
    figure.setAttribute('aria-checked', String(character));
    row('Show character on intro', figure);
    const replay = button('Replay', () => {
      if (!enabled() || !artIsOn()) return;
      replay.closest('dialog')?.close();
      root.CompanionSplash.replay();
    }, 'secondary');
    replay.disabled = !enabled() || !artIsOn();
    s.addEventListener('click', () => { replay.disabled = !enabled() || !artIsOn(); });
    row('Replay introduction', replay);
  }

  root.CompanionSplash = {
    TIMING, SCENES, SHOW_HERO, enabled, set, settingsRow, pickHero, skip: () => skip('api'),
    replay: () => { if (active) finish('superseded'); return start(); },
    get active() { return !!active; },
    get last() { return last; }
  };
  // Once per page load, right away: the page is still hidden behind the boot guard,
  // so the card is in place before anything else shows.
  start();
})(typeof window !== 'undefined' ? window : globalThis);
