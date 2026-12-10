/* Compare: a face-off stage and a little motion when the comparison appears.
   The stage shows both heroes full-body over their own background art (the hero
   introduction's layers) above the table, with each name underneath as the way to change
   that hero (the picker row above is hidden while the stage is shown). On entering Compare or swapping, they cross the stage into their places (the left
   one comes in from the right and the right one from the left); the gun stamps land,
   numbers count up and the bars fill in from the middle.
   Additive only: the stage is a layer (data-fx; pictures aria-hidden) whose name buttons open
   the app's own hero picker; the table and app state are never changed directly. Without artwork there is no stage and the table portraits
   cross instead. Reduced motion (system or the app's setting): nothing moves. */
(() => {
  'use strict';
  const TIMING = { cross: 760, stageCross: 900, crossDelay: 100, rowStep: 35, rowFrom: 240, stamp: 430, fill: 520, fillFor: 700, count: 700 };
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('companion-reduce-motion');
  const result = () => document.getElementById('compareResult');
  const page = () => document.getElementById('compare');
  const out = 'cubic-bezier(.2,.8,.25,1)';
  let last = null, entering = false, queued = false;
  const names = r => [...(r?.querySelectorAll('.ux-compare-table tr:first-child h3') || [])].map(h => h.textContent);
  const norm = x => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const artIsOn = () => (typeof artOn === 'undefined' || artOn !== false) && !document.documentElement.classList.contains('art-disabled');

  // ---- the face-off stage: full-body character layers, reused from the hero introduction
  const loaded = new Map(); // url -> {w,h} once decoded
  function layer(name) {
    const n = norm(name), cfg = window.CompanionHeroIntro?.HEROES?.[n];
    if (!cfg) return null;
    const own = k => typeof artCandidates === 'function' ? artCandidates(k + n) : [];
    // Name plates are embedded as SVG, which the general art check does not admit: accept only
    // a plain base64 SVG data URI (shown through <img>, so it cannot run code), else the repo copy.
    const svg = typeof artEmbedded !== 'undefined' ? artEmbedded['intro-name:' + n] : null;
    const mark = typeof svg === 'string' && /^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/.test(svg) ? svg : (artIsOn() ? cfg.mark : null);
    return { cfg, mark, urls: [...new Set([...own('intro:'), cfg.src].filter(Boolean))], scene: [...new Set([...own('intro-scene:'), cfg.scene].filter(Boolean))] };
  }
  async function decode(urls) {
    for (const url of urls) {
      if (loaded.has(url)) return { url, ...loaded.get(url) };
      const img = new Image(); img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      try { img.src = url; await img.decode(); if (img.naturalWidth) { loaded.set(url, { w: img.naturalWidth, h: img.naturalHeight }); return { url, w: img.naturalWidth, h: img.naturalHeight }; } } catch {}
    }
    return null;
  }
  // Size the figure to its own picture, standing on the stage floor, so edge fades follow the art.
  function fit(box, img, size) {
    const b = box.getBoundingClientRect(); if (!b.width || !b.height) return;
    // Fill the height; a wide pose may spill a little past its half (clipped by the stage).
    const k = Math.min(b.height / size.h, b.width * 1.3 / size.w), w = size.w * k, h = size.h * k;
    const left = box.classList.contains('is-left') ? (b.width - w) * .35 : (b.width - w) * .65;
    Object.assign(img.style, { width: w + 'px', height: h + 'px', left: left + 'px', top: (b.height - h) + 'px' });
  }
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const pic = url => { const i = make('img'); i.alt = ''; i.decoding = 'sync'; i.referrerPolicy = 'no-referrer'; i.src = url; return i; };
  // The face-off: each hero's own background art on their side of a slanted split, the
  // full-body character over it, and their name underneath as the way to change them.
  function stage(r, now) {
    const panel = r.querySelector('.panel'), table = r.querySelector('.ux-compare-table');
    if (!panel || !table || !artIsOn()) return null;
    const sides = now.map(layer);
    if (!sides[0] || !sides[1]) return null;
    const wrap = make('div', 'ux-cmp-faceoff'); wrap.dataset.fx = 'compare-stage';
    const st = make('div', 'ux-cmp-stage'); st.setAttribute('aria-hidden', 'true');
    const pos = i => i ? 'is-right' : 'is-left';
    const bgs = sides.map((side, i) => make('div', 'ux-cmp-bg ' + pos(i)));
    const figs = sides.map((side, i) => make('div', 'ux-cmp-fig ' + pos(i) + (side.cfg.boxed ? ' is-boxed' : '')));
    const vs = make('div', 'ux-cmp-vs', 'VS');
    st.append(bgs[0], bgs[1], figs[0], vs, figs[1]);
    const names = make('div', 'ux-cmp-names');
    const ids = ['compareA', 'compareB'];
    const buttons = now.map((name, i) => {
      const b = make('button', 'ux-cmp-name ' + pos(i)); b.type = 'button'; b.dataset.compareSide = ids[i];
      b.setAttribute('aria-label', name + ', change ' + (i ? 'second' : 'first') + ' hero');
      // The hero's official name plate when available; plain text otherwise.
      const plate = sides[i].mark, text = make('span', 'ux-cmp-name-text', name);
      if (plate) { const im = pic(plate); im.className = 'ux-cmp-plate'; im.setAttribute('aria-hidden', 'true'); im.addEventListener('error', () => im.replaceWith(text), { once: true });
        // Even out long and short plates, as the roster cards do (height ∝ 1/√aspect).
        const even = () => { if (im.naturalWidth && im.naturalHeight) im.style.setProperty('--plate-isr', String(1 / Math.sqrt(im.naturalWidth / im.naturalHeight))); };
        if (im.complete) even(); else im.addEventListener('load', even, { once: true });
        b.append(im); } else b.append(text);
      b.append(make('span', 'ux-cmp-name-hint', 'Change hero'));
      b.addEventListener('click', () => window.CompanionUX?.chooseCompare?.(ids[i], b, () => { refocus = ids[i]; }));
      return b;
    });
    names.append(buttons[0], make('span', 'ux-cmp-names-gap'), buttons[1]);
    wrap.append(st, names);
    panel.prepend(wrap);
    if (refocus) { const b = buttons[ids.indexOf(refocus)]; refocus = null; b?.focus({ preventScroll: true }); }
    const ready = Promise.all(sides.map((side, i) => Promise.all([
      decode(side.urls).then(got => {
        if (!got) return false;
        const img = pic(got.url); figs[i].append(img); fit(figs[i], img, got); figs[i]._fit = () => fit(figs[i], img, got);
        return true;
      }),
      decode(side.scene).then(got => { if (got) bgs[i].append(pic(got.url)); })
    ])));
    return { st: wrap, figs, bgs, vs, ready };
  }
  let refocus = null; // after choosing a hero by name, focus returns to that side's new name
  addEventListener('resize', () => document.querySelectorAll('.ux-cmp-fig').forEach(f => f._fit?.()), { passive: true });

  function run(node, frames, opts) { if (!node?.animate) return null; return node.animate(frames, { fill: 'backwards', easing: out, ...opts }); }

  // The heroes cross: each slides in from the other hero's place.
  function cross(cells, which) {
    const [a, b] = cells;
    const ra = a.querySelector('.hero-art')?.getBoundingClientRect(), rb = b.querySelector('.hero-art')?.getBoundingClientRect();
    if (!ra || !rb) return;
    const dx = (rb.left + rb.width / 2) - (ra.left + ra.width / 2);
    // The left hero passes in front (a touch larger), the right one behind (a touch smaller).
    const side = [{ cell: a, from: dx, lift: -10, scale: 1.05, z: 2 }, { cell: b, from: -dx, lift: 10, scale: .95, z: 1 }];
    side.forEach((s, i) => {
      if (!which[i]) return;
      s.cell.style.position = 'relative'; s.cell.style.zIndex = String(s.z);
      for (const n of s.cell.children) {
        run(n, [
          { opacity: 0, transform: `translate3d(${s.from}px,0,0) scale(${s.scale})` },
          { opacity: 1, offset: .25 },
          { transform: `translate3d(${s.from * .45}px,${s.lift}px,0) scale(${s.scale})`, offset: .5 },
          { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }], { duration: TIMING.cross, delay: TIMING.crossDelay, easing: 'cubic-bezier(.45,.05,.25,1)' });
      }
    });
  }

  // On the stage the full-body figures cross from one side to the other, then VS lands.
  function crossStage(sg, which) {
    const [a, b] = sg.figs;
    const dx = b.getBoundingClientRect().left - a.getBoundingClientRect().left;
    const side = [{ f: a, from: dx, lift: -14, scale: 1.04 }, { f: b, from: -dx, lift: 10, scale: .94 }];
    side.forEach((s, i) => {
      if (!which[i]) return;
      run(s.f, [
        { opacity: 0, transform: `translate3d(${s.from}px,0,0) scale(${s.scale})` },
        { opacity: 1, offset: .2 },
        { transform: `translate3d(${s.from * .45}px,${s.lift}px,0) scale(${s.scale})`, offset: .5 },
        { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }], { duration: TIMING.stageCross, delay: TIMING.crossDelay, easing: 'cubic-bezier(.45,.05,.25,1)' });
    });
    sg.bgs.forEach((bg, i) => { if (which[i]) run(bg, [{ opacity: 0, transform: `translate3d(${i ? 4 : -4}%,0,0) scale(1.08)` }, { opacity: 1, transform: 'none' }], { duration: TIMING.stageCross, delay: TIMING.crossDelay + 120 }); });
    run(sg.vs, [{ opacity: 0, scale: '2.2', rotate: '-8deg' }, { opacity: 1, scale: '.92', rotate: '0deg', offset: .7 }, { opacity: 1, scale: '1', rotate: '0deg' }],
      { duration: 320, delay: TIMING.crossDelay + TIMING.stageCross * .72, easing: 'cubic-bezier(.3,0,.5,1)' });
  }

  function details(table) {
    const rows = [...table.querySelectorAll('tr')].slice(1);
    rows.forEach((tr, i) => run(tr, [{ opacity: 0, transform: 'translate3d(0,6px,0)' }, { opacity: 1, transform: 'none' }],
      { duration: 320, delay: TIMING.rowFrom + Math.min(i, 12) * TIMING.rowStep }));
    // Gun stamps land like a rubber stamp.
    table.querySelectorAll('.zip-compare-stamp').forEach((s, i) => run(s, [
      { opacity: 0, scale: '1.7', rotate: (i % 2 ? 7 : -7) + 'deg' }, { opacity: 1, scale: '.94', rotate: '0deg', offset: .7 }, { opacity: 1, scale: '1', rotate: '0deg' }],
    { duration: 300, delay: TIMING.stamp + i * 70, easing: 'cubic-bezier(.3,0,.5,1)' }));
    // Number bars grow out from the middle; their numbers count up alongside.
    for (const bar of table.querySelectorAll('.ux-cmp-bar i')) {
      run(bar, [{ width: '0%' }, { width: bar.style.width }], { duration: TIMING.fillFor, delay: TIMING.fill });
      const cell = bar.closest('td'), text = [...cell.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent));
      if (text) count(text, cell);
    }
    // Build mix bars wipe in from the middle line.
    table.querySelectorAll('td .bar').forEach(b => {
      const left = !!b.closest('td:first-child');
      run(b, [{ clipPath: left ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: TIMING.fillFor, delay: TIMING.fill + 80 });
    });
  }
  function count(node, cell) {
    const target = Number(node.textContent.trim());
    if (!Number.isFinite(target) || target <= 0) return;
    const final = node.textContent, start = performance.now() + TIMING.fill;
    cell.classList.add('ux-cmp-counting');
    node.textContent = '0';
    const tick = now => {
      if (!node.isConnected) return;
      const k = Math.min(1, Math.max(0, (now - start) / TIMING.count)), e = 1 - Math.pow(1 - k, 3);
      node.textContent = k >= 1 ? final : String(Math.round(target * e));
      if (k < 1) requestAnimationFrame(tick); else cell.classList.remove('ux-cmp-counting');
    };
    requestAnimationFrame(tick);
  }

  let sg = null;
  function play() {
    queued = false;
    const r = result(), table = r?.querySelector('.ux-compare-table'), now = names(r);
    if (table && !r.querySelector('.ux-cmp-faceoff') && now.length === 2) sg = stage(r, now);
    else if (!table) sg = null;
    const staged = !!r?.querySelector('.ux-cmp-faceoff'); r?.classList.toggle('has-stage', staged); page()?.classList.toggle('has-stage', staged);
    const prev = last; last = now;
    const enter = entering; entering = false;
    if (!table || page()?.hidden || now.length !== 2 || reduce()) return;
    if (window.CompanionSplash?.active) { addEventListener('companion-splash', e => { if (e.detail.phase === 'end') { entering = true; last = prev; schedule(); } }, { once: true }); return; }
    const swapped = prev && prev[0] === now[1] && prev[1] === now[0] && now[0] !== now[1];
    const changed = prev ? [prev[0] !== now[0], prev[1] !== now[1]] : [true, true];
    let which;
    if (enter || swapped || !prev) which = [true, true];
    else if (changed[0] || changed[1]) which = changed;
    else return; // same heroes re-rendered: leave it still
    const cells = [...table.querySelectorAll('tr:first-child td')];
    const mine = sg && sg.st.isConnected ? sg : null;
    if (mine) {
      // Hold the figures off-stage until their pictures are decoded, then cross.
      [...mine.figs, ...mine.bgs].forEach((f, i) => { if (which[i % 2]) f.style.opacity = '0'; });
      mine.vs.style.opacity = '0';
      const go = () => { [...mine.figs, ...mine.bgs].forEach(f => f.style.removeProperty('opacity')); mine.vs.style.removeProperty('opacity'); if (mine.st.isConnected) crossStage(mine, which); };
      Promise.race([mine.ready, new Promise(res => setTimeout(res, 700))]).then(go);
    } else if (cells.length === 2) cross(cells, which);
    details(table);
    document.dispatchEvent(new CustomEvent('companion-compare-motion', { detail: { heroes: now, which, swapped: !!swapped, entered: enter } }));
  }
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(() => requestAnimationFrame(play)); }

  const watch = () => {
    const r = result();
    if (!r) return setTimeout(watch, 200);
    new MutationObserver(m => { if (m.some(x => [...x.addedNodes].some(n => n.nodeType === 1 && !n.classList?.contains('ux-cmp-stage')))) schedule(); }).observe(r, { childList: true });
    addEventListener('hashchange', () => { if (location.hash.replace(/^#/, '').split('/')[0] === 'compare') { entering = true; schedule(); } });
    if (location.hash.replace(/^#/, '').split('/')[0] === 'compare') { entering = true; schedule(); }
  };
  // Start once the page has finished loading: the stage reuses the hero introduction's
  // layers, and that script loads after this one.
  if (document.readyState === 'complete') watch(); else addEventListener('load', watch, { once: true });
  window.CompanionCompareMotion = { TIMING };
})();
