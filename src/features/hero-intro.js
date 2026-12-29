/* Hero introduction: a short vintage title card shown when the user deliberately
   selects a different hero. Temporary and additive: it never changes routing,
   state or the hero page. The destination page renders underneath, independently.
   Injected nodes carry data-fx so the offline-copy export strips them. */
(function (root) {
  'use strict';

  // Splash title card built from the game's own layers: a character cutout, the hero's
  // background art and the official name logo. Stage A: the character enters alone.
  // Stage B: the backdrop grows from behind them, the background art builds, then the
  // name. Stage C: the layers leave the way they came, in reverse; only the character
  // bounces out (a small wind-up left, then off to the right).
  // Stage B start/end, ms from the click. Tune feel here.
  const STEPS = { scrim: [300, 900], backdrop: [450, 1050], scene: [600, 1150], name: [1000, 1400] };
  // Stage C start/end, ms from the end of the hold. figure: [wind-up, leave, gone].
  const EXIT = { name: [0, 320], scene: [240, 620], backdrop: [420, 880], figure: [760, 910, 1210], pull: '-3.5vw' };
  const TIMING = { enter: 600, reveal: 2350, dismiss: 180, intent: 600 };
  const POINT = 2500, BEATS = [0, .4, 1]; // the third role tag hits at POINT ms from the click, the first as soon as the name is there, the second .4 of the way
  TIMING.exit = EXIT.figure[2];
  TIMING.total = TIMING.enter + TIMING.reveal + TIMING.exit;
  TIMING.cap = TIMING.total + 1500; // absolute backstop; the main cap runs from the animation's real start
  const STORE = 'deadlock-hero-intro-enabled';

  // Prototype set, keyed by normalized hero name. Each layer is a registry key, embedded in
  // the standalone and read from the repository copy when running from src/:
  //   intro:<n>        character cutout (required; no intro without it)
  //   intro-scene:<n>  the game's hero background art (optional)
  //   intro-name:<n>   the official name logo (optional; falls back to text)
  // Roster and profile art are never used. `x`/`y`: anchor of the figure in its box,
  // `h`: figure height as a share of the viewport, `w`: box width (desktop) as a share of it.
  const ART = '../docs/wiki/art/';
  const TRANSPARENT = new Set(['abrams', 'baba', 'bebop', 'celeste', 'deadman-danny', 'graves', 'holliday', 'infernus', 'lady-geist', 'mcginnis', 'nurse-harrow', 'paige', 'rat-king', 'shiv', 'silver', 'solomon', 'venator', 'victor', 'violet', 'wraith', 'yamato']);
  const hero = (id, look = {}) => ({
    src: ART + 'hero-renders/' + id + (TRANSPARENT.has(id) ? '/cutout.webp' : '/render.webp'),
    scene: ART + 'hero-intros/' + id + '/intro-background.webp',
    mark: ART + 'hero-wordmarks/' + id + '/name.svg',
    full: ART + 'hero-fullbody/' + id + '.webp',
    x: '62%', y: '100%', h: 1, w: 0.56, ...look
  });
  // All 44 guide heroes. Character layer: Graphical Library cutouts (23) or Deadlock Wiki
  // transparent portraits (21). Defaults keep the name logo clear
  // of the figure; wide or airborne poses sit higher, and a few use a narrower box (`w`).
  const HEROES = {
    abrams: hero('abrams', { w: 0.5 }),
    apollo: hero('apollo'),
    baba: hero('baba'),
    bebop: hero('bebop'),
    billy: hero('billy', { x: '70%', y: '80%', h: 0.94 }),
    calico: hero('calico'),
    celeste: hero('celeste'),
    deadmandanny: hero('deadman-danny', { w: 0.5 }),
    drifter: hero('drifter', { x: '70%', y: '80%', h: 0.94 }),
    dynamo: hero('dynamo'),
    graves: hero('graves'),
    greytalon: hero('grey-talon'),
    haze: hero('haze', { x: '66%', h: 1.02 }),
    holliday: hero('holliday'),
    infernus: hero('infernus'),
    ivy: hero('ivy'),
    kelvin: hero('kelvin', { w: 0.53 }),
    ladygeist: hero('lady-geist'),
    lash: hero('lash'),
    mcginnis: hero('mcginnis', { w: 0.52 }),
    mina: hero('mina'),
    mirage: hero('mirage'),
    mokrill: hero('mo-krill', { x: '70%', y: '60%', h: 0.94, w: 0.55 }),
    nurseharrow: hero('nurse-harrow'),
    paige: hero('paige'),
    paradox: hero('paradox', { x: '68%', y: '90%' }),
    pocket: hero('pocket', { x: '70%', y: '70%', h: 0.94 }),
    ratking: hero('rat-king'),
    rem: hero('rem'),
    seven: hero('seven'),
    shiv: hero('shiv'),
    silver: hero('silver'),
    sinclair: hero('sinclair'),
    solomon: hero('solomon'),
    thedoorman: hero('the-doorman', { w: 0.54 }),
    venator: hero('venator'),
    victor: hero('victor'),
    vindicta: hero('vindicta'),
    violet: hero('violet'),
    viscous: hero('viscous'),
    vyper: hero('vyper', { x: '72%', y: '75%', h: 0.86 }),
    warden: hero('warden'),
    wraith: hero('wraith'),
    yamato: hero('yamato')
  };

  // Head of each character layer, for close-ups (Build planner name plate): [x%, y%, head width as % of the image width].
  const HEADS = {abrams: [45, 19.1, 12], apollo: [40, 16.9, 12], baba: [56, 28, 12], bebop: [60, 10, 12], billy: [70, 21.1, 17], calico: [46, 29, 12.6], celeste: [61, 24, 14], deadmandanny: [30, 16, 15], drifter: [57, 17, 15], dynamo: [72, 20, 10], graves: [53, 29.1, 14], greytalon: [37.8, 25, 14], haze: [46.8, 29.5, 14], holliday: [43, 29, 14], infernus: [75, 22.3, 13], ivy: [54, 34.5, 15], kelvin: [25, 20, 16], ladygeist: [53, 27, 12], lash: [53, 17, 14], mcginnis: [30, 27, 13], mina: [47, 34.6, 13], mirage: [46, 22, 14], mokrill: [75, 28, 25], nurseharrow: [59, 17, 12], paige: [32, 21, 13], paradox: [58, 17, 14], pocket: [65, 15, 12], ratking: [50, 23, 15], rem: [41, 30, 18], seven: [45, 30.8, 20], shiv: [67, 15, 12], silver: [63, 25, 14], sinclair: [55, 22, 14], solomon: [55, 18, 13], thedoorman: [53, 26.5, 13], venator: [65, 19.5, 13], victor: [45, 22.3, 14], vindicta: [63, 12, 14], violet: [66, 20, 13], viscous: [60, 13, 20], vyper: [45, 18, 18], warden: [48, 24.1, 14], wraith: [48, 29.6, 13], yamato: [37.2, 18.8, 13]};

  const norm = x => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  function targetOf(go) { const m = /^hero\/([a-z0-9-]+)(?:\/|$)/.exec(String(go || '')); return m ? m[1] : null; }
  function currentHeroId(hash) { const [page, id] = String(hash || '').replace(/^#/, '').split('/'); return page === 'hero' && id ? id : null; }
  // Pure decision. Returns 'play' or the reason the introduction is skipped.
  function decide(c) {
    if (!c.target) return 'no-target';
    if (c.target === c.current) return 'same-hero';
    if (!c.known) return 'unknown-hero';
    if (!c.enabled) return 'setting-off';
    if (c.reducedMotion) return 'reduced-motion';
    if (!c.artOn) return 'artwork-off';
    if (c.hidden) return 'page-hidden';
    if (!c.configured) return 'no-intro-art';
    if (!c.artReady) return 'art-not-ready';
    return 'play';
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { TIMING, STEPS, EXIT, HEROES, STORE, norm, targetOf, currentHeroId, decide };
    return;
  }

  const doc = root.document, html = doc.documentElement;
  if (root.CompanionHeroIntro) return;
  const reduce = root.matchMedia('(prefers-reduced-motion: reduce)');
  const idle = fn => (root.requestIdleCallback ? root.requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
  // The app's top-level bindings (classic-script globals), read live, never written.
  const app = {
    H: () => typeof H !== 'undefined' ? H : undefined,
    artOn: () => typeof artOn !== 'undefined' ? artOn : true,
    artCandidates: () => typeof artCandidates === 'function' ? artCandidates : () => [],
    artEmbedded: () => typeof artEmbedded !== 'undefined' ? artEmbedded : {}
  };
  const g = name => app[name]();
  const heroById = id => g('H')?.get?.(id);

  // ---- setting (independent of the artwork setting)
  function enabled() { try { return root.localStorage.getItem(STORE) !== 'false'; } catch { return true; } }
  function set(on) {
    try { root.localStorage.setItem(STORE, String(!!on)); } catch {}
    if (!on) finish('setting-off'); else preloadAll();
  }
  const artIsOn = () => g('artOn') !== false && !html.classList.contains('art-disabled');
  const reducedMotion = () => reduce.matches || html.classList.contains('companion-reduce-motion');

  // ---- artwork: reuse the existing registry and candidates; no new loader or hosts
  const art = new Map(); // normalized name -> {state, url, scene, mark, promise}
  function sources(key, fallback) {
    const candidates = g('artCandidates') || (() => []);
    return [...new Set([...candidates(key), fallback].filter(u => typeof u === 'string' && u))];
  }
  // Name logos are embedded as SVG, which the app's general image check does not admit;
  // accept only a plain base64 SVG data URI here (shown through <img>, so it cannot run code).
  function svgData(key) {
    const v = g('artEmbedded')?.[key];
    return typeof v === 'string' && /^(?:data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+|art\/[0-9a-f]{16}\.svg)$/.test(v) ? v : null;
  }
  async function first(urls) {
    urls = urls.filter(Boolean);
    for (const url of urls) {
      const img = new Image();
      img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      try { img.src = url; await img.decode(); } catch {} // decode() can also refuse a good image when the browser is busy
      if (img.complete && img.naturalWidth > 0) return url;
    }
    return null;
  }
  function preload(n) {
    const cfg = HEROES[n];
    if (!cfg) return null;
    const have = art.get(n);
    if (have && have.state !== 'failed') return have.promise;
    const entry = { state: 'loading', url: null, full: null, scene: null, mark: null, letters: null };
    entry.promise = (async () => {
      // Full-body figure first (owner, 2026-12-21: no cut-off wings or legs); the waist-up
      // cutout stays as the fallback and for close-ups (Build planner name plate, HEADS).
      const [url, full, scene, mark] = await Promise.all([
        first(sources('intro:' + n, cfg.src)), first(sources('fullbody:' + n, cfg.full)), first(sources('intro-scene:' + n, cfg.scene)), first([svgData('intro-name:' + n), ...sources('intro-name:' + n, cfg.mark)])]);
      // The logo as elements too, so its letters can move (hero-names.js).
      const letters = mark ? await root.HeroNames?.load(mark) || null : null;
      Object.assign(entry, { url, full, scene, mark, letters, state: url || full ? 'ready' : 'failed' });
      return !!(url || full);
    })();
    art.set(n, entry);
    return entry.promise;
  }
  // Decode one hero's layers at a time, in idle moments, so start-up never stalls.
  let queue = null;
  function preloadAll() {
    if (queue || !enabled() || !artIsOn()) return;
    const ids = Object.keys(HEROES).filter(n => art.get(n)?.state !== 'ready');
    queue = (async () => {
      for (const n of ids) {
        if (!enabled() || !artIsOn()) break;
        await new Promise(r => idle(r));
        await preload(n);
      }
    })().finally(() => { queue = null; });
  }
  const ready = n => art.get(n)?.state === 'ready';

  // ---- one active introduction at most; the latest request wins
  let active = null;
  const ev = (phase, detail) => root.dispatchEvent(new CustomEvent('companion-hero-intro', { detail: { phase, ...detail } }));
  function finish(reason) {
    const a = active;
    if (!a) return;
    active = null;
    for (const t of a.timers) clearTimeout(t);
    for (const an of a.anims) { try { an.cancel(); } catch {} }
    a.root.remove();
    ev('end', { hero: a.id, reason, elapsed: Math.round(performance.now() - a.start) });
  }
  function dismiss(reason = 'dismissed') {
    const a = active;
    if (!a || a.leaving) return;
    a.leaving = true;
    a.letters?.remove();
    a.root.style.pointerEvents = 'none';
    const panel = a.root.querySelector('.dc-intro-panel'), scrim = a.root.querySelector('.dc-intro-scrim');
    const from = getComputedStyle(panel).transform, fade = getComputedStyle(scrim).opacity;
    for (const an of a.anims) { try { an.cancel(); } catch {} }
    const opts = { duration: TIMING.dismiss, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' };
    a.anims = [
      panel.animate([{ transform: from === 'none' ? 'translate3d(0,0,0)' : from }, { transform: 'translate3d(101%,0,0)' }], opts),
      scrim.animate([{ opacity: fade }, { opacity: 0 }], opts)
    ];
    a.timers.push(setTimeout(() => finish(reason), TIMING.dismiss + 20));
  }

  function el(tag, cls, text) { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function img(cls, url) { const i = el('img', cls); i.alt = ''; i.decoding = 'sync'; i.referrerPolicy = 'no-referrer'; i.src = url; return i; }
  function build(h, cfg, entry) {
    const rootEl = el('div', 'dc-intro');
    rootEl.dataset.fx = 'hero-intro';
    rootEl.dataset.hero = h.id;
    rootEl.setAttribute('aria-hidden', 'true');
    rootEl.style.setProperty('--intro-focus', (cfg.x || '60%') + ' ' + (cfg.y || '100%'));
    rootEl.style.setProperty('--intro-h', String(cfg.h || 1));
    if (cfg.w) rootEl.style.setProperty('--intro-w', String(cfg.w));
    const scrim = el('div', 'dc-intro-scrim'), panel = el('div', 'dc-intro-panel');
    const bg = el('div', 'dc-intro-bg'), grain = el('div', 'dc-intro-grain');
    const scene = el('div', 'dc-intro-scene');
    if (entry.scene) scene.append(img('', entry.scene));
    const fig = el('div', 'dc-intro-art');
    if (entry.full) rootEl.classList.add('is-full');
    fig.append(img('', entry.full || entry.url));
    const copy = el('div', 'dc-intro-copy');
    const name = entry.mark ? img('dc-intro-mark', entry.mark) : el('div', 'dc-intro-name', h.name);
    copy.append(name);
    // Role tag stickers in the hero's accent colour (hero-splash.js), as on the game's splash.
    const look = root.CompanionHeroSplash;
    const tags = look ? look.stickers(h) : null;
    if (tags) { tags.removeAttribute('role'); tags.removeAttribute('aria-label'); copy.append(tags); }
    look?.paintAccent(rootEl, h);
    panel.append(bg, scene, fig, copy, grain);
    rootEl.append(scrim, panel);
    return { rootEl, scrim, panel, bg, grain, scene, fig, name, copy, tags };
  }
  // Shrink a long text name instead of clipping or wrapping (logo images scale by CSS).
  function fitName(name) {
    if (name.tagName === 'IMG') return;
    const box = name.parentElement.clientWidth;
    let size = parseFloat(getComputedStyle(name).fontSize);
    for (let i = 0; i < 8 && name.scrollWidth > box && size > 18; i++) { size *= Math.max(.6, box / name.scrollWidth) * .98; name.style.fontSize = size + 'px'; }
  }

  function play(h, n) {
    const cfg = HEROES[n], entry = art.get(n);
    const parts = build(h, cfg, entry);
    const a = { id: h.id, root: parts.rootEl, anims: [], timers: [], start: performance.now(), leaving: false };
    active = a;
    doc.body.append(parts.rootEl);
    fitName(parts.name);
    const T = TIMING.total, k = ms => Math.min(1, ms / T), E = k(TIMING.enter);
    const H = TIMING.enter + TIMING.reveal, x = ms => k(H + ms), S = STEPS, C = EXIT;
    const out = 'cubic-bezier(.16,.84,.3,1)', soft = 'cubic-bezier(.3,.6,.3,1)', back = 'cubic-bezier(.5,0,.75,.2)';
    const grow = 'cubic-bezier(.45,.05,.35,1)';
    const run = (node, frames) => { const an = node.animate(frames, { duration: T, fill: 'both' }); a.anims.push(an); return an; };
    // The backdrop grows outward from behind the character and shrinks back into it.
    const r = parts.fig.getBoundingClientRect();
    const cx = Math.round(r.left + r.width * (parseFloat(cfg.x || '60') / 100)), cy = Math.round(r.top + r.height * .45);
    const at = 'at ' + cx + 'px ' + cy + 'px';
    const reach = Math.ceil(Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))) + 4;
    const none = 'circle(0px ' + at + ')', full = 'circle(' + reach + 'px ' + at + ')';
    const grain = parseFloat(getComputedStyle(parts.grain).opacity) || 0;
    run(parts.scrim, [
      // Dims the page enough for the lone figure to read, but stays translucent so the
      // backdrop is seen growing out from behind the character.
      { offset: 0, opacity: 0, easing: out }, { offset: k(S.scrim[0]), opacity: .45, easing: soft }, { offset: k(S.scrim[1]), opacity: .7 },
      { offset: x(C.backdrop[0]), opacity: .7, easing: 'ease-in-out' }, { offset: x(C.figure[1]), opacity: .45, easing: 'ease-in' },
      { offset: 1, opacity: 0 }]);
    // A: the character arrives alone, left to right, across the page; it leaves last.
    const lead = run(parts.fig, [
      { offset: 0, transform: 'translate3d(-105vw,0,0)', easing: out },
      { offset: E, transform: 'translate3d(0,0,0)', easing: soft },
      { offset: x(C.figure[0]), transform: 'translate3d(0,0,0)', easing: 'cubic-bezier(.3,0,.35,1)' },
      { offset: x(C.figure[1]), transform: 'translate3d(' + C.pull + ',0,0)', easing: 'cubic-bezier(.42,0,.68,.32)' },
      { offset: 1, transform: 'translate3d(110vw,0,0)' }]);
    // B: the backdrop grows from behind them, then the game's background art builds in.
    run(parts.bg, [
      { offset: 0, clipPath: none }, { offset: k(S.backdrop[0]), clipPath: none, easing: grow },
      { offset: k(S.backdrop[1]), clipPath: full }, { offset: x(C.backdrop[0]), clipPath: full, easing: grow },
      { offset: x(C.backdrop[1]), clipPath: none }, { offset: 1, clipPath: none }]);
    run(parts.grain, [
      { offset: 0, opacity: 0 }, { offset: k(S.backdrop[0]), opacity: 0, easing: out },
      { offset: k(S.backdrop[1]), opacity: grain }, { offset: x(C.backdrop[0]), opacity: grain, easing: back },
      { offset: x(C.backdrop[1]), opacity: 0 }, { offset: 1, opacity: 0 }]);
    const sceneOff = { transform: 'translate3d(4vw,0,0) scale(1.06)', opacity: 0 }, sceneOn = { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 };
    run(parts.scene, [
      { offset: 0, ...sceneOff }, { offset: k(S.scene[0]), ...sceneOff, easing: out },
      { offset: k(S.scene[1]), ...sceneOn }, { offset: x(C.scene[0]), ...sceneOn, easing: back },
      { offset: x(C.scene[1]), ...sceneOff }, { offset: 1, ...sceneOff }]);
    // Then the name comes in the hero's own way (hero-names.js), and the untouched logo takes over
    // once it has landed. Without that, the logo wipes in, left to right. On exit it wipes back out.
    const own = entry.letters && root.HeroNames?.enter(n, entry.letters, parts.name);
    let tagsAt = S.name[1] + 50;
    const nameOff = { clipPath: 'inset(-10% 100% -10% 0)', transform: 'translate3d(-28px,0,0)' };
    const nameOn = { clipPath: 'inset(-10% -2% -10% 0)', transform: 'translate3d(0,0,0)' };
    if (own) {
      a.anims.push(...own.anims); a.letters = own.svg; tagsAt = Math.max(tagsAt, own.land + 60);
      const L = k(own.land), gone = k(own.land + 40), hid = { ...nameOn, opacity: 0 }, on = { ...nameOn, opacity: 1 }, off = { ...nameOff, opacity: 1 };
      run(own.svg, [{ offset: 0, opacity: 1 }, { offset: gone, opacity: 1 }, { offset: gone, opacity: 0 }, { offset: 1, opacity: 0 }]);
      run(parts.name, [
        { offset: 0, ...hid }, { offset: L, ...hid }, { offset: L, ...on }, { offset: x(C.name[0]), ...on, easing: back },
        { offset: x(C.name[1]), ...off }, { offset: 1, ...off }]);
    } else run(parts.name, [
      { offset: 0, ...nameOff }, { offset: k(S.name[0]), ...nameOff, easing: out },
      { offset: k(S.name[1]), ...nameOn }, { offset: x(C.name[0]), ...nameOn, easing: back },
      { offset: x(C.name[1]), ...nameOff }, { offset: 1, ...nameOff }]);
    // The role tags slam on one at a time once the name is there: one, two... and the third makes the point: a longer pause and a much harder hit. They leave with the name.
    if (parts.tags) {
      const tagOff = { opacity: 0, transform: 'translate3d(0,10px,0) scale(1.15)' }, tagOn = { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' };
      const shake = [{ offset: 0, translate: '0 0' }];
      [...parts.tags.children].forEach((tag, i, all) => {
        const hit = tagsAt + (POINT - tagsAt) * BEATS[Math.min(i, 2)], hard = i === all.length - 1, from = { opacity: 0, scale: hard ? '3.6' : '1.9' };
        run(tag, [{ offset: 0, ...from }, { offset: k(hit - 110), ...from, easing: 'cubic-bezier(.5,0,.9,.5)' }, { offset: k(hit), opacity: 1, scale: '.92', easing: 'ease-out' },
          { offset: k(hit + 120), opacity: 1, scale: '1' }, { offset: 1, opacity: 1, scale: '1' }]);
        shake.push({ offset: k(hit), translate: '0 0' }, { offset: k(hit + 35), translate: '0 ' + (hard ? 16 : 4) + 'px' }, { offset: k(hit + (hard ? 110 : 140)), translate: hard ? '0 -5px' : '0 0' }, { offset: k(hit + 220), translate: '0 0' });
      });
      run(parts.copy, [...shake, { offset: 1, translate: '0 0' }]);
      run(parts.tags, [
        { offset: 0, ...tagOn }, { offset: x(C.name[0]), ...tagOn, easing: back },
        { offset: x(C.name[1]), ...tagOff }, { offset: 1, ...tagOff }]);
    }
    lead.finished.then(() => { if (active === a) finish('complete'); }, () => {});
    // Hard cap: the layer can never outlive the sequence, even if animation events stall.
    // Measured from the animation's real start, because rendering the destination page can
    // delay the first frame; an absolute backstop covers an animation that never starts.
    lead.ready.then(() => { if (active === a) a.timers.push(setTimeout(() => { if (active === a) finish('watchdog'); }, TIMING.total + 300)); }, () => {});
    a.timers.push(setTimeout(() => { if (active === a) finish('watchdog'); }, TIMING.cap));
    // Navigation cancelled: no hash change to the requested hero shortly after the click.
    a.timers.push(setTimeout(() => { if (active === a && currentHeroId(root.location.hash) !== a.id) finish('cancelled'); }, TIMING.intent));
    parts.rootEl.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); dismiss('click'); });
    ev('start', { hero: h.id });
  }

  function context(target) {
    const n = norm(heroById(target)?.name);
    return {
      target, current: currentHeroId(root.location.hash), known: !!heroById(target),
      enabled: enabled(), reducedMotion: reducedMotion(), artOn: artIsOn(), hidden: doc.hidden,
      configured: !!HEROES[n], artReady: ready(n), n
    };
  }
  let last = null;
  function request(target) {
    if (active) finish('superseded');
    const c = context(target), verdict = decide(c);
    last = { hero: target, verdict };
    if (verdict === 'art-not-ready') preload(c.n);
    if (verdict !== 'play') { ev('skip', { hero: target, reason: verdict }); return verdict; }
    try { play(heroById(target), c.n); } catch (err) { finish('error'); }
    return verdict;
  }

  // Deliberate selection only: a click (pointer, touch or keyboard activation) on a
  // control that navigates to a hero. Refresh, direct links, saved sessions and
  // back/forward never pass through here.
  root.addEventListener('click', e => {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const t = e.target instanceof Element ? e.target.closest('[data-go]') : null;
    if (!t || (active && active.root.contains(t))) return;
    const target = targetOf(t.dataset.go);
    if(target&&/\/(?:builds|counters)(?:\/|$)/.test(t.dataset.go)){
      if(active)finish('navigated-away');
      last={hero:target,verdict:'direct-utility'};
      ev('skip',{hero:target,reason:'direct-utility'});
    }else if (target) request(target);
    else if (active) finish('navigated-away');
  }, true);
  // Warm up a hero as soon as their card is hovered, touched or focused.
  const warm = e => {
    const t = e.target instanceof Element ? e.target.closest('[data-go^="hero/"]') : null;
    const id = t && targetOf(t.dataset.go);
    if (id && enabled() && artIsOn()) preload(norm(heroById(id)?.name));
  };
  for (const type of ['pointerover', 'pointerdown', 'focusin']) doc.addEventListener(type, warm, { passive: true });
  root.addEventListener('hashchange', () => { if (active && currentHeroId(root.location.hash) !== active.id) finish('navigated-away'); });
  doc.addEventListener('keydown', e => { if (active && e.key === 'Escape') dismiss('escape'); }, true);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) finish('hidden'); });
  root.addEventListener('pagehide', () => finish('pagehide'));
  root.addEventListener('companion-motion-change', () => { if (reducedMotion()) finish('reduced-motion'); });
  reduce.addEventListener?.('change', () => { if (reduce.matches) finish('reduced-motion'); });
  new MutationObserver(() => { if (!artIsOn()) finish('artwork-off'); else preloadAll(); }).observe(html, { attributes: true, attributeFilter: ['class'] });

  if (doc.readyState === 'complete') idle(preloadAll); else root.addEventListener('load', () => idle(preloadAll), { once: true });

  // Settings row hook, called by the existing settings dialog.
  function settingsRow(row, button) {
    const s = button('', () => { set(!enabled()); s.setAttribute('aria-checked', String(enabled())); }, 'ux-switch');
    s.setAttribute('role', 'switch');
    s.setAttribute('aria-label', 'Introduction animations');
    s.setAttribute('aria-checked', String(enabled()));
    row('Introduction animations', s);
  }

  root.CompanionHeroIntro = {
    TIMING, HEROES, enabled, set, settingsRow, dismiss: () => dismiss('api'),
    preload: id => preload(norm(heroById(id)?.name)),
    // The splash layers for other pages (e.g. the Build planner's name plate): {figure, scene, mark} or null.
    layers: id => { const n = norm(heroById(id)?.name), p = preload(n); return p ? p.then(() => { const e = art.get(n); return e && e.url ? { figure: e.url, scene: e.scene, mark: e.mark, head: HEADS[n] || null } : null; }) : Promise.resolve(null); },
    ready: id => ready(norm(heroById(id)?.name)),
    get active() { return active ? active.id : null; },
    get last() { return last; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
