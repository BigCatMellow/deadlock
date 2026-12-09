/* Hero introduction: a short vintage title card shown when the user deliberately
   selects a different hero. Temporary and additive: it never changes routing,
   state or the hero page. The destination page renders underneath, independently.
   Injected nodes carry data-fx so the offline-copy export strips them. */
(function (root) {
  'use strict';

  // Stage durations in ms. A: the figure enters alone. B: the backdrop builds behind it,
  // then the name, then a hold. C: the card breaks down in reverse order, piece by piece.
  // Start/end (ms from the click) of each element in stage B. Tune feel here.
  const STEPS = {
    scrim: [300, 900], backdrop: [450, 1050], arch: [600, 1000], frame: [950, 1250],
    burst: [800], name: [950, 1350], rules: [1000, 1350, 80], sub: [1150, 1500]
  };
  // Stage C, ms from the start of the exit. Everything leaves the way it came in, in
  // reverse order (text, frame, sunburst, arch, then the backdrop shrinks back into the
  // figure). Only the character bounces out: it winds up left by `pull`, then exits right.
  const EXIT = {
    sub: [0, 200], rules: [60, 320, 60], name: [120, 440], frame: [260, 460],
    burst: [300, 660], arch: [380, 660], backdrop: [450, 900],
    figure: [800, 950, 1250], pull: '-3.5vw'
  };
  const TIMING = { enter: 550, reveal: 1550, dismiss: 180, intent: 600 };
  TIMING.exit = EXIT.figure[2];
  TIMING.total = TIMING.enter + TIMING.reveal + TIMING.exit;
  TIMING.cap = TIMING.total + 1500; // absolute backstop; the main cap runs from the animation's real start
  const STORE = 'deadlock-hero-intro-enabled';

  // Prototype set. Keys are normalized hero names. Artwork is the dedicated
  // full / half-body cutout registered as `intro:<name>` (embedded in the standalone,
  // read from the repository copy when running from src/). Roster and profile art are
  // never used: a hero without intro art simply opens without an introduction.
  // `x`/`y`: anchor of the figure in its box; `h`: figure height as a share of the
  // viewport; `tone` lifts the backdrop for dark artwork. Artwork keeps its proportions.
  const ART = '../docs/wiki/art/hero-renders/';
  const HEROES = {
    warden: { src: ART + 'warden/render.webp', x: '50%', y: '100%', h: 0.98, tone: 'standard' },
    mokrill: { src: ART + 'mo-krill/render.webp', x: '56%', y: '70%', h: 0.9, tone: 'standard', wide: true },
    haze: { src: ART + 'haze/render.webp', x: '50%', y: '100%', h: 0.98, tone: 'dark' }
  };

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
  // The app's top-level bindings (classic-script globals), read live, never written.
  const app = {
    H: () => typeof H !== 'undefined' ? H : undefined,
    artOn: () => typeof artOn !== 'undefined' ? artOn : true,
    artCandidates: () => typeof artCandidates === 'function' ? artCandidates : () => []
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
  const art = new Map(); // normalized name -> {state:'loading'|'ready'|'failed', url, promise}
  function sources(n) {
    const candidates = g('artCandidates') || (() => []);
    return [...new Set([...candidates('intro:' + n), HEROES[n]?.src].filter(u => typeof u === 'string' && u))];
  }
  function preload(n) {
    if (!HEROES[n]) return null;
    const have = art.get(n);
    if (have && have.state !== 'failed') return have.promise;
    const entry = { state: 'loading', url: null };
    entry.promise = (async () => {
      for (const url of sources(n)) {
        const img = new Image();
        img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
        try {
          img.src = url;
          await img.decode();
          if (img.naturalWidth > 0) { entry.state = 'ready'; entry.url = url; entry.size = [img.naturalWidth, img.naturalHeight]; return true; }
        } catch {}
      }
      entry.state = 'failed';
      return false;
    })();
    art.set(n, entry);
    return entry.promise;
  }
  function preloadAll() { if (enabled() && artIsOn()) for (const n of Object.keys(HEROES)) preload(n); }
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
  function build(h, n, cfg, url) {
    const rootEl = el('div', 'dc-intro');
    rootEl.dataset.fx = 'hero-intro';
    rootEl.dataset.hero = h.id;
    rootEl.dataset.tone = cfg.tone || 'standard';
    if (cfg.wide) rootEl.dataset.wide = '';
    rootEl.setAttribute('aria-hidden', 'true');
    rootEl.style.setProperty('--intro-focus', (cfg.x || '50%') + ' ' + (cfg.y || '100%'));
    rootEl.style.setProperty('--intro-h', String(cfg.h || 0.92));
    const scrim = el('div', 'dc-intro-scrim'), panel = el('div', 'dc-intro-panel');
    const burst = el('div', 'dc-intro-burst'), frame = el('div', 'dc-intro-frame');
    for (let i = 0; i < 4; i++) frame.append(el('i'));
    const fig = el('div', 'dc-intro-art'), arch = el('div', 'dc-intro-arch'), img = el('img');
    img.alt = ''; img.decoding = 'sync'; img.referrerPolicy = 'no-referrer'; img.src = url;
    fig.append(img);
    const copy = el('div', 'dc-intro-copy');
    const rule1 = el('span', 'dc-intro-rule'), name = el('div', 'dc-intro-name', h.name);
    const rule2 = el('span', 'dc-intro-rule dc-intro-rule-2'); rule2.append(el('b', '', '◆'));
    const sub = el('div', 'dc-intro-sub', cfg.subtitle || h.role || '');
    copy.append(rule1, name, rule2, sub);
    const bg = el('div', 'dc-intro-bg'), grain = el('div', 'dc-intro-grain');
    panel.append(bg, burst, arch, frame, fig, copy, grain);
    rootEl.append(scrim, panel);
    return { rootEl, scrim, panel, bg, grain, frame, burst, arch, fig, name, sub, rules: [rule1, rule2], copy };
  }
  // Shrink long names (e.g. "Mo & Krill" on a phone) instead of clipping or wrapping.
  function fitName(name) {
    const box = name.parentElement.clientWidth;
    let size = parseFloat(getComputedStyle(name).fontSize);
    for (let i = 0; i < 8 && name.scrollWidth > box && size > 18; i++) { size *= Math.max(.6, box / name.scrollWidth) * .98; name.style.fontSize = size + 'px'; }
  }

  function play(h, n) {
    const cfg = HEROES[n], entry = art.get(n);
    const parts = build(h, n, cfg, entry.url);
    const a = { id: h.id, root: parts.rootEl, anims: [], timers: [], start: performance.now(), leaving: false };
    active = a;
    doc.body.append(parts.rootEl);
    fitName(parts.name);
    const T = TIMING.total, k = ms => Math.min(1, ms / T);
    const E = k(TIMING.enter);
    const out = 'cubic-bezier(.16,.84,.3,1)', soft = 'cubic-bezier(.3,.6,.3,1)';
    const run = (node, frames) => { const an = node.animate(frames, { duration: T, fill: 'both' }); a.anims.push(an); return an; };
    // Backdrop grows outward from behind the figure (centre of its arch).
    const r = parts.arch.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height * .45);
    const at = 'at ' + cx + 'px ' + cy + 'px';
    const reach = Math.ceil(Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))) + 4;
    const grain = parseFloat(getComputedStyle(parts.grain).opacity) || 0;
    const S = STEPS;
    // C: times for the exit, measured from the end of the hold.
    const H = TIMING.enter + TIMING.reveal, x = ms => k(H + ms), C = EXIT;
    const back = 'cubic-bezier(.5,0,.75,.2)';
    run(parts.scrim, [
      // Dims the page enough for the lone figure to read, but stays translucent so the
      // backdrop is seen growing out from behind the character.
      { offset: 0, opacity: 0, easing: out }, { offset: k(S.scrim[0]), opacity: .45, easing: soft }, { offset: k(S.scrim[1]), opacity: .7 },
      { offset: x(C.backdrop[0]), opacity: .7, easing: 'ease-in-out' }, { offset: x(C.figure[1]), opacity: .45, easing: 'ease-in' },
      { offset: 1, opacity: 0 }]);
    // A: the character arrives alone, left to right, over the page. It leaves last with a
    // bounce: a small wind-up to the left, then off to the right.
    const lead = run(parts.fig, [
      { offset: 0, transform: 'translate3d(-62vw,0,0) scale(1)', easing: out },
      { offset: E, transform: 'translate3d(0,0,0) scale(1.015)', easing: soft },
      { offset: x(C.figure[0]), transform: 'translate3d(0,0,0) scale(1)', easing: 'cubic-bezier(.3,0,.35,1)' },
      { offset: x(C.figure[1]), transform: 'translate3d(' + C.pull + ',0,0) scale(1)', easing: 'cubic-bezier(.42,0,.68,.32)' },
      { offset: 1, transform: 'translate3d(110vw,0,0) scale(1)' }]);
    // B: the backdrop loads behind them: ground, arch, sunburst, frame. C reverses each.
    const none = 'circle(0% ' + at + ')', full = 'circle(' + reach + 'px ' + at + ')';
    const grow = 'cubic-bezier(.45,.05,.35,1)';
    run(parts.bg, [
      { offset: 0, clipPath: none },
      { offset: k(S.backdrop[0]), clipPath: none, easing: grow },
      { offset: k(S.backdrop[1]), clipPath: full },
      { offset: x(C.backdrop[0]), clipPath: full, easing: grow },
      { offset: x(C.backdrop[1]), clipPath: none }, { offset: 1, clipPath: none }]);
    run(parts.grain, [
      { offset: 0, opacity: 0 }, { offset: k(S.backdrop[0]), opacity: 0, easing: out },
      { offset: k(S.backdrop[1]), opacity: grain },
      { offset: x(C.backdrop[0]), opacity: grain, easing: back },
      { offset: x(C.backdrop[1]), opacity: 0 }, { offset: 1, opacity: 0 }]);
    const archOff = { transform: 'translate3d(0,3vh,0) scale(.96)', opacity: 0 }, archOn = { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 };
    run(parts.arch, [
      { offset: 0, ...archOff }, { offset: k(S.arch[0]), ...archOff, easing: out },
      { offset: k(S.arch[1]), ...archOn }, { offset: x(C.arch[0]), ...archOn, easing: back },
      { offset: x(C.arch[1]), ...archOff }, { offset: 1, ...archOff }]);
    run(parts.frame, [
      { offset: 0, opacity: 0 }, { offset: k(S.frame[0]), opacity: 0, easing: out },
      { offset: k(S.frame[1]), opacity: 1 }, { offset: x(C.frame[0]), opacity: 1, easing: back },
      { offset: x(C.frame[1]), opacity: 0 }, { offset: 1, opacity: 0 }]);
    const burstOff = { transform: 'rotate(-7deg) scale(1.08)', opacity: 0 }, burstOn = { transform: 'rotate(0deg) scale(1)', opacity: 1 };
    run(parts.burst, [
      { offset: 0, ...burstOff }, { offset: k(S.burst[0]), ...burstOff, easing: soft },
      { offset: k(H - 200), ...burstOn }, { offset: x(C.burst[0]), ...burstOn, easing: back },
      { offset: x(C.burst[1]), ...burstOff }, { offset: 1, ...burstOff }]);
    // Then the name, ornament and descriptor; on exit they wipe and fade back out.
    const nameOff = { clipPath: 'inset(-10% 100% -10% 0)', transform: 'translate3d(-28px,0,0)' };
    const nameOn = { clipPath: 'inset(-10% -2% -10% 0)', transform: 'translate3d(0,0,0)' };
    run(parts.name, [
      { offset: 0, ...nameOff }, { offset: k(S.name[0]), ...nameOff, easing: out },
      { offset: k(S.name[1]), ...nameOn }, { offset: x(C.name[0]), ...nameOn, easing: back },
      { offset: x(C.name[1]), ...nameOff }, { offset: 1, ...nameOff }]);
    parts.rules.forEach((rule, i) => {
      const off = { transform: 'scaleX(0)', opacity: 0 }, on = { transform: 'scaleX(1)', opacity: 1 };
      const leave = C.rules[0] + (1 - i) * C.rules[2]; // the lower rule arrived last, so it leaves first
      run(rule, [
        { offset: 0, ...off }, { offset: k(S.rules[0] + i * S.rules[2]), ...off, easing: out },
        { offset: k(S.rules[1] + i * S.rules[2]), ...on }, { offset: x(leave), ...on, easing: back },
        { offset: x(leave + C.rules[1] - C.rules[0]), ...off }, { offset: 1, ...off }]);
    });
    const subOff = { opacity: 0, transform: 'translate3d(0,10px,0)' }, subOn = { opacity: 1, transform: 'translate3d(0,0,0)' };
    run(parts.sub, [
      { offset: 0, ...subOff }, { offset: k(S.sub[0]), ...subOff, easing: out },
      { offset: k(S.sub[1]), ...subOn }, { offset: x(C.sub[0]), ...subOn, easing: back },
      { offset: x(C.sub[1]), ...subOff }, { offset: 1, ...subOff }]);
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
    if (target) request(target);
    else if (active) finish('navigated-away');
  }, true);
  root.addEventListener('hashchange', () => { if (active && currentHeroId(root.location.hash) !== active.id) finish('navigated-away'); });
  doc.addEventListener('keydown', e => { if (active && e.key === 'Escape') dismiss('escape'); }, true);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) finish('hidden'); });
  root.addEventListener('pagehide', () => finish('pagehide'));
  root.addEventListener('companion-motion-change', () => { if (reducedMotion()) finish('reduced-motion'); });
  reduce.addEventListener?.('change', () => { if (reduce.matches) finish('reduced-motion'); });
  new MutationObserver(() => { if (!artIsOn()) finish('artwork-off'); else preloadAll(); }).observe(html, { attributes: true, attributeFilter: ['class'] });

  const idle = root.requestIdleCallback || (fn => setTimeout(fn, 400));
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
    ready: id => ready(norm(heroById(id)?.name)),
    get active() { return active ? active.id : null; },
    get last() { return last; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
